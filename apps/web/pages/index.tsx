import { useEffect, useMemo, useState } from 'react';
import type { BallEvent } from '@atlon/engine';
import type { MatchEventMessage, PulseUpdateMessage } from '@atlon/utils';

const scenarios = ['steady', 'collapse', 'chase', 'death'] as const;
type Scenario = (typeof scenarios)[number];

export default function Home() {
  const [selectedScenario, setSelectedScenario] = useState<Scenario>('steady');
  const [lastEvent, setLastEvent] = useState<BallEvent | null>(null);
  const [pulseInfo, setPulseInfo] = useState<{
    pulse: number;
    label: string;
    reasons: string[];
  } | null>(null);
  const [pulseHistory, setPulseHistory] = useState<number[]>([]);
  const sparkline = (values: number[]) => {
    if (!values.length) return '';
    const bars = ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'];
    const max = 100;
    return values
      .map((v) => {
        const idx = Math.min(bars.length - 1, Math.floor((v / max) * bars.length));
        return bars[idx];
      })
      .join('');
  };

  const wsUrl = useMemo(() => {
    return process.env.NEXT_PUBLIC_REALTIME_WS_URL ?? 'ws://localhost:4001/v1/ws';
  }, []);

  useEffect(() => {
    const matchId = `demo-match/${selectedScenario}`;
    const ws = new WebSocket(wsUrl);

    ws.addEventListener('open', () => {
      ws.send(JSON.stringify({ type: 'subscribe', matchId }));
    });

    ws.addEventListener('message', (event) => {
      try {
        const message = JSON.parse(event.data as string);
        if (message?.type === 'match_event' && message.event) {
          setLastEvent((message as MatchEventMessage).event);
        }
        if (message?.type === 'pulse_update') {
          const payload = message as PulseUpdateMessage;
          setPulseInfo({
            pulse: payload.pulse ?? 0,
            label: payload.label ?? 'Unknown',
            reasons: payload.reasons ?? [],
          });
          setPulseHistory((prev) => [...prev, payload.pulse ?? 0].slice(-30));
        }
      } catch {
        // ignore malformed messages
      }
    });

    return () => ws.close();
  }, [wsUrl, selectedScenario]);

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: 32 }}>
      <h1>ATLON Live Cricket Co-Pilot</h1>
      <p>Realtime connection: {wsUrl}</p>
      <div style={{ marginTop: 12 }}>
        <label htmlFor="scenario" style={{ marginRight: 8 }}>
          Scenario:
        </label>
        <select
          id="scenario"
          value={selectedScenario}
          onChange={(event) => {
            const next = event.target.value as Scenario;
            setSelectedScenario(next);
            setLastEvent(null);
            setPulseInfo(null);
            setPulseHistory([]);
          }}
        >
          {scenarios.map((scenario) => (
            <option key={scenario} value={scenario}>
              {scenario}
            </option>
          ))}
        </select>
      </div>
      <section style={{ marginTop: 24 }}>
        <h2>Match Pulse</h2>
        <p style={{ fontSize: 28, fontWeight: 600 }}>{pulseInfo?.pulse ?? 0}</p>
        <p style={{ fontSize: 18, marginTop: 4 }}>{pulseInfo?.label ?? 'Waiting...'}</p>
        <ul style={{ marginTop: 8 }}>
          {(pulseInfo?.reasons ?? []).map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
        <p style={{ marginTop: 8, fontSize: 12, color: '#555' }}>
          Pulse history (last 30):{' '}
          {pulseHistory.length ? sparkline(pulseHistory) : '—'}
        </p>
        <p style={{ marginTop: 4, fontSize: 12, color: '#777' }}>
          {pulseHistory.length ? pulseHistory.join(', ') : ''}
        </p>
      </section>
      <section style={{ marginTop: 24 }}>
        <h2>Last Event</h2>
        <pre
          style={{
            background: '#f5f5f5',
            padding: 16,
            borderRadius: 8,
            overflowX: 'auto',
          }}
        >
          {lastEvent ? JSON.stringify(lastEvent, null, 2) : 'Waiting for events...'}
        </pre>
      </section>
    </main>
  );
}
