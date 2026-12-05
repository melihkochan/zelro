import { useCallback, useEffect, useRef, useState } from 'react';
import { ENV } from './env';

export type RoomRealtimeStatus = 'live' | 'syncing' | 'local';

function buildGroupRoomWsUrl(groupId: string): string | null {
  const base = ENV.API_URL;
  if (!base || base.includes('localhost')) {
    return null;
  }
  const wsBase = base.replace(/^https:\/\//i, 'wss://').replace(/^http:\/\//i, 'ws://');
  return `${wsBase.replace(/\/$/, '')}/v1/realtime/groups/${encodeURIComponent(groupId)}/ws`;
}

/**
 * Connects silently to Cloudflare Durable Object GroupRoomDO over WebSocket when available.
 * Degrades cleanly to 'local' reactive Zustand mode without throwing or polluting console errors.
 */
export function useGroupRealtimeRoom(groupId: string | undefined) {
  const [status, setStatus] = useState<RoomRealtimeStatus>('local');
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!groupId || typeof WebSocket === 'undefined') {
      setStatus('local');
      return;
    }

    const wsUrl = buildGroupRoomWsUrl(groupId);
    if (!wsUrl) {
      setStatus('local');
      return;
    }

    let closed = false;
    try {
      setStatus('syncing');
      const socket = new WebSocket(wsUrl);
      wsRef.current = socket;

      socket.onopen = () => {
        if (closed) return;
        setStatus('live');
      };

      socket.onmessage = (event) => {
        if (closed) return;
        try {
          const parsed = JSON.parse(String(event.data)) as {
            type?: string;
            onlineCount?: number;
          };
          if (typeof parsed.onlineCount === 'number' && parsed.onlineCount >= 1) {
            setOnlineCount(parsed.onlineCount);
          }
        } catch {
          // Ignore malformed WS packets
        }
      };

      socket.onerror = () => {
        if (!closed) setStatus('local');
      };

      socket.onclose = () => {
        if (!closed) setStatus('local');
      };

      return () => {
        closed = true;
        try {
          socket.close();
        } catch {
          // Ignore cleanup close error
        }
        wsRef.current = null;
      };
    } catch {
      setStatus('local');
    }
  }, [groupId]);

  const broadcastEvent = useCallback((payload: Record<string, unknown>) => {
    const socket = wsRef.current;
    if (socket && socket.readyState === WebSocket.OPEN) {
      try {
        socket.send(JSON.stringify(payload));
      } catch {
        // Ignore transient send failures
      }
    }
  }, []);

  return {
    status,
    onlineCount,
    broadcastEvent,
  };
}
