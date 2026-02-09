import { describe, expect, it } from 'vitest';
import { applyEvent, computePulse, createInitialState, pulseExplain } from '../index';

describe('engine', () => {
  it('applyEvent updates totals and windows', () => {
    const state = createInitialState('m1');
    const next = applyEvent(state, {
      schemaVersion: '1.0',
      id: 'evt_m1_1',
      idempotencyKey: 'match_m1_ball_1',
      matchId: 'm1',
      timestamp: new Date().toISOString(),
      innings: 1,
      over: 1,
      ball: 1,
      runs: 4,
    });

    expect(next.totalRuns).toBe(4);
    expect(next.recentRunsWindow).toEqual([4]);
    expect(next.recentWicketsWindow).toEqual([0]);
  });

  it('computePulse increases with high run rate', () => {
    let state = createInitialState('m1');
    for (let i = 0; i < 6; i += 1) {
      state = applyEvent(state, {
        schemaVersion: '1.0',
        id: `evt_m1_${i + 1}`,
        idempotencyKey: `match_m1_ball_${i + 1}`,
        matchId: 'm1',
        timestamp: new Date().toISOString(),
        over: 2,
        ball: i + 1,
        runs: 6,
      });
    }
    expect(computePulse(state)).toBeGreaterThan(50);
  });

  it('pulseExplain returns label and reasons', () => {
    let state = createInitialState('m1');
    state = applyEvent(state, {
      schemaVersion: '1.0',
      id: 'evt_m1_7',
      idempotencyKey: 'match_m1_ball_7',
      matchId: 'm1',
      timestamp: new Date().toISOString(),
      over: 17,
      ball: 1,
      runs: 1,
      wicket: { kind: 'bowled', playerOut: 'Batter A' },
    });

    const explained = pulseExplain(state);
    expect(explained.label).toBeDefined();
    expect(explained.reasons.length).toBeGreaterThan(0);
  });

  it('recent windows never exceed 12 balls', () => {
    let state = createInitialState('m1');
    for (let i = 0; i < 20; i += 1) {
      state = applyEvent(state, {
        schemaVersion: '1.0',
        id: `evt_m1_${i + 1}`,
        idempotencyKey: `match_m1_ball_${i + 1}`,
        matchId: 'm1',
        timestamp: new Date().toISOString(),
        over: Math.floor(i / 6) + 1,
        ball: (i % 6) + 1,
        runs: i % 2,
      });
    }
    expect(state.recentRunsWindow.length).toBeLessThanOrEqual(12);
    expect(state.recentWicketsWindow.length).toBeLessThanOrEqual(12);
  });

  it('applyEvent increments totals correctly', () => {
    const state = createInitialState('m1');
    const next = applyEvent(state, {
      schemaVersion: '1.0',
      id: 'evt_m1_21',
      idempotencyKey: 'match_m1_ball_21',
      matchId: 'm1',
      timestamp: new Date().toISOString(),
      over: 4,
      ball: 3,
      runs: 6,
      wicket: { kind: 'caught', playerOut: 'Batter B' },
    });
    expect(next.totalRuns).toBe(6);
    expect(next.wickets).toBe(1);
  });

  it('pulseExplain provides reasons for collapse-style inputs', () => {
    let state = createInitialState('m1');
    for (let i = 0; i < 6; i += 1) {
      state = applyEvent(state, {
        schemaVersion: '1.0',
        id: `evt_m1_c_${i + 1}`,
        idempotencyKey: `match_m1_ball_c_${i + 1}`,
        matchId: 'm1',
        timestamp: new Date().toISOString(),
        over: 10,
        ball: i + 1,
        runs: 0,
        wicket: i % 2 === 0 ? { kind: 'lbw', playerOut: 'Batter C' } : undefined,
      });
    }
    const explained = pulseExplain(state);
    expect(explained.reasons.length).toBeGreaterThan(0);
  });
});
