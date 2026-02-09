import { describe, expect, it } from 'vitest';
import { scenarioFromMatchId } from '../scenario';

describe('scenarioFromMatchId', () => {
  it('parses slash suffix scenarios', () => {
    expect(scenarioFromMatchId('demo-match/steady')).toBe('steady');
    expect(scenarioFromMatchId('demo-match/collapse')).toBe('collapse');
    expect(scenarioFromMatchId('demo-match/chase')).toBe('chase');
    expect(scenarioFromMatchId('demo-match/death')).toBe('death');
  });

  it('returns undefined for unknown or missing suffix', () => {
    expect(scenarioFromMatchId('demo-match/unknown')).toBeUndefined();
    expect(scenarioFromMatchId('demo-match')).toBeUndefined();
  });

  it('parses dash suffix when provided', () => {
    expect(scenarioFromMatchId('demo-match-death')).toBe('death');
  });
});
