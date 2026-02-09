# ATLON

![ATLON Logo](apps/web/public/brand/logo.png)

ATLON is a real-time Cricket Co-Pilot that surfaces Match Pulse, next-over probabilities, explainers, and share cards during live matches.

## Repo Layout
- `apps/`: Web and mobile clients.
- `services/`: API, realtime, and engine services.
- `packages/`: Shared libraries and utilities.
- `docs/`: Vision, PRD, architecture, and contracts.
- `infra/`: Infrastructure templates and configs.
- `scripts/`: Dev/build helpers.
- `tests/`: Test scaffolding.

## Getting Started
1. Install dependencies: `pnpm install`
2. Run all dev services: `pnpm dev`

### Ports
- Web: `http://localhost:3000`
- API: `http://localhost:4000`
- Realtime WS: `ws://localhost:4001/v1/ws`

## Docs
- Vision: `docs/00_vision/vision.md`
- PRD: `docs/01_product/prd-v1.md`
- Architecture overview: `docs/02_architecture/system-overview.md`
- API contracts: `docs/02_architecture/api-contracts.md`
- Event schema: `docs/03_data/event-schema.json`

## Mock Scenarios
- `MOCK_SCENARIO=steady pnpm dev`
- `MOCK_SCENARIO=collapse pnpm dev`
- `MOCK_SCENARIO=chase pnpm dev`
- `MOCK_SCENARIO=death pnpm dev`

## Manual Test Recipe
- Run `pnpm dev` from the repo root.
- Open the web demo and confirm it connects.
- Switch Scenario in the UI and observe expected patterns: steady (baseline mix), collapse (more wickets/dots), chase (scoring ramps up), death (more extras and bigger scores).
- Confirm Pulse and pulse history update after each switch.

## Validation
- `pnpm install`
- `pnpm dev`

Expected ports:
- Web: 3000
- API: 4000
- Realtime: 4001
