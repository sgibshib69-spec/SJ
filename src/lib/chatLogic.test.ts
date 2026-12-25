import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MESSAGE_MAX_LENGTH,
  filterMessages,
  filterRooms,
  formatArabicDateLabel,
  formatArabicMessageCount,
  getInitials,
  groupMessagesByDateAndAuthor,
  toggleReactionOnMessage,
  upsertMessageIdempotent,
  validateMessageText,
  validateRoomName,
  validateUserName,
} from './chatLogic';
import type { ChatMessage, ChatRoom } from '../types/chat';

function makeMessage(overrides: Partial<ChatMessage> = {}): ChatMessage {
  return {
    id: overrides.id ?? 'm1',
    tempId: overrides.tempId,
    roomId: overrides.roomId ?? 'general',
    authorId: overrides.authorId ?? 'u1',
    authorName: overrides.authorName ?? 'أحمد',
    authorColor: overrides.authorColor ?? 'teal',
    content: overrides.content ?? 'مرحباً بالجميع',
    createdAt: overrides.createdAt ?? 1700000000000,
    reactions: overrides.reactions ?? [],
    replyTo: overrides.replyTo,
    pinned: overrides.pinned,
    pending: overrides.pending,
  };
}

test('validateMessageText rejects empty and oversized messages', () => {
  assert.equal(validateMessageText('   ').valid, false);
  assert.equal(validateMessageText('أهلاً بك').valid, true);
  assert.equal(validateMessageText('أهلاً بك').value, 'أهلاً بك');
  assert.equal(validateMessageText('س'.repeat(MESSAGE_MAX_LENGTH + 1)).valid, false);
});

test('validateRoomName checks length and duplicates', () => {
  assert.equal(validateRoomName('أ', ['عام']).valid, false);
  assert.equal(validateRoomName('عام', ['عام', 'التقنية']).valid, false);
  assert.equal(validateRoomName('  أفكار جديدة  ', ['عام']).value, 'أفكار جديدة');
  assert.equal(validateRoomName('أفكار جديدة', ['عام']).valid, true);
});

test('validateUserName enforces valid name bounds', () => {
  assert.equal(validateUserName('س').valid, false);
  assert.equal(validateUserName('سارة محمد').valid, true);
  assert.equal(validateUserName('م'.repeat(30)).valid, false);
});

test('upsertMessageIdempotent reconciles optimistic tempId without duplicates', () => {
  const optimistic = makeMessage({ id: 'temp_1', tempId: 'temp_1', content: 'اختبار', pending: true });
  const serverConfirmed = makeMessage({ id: 'srv_1', tempId: 'temp_1', content: 'اختبار', pending: false });

  const afterOptimistic = upsertMessageIdempotent([], optimistic);
  assert.equal(afterOptimistic.length, 1);
  assert.equal(afterOptimistic[0].pending, true);

  const afterConfirm = upsertMessageIdempotent(afterOptimistic, serverConfirmed);
  assert.equal(afterConfirm.length, 1);
  assert.equal(afterConfirm[0].id, 'srv_1');
  assert.equal(afterConfirm[0].pending, false);

  const afterDuplicateBroadcast = upsertMessageIdempotent(afterConfirm, serverConfirmed);
  assert.equal(afterDuplicateBroadcast.length, 1);
});

test('toggleReactionOnMessage adds and removes user reaction cleanly', () => {
  const base = makeMessage();
  const once = toggleReactionOnMessage(base, '👍', 'u1');
  assert.deepEqual(once.reactions, [{ emoji: '👍', userIds: ['u1'] }]);

  const secondUser = toggleReactionOnMessage(once, '👍', 'u2');
  assert.deepEqual(secondUser.reactions, [{ emoji: '👍', userIds: ['u1', 'u2'] }]);

  const removed = toggleReactionOnMessage(secondUser, '👍', 'u1');
  assert.deepEqual(removed.reactions, [{ emoji: '👍', userIds: ['u2'] }]);

  const emptyAgain = toggleReactionOnMessage(removed, '👍', 'u2');
  assert.deepEqual(emptyAgain.reactions, []);
});

test('groupMessagesByDateAndAuthor groups consecutive messages from same author within 5m', () => {
  const now = new Date('2026-12-25T12:00:00Z').getTime();
  const m1 = makeMessage({ id: '1', authorId: 'u1', createdAt: now - 10 * 60 * 1000 });
  const m2 = makeMessage({ id: '2', authorId: 'u1', createdAt: now - 8 * 60 * 1000 });
  const m3 = makeMessage({ id: '3', authorId: 'u2', createdAt: now - 7 * 60 * 1000 });
  const m4 = makeMessage({ id: '4', authorId: 'u1', createdAt: now - 6 * 60 * 1000 });

  const grouped = groupMessagesByDateAndAuthor([m1, m2, m3, m4], now);
  assert.equal(grouped.length, 1);
  assert.equal(grouped[0].label, 'اليوم');
  assert.equal(grouped[0].clusters.length, 3);
  assert.equal(grouped[0].clusters[0].messages.length, 2);
});

test('filterMessages and filterRooms match Arabic text', () => {
  const msgs = [
    makeMessage({ id: '1', authorName: 'ليلى', content: 'هل انتهى التصميم؟' }),
    makeMessage({ id: '2', authorName: 'عمر', content: 'نعم تم الرفع الآن' }),
  ];
  assert.equal(filterMessages(msgs, 'التصميم').length, 1);
  assert.equal(filterMessages(msgs, 'عمر').length, 1);

  const rooms: ChatRoom[] = [
    { id: 'r1', name: 'عام', description: 'دردشة مفتوحة', createdAt: 1, createdBy: 'system', messageCount: 0 },
    { id: 'r2', name: 'التصميم', description: 'واجهات المستخدم', createdAt: 2, createdBy: 'system', messageCount: 0 },
  ];
  assert.equal(filterRooms(rooms, 'واجهات').length, 1);
  assert.equal(filterRooms(rooms, 'عام').length, 1);
});

test('formatArabicDateLabel handles today and yesterday', () => {
  const now = new Date('2026-12-25T15:00:00Z').getTime();
  assert.equal(formatArabicDateLabel(now - 60_000, now), 'اليوم');
  assert.equal(formatArabicDateLabel(now - 24 * 60 * 60 * 1000, now), 'أمس');
});

test('getInitials handles Arabic, definite articles, and mixed scripts cleanly', () => {
  assert.equal(getInitials('خالد علي'), 'خ ع');
  assert.equal(getInitials('طارق المنصور'), 'ط م');
  assert.equal(getInitials('نورة الحربي'), 'ن ح');
  assert.equal(getInitials('إدارة SJ 14'), 'إ');
  assert.equal(getInitials('عضو 440'), 'ع');
  assert.equal(getInitials('سارة'), 'س');
  assert.equal(getInitials('Sarah Connor'), 'SC');
  assert.equal(getInitials(''), '؟');
});

test('formatArabicMessageCount uses accurate Arabic pluralization', () => {
  assert.equal(formatArabicMessageCount(0), 'لا توجد رسائل');
  assert.equal(formatArabicMessageCount(1), 'رسالة واحدة');
  assert.equal(formatArabicMessageCount(2), 'رسالتان');
  assert.equal(formatArabicMessageCount(4), '4 رسائل');
  assert.equal(formatArabicMessageCount(14), '14 رسالة');
});
