export type AvatarColor =
  | 'teal'
  | 'slate'
  | 'indigo'
  | 'amber'
  | 'rose'
  | 'sky';

export interface UserProfile {
  id: string;
  name: string;
  status: string;
  color: AvatarColor;
  isOnline?: boolean;
  currentRoomId?: string;
}

export interface MessageReaction {
  emoji: string;
  userIds: string[];
}

export interface ReplyPreview {
  id: string;
  authorName: string;
  content: string;
}

export interface ChatMessage {
  id: string;
  tempId?: string;
  roomId: string;
  authorId: string;
  authorName: string;
  authorColor: AvatarColor;
  content: string;
  createdAt: number;
  editedAt?: number;
  replyTo?: ReplyPreview;
  reactions: MessageReaction[];
  pinned?: boolean;
  pending?: boolean;
}

export interface ChatRoom {
  id: string;
  name: string;
  description: string;
  createdAt: number;
  createdBy: string;
  messageCount: number;
  lastMessage?: {
    authorName: string;
    content: string;
    createdAt: number;
  };
}

export interface TypingUser {
  userId: string;
  userName: string;
  roomId: string;
}

export type ClientWsMessage =
  | { type: 'user:hello'; user: Omit<UserProfile, 'isOnline'>; roomId: string }
  | { type: 'user:update'; user: Omit<UserProfile, 'isOnline'> }
  | { type: 'room:select'; roomId: string }
  | { type: 'room:create'; name: string; description: string }
  | {
      type: 'message:send';
      tempId: string;
      roomId: string;
      content: string;
      replyToId?: string;
    }
  | { type: 'message:edit'; messageId: string; roomId: string; content: string }
  | { type: 'message:delete'; messageId: string; roomId: string }
  | { type: 'message:react'; messageId: string; roomId: string; emoji: string }
  | { type: 'message:pin'; messageId: string; roomId: string }
  | { type: 'typing:start'; roomId: string }
  | { type: 'typing:stop'; roomId: string };

export type ServerWsMessage =
  | {
      type: 'init';
      rooms: ChatRoom[];
      activeRoomId: string;
      messages: ChatMessage[];
      onlineUsers: UserProfile[];
    }
  | { type: 'room:history'; roomId: string; messages: ChatMessage[] }
  | { type: 'room:created'; room: ChatRoom }
  | { type: 'room:updated'; room: ChatRoom }
  | { type: 'presence:update'; onlineUsers: UserProfile[] }
  | { type: 'message:created'; message: ChatMessage; room?: ChatRoom }
  | { type: 'message:updated'; message: ChatMessage; room?: ChatRoom }
  | { type: 'message:deleted'; messageId: string; roomId: string; room?: ChatRoom }
  | { type: 'typing:update'; roomId: string; typingUsers: TypingUser[] }
  | { type: 'error'; code: string; message: string };
