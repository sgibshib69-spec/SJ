import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import type {
  AvatarColor,
  ChatMessage,
  ChatRoom,
  ClientWsMessage,
  ServerWsMessage,
  TypingUser,
  UserProfile,
} from './src/types/chat.ts';
import {
  ROOM_DESC_MAX_LENGTH,
  toggleReactionOnMessage,
  validateMessageText,
  validateRoomName,
  validateUserName,
} from './src/lib/chatLogic.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'sj14-store.json');
const MAX_MESSAGES_PER_ROOM = 500;
const VALID_COLORS: AvatarColor[] = ['teal', 'slate', 'indigo', 'amber', 'rose', 'sky'];

interface StoredRoom {
  id: string;
  name: string;
  description: string;
  createdAt: number;
  createdBy: string;
}

interface StoreData {
  rooms: StoredRoom[];
  messages: Record<string, ChatMessage[]>;
}

function createInitialStore(): StoreData {
  const now = Date.now();
  const minute = 60 * 1000;
  const hour = 60 * minute;

  return {
    rooms: [
      {
        id: 'general',
        name: 'عام',
        description: 'غرفة SJ 14 الرئيسية للدردشة والتواصل العام.',
        createdAt: now - 3 * hour,
        createdBy: 'SJ 14',
      },
      {
        id: 'projects',
        name: 'المشاريع',
        description: 'مناقشة الأفكار والمشاريع وتنظيم المهام اليومية.',
        createdAt: now - 2.5 * hour,
        createdBy: 'SJ 14',
      },
      {
        id: 'design',
        name: 'التصميم',
        description: 'مراجعة الواجهات وتبادل الإلهام البصري.',
        createdAt: now - 2 * hour,
        createdBy: 'SJ 14',
      },
      {
        id: 'tech',
        name: 'التقنية',
        description: 'نقاشات برمجية سريعة وحلول تقنية.',
        createdAt: now - 1.5 * hour,
        createdBy: 'SJ 14',
      },
      {
        id: 'lounge',
        name: 'الاستراحة',
        description: 'أحاديث خفيفة وموضوعات عامة خارج نطاق العمل.',
        createdAt: now - hour,
        createdBy: 'SJ 14',
      },
    ],
    messages: {
      general: [
        {
          id: 'seed_g_1',
          roomId: 'general',
          authorId: 'sj14_system',
          authorName: 'إدارة SJ 14',
          authorColor: 'teal',
          content:
            'مرحباً بكم في تطبيق دردشة SJ 14! يمكنك إرسال الرسائل الفورية، إنشاء غرف جديدة، التفاعل مع الرسائل وتثبيت المهم منها.',
          createdAt: now - 45 * minute,
          reactions: [{ emoji: '👏', userIds: ['seed_u1', 'seed_u2'] }],
          pinned: true,
        },
        {
          id: 'seed_g_2',
          roomId: 'general',
          authorId: 'seed_u1',
          authorName: 'طارق المنصور',
          authorColor: 'indigo',
          content: 'المحادثات هنا تتحدث لحظياً وتُحفظ تلقائياً على الخادم.',
          createdAt: now - 28 * minute,
          reactions: [{ emoji: '👍', userIds: ['seed_u2'] }],
        },
        {
          id: 'seed_g_3',
          roomId: 'general',
          authorId: 'seed_u2',
          authorName: 'نورة الحربي',
          authorColor: 'rose',
          content: 'يمكنكم تعديل الاسم ولون الصورة الرمزية من أسفل القائمة الجانبية في أي وقت.',
          createdAt: now - 14 * minute,
          reactions: [{ emoji: '❤️', userIds: ['seed_u1'] }],
        },
      ],
      projects: [
        {
          id: 'seed_p_1',
          roomId: 'projects',
          authorId: 'seed_u1',
          authorName: 'طارق المنصور',
          authorColor: 'indigo',
          content: 'هذه المساحة مخصصة لتتبع الأفكار الجديدة ومشاركة التحديثات السريعة بين الأعضاء.',
          createdAt: now - 90 * minute,
          reactions: [],
          pinned: true,
        },
      ],
      design: [
        {
          id: 'seed_d_1',
          roomId: 'design',
          authorId: 'seed_u2',
          authorName: 'نورة الحربي',
          authorColor: 'rose',
          content: 'جرّب التبديل بين الوضع الفاتح والداكن من الشريط الجانبي لمقارنة التباين والوضوح.',
          createdAt: now - 70 * minute,
          reactions: [{ emoji: '🔥', userIds: ['seed_u1'] }],
        },
      ],
      tech: [
        {
          id: 'seed_t_1',
          roomId: 'tech',
          authorId: 'sj14_system',
          authorName: 'إدارة SJ 14',
          authorColor: 'teal',
          content: 'التطبيق يعمل عبر اتصال WebSocket مباشر على نفس الخادم لتقليل زمن الاستجابة.',
          createdAt: now - 55 * minute,
          reactions: [],
        },
      ],
      lounge: [
        {
          id: 'seed_l_1',
          roomId: 'lounge',
          authorId: 'seed_u2',
          authorName: 'نورة الحربي',
          authorColor: 'rose',
          content: 'مساحة هادئة للدردشة العامة والتعارف. أهلاً بالجميع!',
          createdAt: now - 40 * minute,
          reactions: [{ emoji: '😂', userIds: ['seed_u1'] }],
        },
      ],
    },
  };
}

