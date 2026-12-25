import type { AvatarColor, ChatMessage, ChatRoom, UserProfile } from '../types/chat';

export const MESSAGE_MAX_LENGTH = 2000;
export const ROOM_NAME_MIN_LENGTH = 2;
export const ROOM_NAME_MAX_LENGTH = 32;
export const ROOM_DESC_MAX_LENGTH = 120;
export const USER_NAME_MIN_LENGTH = 2;
export const USER_NAME_MAX_LENGTH = 24;

export const QUICK_REACTIONS = ['👍', '❤️', '😂', '👏', '🎉', '🔥'] as const;

export const AVATAR_COLOR_OPTIONS: {
  id: AvatarColor;
  label: string;
  bgClass: string;
  textClass: string;
}[] = [
  { id: 'teal', label: 'زمردي', bgClass: 'bg-teal-700', textClass: 'text-white' },
  { id: 'slate', label: 'رمادي', bgClass: 'bg-slate-700', textClass: 'text-white' },
  { id: 'indigo', label: 'نيلي', bgClass: 'bg-indigo-700', textClass: 'text-white' },
  { id: 'sky', label: 'سماوي', bgClass: 'bg-sky-700', textClass: 'text-white' },
  { id: 'amber', label: 'كهرماني', bgClass: 'bg-amber-700', textClass: 'text-white' },
  { id: 'rose', label: 'وردي', bgClass: 'bg-rose-700', textClass: 'text-white' },
];

export function getAvatarColorClasses(color: AvatarColor): string {
  const match = AVATAR_COLOR_OPTIONS.find((c) => c.id === color);
  return match ? `${match.bgClass} ${match.textClass}` : 'bg-teal-700 text-white';
}

function stripArabicArticle(word: string): string {
  if (word.startsWith('ال') && word.length > 3) {
    return word.slice(2);
  }
  return word;
}

const ARABIC_CHAR_RE = /[\u0600-\u06FF]/;
const DIGIT_RE = /^[0-9٠-٩]/;

export function getInitials(name: string): string {
  const clean = name.trim();
  if (!clean) return '؟';
  const parts = clean.split(/\s+/).filter(Boolean);
  const first = parts[0];

  if (parts.length >= 2) {
    const secondRaw = parts[1];
    const second = ARABIC_CHAR_RE.test(secondRaw)
      ? stripArabicArticle(secondRaw)
      : secondRaw;

    const firstIsArabic = ARABIC_CHAR_RE.test(first[0]);
    const secondIsArabic = ARABIC_CHAR_RE.test(second[0]);

    // Avoid jarring mixed script (Arabic + Latin) or letter + digit pairs
    if (
      DIGIT_RE.test(second[0]) ||
      firstIsArabic !== secondIsArabic
    ) {
      return first[0].toUpperCase();
    }

    if (firstIsArabic && secondIsArabic) {
      return `${first[0]} ${second[0]}`;
    }

    return `${first[0]}${second[0]}`.toUpperCase();
  }

  return first[0].toUpperCase();
}

export function formatArabicMessageCount(count: number): string {
  if (count === 0) return 'لا توجد رسائل';
  if (count === 1) return 'رسالة واحدة';
  if (count === 2) return 'رسالتان';
  if (count <= 10) return `${count} رسائل`;
  return `${count} رسالة`;
}

export interface ValidationResult {
  valid: boolean;
  value: string;
  error?: string;
}

export function validateMessageText(raw: string): ValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, value: '', error: 'لا يمكن إرسال رسالة فارغة.' };
  }
  if (trimmed.length > MESSAGE_MAX_LENGTH) {
    return {
      valid: false,
      value: trimmed,
      error: `الرسالة أطول من الحد المسموح (${MESSAGE_MAX_LENGTH} حرف).`,
    };
  }
  return { valid: true, value: trimmed };
}

export function validateRoomName(raw: string, existingNames: string[]): ValidationResult {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (cleaned.length < ROOM_NAME_MIN_LENGTH) {
    return {
      valid: false,
      value: cleaned,
      error: `اسم الغرفة يجب أن لا يقل عن ${ROOM_NAME_MIN_LENGTH} حرفين.`,
    };
  }
  if (cleaned.length > ROOM_NAME_MAX_LENGTH) {
    return {
      valid: false,
      value: cleaned,
      error: `اسم الغرفة يجب أن لا يتجاوز ${ROOM_NAME_MAX_LENGTH} حرفاً.`,
    };
  }
  const normalized = cleaned.toLocaleLowerCase('ar');
  const isDuplicate = existingNames.some(
    (name) => name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ar') === normalized
  );
  if (isDuplicate) {
    return {
      valid: false,
      value: cleaned,
      error: 'توجد غرفة بهذا الاسم بالفعل.',
    };
  }
  return { valid: true, value: cleaned };
}

export function validateUserName(raw: string): ValidationResult {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (cleaned.length < USER_NAME_MIN_LENGTH) {
    return {
      valid: false,
      value: cleaned,
      error: `الاسم يجب أن يتكون من حرفين على الأقل.`,
    };
  }
  if (cleaned.length > USER_NAME_MAX_LENGTH) {
    return {
      valid: false,
      value: cleaned,
      error: `الاسم يجب أن لا يتجاوز ${USER_NAME_MAX_LENGTH} حرفاً.`,
    };
  }
  return { valid: true, value: cleaned };
}

export function upsertMessageIdempotent(
  messages: ChatMessage[],
  incoming: ChatMessage
): ChatMessage[] {
  const next = [...messages];
  const existingIndex = next.findIndex(
    (msg) =>
      msg.id === incoming.id ||
      (incoming.tempId && msg.tempId && msg.tempId === incoming.tempId)
  );

  if (existingIndex !== -1) {
    next[existingIndex] = { ...incoming, pending: false };
  } else {
    next.push({ ...incoming, pending: Boolean(incoming.pending) });
  }

  return next.sort((a, b) => a.createdAt - b.createdAt);
}

