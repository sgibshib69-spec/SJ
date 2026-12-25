import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ChatMessage,
  ChatRoom,
  ClientWsMessage,
  ServerWsMessage,
  TypingUser,
  UserProfile,
} from '../types/chat';
import {
  saveUserProfile,
  upsertMessageIdempotent,
} from '../lib/chatLogic';

export type ConnectionState = 'connecting' | 'connected' | 'reconnecting';

export function useChatSocket(initialUser: UserProfile) {
  const [user, setUser] = useState<UserProfile>(initialUser);
  const [connectionState, setConnectionState] = useState<ConnectionState>('connecting');
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string>('general');
  const [messagesByRoom, setMessagesByRoom] = useState<Record<string, ChatMessage[]>>({});
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});
  const [onlineUsers, setOnlineUsers] = useState<UserProfile[]>([]);
  const [typingByRoom, setTypingByRoom] = useState<Record<string, TypingUser[]>>({});
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [hasLoaded, setHasLoaded] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const userRef = useRef<UserProfile>(initialUser);
  const activeRoomIdRef = useRef<string>('general');
  const pendingQueueRef = useRef<ClientWsMessage[]>([]);
  const reconnectAttemptRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unmountedRef = useRef(false);

  userRef.current = user;
  activeRoomIdRef.current = activeRoomId;

  const sendRaw = useCallback((payload: ClientWsMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    } else if (payload.type !== 'typing:start' && payload.type !== 'typing:stop') {
      pendingQueueRef.current.push(payload);
    }
  }, []);

  const connect = useCallback(() => {
    if (unmountedRef.current) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    setConnectionState(reconnectAttemptRef.current > 0 ? 'reconnecting' : 'connecting');

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      reconnectAttemptRef.current = 0;
      setConnectionState('connected');
      setErrorBanner(null);

      const u = userRef.current;
      ws.send(
        JSON.stringify({
          type: 'user:hello',
          user: {
            id: u.id,
            name: u.name,
            status: u.status,
            color: u.color,
          },
          roomId: activeRoomIdRef.current,
        } satisfies ClientWsMessage)
      );

      // Flush buffered actions queued during reconnect
      while (pendingQueueRef.current.length > 0) {
        const queued = pendingQueueRef.current.shift();
        if (queued) {
          ws.send(JSON.stringify(queued));
        }
      }
    };

    ws.onmessage = (event) => {
      let msg: ServerWsMessage;
      try {
        msg = JSON.parse(String(event.data)) as ServerWsMessage;
      } catch {
        return;
      }

      if (msg.type === 'init') {
        setRooms(msg.rooms);
        setActiveRoomId(msg.activeRoomId);
        activeRoomIdRef.current = msg.activeRoomId;
        setMessagesByRoom((prev) => ({
          ...prev,
          [msg.activeRoomId]: msg.messages,
        }));
        setOnlineUsers(msg.onlineUsers);
        setHasLoaded(true);
        return;
      }

      if (msg.type === 'room:history') {
        setMessagesByRoom((prev) => ({
          ...prev,
          [msg.roomId]: msg.messages,
        }));
        return;
      }

      if (msg.type === 'room:created') {
        setRooms((prev) => {
          if (prev.some((r) => r.id === msg.room.id)) return prev;
          return [...prev, msg.room];
        });
        return;
      }

      if (msg.type === 'room:updated') {
        setRooms((prev) => prev.map((r) => (r.id === msg.room.id ? msg.room : r)));
        return;
      }

      if (msg.type === 'presence:update') {
        setOnlineUsers(msg.onlineUsers);
        return;
      }

      if (msg.type === 'message:created') {
        const incoming = msg.message;
        setMessagesByRoom((prev) => ({
          ...prev,
          [incoming.roomId]: upsertMessageIdempotent(prev[incoming.roomId] || [], incoming),
        }));
        if (msg.room) {
          setRooms((prev) => prev.map((r) => (r.id === msg.room!.id ? msg.room! : r)));
        }
        if (
          incoming.roomId !== activeRoomIdRef.current &&
          incoming.authorId !== userRef.current.id
        ) {
          setUnreadCounts((prev) => ({
            ...prev,
            [incoming.roomId]: (prev[incoming.roomId] || 0) + 1,
          }));
        }
        return;
      }

      if (msg.type === 'message:updated') {
        const updated = msg.message;
        setMessagesByRoom((prev) => ({
          ...prev,
          [updated.roomId]: (prev[updated.roomId] || []).map((m) =>
            m.id === updated.id ? updated : m
          ),
        }));
        if (msg.room) {
          setRooms((prev) => prev.map((r) => (r.id === msg.room!.id ? msg.room! : r)));
        }
        return;
      }

      if (msg.type === 'message:deleted') {
        setMessagesByRoom((prev) => ({
          ...prev,
          [msg.roomId]: (prev[msg.roomId] || []).filter((m) => m.id !== msg.messageId),
        }));
        if (msg.room) {
          setRooms((prev) => prev.map((r) => (r.id === msg.room!.id ? msg.room! : r)));
        }
        return;
      }

      if (msg.type === 'typing:update') {
        setTypingByRoom((prev) => ({
          ...prev,
          [msg.roomId]: msg.typingUsers.filter((t) => t.userId !== userRef.current.id),
        }));
        return;
      }

      if (msg.type === 'error') {
        setErrorBanner(msg.message);
      }
    };

    ws.onclose = () => {
      if (unmountedRef.current) return;
      setConnectionState('reconnecting');
      const delay = Math.min(1000 * 2 ** reconnectAttemptRef.current, 10000);
      reconnectAttemptRef.current += 1;
      reconnectTimerRef.current = setTimeout(connect, delay);
    };

    ws.onerror = () => {
      ws.close();
    };
  }, []);

  useEffect(() => {
    unmountedRef.current = false;
    connect();
    return () => {
      unmountedRef.current = true;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
      wsRef.current?.close();
    };
  }, [connect]);

  const selectRoom = useCallback(
    (roomId: string) => {
      setActiveRoomId(roomId);
      activeRoomIdRef.current = roomId;
      setUnreadCounts((prev) => ({ ...prev, [roomId]: 0 }));
      sendRaw({ type: 'room:select', roomId });
    },
    [sendRaw]
  );

  const createRoom = useCallback(
    (name: string, description: string) => {
      sendRaw({ type: 'room:create', name, description });
    },
    [sendRaw]
  );

  const sendMessage = useCallback(
    (roomId: string, content: string, replyTo?: { id: string; authorName: string; content: string }) => {
      const tempId = `tmp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      const u = userRef.current;

      // Optimistic local append for instant feel
      const optimistic: ChatMessage = {
        id: tempId,
        tempId,
        roomId,
        authorId: u.id,
        authorName: u.name,
        authorColor: u.color,
        content,
        createdAt: Date.now(),
        replyTo,
        reactions: [],
        pending: true,
      };
      setMessagesByRoom((prev) => ({
        ...prev,
        [roomId]: upsertMessageIdempotent(prev[roomId] || [], optimistic),
      }));

      sendRaw({
        type: 'message:send',
        tempId,
        roomId,
        content,
        replyToId: replyTo?.id,
      });
    },
    [sendRaw]
  );

  const editMessage = useCallback(
    (roomId: string, messageId: string, content: string) => {
      sendRaw({ type: 'message:edit', roomId, messageId, content });
    },
    [sendRaw]
  );

  const deleteMessage = useCallback(
    (roomId: string, messageId: string) => {
      sendRaw({ type: 'message:delete', roomId, messageId });
    },
    [sendRaw]
  );

  const toggleReaction = useCallback(
    (roomId: string, messageId: string, emoji: string) => {
      sendRaw({ type: 'message:react', roomId, messageId, emoji });
    },
    [sendRaw]
  );

  const togglePin = useCallback(
    (roomId: string, messageId: string) => {
      sendRaw({ type: 'message:pin', roomId, messageId });
    },
    [sendRaw]
  );

  const notifyTyping = useCallback(
    (roomId: string, isTyping: boolean) => {
      sendRaw({ type: isTyping ? 'typing:start' : 'typing:stop', roomId });
    },
    [sendRaw]
  );

  const updateProfile = useCallback(
    (next: UserProfile) => {
      setUser(next);
      saveUserProfile(next);
      sendRaw({
        type: 'user:update',
        user: {
          id: next.id,
          name: next.name,
          status: next.status,
          color: next.color,
        },
      });
    },
    [sendRaw]
  );

  return {
    user,
    connectionState,
    rooms,
    activeRoomId,
    messages: messagesByRoom[activeRoomId] || [],
    unreadCounts,
    onlineUsers,
    typingUsers: typingByRoom[activeRoomId] || [],
    errorBanner,
    hasLoaded,
    clearError: () => setErrorBanner(null),
    selectRoom,
    createRoom,
    sendMessage,
    editMessage,
    deleteMessage,
    toggleReaction,
    togglePin,
    notifyTyping,
    updateProfile,
  };
}
