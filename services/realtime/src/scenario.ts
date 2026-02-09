const allowedScenarios = new Set(['steady', 'collapse', 'chase', 'death'] as const);
export type Scenario = 'steady' | 'collapse' | 'chase' | 'death';

export const scenarioFromMatchId = (matchId: string): Scenario | undefined => {
  const suffix = matchId.includes('/') ? matchId.split('/').pop() : matchId.split('-').pop();
  if (suffix && allowedScenarios.has(suffix as Scenario)) return suffix as Scenario;
  return undefined;
};
