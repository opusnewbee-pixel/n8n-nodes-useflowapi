import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  UseFlowApi,
  UseFlowApiApi,
  type IExecuteFunctions,
  type IHttpRequestOptions,
} from '../src/index';

function createMockContext(opts: {
  params: Record<string, unknown>;
  credentials?: Record<string, unknown>;
  continueOnFail?: boolean;
  handler: (
    credentialType: string,
    request: IHttpRequestOptions
  ) => Promise<unknown>;
}): IExecuteFunctions {
  return {
    getInputData: () => [{ json: {} }],
    getNodeParameter: (name, _index, fallback) =>
      name in opts.params ? opts.params[name] : fallback,
    getCredentials: async () =>
      opts.credentials ?? {
        apiKey: 'flow_sk_test_n8n',
        baseUrl: 'https://useflowapi.com',
      },
    continueOnFail: () => Boolean(opts.continueOnFail),
    helpers: {
      httpRequestWithAuthentication: opts.handler,
    },
  };
}

test('UseFlowApiApi credential uses Bearer auth and GET /v1/balance test endpoint', () => {
  const cred = new UseFlowApiApi();
  assert.equal(cred.name, 'useFlowApiApi');
  assert.equal(
    cred.authenticate.properties.headers?.Authorization,
    '=Bearer {{$credentials.apiKey}}'
  );
  assert.equal(cred.test.request.url, '/v1/balance');
});

test('generateImage submits POST /v1/generations with Idempotency-Key and polls to succeeded', async () => {
  const node = new UseFlowApi();
  const requests: IHttpRequestOptions[] = [];

  const ctx = createMockContext({
    params: {
      operation: 'generateImage',
      imageModel: 'google/nano-banana-3',
      prompt: 'Minimalist ceramic teapot',
      inputType: 'text',
      resolution: '2K',
      n: 2,
      idempotencyKey: 'n8n-img-001',
      waitForCompletion: true,
      waitSeconds: 30,
    },
    handler: async (_cred, req) => {
      requests.push(req);
      if (req.method === 'POST') {
        return { id: 'job_img_99', status: 'queued' };
      }
      return {
        id: 'job_img_99',
        status: 'succeeded',
        result: { files: [{ url: 'https://useflowapi.com/v1/files/f1.png' }] },
      };
    },
  });

  const [out] = await node.execute.call(ctx);
  assert.equal(out.length, 1);
  assert.equal(out[0].json.status, 'succeeded');
  assert.equal(out[0].json.idempotency_key, 'n8n-img-001');
  assert.equal(requests.length, 2);
  assert.equal(requests[0].url, 'https://useflowapi.com/v1/generations');
  assert.equal(requests[0].headers?.['Idempotency-Key'], 'n8n-img-001');
  assert.deepEqual((requests[0].body as any).parameters, {
    resolution: '2K',
    n: 2,
  });
  assert.equal(
    requests[1].url,
    'https://useflowapi.com/v1/jobs/job_img_99/status'
  );
  assert.deepEqual(requests[1].qs, { wait: 30 });
});

test('generateVideo routes watchlist alias seedance-3 transparently and supports image-to-video', async () => {
  const node = new UseFlowApi();
  const requests: IHttpRequestOptions[] = [];

  const ctx = createMockContext({
    params: {
      operation: 'generateVideo',
      videoModel: 'seedance-3',
      prompt: 'Drone flying over misty tea hills',
      inputType: 'image',
      referenceSource: 'file_first_frame_1',
      resolution: '480p',
      duration: 5,
      generateAudio: 'default',
      waitForCompletion: false,
    },
    handler: async (_cred, req) => {
      requests.push(req);
      return { id: 'job_vid_42', status: 'queued' };
    },
  });

  const [out] = await node.execute.call(ctx);
  assert.equal(requests.length, 1);
  const sentBody = requests[0].body as any;
  assert.equal(sentBody.model, 'bytedance/seedance-2.5');
  assert.equal(sentBody.input.type, 'image');
  assert.deepEqual(sentBody.input.references, [
    { role: 'first_frame', file_id: 'file_first_frame_1' },
  ]);

  const routing = out[0].json.routing as Record<string, unknown>;
  assert.equal(routing.watchlist_alias, 'seedance-3');
  assert.equal(routing.live_model, 'bytedance/seedance-2.5');
  assert.equal(routing.status, 'routed_to_live_model');
});