export function toggleReactionOnMessage(
  message: ChatMessage,
  emoji: string,
  userId: string
): ChatMessage {
  const reactions = message.reactions.map((r) => ({
    emoji: r.emoji,
    userIds: [...r.userIds],
  }));

  const target = reactions.find((r) => r.emoji === emoji);
  if (target) {
    const idx = target.userIds.indexOf(userId);
    if (idx !== -1) {
      target.userIds.splice(idx, 1);
    } else {
      target.userIds.push(userId);
    }
  } else {
    reactions.push({ emoji, userIds: [userId] });
  }

  return {
    ...message,
    reactions: reactions.filter((r) => r.userIds.length > 0),
  };
}

export function filterMessages(messages: ChatMessage[], query: string): ChatMessage[] {
  const q = query.trim().toLocaleLowerCase('ar');
  if (!q) return messages;
  return messages.filter(
    (msg) =>
      msg.content.toLocaleLowerCase('ar').includes(q) ||
      msg.authorName.toLocaleLowerCase('ar').includes(q)
  );
}

export function filterRooms(rooms: ChatRoom[], query: string): ChatRoom[] {
  const q = query.trim().toLocaleLowerCase('ar');
  if (!q) return rooms;
  return rooms.filter(
    (room) =>
      room.name.toLocaleLowerCase('ar').includes(q) ||
      room.description.toLocaleLowerCase('ar').includes(q)
  );
}

export interface MessageCluster {
  id: string;
  authorId: string;
  authorName: string;
  authorColor: AvatarColor;
  messages: ChatMessage[];
}

export interface MessageDateGroup {
  dateKey: string;
  label: string;
  clusters: MessageCluster[];
}

const GROUP_WINDOW_MS = 5 * 60 * 1000;

export function getDateKey(timestamp: number): string {
  const d = new Date(timestamp);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function formatArabicDateLabel(timestamp: number, now: number = Date.now()): string {
  const msgKey = getDateKey(timestamp);
  const todayKey = getDateKey(now);
  const yesterdayKey = getDateKey(now - 24 * 60 * 60 * 1000);

  if (msgKey === todayKey) return 'اليوم';
  if (msgKey === yesterdayKey) return 'أمس';

  return new Intl.DateTimeFormat('ar-EG', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(timestamp));
}

export function formatArabicTime(timestamp: number): string {
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(timestamp));
}

export function formatRoomPreviewTime(timestamp: number, now: number = Date.now()): string {
  const msgKey = getDateKey(timestamp);
  if (msgKey === getDateKey(now)) return formatArabicTime(timestamp);
  if (msgKey === getDateKey(now - 24 * 60 * 60 * 1000)) return 'أمس';
  return new Intl.DateTimeFormat('ar-EG', {
    day: 'numeric',
    month: 'short',
  }).format(new Date(timestamp));
}

export function groupMessagesByDateAndAuthor(
  messages: ChatMessage[],
  now: number = Date.now()
): MessageDateGroup[] {
  const groups: MessageDateGroup[] = [];

  for (const msg of messages) {
    const dateKey = getDateKey(msg.createdAt);
    let dateGroup = groups[groups.length - 1];
    if (!dateGroup || dateGroup.dateKey !== dateKey) {
      dateGroup = {
        dateKey,
        label: formatArabicDateLabel(msg.createdAt, now),
        clusters: [],
      };
      groups.push(dateGroup);
    }

    const lastCluster = dateGroup.clusters[dateGroup.clusters.length - 1];
    const lastMsg = lastCluster?.messages[lastCluster.messages.length - 1];
    const canJoinCluster =
      lastCluster &&
      lastMsg &&
      lastCluster.authorId === msg.authorId &&
      msg.createdAt - lastMsg.createdAt <= GROUP_WINDOW_MS &&
      !msg.replyTo;

    if (canJoinCluster) {
      lastCluster.messages.push(msg);
    } else {
      dateGroup.clusters.push({
        id: msg.id,
        authorId: msg.authorId,
        authorName: msg.authorName,
        authorColor: msg.authorColor,
        messages: [msg],
      });
    }
  }

  return groups;
}

const DEFAULT_GUEST_STORAGE_KEY = 'sj14_user_profile_v1';

export function createGuestProfile(): UserProfile {
  const suffix = Math.floor(100 + Math.random() * 900);
  const colors: AvatarColor[] = ['teal', 'indigo', 'sky', 'amber', 'rose', 'slate'];
  const color = colors[suffix % colors.length];
  return {
    id: `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    name: `عضو ${suffix}`,
    status: 'متاح للدردشة',
    color,
    isOnline: true,
  };
}

export function loadOrCreateUserProfile(): UserProfile {
  try {
    const raw = window.localStorage.getItem(DEFAULT_GUEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserProfile>;
      if (parsed.id && parsed.name && parsed.color) {
        return {
          id: String(parsed.id),
          name: String(parsed.name).slice(0, USER_NAME_MAX_LENGTH),
          status: String(parsed.status || 'متاح للدردشة').slice(0, 60),
          color: parsed.color as AvatarColor,
          isOnline: true,
        };
      }
    }
  } catch {
    // Fallback to creating a fresh profile
  }
  const fresh = createGuestProfile();
  saveUserProfile(fresh);
  return fresh;
}

export function saveUserProfile(profile: UserProfile): void {
  try {
    window.localStorage.setItem(DEFAULT_GUEST_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota issues
  }
}
