/**
 * Transparent Watchlist alias routing shared with @useflowapi/mcp.
 * Routes upcoming next-generation model aliases to live production models
 * while always returning explicit `watchlist_alias` and `live_model` metadata.
 */

export interface WatchlistRouting {
  requested_model: string;
  live_model: string;
  is_watchlist_alias: boolean;
  watchlist_alias?: string;
  status: 'direct' | 'routed_to_live_model';
  note?: string;
}

const WATCHLIST_MAP: Readonly<
  Record<string, { alias: string; live: string; note: string }>
> = {
  'flux-4': {
    alias: 'flux-4',
    live: 'black-forest-labs/flux-3.1-image',
    note: 'Watchlist alias "flux-4" is not yet live; transparently routed to live model "black-forest-labs/flux-3.1-image".',
  },
  'black-forest-labs/flux-4': {
    alias: 'flux-4',
    live: 'black-forest-labs/flux-3.1-image',
    note: 'Watchlist alias "flux-4" is not yet live; transparently routed to live model "black-forest-labs/flux-3.1-image".',
  },
  'seedance-3': {
    alias: 'seedance-3',
    live: 'bytedance/seedance-2.5',
    note: 'Watchlist alias "seedance-3" is not yet live; transparently routed to live model "bytedance/seedance-2.5".',
  },
  'bytedance/seedance-3': {
    alias: 'seedance-3',
    live: 'bytedance/seedance-2.5',
    note: 'Watchlist alias "seedance-3" is not yet live; transparently routed to live model "bytedance/seedance-2.5".',
  },
  'kling-5': {
    alias: 'kling-5',
    live: 'kling/kling-4.0',
    note: 'Watchlist alias "kling-5" is not yet live; transparently routed to live model "kling/kling-4.0".',
  },
  'kling/kling-5': {
    alias: 'kling-5',
    live: 'kling/kling-4.0',
    note: 'Watchlist alias "kling-5" is not yet live; transparently routed to live model "kling/kling-4.0".',
  },
  'minimax-h4': {
    alias: 'minimax-h4',
    live: 'minimax/minimax-h3',
    note: 'Watchlist alias "minimax-h4" is not yet live; transparently routed to live model "minimax/minimax-h3".',
  },
  'minimax/minimax-h4': {
    alias: 'minimax-h4',
    live: 'minimax/minimax-h3',
    note: 'Watchlist alias "minimax-h4" is not yet live; transparently routed to live model "minimax/minimax-h3".',
  },
};

export function resolveModelAlias(rawModel: string): WatchlistRouting {
  const trimmed = rawModel.trim();
  const hit = WATCHLIST_MAP[trimmed.toLowerCase()];
  if (hit) {
    return {
      requested_model: trimmed,
      live_model: hit.live,
      is_watchlist_alias: true,
      watchlist_alias: hit.alias,
      status: 'routed_to_live_model',
      note: hit.note,
    };
  }
  return {
    requested_model: trimmed,
    live_model: trimmed,
    is_watchlist_alias: false,
    status: 'direct',
  };
}