function loadStore(): StoreData {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as StoreData;
      if (Array.isArray(parsed.rooms) && parsed.rooms.length > 0 && parsed.messages) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to read store file, initializing fresh store:', err);
  }
  const fresh = createInitialStore();
  saveStore(fresh);
  return fresh;
}

function saveStore(store: StoreData): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf-8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error('Failed to persist store file:', err);
  }
}

const store = loadStore();

function sanitizeColor(color: string | undefined): AvatarColor {
  if (color && VALID_COLORS.includes(color as AvatarColor)) {
    return color as AvatarColor;
  }
  return 'teal';
}

function toPublicRoom(room: StoredRoom): ChatRoom {
  const list = store.messages[room.id] || [];
  const last = list[list.length - 1];
  return {
    id: room.id,
    name: room.name,
    description: room.description,
    createdAt: room.createdAt,
    createdBy: room.createdBy,
    messageCount: list.length,
    lastMessage: last
      ? {
          authorName: last.authorName,
          content: last.content,
          createdAt: last.createdAt,
        }
      : undefined,
  };
}

function getAllPublicRooms(): ChatRoom[] {
  return store.rooms.map(toPublicRoom);
}

function createRoomId(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 20);
  const suffix = Math.random().toString(36).slice(2, 6);
  return slug ? `${slug}-${suffix}` : `room-${suffix}`;
}

interface ClientSession {
  ws: WebSocket;
  user: UserProfile;
  roomId: string;
}

const clients = new Map<WebSocket, ClientSession>();
// roomId -> Map<userId, { userName, expiresAt }>
const typingState = new Map<string, Map<string, { userName: string; timeout: ReturnType<typeof setTimeout> }>>();

function sendJson(ws: WebSocket, payload: ServerWsMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcast(payload: ServerWsMessage): void {
  const serialized = JSON.stringify(payload);
  for (const ws of clients.keys()) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(serialized);
    }
  }
}

function getOnlineUsers(): UserProfile[] {
  const unique = new Map<string, UserProfile>();
  for (const session of clients.values()) {
    unique.set(session.user.id, {
      ...session.user,
      isOnline: true,
      currentRoomId: session.roomId,
    });
  }
  return Array.from(unique.values());
}

function broadcastPresence(): void {
  broadcast({
    type: 'presence:update',
    onlineUsers: getOnlineUsers(),
  });
}

function broadcastTyping(roomId: string): void {
  const roomMap = typingState.get(roomId);
  const typingUsers: TypingUser[] = [];
  if (roomMap) {
    for (const [userId, entry] of roomMap.entries()) {
      typingUsers.push({
        userId,
        userName: entry.userName,
        roomId,
      });
    }
  }
  broadcast({
    type: 'typing:update',
    roomId,
    typingUsers,
  });
}

function clearUserTyping(userId: string, roomId: string): void {
  const roomMap = typingState.get(roomId);
  if (!roomMap) return;
  const entry = roomMap.get(userId);
  if (entry) {
    clearTimeout(entry.timeout);
    roomMap.delete(userId);
    broadcastTyping(roomId);
  }
}

function setUserTyping(userId: string, userName: string, roomId: string): void {
  let roomMap = typingState.get(roomId);
  if (!roomMap) {
    roomMap = new Map();
    typingState.set(roomId, roomMap);
  }
  const existing = roomMap.get(userId);
  if (existing) {
    clearTimeout(existing.timeout);
  }
  const timeout = setTimeout(() => {
    clearUserTyping(userId, roomId);
  }, 4000);
  roomMap.set(userId, { userName, timeout });
  broadcastTyping(roomId);
}

