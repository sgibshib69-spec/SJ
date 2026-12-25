import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { SendHorizontal, Smile, X } from 'lucide-react';
import type { ChatMessage } from '../types/chat';
import {
  MESSAGE_MAX_LENGTH,
  QUICK_REACTIONS,
  validateMessageText,
} from '../lib/chatLogic';

const EXTRA_EMOJIS = ['😊', '🚀', '✅', '🙏', '💡', '⭐', '🤝', '📌', '🎯', '💬', '🌟', '👋'];

interface MessageComposerProps {
  roomName: string;
  replyTo: ChatMessage | null;
  editingMessage: ChatMessage | null;
  onCancelContext: () => void;
  onSend: (content: string) => void;
  onSaveEdit: (messageId: string, content: string) => void;
  onTyping: (isTyping: boolean) => void;
}

export function MessageComposer({
  roomName,
  replyTo,
  editingMessage,
  onCancelContext,
  onSend,
  onSaveEdit,
  onTyping,
}: MessageComposerProps) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingSentRef = useRef(false);

  useEffect(() => {
    if (editingMessage) {
      setText(editingMessage.content);
      setError(null);
      textareaRef.current?.focus();
    }
  }, [editingMessage]);

  useEffect(() => {
    if (replyTo) {
      textareaRef.current?.focus();
    }
  }, [replyTo]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      if (isTypingSentRef.current) onTyping(false);
    };
  }, [onTyping]);

  const stopTypingNow = () => {
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    if (isTypingSentRef.current) {
      isTypingSentRef.current = false;
      onTyping(false);
    }
  };

  const handleInputChange = (value: string) => {
    setText(value);
    if (error) setError(null);

    if (value.trim().length > 0 && !editingMessage) {
      if (!isTypingSentRef.current) {
        isTypingSentRef.current = true;
        onTyping(true);
      }
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        stopTypingNow();
      }, 2500);
    } else {
      stopTypingNow();
    }
  };

  const submitMessage = () => {
    const check = validateMessageText(text);
    if (!check.valid) {
      setError(check.error || 'يرجى كتابة رسالة صالحة.');
      return;
    }

    stopTypingNow();
    if (editingMessage) {
      onSaveEdit(editingMessage.id, check.value);
    } else {
      onSend(check.value);
    }
    setText('');
    setError(null);
    setEmojiOpen(false);
    textareaRef.current?.focus();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitMessage();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitMessage();
    }
    if (e.key === 'Escape' && (replyTo || editingMessage)) {
      onCancelContext();
      if (editingMessage) setText('');
    }
  };

  const insertEmoji = (emoji: string) => {
    const next = `${text}${emoji}`;
    handleInputChange(next);
    setEmojiOpen(false);
    textareaRef.current?.focus();
  };

  const showCounter = text.length > MESSAGE_MAX_LENGTH - 250;

  return (
    <div className="shrink-0 bg-white dark:bg-[#111820] border-t border-slate-200 dark:border-slate-800/90 px-3 md:px-6 py-3">
      {/* Reply / Edit context bar */}
      {(replyTo || editingMessage) && (
        <div className="mb-2 flex items-center justify-between gap-3 rounded-xl bg-slate-100 dark:bg-[#16202A] px-3 py-2 text-xs">
          <div className="min-w-0">
            <div className="font-semibold text-teal-700 dark:text-teal-400">
              {editingMessage
                ? 'تعديل الرسالة'
                : `الرد على ${replyTo?.authorName}`}
            </div>
            <div className="text-slate-600 dark:text-slate-300 truncate mt-0.5">
              {editingMessage ? editingMessage.content : replyTo?.content}
            </div>
          </div>
          <button
            type="button"
            aria-label="إلغاء"
            onClick={() => {
              onCancelContext();
              if (editingMessage) setText('');
            }}
            className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-200/80 dark:hover:text-slate-100 dark:hover:bg-slate-700 shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="relative flex items-end gap-2">
        {/* Emoji picker trigger */}
        <div className="relative shrink-0">
          <button
            type="button"
            aria-label="إدراج رمز تعبيري"
            aria-expanded={emojiOpen}
            onClick={() => setEmojiOpen((prev) => !prev)}
            className="h-11 w-11 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Smile className="h-5 w-5" />
          </button>

          {emojiOpen && (
            <div
              role="menu"
              aria-label="الرموز التعبيرية"
              className="absolute bottom-14 start-0 z-30 w-64 rounded-2xl bg-white dark:bg-[#16202A] border border-slate-200 dark:border-slate-700 p-2.5 shadow-xl"
            >
              <div className="grid grid-cols-6 gap-1">
                {[...QUICK_REACTIONS, ...EXTRA_EMOJIS].map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    role="menuitem"
                    onClick={() => insertEmoji(emoji)}
                    className="h-9 w-9 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center text-lg transition-transform hover:scale-110"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <label htmlFor="chat-message-input" className="sr-only">
            اكتب رسالتك في غرفة {roomName}
          </label>
          <textarea
            id="chat-message-input"
            ref={textareaRef}
            rows={1}
            value={text}
            maxLength={MESSAGE_MAX_LENGTH}
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              editingMessage
                ? 'عدّل نص الرسالة...'
                : `اكتب رسالة في #${roomName}...`
            }
            className="block w-full resize-none rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1117] px-3.5 py-2.5 text-[15px] leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:border-teal-600 focus:bg-white dark:focus:bg-[#0B1117] focus:outline-none focus:ring-2 focus:ring-teal-600/20 max-h-40"
          />
        </div>

        <button
          type="submit"
          disabled={!text.trim()}
          aria-label={editingMessage ? 'حفظ التعديل' : 'إرسال الرسالة'}
          className="h-11 px-4 rounded-xl bg-teal-700 hover:bg-teal-600 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <span>{editingMessage ? 'حفظ' : 'إرسال'}</span>
          <SendHorizontal className="h-4 w-4 rotate-180" aria-hidden="true" />
        </button>
      </form>

      {(error || showCounter) && (
        <div className="mt-1.5 flex items-center justify-between px-1 text-xs">
          <span role="alert" className="text-rose-600 dark:text-rose-400">
            {error || ''}
          </span>
          {showCounter && (
            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {text.length} / {MESSAGE_MAX_LENGTH}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
