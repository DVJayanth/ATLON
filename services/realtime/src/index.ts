import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import type { RawData } from 'ws';
import {
  applyEvent,
  createInitialState,
  pulseExplain,
  BallEvent,
  MatchState,
} from '@atlon/engine';
import {
  MatchEventMessage,
  PulseUpdateMessage,
} from '@atlon/utils';
import { scenarioFromMatchId, type Scenario } from './scenario';

const port = Number(process.env.REALTIME_PORT ?? 4001);
const host = process.env.REALTIME_HOST ?? '0.0.0.0';
const wsPath = process.env.REALTIME_WS_PATH ?? '/v1/ws';
const scenarioRaw = process.env.MOCK_SCENARIO ?? 'steady';
const scenario =
  scenarioRaw === 'collapse' ||
  scenarioRaw === 'chase' ||
  scenarioRaw === 'death' ||
  scenarioRaw === 'steady'
    ? scenarioRaw
    : 'steady';

const server = http.createServer();
const wss = new WebSocketServer({ server, path: wsPath });

type Subscription = {
  matchId: string;
};

const subscriptions = new Map<WebSocket, Subscription>();
const matchStates = new Map<string, MatchState>();

wss.on('connection', (socket: WebSocket) => {
  subscriptions.set(socket, { matchId: 'demo-match/steady' });

  socket.on('message', (raw: RawData) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg?.type === 'subscribe' && typeof msg.matchId === 'string') {
        subscriptions.set(socket, { matchId: msg.matchId });
      }
    } catch {
      // ignore malformed messages
    }
  });

  socket.on('close', () => {
    subscriptions.delete(socket);
  });

  socket.on('error', () => {
    subscriptions.delete(socket);
  });
});

const emitIntervalMs = Number(process.env.REALTIME_EMIT_MS ?? 3000);
let eventCounter = 0;
let lastSkipLogAt = 0;

// eslint-disable-next-line no-console
console.log(
  `Realtime mock scenario=${scenario} ws=${wsPath} port=${port} tickMs=${emitIntervalMs}`,
);

const isBallEvent = (x: unknown): x is BallEvent => {
  if (!x || typeof x !== 'object') return false;
  const event = x as Record<string, unknown>;
  return (
    typeof event.schemaVersion === 'string' &&
    typeof event.id === 'string' &&
    typeof event.idempotencyKey === 'string' &&
    typeof event.matchId === 'string' &&
    typeof event.timestamp === 'string'
  );
};

const getRunForScenario = (count: number, mode: Scenario): number => {
  switch (mode) {
    case 'collapse':
      return count % 3 === 0 ? 0 : 1;
    case 'chase':
      return count < 6 ? 1 : count < 12 ? 2 : count < 18 ? 4 : 6;
    case 'death':
      return count % 6 === 0 ? 6 : count % 4 === 0 ? 4 : 2;
    case 'steady':
    default:
      return count % 5 === 0 ? 4 : count % 3 === 0 ? 0 : 1;
  }
};

const getWicketForScenario = (count: number, mode: Scenario) => {
  if (mode === 'collapse' && count % 4 === 0) {
    return { kind: 'bowled', playerOut: 'Batter A' };
  }
  return undefined;
};

const getExtrasForScenario = (count: number, mode: Scenario) => {
  if (mode === 'death' && count % 7 === 0) {
    return { wides: 1 };
  }
  if (mode === 'death' && count % 11 === 0) {
    return { noBalls: 1 };
  }
  return undefined;
};

setInterval(() => {
  const activeClients = Array.from(wss.clients).filter(
    (client) => client.readyState === client.OPEN,
  );
  if (activeClients.length === 0 || subscriptions.size === 0) {
    const now = Date.now();
    if (now - lastSkipLogAt > 30000) {
      lastSkipLogAt = now;
      // eslint-disable-next-line no-console
      console.log('Skipping tick: no active subscribers');
    }
    return;
  }

  eventCounter += 1;
  const ts = new Date().toISOString();

  const matchIds = new Set<string>();
  subscriptions.forEach((sub) => matchIds.add(sub.matchId));

  const eventsByMatch = new Map<string, BallEvent>();

  matchIds.forEach((matchId) => {
    const matchScenario = scenarioFromMatchId(matchId) ?? scenario;
    const runs = getRunForScenario(eventCounter, matchScenario);
    const wicketRaw = getWicketForScenario(eventCounter, matchScenario);
    const extras = getExtrasForScenario(eventCounter, matchScenario);
    const wicket = wicketRaw ?? undefined;
    const event: BallEvent = {
      schemaVersion: '1.0',
      id: `evt_${eventCounter}_${matchId}`,
      idempotencyKey: `match_${matchId}_ball_${eventCounter}`,
      matchId,
      timestamp: ts,
      innings: 1,
      over: Math.floor(eventCounter / 6) + 1,
      ball: (eventCounter % 6) + 1,
      batter: 'Batter A',
      bowler: 'Bowler B',
      runs,
      ...(extras ? { extras } : {}),
      ...(wicket ? { wicket } : {}),
    };

    if (!isBallEvent(event)) {
      // eslint-disable-next-line no-console
      console.error('Invalid BallEvent generated', event);
      return;
    }

    const current = matchStates.get(matchId) ?? createInitialState(matchId);
    const next = applyEvent(current, event);
    matchStates.set(matchId, next);

    eventsByMatch.set(matchId, event);
  });

  wss.clients.forEach((client: WebSocket) => {
    if (client.readyState !== client.OPEN) return;

    const sub = subscriptions.get(client) ?? { matchId: 'demo-match' };
    const event = eventsByMatch.get(sub.matchId);
    if (!event) return;

    const state = matchStates.get(sub.matchId) ?? createInitialState(sub.matchId);
    const explained = pulseExplain(state);

    const matchEventMessage: MatchEventMessage = {
      type: 'match_event',
      event,
    };
    client.send(JSON.stringify(matchEventMessage));

    const pulseMessage: PulseUpdateMessage = {
      type: 'pulse_update',
      matchId: sub.matchId,
      ts,
      pulse: explained.pulse,
      label: explained.label,
      reasons: explained.reasons,
    };
    client.send(JSON.stringify(pulseMessage));
  });
}, emitIntervalMs);

server.listen(port, host, () => {
  // eslint-disable-next-line no-console
  console.log(`Realtime WS listening on ${host}:${port}${wsPath}`);
});
