import { useState } from 'react';
import {
  Check,
  Copy,
  Pencil,
  Pin,
  Reply,
  SmilePlus,
  Trash2,
  X,
} from 'lucide-react';
import type { ChatMessage } from '../types/chat';
import {
  QUICK_REACTIONS,
  formatArabicTime,
  type MessageCluster,
} from '../lib/chatLogic';
import { Avatar } from './Avatar';

interface MessageClusterRowProps {
  cluster: MessageCluster;
  currentUserId: string;
  highlightedId: string | null;
  onReply: (message: ChatMessage) => void;
  onStartEdit: (message: ChatMessage) => void;
  onDelete: (messageId: string) => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onTogglePin: (messageId: string) => void;
  onJumpToMessage: (messageId: string) => void;
}

export function MessageClusterRow({
  cluster,
  currentUserId,
  highlightedId,
  onReply,
  onStartEdit,
  onDelete,
  onToggleReaction,
  onTogglePin,
  onJumpToMessage,
}: MessageClusterRowProps) {
  const [reactionOpenFor, setReactionOpenFor] = useState<string | null>(null);
  const [confirmDeleteFor, setConfirmDeleteFor] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const isOwnAuthor = cluster.authorId === currentUserId;

  const handleCopy = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId((prev) => (prev === msg.id ? null : prev)), 1600);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <div
      className={`flex gap-3 px-4 md:px-6 ${
        isOwnAuthor ? 'flex-row-reverse' : 'flex-row'
      }`}
    >
      <div className="pt-0.5 shrink-0">
        <Avatar name={cluster.authorName} color={cluster.authorColor} size="md" />
      </div>

      <div
        className={`flex flex-col gap-1 min-w-0 max-w-[82%] md:max-w-[70%] ${
          isOwnAuthor ? 'items-end' : 'items-start'
        }`}
      >
        <div
          className={`flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 px-1 ${
            isOwnAuthor ? 'flex-row-reverse' : 'flex-row'
          }`}
        >
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            <bdi>{isOwnAuthor ? 'أنت' : cluster.authorName}</bdi>
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {formatArabicTime(cluster.messages[0].createdAt)}
          </span>
        </div>

        {cluster.messages.map((msg) => {
          const isHighlighted = highlightedId === msg.id;
          const isConfirmingDelete = confirmDeleteFor === msg.id;

          return (
            <div
              key={msg.id}
              id={`msg-${msg.id}`}
              className={`group relative flex flex-col ${
                isOwnAuthor ? 'items-end' : 'items-start'
              }`}
            >
              {/* Action bar on hover/focus */}
              <div
                className={`absolute -top-7 ${
                  isOwnAuthor ? 'end-0' : 'start-0'
                } z-20 flex items-center gap-0.5 rounded-lg bg-white dark:bg-[#16202A] border border-slate-200 dark:border-slate-700 px-1 py-0.5 shadow-sm transition-opacity duration-150 ${
                  reactionOpenFor === msg.id || isConfirmingDelete
                    ? 'opacity-100 pointer-events-auto'
                    : 'opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto'
                }`}
              >
                <div className="relative">
                  <button
                    type="button"
                    aria-label="إضافة تفاعل"
                    onClick={() =>
                      setReactionOpenFor((prev) => (prev === msg.id ? null : msg.id))
                    }
                    className="h-7 w-7 rounded-md flex items-center justify-center text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <SmilePlus className="h-3.5 w-3.5" />
                  </button>
                  {reactionOpenFor === msg.id && (
                    <div
                      role="menu"
                      aria-label="اختر تفاعلاً"
                      className={`absolute bottom-8 ${
                        isOwnAuthor ? 'end-0' : 'start-0'
                      } flex items-center gap-1 rounded-xl bg-white dark:bg-[#16202A] border border-slate-200 dark:border-slate-700 px-1.5 py-1 shadow-lg`}
                    >
                      {QUICK_REACTIONS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          role="menuitem"
                          aria-label={`تفاعل ${emoji}`}
                          onClick={() => {
                            onToggleReaction(msg.id, emoji);
                            setReactionOpenFor(null);
                          }}
                          className="h-7 w-7 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center text-base transition-transform hover:scale-110"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  aria-label="رد على الرسالة"
                  onClick={() => onReply(msg)}
                  className="h-7 w-7 rounded-md flex items-center justify-center text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  <Reply className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  aria-label={msg.pinned ? 'إلغاء تثبيت الرسالة' : 'تثبيت الرسالة'}
                  onClick={() => onTogglePin(msg.id)}
                  className={`h-7 w-7 rounded-md flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 ${
                    msg.pinned
                      ? 'text-teal-700 dark:text-teal-400'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Pin className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  aria-label="نسخ نص الرسالة"
                  onClick={() => handleCopy(msg)}
                  className="h-7 w-7 rounded-md flex items-center justify-center text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  {copiedId === msg.id ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>

                {isOwnAuthor && !msg.pending && (
                  <>
                    <button
                      type="button"
                      aria-label="تعديل الرسالة"
                      onClick={() => onStartEdit(msg)}
                      className="h-7 w-7 rounded-md flex items-center justify-center text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>

                    {!isConfirmingDelete ? (
                      <button
                        type="button"
                        aria-label="حذف الرسالة"
                        onClick={() => setConfirmDeleteFor(msg.id)}
                        className="h-7 w-7 rounded-md flex items-center justify-center text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/60"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <div className="flex items-center gap-0.5 ps-1 border-s border-slate-200 dark:border-slate-700">
                        <button
                          type="button"
                          aria-label="تأكيد حذف الرسالة"
                          onClick={() => {
                            onDelete(msg.id);
                            setConfirmDeleteFor(null);
                          }}
                          className="h-7 px-2 rounded-md text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 whitespace-nowrap"
                        >
                          حذف
                        </button>
                        <button
                          type="button"
                          aria-label="إلغاء الحذف"
                          onClick={() => setConfirmDeleteFor(null)}
                          className="h-7 w-7 rounded-md flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Message bubble */}
              <div
                className={`rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed break-words transition-all duration-300 ${
                  isOwnAuthor
                    ? 'bg-teal-700 text-white rounded-te-md'
                    : 'bg-white dark:bg-[#16202A] text-slate-900 dark:text-slate-100 border border-slate-200/90 dark:border-slate-800 rounded-ts-md'
                } ${
                  isHighlighted
                    ? 'ring-2 ring-amber-500 ring-offset-2 dark:ring-offset-[#0B1117]'
                    : ''
                } ${msg.pending ? 'opacity-75' : ''}`}
              >
                {msg.replyTo && (
                  <button
                    type="button"
                    onClick={() => onJumpToMessage(msg.replyTo!.id)}
                    className={`mb-2 block w-full text-start rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                      isOwnAuthor
                        ? 'bg-teal-800/70 text-teal-50 hover:bg-teal-800'
                        : 'bg-slate-100 dark:bg-[#0B1117] text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="font-semibold mb-0.5 truncate">
                      رد على {msg.replyTo.authorName}
                    </div>
                    <div className="truncate opacity-90">{msg.replyTo.content}</div>
                  </button>
                )}

                <p className="whitespace-pre-wrap">{msg.content}</p>

                {(msg.editedAt || msg.pinned || msg.pending) && (
                  <div
                    className={`mt-1 flex items-center gap-1.5 text-[11px] ${
                      isOwnAuthor
                        ? 'text-teal-100/90 justify-end'
                        : 'text-slate-500 dark:text-slate-400 justify-start'
                    }`}
                  >
                    {msg.pinned && (
                      <span className="inline-flex items-center gap-1">
                        <Pin className="h-3 w-3" aria-hidden="true" />
                        مثبتة
                      </span>
                    )}
                    {msg.pinned && (msg.editedAt || msg.pending) && (
                      <span aria-hidden="true">·</span>
                    )}
                    {msg.editedAt && <span>تم التعديل</span>}
                    {msg.pending && <span>جارٍ الإرسال...</span>}
                  </div>
                )}
              </div>

              {/* Reactions row */}
              {msg.reactions.length > 0 && (
                <div
                  className={`mt-1.5 flex flex-wrap items-center gap-1 ${
                    isOwnAuthor ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {msg.reactions.map((reaction) => {
                    const hasReacted = reaction.userIds.includes(currentUserId);
                    return (
                      <button
                        key={reaction.emoji}
                        type="button"
                        aria-pressed={hasReacted}
                        aria-label={`${reaction.emoji} (${reaction.userIds.length})`}
                        onClick={() => onToggleReaction(msg.id, reaction.emoji)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs border transition-colors ${
                          hasReacted
                            ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-600/50 text-teal-800 dark:text-teal-200 font-semibold'
                            : 'bg-white dark:bg-[#16202A] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        <span aria-hidden="true">{reaction.emoji}</span>
                        <span className="font-mono tabular-nums">
                          {reaction.userIds.length}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
