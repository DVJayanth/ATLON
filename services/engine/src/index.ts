export type MatchState = {
  matchId: string;
  innings: number;
  over: number;
  ball: number;
  totalRuns: number;
  wickets: number;
  recentRunsWindow: number[];
  recentWicketsWindow: number[];
  lastEventTs: string | null;
};

export type MatchEvent = {
  schemaVersion: string;
  id: string;
  idempotencyKey: string;
  matchId: string;
  timestamp: string;
  innings?: number;
  over?: number;
  ball?: number;
  runs?: number;
  batter?: string;
  bowler?: string;
  extras?: {
    byes?: number;
    legByes?: number;
    wides?: number;
    noBalls?: number;
  };
  wicket?: {
    kind?: string;
    playerOut?: string;
  };
};

export type BallEvent = MatchEvent;

export type PulseLabel = '🔥 Tense' | '⚡ Turning Point' | '😴 Dull' | '📈 One-sided';

export type PulseExplain = {
  pulse: number;
  label: PulseLabel;
  reasons: string[];
};

const PULSE = {
  phase: {
    powerplayEnd: 6,
    middleEnd: 15,
    powerplayMultiplier: 1.1,
    middleMultiplier: 1.0,
    deathMultiplier: 1.2,
  },
  runRate: {
    reference: 12,
    scoreMax: 60,
  },
  wicket: {
    scorePerWicket: 12,
    scoreMax: 36,
  },
  last6: {
    boundaryRunsThreshold: 4,
    dotRuns: 0,
    boundaryBoostPer: 3,
    boundaryBoostMax: 9,
    wicketBoostPer: 4,
    wicketBoostMax: 8,
    dotBoostLow: 3,
    dotBoostHigh: 6,
    dotThresholdLow: 3,
    dotThresholdHigh: 4,
    burstRunsLow: 9,
    burstRunsHigh: 12,
    burstBoostLow: 2,
    burstBoostHigh: 4,
  },
  label: {
    tense: 75,
    turning: 55,
    dull: 30,
  },
};

export const createInitialState = (matchId: string): MatchState => ({
  matchId,
  innings: 1,
  over: 0,
  ball: 0,
  totalRuns: 0,
  wickets: 0,
  recentRunsWindow: [],
  recentWicketsWindow: [],
  lastEventTs: null,
});

const clamp = (value: number, min = 0, max = 100) => Math.max(min, Math.min(max, value));

const getPhaseMultiplier = (over: number): number => {
  if (over <= PULSE.phase.powerplayEnd) return PULSE.phase.powerplayMultiplier; // powerplay
  if (over <= PULSE.phase.middleEnd) return PULSE.phase.middleMultiplier; // middle overs
  return PULSE.phase.deathMultiplier; // death overs
};

export const applyEvent = (state: MatchState, event: MatchEvent): MatchState => {
  const runs = event.runs ?? 0;
  const wicket = event.wicket ? 1 : 0;

  const nextRunsWindow = [...state.recentRunsWindow, runs].slice(-12);
  const nextWicketsWindow = [...state.recentWicketsWindow, wicket].slice(-12);

  return {
    ...state,
    innings: event.innings ?? state.innings,
    over: event.over ?? state.over,
    ball: event.ball ?? state.ball,
    totalRuns: state.totalRuns + runs,
    wickets: state.wickets + wicket,
    recentRunsWindow: nextRunsWindow,
    recentWicketsWindow: nextWicketsWindow,
    lastEventTs: event.timestamp,
  };
};

