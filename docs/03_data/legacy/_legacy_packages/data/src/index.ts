export type RawEventSource = {
  source: string;
  fetch: () => Promise<unknown>;
};

export type NormalizedEvent = {
  schemaVersion: string;
  id: string;
  idempotencyKey: string;
  matchId: string;
  timestamp: string;
};

export type EventNormalizer = (input: unknown) => NormalizedEvent;
