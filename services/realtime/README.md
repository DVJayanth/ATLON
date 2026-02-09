# Realtime Service

WebSocket service emitting mock match events.

## How to Run
From repo root:
- `pnpm --filter atl-realtime dev`

## Mock Scenarios
- `MOCK_SCENARIO=steady pnpm --filter atl-realtime dev`
- `MOCK_SCENARIO=collapse pnpm --filter atl-realtime dev`
- `MOCK_SCENARIO=chase pnpm --filter atl-realtime dev`
- `MOCK_SCENARIO=death pnpm --filter atl-realtime dev`
- Default scenario comes from `MOCK_SCENARIO` (fallback: steady).
- You can also override per match by using `demo-match/<scenario>` (e.g., `demo-match/collapse`).
- The web UI scenario picker subscribes using `demo-match/<scenario>`.
