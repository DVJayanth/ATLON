# ADR-001: Monorepo Tooling (pnpm + turborepo)

## Status
Accepted — 2026-02-09

## Context
We need a fast, cacheable monorepo build system with workspace package management.

## Decision
Use `pnpm` for workspaces and `turborepo` for task orchestration and caching.

## Consequences
- Faster installs and shared dependency store.
- Consistent task execution across apps, services, and packages.
- Requires onboarding contributors to pnpm and turbo.
