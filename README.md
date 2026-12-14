# `n8n-nodes-useflowapi`

Community node for [n8n](https://n8n.io) to generate AI images and videos with **[UseFlowAPI](https://useflowapi.com)** — 26+ live models (Nano Banana 3, FLUX 3.1, HappyWan, Seedance 2.5, Kling 4.0, Veo 3.1) under one API key, flat USD pricing, `$0` test keys, and **100% automatic failure refunds**.

- Live pricing & specs: <https://useflowapi.com/pricing>
- MCP & developer integration hub: <https://useflowapi.com/mcp>
- REST API docs: <https://useflowapi.com/docs/quickstart>
- Source & issues: <https://github.com/opusnewbee-pixel/n8n-nodes-useflowapi>

## Installation

### n8n Community Nodes GUI (Recommended)

1. Open your n8n instance and go to **Settings → Community Nodes**.
2. Click **Install a community node**.
3. Enter `n8n-nodes-useflowapi` and confirm installation.

### Self-Hosted n8n CLI

```bash
npm install n8n-nodes-useflowapi
```

## Credentials

Create a **UseFlowAPI API** credential in n8n:

- **API Key**: Your `flow_sk_live_…` or `$0` `flow_sk_test_…` key from <https://useflowapi.com/console/apikeys>
- **Base URL**: `https://useflowapi.com` (default)

n8n validates credentials against `GET /v1/balance`.

## Operations

| Operation          | REST Endpoint                                 | Description                                                                                                                    |
| ------------------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **Generate Image** | `POST /v1/generations` (+ optional long-poll) | Generate 1–4 images via `text` or `image` input mode with automatic `Idempotency-Key`.                                         |
| **Generate Video** | `POST /v1/generations` (+ optional long-poll) | Generate videos via `text`, `image` (`first_frame`), or `reference` (`reference_image`) mode with duration and optional audio. |
| **Get Job Status** | `GET /v1/jobs/{id}` or `/status?wait=N`       | Fetch current job status, result URLs, USD price, refund status, or errors.                                                    |

## Transparent Watchlist Alias Routing

Next-generation watchlist aliases (`flux-4`, `seedance-3`, `kling-5`, `minimax-h4`) transparently route to their live flagship counterparts (`black-forest-labs/flux-3.1-image`, `bytedance/seedance-2.5`, `kling/kling-4.0`, `minimax/minimax-h3`) and always return honest `routing.watchlist_alias` and `routing.live_model` fields in output JSON.

## Development

```bash
npm install
npm run build
npm test
```

## License

MIT