function findRoom(roomId: string): StoredRoom | undefined {
  return store.rooms.find((r) => r.id === roomId);
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      rooms: store.rooms.length,
      onlineUsers: getOnlineUsers().length,
    });
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({ rooms: getAllPublicRooms() });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    ws.on('message', (rawBuffer) => {
      let msg: ClientWsMessage;
      try {
        msg = JSON.parse(String(rawBuffer)) as ClientWsMessage;
      } catch {
        sendJson(ws, { type: 'error', code: 'INVALID_JSON', message: 'صيغة البيانات غير صالحة.' });
        return;
      }

      try {
        if (msg.type === 'user:hello') {
          const validName = validateUserName(msg.user?.name || '');
          const safeName = validName.valid ? validName.value : 'عضو';
          const safeId =
            typeof msg.user?.id === 'string' && msg.user.id.trim()
              ? msg.user.id.trim().slice(0, 64)
              : `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
          const safeStatus = String(msg.user?.status || 'متاح للدردشة').trim().slice(0, 60);
          const safeColor = sanitizeColor(msg.user?.color);
          const targetRoomId = findRoom(msg.roomId) ? msg.roomId : store.rooms[0].id;

          const session: ClientSession = {
            ws,
            user: {
              id: safeId,
              name: safeName,
              status: safeStatus,
              color: safeColor,
              isOnline: true,
            },
            roomId: targetRoomId,
          };
          clients.set(ws, session);

          sendJson(ws, {
            type: 'init',
            rooms: getAllPublicRooms(),
            activeRoomId: targetRoomId,
            messages: store.messages[targetRoomId] || [],
            onlineUsers: getOnlineUsers(),
          });
          broadcastPresence();
          return;
        }

        const session = clients.get(ws);
        if (!session) {
          sendJson(ws, { type: 'error', code: 'NOT_INITIALIZED', message: 'يرجى إعادة الاتصال.' });
          return;
        }

        if (msg.type === 'user:update') {
          const check = validateUserName(msg.user?.name || '');
          if (!check.valid) {
            sendJson(ws, { type: 'error', code: 'INVALID_NAME', message: check.error || 'الاسم غير صالح.' });
            return;
          }
          session.user = {
            ...session.user,
            name: check.value,
            status: String(msg.user?.status || '').trim().slice(0, 60) || 'متاح للدردشة',
            color: sanitizeColor(msg.user?.color),
          };
          broadcastPresence();
          return;
        }

        if (msg.type === 'room:select') {
          const room = findRoom(msg.roomId);
          if (!room) {
            sendJson(ws, { type: 'error', code: 'ROOM_NOT_FOUND', message: 'الغرفة غير موجودة.' });
            return;
          }
          clearUserTyping(session.user.id, session.roomId);
          session.roomId = room.id;
          sendJson(ws, {
            type: 'room:history',
            roomId: room.id,
            messages: store.messages[room.id] || [],
          });
          broadcastPresence();
          return;
        }

        if (msg.type === 'room:create') {
          const check = validateRoomName(
            msg.name || '',
            store.rooms.map((r) => r.name)
          );
          if (!check.valid) {
            sendJson(ws, { type: 'error', code: 'INVALID_ROOM', message: check.error || 'اسم الغرفة غير صالح.' });
            return;
          }
          const description = String(msg.description || '')
            .trim()
            .slice(0, ROOM_DESC_MAX_LENGTH);

          const newRoom: StoredRoom = {
            id: createRoomId(check.value),
            name: check.value,
            description: description || 'غرفة دردشة جديدة داخل SJ 14.',
            createdAt: Date.now(),
            createdBy: session.user.name,
          };
          store.rooms.push(newRoom);
          store.messages[newRoom.id] = [];
          saveStore(store);

          broadcast({
            type: 'room:created',
            room: toPublicRoom(newRoom),
          });
          return;
        }

        if (msg.type === 'message:send') {
          const room = findRoom(msg.roomId);
          if (!room) {
            sendJson(ws, { type: 'error', code: 'ROOM_NOT_FOUND', message: 'الغرفة غير موجودة.' });
            return;
          }
          const check = validateMessageText(msg.content || '');
          if (!check.valid) {
            sendJson(ws, { type: 'error', code: 'INVALID_MESSAGE', message: check.error || 'الرسالة غير صالحة.' });
            return;
          }

          if (!store.messages[room.id]) {
            store.messages[room.id] = [];
          }
          const roomMsgs = store.messages[room.id];

          // Idempotency guard against duplicate tempId retries
          if (msg.tempId) {
            const existing = roomMsgs.find((m) => m.tempId === msg.tempId);
            if (existing) {
              sendJson(ws, {
                type: 'message:created',
                message: existing,
                room: toPublicRoom(room),
              });
              return;
            }
          }

          let replyTo = undefined;
          if (msg.replyToId) {
            const target = roomMsgs.find((m) => m.id === msg.replyToId);
            if (target) {
              replyTo = {
                id: target.id,
                authorName: target.authorName,
                content: target.content.slice(0, 120),
              };
            }
          }

          const newMessage: ChatMessage = {
            id: `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
            tempId: msg.tempId,
            roomId: room.id,
            authorId: session.user.id,
            authorName: session.user.name,
            authorColor: session.user.color,
            content: check.value,
            createdAt: Date.now(),
            replyTo,
            reactions: [],
          };

          roomMsgs.push(newMessage);
          if (roomMsgs.length > MAX_MESSAGES_PER_ROOM) {
            store.messages[room.id] = roomMsgs.slice(roomMsgs.length - MAX_MESSAGES_PER_ROOM);
          }
          saveStore(store);
          clearUserTyping(session.user.id, room.id);

          broadcast({
            type: 'message:created',
            message: newMessage,
            room: toPublicRoom(room),
          });
          return;
        }

        if (msg.type === 'message:edit') {
          const room = findRoom(msg.roomId);
          const roomMsgs = store.messages[msg.roomId];
          if (!room || !roomMsgs) return;

          const target = roomMsgs.find((m) => m.id === msg.messageId);
          if (!target) return;
          if (target.authorId !== session.user.id) {
            sendJson(ws, { type: 'error', code: 'FORBIDDEN', message: 'يمكنك تعديل رسائلك فقط.' });
            return;
          }

          const check = validateMessageText(msg.content || '');
          if (!check.valid) {
            sendJson(ws, { type: 'error', code: 'INVALID_MESSAGE', message: check.error || 'الرسالة غير صالحة.' });
            return;
          }

          target.content = check.value;
          target.editedAt = Date.now();
          saveStore(store);

          broadcast({
            type: 'message:updated',
            message: target,
            room: toPublicRoom(room),
          });
          return;
        }

        if (msg.type === 'message:delete') {
          const room = findRoom(msg.roomId);
          const roomMsgs = store.messages[msg.roomId];
          if (!room || !roomMsgs) return;

          const idx = roomMsgs.findIndex((m) => m.id === msg.messageId);
          if (idx === -1) return;
          if (roomMsgs[idx].authorId !== session.user.id) {
            sendJson(ws, { type: 'error', code: 'FORBIDDEN', message: 'يمكنك حذف رسائلك فقط.' });
            return;
          }

          roomMsgs.splice(idx, 1);
          saveStore(store);

          broadcast({
            type: 'message:deleted',
            messageId: msg.messageId,
            roomId: room.id,
            room: toPublicRoom(room),
          });
          return;
        }

        if (msg.type === 'message:react') {
          const room = findRoom(msg.roomId);
          const roomMsgs = store.messages[msg.roomId];
          if (!room || !roomMsgs) return;

          const idx = roomMsgs.findIndex((m) => m.id === msg.messageId);
          if (idx === -1) return;

          const emoji = String(msg.emoji || '').trim().slice(0, 8);
          if (!emoji) return;

          const updated = toggleReactionOnMessage(roomMsgs[idx], emoji, session.user.id);
          roomMsgs[idx] = updated;
          saveStore(store);

          broadcast({
            type: 'message:updated',
            message: updated,
          });
          return;
        }

        if (msg.type === 'message:pin') {
          const room = findRoom(msg.roomId);
          const roomMsgs = store.messages[msg.roomId];
          if (!room || !roomMsgs) return;

          const target = roomMsgs.find((m) => m.id === msg.messageId);
          if (!target) return;

          target.pinned = !target.pinned;
          saveStore(store);

          broadcast({
            type: 'message:updated',
            message: target,
          });
          return;
        }

        if (msg.type === 'typing:start') {
          if (findRoom(msg.roomId)) {
            setUserTyping(session.user.id, session.user.name, msg.roomId);
          }
          return;
        }

        if (msg.type === 'typing:stop') {
          clearUserTyping(session.user.id, msg.roomId);
          return;
        }
      } catch (err) {
        console.error('Error handling WS message:', err);
        sendJson(ws, { type: 'error', code: 'SERVER_ERROR', message: 'حدث خطأ غير متوقع في الخادم.' });
      }
    });

    ws.on('close', () => {
      const session = clients.get(ws);
      if (session) {
        clearUserTyping(session.user.id, session.roomId);
        clients.delete(ws);
        broadcastPresence();
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`SJ 14 chat server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal error starting server:', err);
  process.exit(1);
});
