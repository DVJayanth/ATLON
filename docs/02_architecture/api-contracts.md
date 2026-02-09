# API Contracts (Versioned)

## Base
- REST: `/v1` (except health/version)
- WS: `/v1/ws`

## REST Endpoints
- `GET /health` — service health check.
- `GET /version` — repo name and commit metadata.
- `GET /v1/matches` — list active matches (TBD).
- `GET /v1/matches/:matchId` — match snapshot (TBD).

## WebSocket Messages
### Client → Server
- `subscribe`
  - Payload: `{ "type": "subscribe", "matchId": "<id>" }`

### Server → Client
- `match_event`
  - Payload: canonical event schema (see `docs/03_data/event-schema.json`).
- `pulse_update`
  - Payload: `{ "type": "pulse_update", "matchId": "<id>", "ts": "<iso>", "pulse": <number>, "label": "<string>", "reasons": ["<string>"] }`

## Versioning
- REST and WS contracts are versioned under `/v1`.
- Breaking changes require a new version and ADR.
