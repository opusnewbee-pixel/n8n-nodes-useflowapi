/**
 * Model default parameters and legal video durations aligned with UseFlowAPI
 * `FLOW_CATALOG` and `MODEL_PARAMETER_SPECS` (26 live models).
 */
import { resolveModelAlias } from './aliases';

export interface N8nModelDefault {
  type: 'image' | 'video';
  defaults: Record<string, string | number | boolean>;
  defaultDuration?: number;
}

export const MODEL_DEFAULTS: Readonly<Record<string, N8nModelDefault>> = {
  // --- Image (10 live models) ---
  'openai/gpt-image-2.6-flare': {
    type: 'image',
    defaults: { resolution: '1K' },
  },
  'google/nano-banana-pro': { type: 'image', defaults: { resolution: '1K' } },
  'google/nano-banana-2.1': { type: 'image', defaults: { resolution: '1K' } },
  'bytedance/seedream-5.0-pro': {
    type: 'image',
    defaults: { resolution: '1K' },
  },
  'black-forest-labs/flux-2-pro': {
    type: 'image',
    defaults: { resolution: '1MP' },
  },
  'google/nano-banana-3': { type: 'image', defaults: { resolution: '1K' } },
  'black-forest-labs/flux-3.1-image': {
    type: 'image',
    defaults: { resolution: '1K' },
  },
  'black-forest-labs/flux-3.1-image-fast': {
    type: 'image',
    defaults: { resolution: '1K' },
  },
  'bytedance/seedream-5.5': { type: 'image', defaults: { resolution: '1K' } },
  'bytedance/seedream-5.0-flash': {
    type: 'image',
    defaults: { resolution: '2K' },
  },

  // --- Video (16 live models) ---
  'google/veo-3.1-fast': {
    type: 'video',
    defaults: { resolution: '1080p', generate_audio: true },
    defaultDuration: 8,
  },
  'google/veo-3.1-lite': {
    type: 'video',
    defaults: { resolution: '720p', generate_audio: true },
    defaultDuration: 8,
  },
  'xai/grok-imagine-video-1.5': {
    type: 'video',
    defaults: { resolution: '480p' },
    defaultDuration: 5,
  },
  'minimax/minimax-h3': {
    type: 'video',
    defaults: { resolution: '768p' },
    defaultDuration: 5,
  },
  'alibaba/wan-3.0': {
    type: 'video',
    defaults: { resolution: '720p' },
    defaultDuration: 5,
  },
  'kling/kling-3.0': {
    type: 'video',
    defaults: { resolution: '720p', generate_audio: false },
    defaultDuration: 5,
  },
  'bytedance/seedance-2.0': {
    type: 'video',
    defaults: { resolution: '480p' },
    defaultDuration: 5,
  },
  'bytedance/seedance-2.5': {
    type: 'video',
    defaults: { resolution: '480p' },
    defaultDuration: 5,
  },
  'sand-ai/magi-2': {
    type: 'video',
    defaults: {},
    defaultDuration: 5,
  },
  'black-forest-labs/flux-3.1-video': {
    type: 'video',
    defaults: { resolution: '720p', generate_audio: true },
    defaultDuration: 5,
  },
  'black-forest-labs/flux-3.1-video-fast': {
    type: 'video',
    defaults: { resolution: '720p', generate_audio: true },
    defaultDuration: 5,
  },
  'bytedance/seedance-2.5-flash': {
    type: 'video',
    defaults: { resolution: '480p' },
    defaultDuration: 5,
  },
  'kling/kling-4.0': {
    type: 'video',
    defaults: { resolution: '720p', generate_audio: true },
    defaultDuration: 5,
  },
  'kling/kling-4.0-flash': {
    type: 'video',
    defaults: { resolution: '720p', generate_audio: true },
    defaultDuration: 5,
  },
  'alibaba/happywan': {
    type: 'video',
    defaults: { resolution: '480p' },
    defaultDuration: 5,
  },
  'alibaba/happywan-prime': {
    type: 'video',
    defaults: { resolution: '480p' },
    defaultDuration: 5,
  },
};

export function getModelDefaults(modelId: string): N8nModelDefault | undefined {
  const liveId = resolveModelAlias(modelId).live_model;
  return MODEL_DEFAULTS[liveId.toLowerCase()];
}

export function defaultDurationForModel(modelId: string): number {
  return getModelDefaults(modelId)?.defaultDuration ?? 5;
}