export const computePulse = (state: MatchState): number => {
  const balls12 = state.recentRunsWindow.length || 1;
  const recentRuns12 = state.recentRunsWindow.reduce((sum, r) => sum + r, 0);
  const runRate12 = (recentRuns12 / balls12) * 6;
  const wicketCount12 = state.recentWicketsWindow.reduce((sum, w) => sum + w, 0);

  const runRateScore = clamp(
    (runRate12 / PULSE.runRate.reference) * PULSE.runRate.scoreMax,
    0,
    PULSE.runRate.scoreMax,
  ); // 12 rpo ~ 60
  const wicketScore = clamp(
    wicketCount12 * PULSE.wicket.scorePerWicket,
    0,
    PULSE.wicket.scoreMax,
  ); // up to 3 wickets -> 36
  const phaseMultiplier = getPhaseMultiplier(state.over || 1);

  // last-6-ball heuristics
  const last6Runs = state.recentRunsWindow.slice(-6);
  const last6Wkts = state.recentWicketsWindow.slice(-6);

  const boundaryCount6 = last6Runs.filter((r) => r >= PULSE.last6.boundaryRunsThreshold).length;
  const dotCount6 = last6Runs.filter((r) => r === PULSE.last6.dotRuns).length;
  const wickets6 = last6Wkts.reduce((s, w) => s + w, 0);
  const runs6 = last6Runs.reduce((s, r) => s + r, 0);

  // conservative nudges
  const boundaryBoost = clamp(
    boundaryCount6 * PULSE.last6.boundaryBoostPer,
    0,
    PULSE.last6.boundaryBoostMax,
  ); // up to +9
  const wicketBoostNow = clamp(
    wickets6 * PULSE.last6.wicketBoostPer,
    0,
    PULSE.last6.wicketBoostMax,
  ); // up to +8
  const squeezeBoost =
    dotCount6 >= PULSE.last6.dotThresholdHigh
      ? PULSE.last6.dotBoostHigh
      : dotCount6 >= PULSE.last6.dotThresholdLow
        ? PULSE.last6.dotBoostLow
        : 0; // +3/+6
  const burstBoost =
    runs6 >= PULSE.last6.burstRunsHigh
      ? PULSE.last6.burstBoostHigh
      : runs6 >= PULSE.last6.burstRunsLow
        ? PULSE.last6.burstBoostLow
        : 0; // +2/+4

  const base = (runRateScore + wicketScore) * phaseMultiplier;
  const adjusted = base + boundaryBoost + wicketBoostNow + squeezeBoost + burstBoost;

  return clamp(Math.round(adjusted));
};

export const pulseExplain = (state: MatchState): PulseExplain => {
  const pulse = computePulse(state);

  const balls12 = state.recentRunsWindow.length || 1;
  const recentRuns12 = state.recentRunsWindow.reduce((sum, r) => sum + r, 0);
  const runRate12 = (recentRuns12 / balls12) * 6;
  const wicketCount12 = state.recentWicketsWindow.reduce((sum, w) => sum + w, 0);

  const reasons: string[] = [];

  // last-6-ball heuristics
  const last6Runs = state.recentRunsWindow.slice(-6);
  const last6Wkts = state.recentWicketsWindow.slice(-6);

  const boundaryCount6 = last6Runs.filter((r) => r >= 4).length;
  const dotCount6 = last6Runs.filter((r) => r === 0).length;
  const wickets6 = last6Wkts.reduce((s, w) => s + w, 0);
  const runs6 = last6Runs.reduce((s, r) => s + r, 0);

  // reasons (keep readable)
  if (runRate12 >= 9) reasons.push('High recent run rate');
  if (runRate12 <= 5) reasons.push('Low scoring stretch');

  if (wicketCount12 >= 2) reasons.push('Multiple wickets in last 12 balls');
  if (wickets6 >= 2) reasons.push(`Wicket spike (${wickets6} in last 6 balls)`);

  if (boundaryCount6 >= 2) reasons.push(`Boundary burst (${boundaryCount6} in last 6 balls)`);
  if (dotCount6 >= 3) reasons.push(`Dot-ball squeeze (${dotCount6} dots in last 6 balls)`);

  if (state.over > PULSE.phase.middleEnd) reasons.push('Death overs increase volatility');
  if (state.over <= PULSE.phase.powerplayEnd) reasons.push('Powerplay scoring pressure');

  // pulse-based label first
  let label: PulseLabel = '😴 Dull';
  if (pulse >= PULSE.label.tense) label = '🔥 Tense';
  else if (pulse >= PULSE.label.turning) label = '⚡ Turning Point';
  else if (pulse <= PULSE.label.dull) label = '😴 Dull';
  else label = '📈 One-sided';

  // mild bias AFTER computing label
  if (label !== '🔥 Tense' && (wickets6 >= 2 || boundaryCount6 >= 2 || runs6 >= 12)) {
    label = '⚡ Turning Point';
  }

  if (reasons.length === 0) reasons.push('Steady phase with limited swings');

  return { pulse, label, reasons };
};
