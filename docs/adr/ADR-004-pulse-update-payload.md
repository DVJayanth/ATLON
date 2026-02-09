# ADR-004: Pulse Update Payload Shape

## Status
Accepted — 2026-02-09

## Context
We need a deterministic, explainable pulse signal from the engine to clients, including a human-readable label and reason codes.

## Decision
Include `label` and `reasons` fields in the `pulse_update` WebSocket message alongside `pulse`, `matchId`, and `ts`.

## Consequences
- Clients can render pulse explanations without duplicating logic.
- Contract changes must be versioned or documented in ADRs.