test('getJobStatus calls GET /v1/jobs/{id} or /status?wait=N', async () => {
  const node = new UseFlowApi();
  const requests: IHttpRequestOptions[] = [];

  const immediateCtx = createMockContext({
    params: {
      operation: 'getJobStatus',
      jobId: 'job_abc',
      statusWaitSeconds: 0,
    },
    handler: async (_cred, req) => {
      requests.push(req);
      return { id: 'job_abc', status: 'running' };
    },
  });
  const [r1] = await node.execute.call(immediateCtx);
  assert.equal(r1[0].json.status, 'running');
  assert.equal(requests[0].url, 'https://useflowapi.com/v1/jobs/job_abc');

  const pollCtx = createMockContext({
    params: {
      operation: 'getJobStatus',
      jobId: 'job_abc',
      statusWaitSeconds: 20,
    },
    handler: async (_cred, req) => {
      requests.push(req);
      return { id: 'job_abc', status: 'succeeded' };
    },
  });
  const [r2] = await node.execute.call(pollCtx);
  assert.equal(r2[0].json.status, 'succeeded');
  assert.equal(
    requests[1].url,
    'https://useflowapi.com/v1/jobs/job_abc/status'
  );
  assert.deepEqual(requests[1].qs, { wait: 20 });
});

test('missing API key throws; continueOnFail returns structured error item', async () => {
  const node = new UseFlowApi();

  const missingKeyCtx = createMockContext({
    params: { operation: 'getJobStatus', jobId: 'job_1' },
    credentials: { apiKey: '', baseUrl: 'https://useflowapi.com' },
    handler: async () => ({}),
  });
  await assert.rejects(() => node.execute.call(missingKeyCtx), /API Key/);

  const failingCtx = createMockContext({
    params: { operation: 'getJobStatus', jobId: 'job_bad' },
    continueOnFail: true,
    handler: async () => {
      throw new Error('HTTP 404 FLOW_JOB_NOT_FOUND');
    },
  });
  const [out] = await node.execute.call(failingCtx);
  assert.equal(out[0].json.error, 'HTTP 404 FLOW_JOB_NOT_FOUND');
});

test('Veo 3.1 default execution sends duration=8 and generate_audio=true; image mode hides reference', async () => {
  const node = new UseFlowApi();

  const imgInputProp = node.description.properties.find(
    (p) => p.name === 'imageInputType'
  );
  assert.ok(imgInputProp, 'imageInputType property exists');
  assert.deepEqual(
    imgInputProp?.options?.map((o) => o.value),
    ['text', 'image'],
    'image mode must not expose reference option'
  );

  const requests: IHttpRequestOptions[] = [];
  for (const model of ['google/veo-3.1-lite', 'google/veo-3.1-fast']) {
    const ctx = createMockContext({
      params: {
        operation: 'generateVideo',
        videoModel: model,
        prompt: 'Ocean sunset aerial',
        waitForCompletion: false,
      },
      handler: async (_cred, req) => {
        requests.push(req);
        return { id: 'job_veo_n8n', status: 'queued' };
      },
    });
    await node.execute.call(ctx);
  }

  assert.deepEqual((requests[0].body as any).parameters, {
    resolution: '720p',
    generate_audio: true,
    duration: 8,
  });
  assert.deepEqual((requests[1].body as any).parameters, {
    resolution: '1080p',
    generate_audio: true,
    duration: 8,
  });
});
