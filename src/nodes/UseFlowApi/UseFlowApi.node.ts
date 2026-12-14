import { randomUUID } from 'node:crypto';

import { resolveModelAlias } from '../../aliases';
import { defaultDurationForModel, getModelDefaults } from '../../models';
import type {
  IDataObject,
  IExecuteFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
} from '../../types/n8n';

const TERMINAL_STATUSES = new Set(['succeeded', 'failed', 'cancelled']);
const MAX_SERVER_WAIT_SECONDS = 30;

export function normalizeBaseUrl(raw?: string): string {
  const value = (raw || 'https://useflowapi.com').trim().replace(/\/+$/, '');
  const parsed = new URL(value);
  const isLocal =
    parsed.hostname === 'localhost' ||
    parsed.hostname === '127.0.0.1' ||
    parsed.hostname === '::1';
  if (
    parsed.protocol !== 'https:' &&
    !(parsed.protocol === 'http:' && isLocal)
  ) {
    throw new Error(
      `UseFlowAPI Base URL must use https:// (or http://localhost for local dev); got "${parsed.protocol}".`
    );
  }
  return value;
}

function asObject(value: unknown): IDataObject {
  return value && typeof value === 'object' ? (value as IDataObject) : {};
}

export class UseFlowApi implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'UseFlowAPI',
    name: 'useFlowApi',
    icon: 'file:useflowapi.svg',
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"]}}',
    description:
      'Generate AI images and videos across 26+ models (Nano Banana 3, FLUX 3.1, HappyWan, Seedance 2.5, Kling 4.0, Veo 3.1) via UseFlowAPI.',
    defaults: {
      name: 'UseFlowAPI',
    },
    inputs: ['main'],
    outputs: ['main'],
    credentials: [
      {
        name: 'useFlowApiApi',
        required: true,
      },
    ],
    properties: [
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        options: [
          {
            name: 'Generate Image',
            value: 'generateImage',
            description:
              'Submit an image generation job (POST /v1/generations)',
            action: 'Generate an image',
          },
          {
            name: 'Generate Video',
            value: 'generateVideo',
            description: 'Submit a video generation job (POST /v1/generations)',
            action: 'Generate a video',
          },
          {
            name: 'Get Job Status',
            value: 'getJobStatus',
            description:
              'Check status and result URLs for a job (GET /v1/jobs/{id})',
            action: 'Get job status',
          },
        ],
        default: 'generateImage',
      },

      // --- Image Generation fields ---
      {
        displayName: 'Image Model',
        name: 'imageModel',
        type: 'options',
        displayOptions: { show: { operation: ['generateImage'] } },
        options: [
          { name: 'Nano Banana 3 (Google)', value: 'google/nano-banana-3' },
          {
            name: 'FLUX 3.1 Image (BFL)',
            value: 'black-forest-labs/flux-3.1-image',
          },
          {
            name: 'FLUX 3.1 Image Fast (BFL)',
            value: 'black-forest-labs/flux-3.1-image-fast',
          },
          {
            name: 'GPT Image 2.6 Flare (OpenAI)',
            value: 'openai/gpt-image-2.6-flare',
          },
          { name: 'Nano Banana Pro (Google)', value: 'google/nano-banana-pro' },
          { name: 'Seedream 5.5 (ByteDance)', value: 'bytedance/seedream-5.5' },
          {
            name: 'FLUX 4 (Watchlist -> live FLUX 3.1 Image)',
            value: 'flux-4',
          },
          { name: 'Custom Model ID', value: '__custom__' },
        ],
        default: 'google/nano-banana-3',
      },
      {
        displayName: 'Custom Model ID',
        name: 'customModel',
        type: 'string',
        displayOptions: {
          show: {
            operation: ['generateImage', 'generateVideo'],
          },
        },
        default: '',
        placeholder: 'vendor/model-id',
        description:
          'Optional override when Custom Model ID is selected above.',
      },

      // --- Video Generation fields ---
      {
        displayName: 'Video Model',
        name: 'videoModel',
        type: 'options',
        displayOptions: { show: { operation: ['generateVideo'] } },
        options: [
          { name: 'HappyWan (Alibaba)', value: 'alibaba/happywan' },
          { name: 'HappyWan Prime (Alibaba)', value: 'alibaba/happywan-prime' },
          { name: 'Seedance 2.5 (ByteDance)', value: 'bytedance/seedance-2.5' },
          {
            name: 'Seedance 2.5 Flash (ByteDance)',
            value: 'bytedance/seedance-2.5-flash',
          },
          {
            name: 'FLUX 3.1 Video (BFL)',
            value: 'black-forest-labs/flux-3.1-video',
          },
          { name: 'Kling 4.0 (Kling)', value: 'kling/kling-4.0' },
          { name: 'Kling 4.0 Flash (Kling)', value: 'kling/kling-4.0-flash' },
          { name: 'Veo 3.1 Lite (Google)', value: 'google/veo-3.1-lite' },
          { name: 'Veo 3.1 Fast (Google)', value: 'google/veo-3.1-fast' },
          { name: 'MiniMax H3 (MiniMax)', value: 'minimax/minimax-h3' },
          {
            name: 'Seedance 3 (Watchlist -> live Seedance 2.5)',
            value: 'seedance-3',
          },
          {
            name: 'Kling 5 (Watchlist -> live Kling 4.0)',
            value: 'kling-5',
          },
          {
            name: 'MiniMax H4 (Watchlist -> live MiniMax H3)',
            value: 'minimax-h4',
          },
          { name: 'Custom Model ID', value: '__custom__' },
        ],
        default: 'alibaba/happywan',
      },

      // --- Shared generation inputs ---
      {
        displayName: 'Prompt',
        name: 'prompt',
        type: 'string',
        typeOptions: { rows: 3 },
        required: true,
        displayOptions: {
          show: { operation: ['generateImage', 'generateVideo'] },
        },
        default: '',
        description: 'Text prompt describing the image or video to generate.',
      },
      {
        displayName: 'Input Mode',
        name: 'imageInputType',
        type: 'options',
        displayOptions: {
          show: { operation: ['generateImage'] },
        },
        options: [
          { name: 'Text (Text-to-Image)', value: 'text' },
          { name: 'Image (Image-to-Image)', value: 'image' },
        ],
        default: 'text',
      },
      {
        displayName: 'Input Mode',
        name: 'videoInputType',
        type: 'options',
        displayOptions: {
          show: { operation: ['generateVideo'] },
        },
        options: [
          { name: 'Text (Text-to-Video)', value: 'text' },
          { name: 'Image (Image-to-Video)', value: 'image' },
          { name: 'Reference (Reference-to-Video)', value: 'reference' },
        ],
        default: 'text',
      },
      {
        displayName: 'Reference URL or File ID',
        name: 'referenceSource',
        type: 'string',
        displayOptions: {
          show: {
            operation: ['generateImage'],
            imageInputType: ['image'],
          },
        },
        default: '',
        placeholder: 'https://example.com/input.png or file_...',
        description:
          'Public https:// URL or file_... ID from POST /v1/files for image-to-image editing.',
      },
      {
        displayName: 'Reference URL or File ID',
        name: 'videoReferenceSource',
        type: 'string',
        displayOptions: {
          show: {
            operation: ['generateVideo'],
            videoInputType: ['image', 'reference'],
          },
        },
        default: '',
        placeholder: 'https://example.com/first-frame.png or file_...',
        description:
          'Public https:// URL or file_... ID from POST /v1/files when using image or reference mode.',
      },
      {
        displayName: 'Resolution',
        name: 'resolution',
        type: 'string',
        displayOptions: {
          show: { operation: ['generateImage', 'generateVideo'] },
        },
        default: '',
        placeholder:
          'Leave blank for model default (e.g. 1K, 480p, 720p, 1080p)',
        description:
          'Optional resolution tier matching a live price spec. Blank uses the model default.',
      },
      {
        displayName: 'Image Count (n)',
        name: 'n',
        type: 'number',
        typeOptions: { minValue: 1, maxValue: 4 },
        displayOptions: { show: { operation: ['generateImage'] } },
        default: 1,
      },
      {
        displayName: 'Duration (Seconds)',
        name: 'duration',
        type: 'number',
        typeOptions: { minValue: 0, maxValue: 60 },
        displayOptions: { show: { operation: ['generateVideo'] } },
        default: 0,
        description:
          'Clip duration in seconds. Leave 0 to use the model default (8s for Veo 3.1 Fast/Lite, 5s for other video models).',
      },
      {
        displayName: 'Generate Audio',
        name: 'generateAudio',
        type: 'options',
        displayOptions: { show: { operation: ['generateVideo'] } },
        options: [
          { name: 'Model Default', value: 'default' },
          { name: 'Enabled (true)', value: 'true' },
          { name: 'Disabled (false)', value: 'false' },
        ],
        default: 'default',
        description:
          'Use Model Default to match the live spec automatically (e.g. true for Veo 3.1 / Kling 4.0 / FLUX 3.1 Video, false for Kling 3.0).',
      },
      {
        displayName: 'Idempotency Key',
        name: 'idempotencyKey',
        type: 'string',
        displayOptions: {
          show: { operation: ['generateImage', 'generateVideo'] },
        },
        default: '',
        description:
          'Optional Idempotency-Key header. Generated automatically per item when left blank.',
      },
      {
        displayName: 'Wait for Completion',
        name: 'waitForCompletion',
        type: 'boolean',
        displayOptions: {
          show: { operation: ['generateImage', 'generateVideo'] },
        },
        default: true,
        description:
          'Long-poll GET /v1/jobs/{id}/status until the job reaches a terminal state or Wait Budget expires.',
      },
      {
        displayName: 'Wait Budget (Seconds)',
        name: 'waitSeconds',
        type: 'number',
        typeOptions: { minValue: 0, maxValue: 120 },
        displayOptions: {
          show: {
            operation: ['generateImage', 'generateVideo'],
            waitForCompletion: [true],
          },
        },
        default: 30,
      },

      // --- Get Job Status fields ---
      {
        displayName: 'Job ID',
        name: 'jobId',
        type: 'string',
        required: true,
        displayOptions: { show: { operation: ['getJobStatus'] } },
        default: '',
        placeholder: 'job_...',
      },
      {
        displayName: 'Long-Poll Wait (Seconds)',
        name: 'statusWaitSeconds',
        type: 'number',
        typeOptions: { minValue: 0, maxValue: 30 },
        displayOptions: { show: { operation: ['getJobStatus'] } },
        default: 0,
        description:
          '0 for an immediate read (GET /v1/jobs/{id}), or 1-30 to long-poll GET /v1/jobs/{id}/status?wait=N.',
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const credentials = await this.getCredentials('useFlowApiApi');
    const apiKey = String(credentials.apiKey ?? '').trim();
    if (!apiKey) {
      throw new Error(
        'UseFlowAPI API Key is required in credentials (flow_sk_live_... or flow_sk_test_...).'
      );
    }
    const baseUrl = normalizeBaseUrl(
      String(credentials.baseUrl ?? 'https://useflowapi.com')
    );

    const results: INodeExecutionData[] = [];

    for (let i = 0; i < items.length; i++) {
      try {
        const operation = String(this.getNodeParameter('operation', i));

        if (operation === 'getJobStatus') {
          const jobId = String(this.getNodeParameter('jobId', i)).trim();
          if (!jobId) {
            throw new Error('Job ID is required for Get Job Status.');
          }
          const waitSec = Number(
            this.getNodeParameter('statusWaitSeconds', i, 0)
          );
          const clampedWait = Number.isFinite(waitSec)
            ? Math.max(
                0,
                Math.min(MAX_SERVER_WAIT_SECONDS, Math.floor(waitSec))
              )
            : 0;

          const url =
            clampedWait > 0
              ? `${baseUrl}/v1/jobs/${encodeURIComponent(jobId)}/status`
              : `${baseUrl}/v1/jobs/${encodeURIComponent(jobId)}`;

          const response = await this.helpers.httpRequestWithAuthentication(
            'useFlowApiApi',
            {
              method: 'GET',
              url,
              ...(clampedWait > 0 ? { qs: { wait: clampedWait } } : {}),
              json: true,
            }
          );

          results.push({
            json: asObject(response),
            pairedItem: { item: i },
          });
          continue;
        }

        const isVideo = operation === 'generateVideo';
        const selectedModel = String(
          this.getNodeParameter(isVideo ? 'videoModel' : 'imageModel', i)
        );
        const customModel = String(
          this.getNodeParameter('customModel', i, '')
        ).trim();
        const rawModel =
          selectedModel === '__custom__' && customModel
            ? customModel
            : selectedModel;
        const routing = resolveModelAlias(rawModel);

        const prompt = String(this.getNodeParameter('prompt', i));
        const inputParamName = isVideo ? 'videoInputType' : 'imageInputType';
        const rawInputType = String(
          this.getNodeParameter(
            inputParamName,
            i,
            this.getNodeParameter('inputType', i, 'text')
          )
        );
        const inputType =
          !isVideo && rawInputType === 'reference' ? 'image' : rawInputType;
        const referenceSource = String(
          this.getNodeParameter(
            isVideo ? 'videoReferenceSource' : 'referenceSource',
            i,
            this.getNodeParameter('referenceSource', i, '')
          )
        ).trim();
        const resolution = String(
          this.getNodeParameter('resolution', i, '')
        ).trim();
        const idempotencyKey =
          String(this.getNodeParameter('idempotencyKey', i, '')).trim() ||
          `n8n_${randomUUID().replace(/-/g, '')}`;

        const input: IDataObject = {
          type: inputType,
          prompt,
        };
        if (
          (inputType === 'image' || inputType === 'reference') &&
          referenceSource
        ) {
          const role =
            isVideo && inputType === 'image'
              ? 'first_frame'
              : 'reference_image';
          const ref: IDataObject = referenceSource.startsWith('http')
            ? { role, url: referenceSource }
            : { role, file_id: referenceSource };
          input.references = [ref];
        }

        const modelDefaults =
          getModelDefaults(routing.live_model)?.defaults ?? {};
        const parameters: IDataObject = { ...modelDefaults };
        if (resolution) parameters.resolution = resolution;
        if (isVideo) {
          const rawDuration = Number(this.getNodeParameter('duration', i, 0));
          parameters.duration =
            Number.isInteger(rawDuration) && rawDuration > 0
              ? rawDuration
              : defaultDurationForModel(routing.live_model);
          const rawAudio = this.getNodeParameter('generateAudio', i, 'default');
          if (rawAudio === true || rawAudio === 'true') {
            parameters.generate_audio = true;
          } else if (rawAudio === false || rawAudio === 'false') {
            parameters.generate_audio = false;
          }
          if (
            inputType === 'reference' &&
            (routing.live_model === 'alibaba/happywan' ||
              routing.live_model === 'alibaba/happywan-prime')
          ) {
            parameters.task_type = 'reference';
          }
        } else {
          parameters.n = Number(this.getNodeParameter('n', i, 1));
        }

        let job = asObject(
          await this.helpers.httpRequestWithAuthentication('useFlowApiApi', {
            method: 'POST',
            url: `${baseUrl}/v1/generations`,
            headers: {
              'Idempotency-Key': idempotencyKey,
              'Content-Type': 'application/json',
            },
            body: {
              model: routing.live_model,
              input,
              parameters,
            },
            json: true,
          })
        );

        const waitForCompletion = Boolean(
          this.getNodeParameter('waitForCompletion', i, true)
        );
        const waitBudget = Number(this.getNodeParameter('waitSeconds', i, 30));

        if (
          waitForCompletion &&
          typeof job.id === 'string' &&
          !TERMINAL_STATUSES.has(String(job.status))
        ) {
          let remaining = Math.max(
            0,
            Math.min(
              120,
              Math.floor(Number.isFinite(waitBudget) ? waitBudget : 30)
            )
          );
          while (remaining > 0 && !TERMINAL_STATUSES.has(String(job.status))) {
            const slice = Math.min(MAX_SERVER_WAIT_SECONDS, remaining);
            job = asObject(
              await this.helpers.httpRequestWithAuthentication(
                'useFlowApiApi',
                {
                  method: 'GET',
                  url: `${baseUrl}/v1/jobs/${encodeURIComponent(String(job.id))}/status`,
                  qs: { wait: slice },
                  json: true,
                }
              )
            );
            remaining -= slice;
          }
        }

        const routingPayload: IDataObject = routing.is_watchlist_alias
          ? {
              watchlist_alias: routing.watchlist_alias,
              requested_model: routing.requested_model,
              live_model: routing.live_model,
              status: routing.status,
              note: routing.note,
            }
          : {
              requested_model: routing.requested_model,
              live_model: routing.live_model,
              status: routing.status,
            };

        results.push({
          json: {
            ...job,
            idempotency_key: idempotencyKey,
            routing: routingPayload,
          },
          pairedItem: { item: i },
        });
      } catch (error) {
        if (this.continueOnFail()) {
          results.push({
            json: {
              error: error instanceof Error ? error.message : String(error),
            },
            pairedItem: { item: i },
          });
          continue;
        }
        throw error;
      }
    }

    return [results];
  }
}
