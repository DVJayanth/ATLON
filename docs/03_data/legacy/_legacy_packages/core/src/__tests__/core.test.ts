import { describe, expect, it } from 'vitest';
import { computePulse, updateState } from '../index';

describe('core placeholders', () => {
  it('updates pulse based on event runs', () => {
    const next = updateState(
      { matchId: 'm1', pulse: 0 },
      { matchId: 'm1', timestamp: new Date().toISOString(), runs: 4 },
    );
    expect(computePulse(next)).toBe(4);
  });
});
