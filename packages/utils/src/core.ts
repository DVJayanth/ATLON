export type MatchState = {
  matchId: string;
  pulse: number;
};

export type MatchEvent = {
  matchId: string;
  timestamp: string;
  runs?: number;
};

export const updateState = (state: MatchState, event: MatchEvent): MatchState => {
  // TODO: implement real state transitions based on event schema
  return {
    ...state,
    pulse: state.pulse + (event.runs ?? 0),
  };
};

export const computePulse = (state: MatchState): number => {
  // TODO: implement pulse calculation
  return state.pulse;
};
