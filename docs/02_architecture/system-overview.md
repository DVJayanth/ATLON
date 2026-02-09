# System Overview

## Services
- `services/api`: Public REST/GraphQL gateway for clients.
- `services/realtime`: WebSocket server for live match events and predictions.
- `services/engine`: Match state and prediction logic.

## Flow (High Level)
1. Live feed ingested into `services/engine`.
2. Engine updates match state and computes explainable Match Pulse (label + reasons) + predictions.
3. `services/realtime` publishes updates to subscribed clients.
4. `services/api` provides REST endpoints for health, version, and non-streaming data.
