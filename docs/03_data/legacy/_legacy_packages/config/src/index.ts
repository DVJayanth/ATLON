export type FeatureFlags = {
  enablePulseExplainability: boolean;
  enableShareCards: boolean;
};

export const defaultFlags: FeatureFlags = {
  enablePulseExplainability: true,
  enableShareCards: true,
};
