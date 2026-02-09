import type { BallEvent } from '@atlon/engine';

export type SubscribeMessage = {
  type: 'subscribe';
  matchId: string;
};

export type MatchEventMessage = {
  type: 'match_event';
  event: BallEvent;
};

export type PulseUpdateMessage = {
  type: 'pulse_update';
  matchId: string;
  ts: string;
  pulse: number;
  label: string;
  reasons: string[];
};

export type WsServerMessage = MatchEventMessage | PulseUpdateMessage;
export type WsClientMessage = SubscribeMessage;
