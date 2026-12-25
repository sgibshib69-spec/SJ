import { useMemo, useState } from 'react';
import { Hash, Pin, Search, X } from 'lucide-react';
import type { ChatMessage, ChatRoom, UserProfile } from '../types/chat';
import {
  filterMessages,
  formatArabicMessageCount,
  formatArabicTime,
} from '../lib/chatLogic';
import { Avatar } from './Avatar';

export type DrawerTab = 'info' | 'members' | 'search';

interface InfoDrawerProps {
  isOpen: boolean;
  activeTab: DrawerTab;
  room: ChatRoom | undefined;
  messages: ChatMessage[];
  onlineUsers: UserProfile[];
  onTabChange: (tab: DrawerTab) => void;
  onClose: () => void;
  onJumpToMessage: (messageId: string) => void;
  onTogglePin: (messageId: string) => void;
}

export function InfoDrawer({
  isOpen,
  activeTab,
  room,
  messages,
  onlineUsers,
  onTabChange,
  onClose,
  onJumpToMessage,
  onTogglePin,
}: InfoDrawerProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const pinnedMessages = useMemo(
    () => messages.filter((m) => m.pinned),
    [messages]
  );

  const searchResults = useMemo(
    () => (searchQuery.trim() ? filterMessages(messages, searchQuery) : []),
    [messages, searchQuery]
  );

  if (!isOpen || !room) return null;

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-30 bg-slate-950/45 backdrop-blur-[1px] lg:hidden"
      />
      <aside
        aria-label="تفاصيل الغرفة"
        className="fixed inset-y-0 end-0 z-40 w-80 max-w-[90vw] lg:static lg:z-auto lg:w-80 flex flex-col bg-white dark:bg-[#111820] border-s border-slate-200 dark:border-slate-800/90 shadow-2xl lg:shadow-none shrink-0"
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/90 shrink-0">
          <h2
            className="text-base font-bold text-slate-900 dark:text-slate-100"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            تفاصيل الغرفة
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق لوحة التفاصيل"
            className="h-9 w-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="أقسام التفاصيل"
          className="flex items-center gap-1 p-2 border-b border-slate-200 dark:border-slate-800/90 shrink-0"
        >
          {(
            [
              { id: 'info', label: 'المعلومات' },
              { id: 'members', label: `المتصلون (${onlineUsers.length})` },
              { id: 'search', label: 'البحث' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(tab.id)}
                className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto chat-scroll p-4">
          {activeTab === 'info' && (
            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-bold text-base">
                  <Hash className="h-4 w-4 text-teal-700 dark:text-teal-400" />
                  <span>{room.name}</span>
                </div>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {room.description}
                </p>
                <div className="mt-3 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                  <span className="tabular-nums">{formatArabicMessageCount(messages.length)}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    أنشأها <bdi>{room.createdBy}</bdi>
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
                  <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>الرسائل المثبتة</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{pinnedMessages.length}</span>
                </h3>

                {pinnedMessages.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    لا توجد رسائل مثبتة في هذه الغرفة بعد.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {pinnedMessages.map((msg) => (
                      <li
                        key={msg.id}
                        className="rounded-xl bg-slate-50 dark:bg-[#0B1117] border border-slate-200/80 dark:border-slate-800 p-3"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                          <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                            <bdi>{msg.authorName}</bdi>
                          </span>
                          <span className="font-mono tabular-nums shrink-0">
                            {formatArabicTime(msg.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed line-clamp-3">
                          <bdi>{msg.content}</bdi>
                        </p>
                        <div className="mt-2 flex items-center gap-3 text-xs">
                          <button
                            type="button"
                            onClick={() => onJumpToMessage(msg.id)}
                            className="font-medium text-teal-700 dark:text-teal-400 hover:underline"
                          >
                            الانتقال للرسالة
                          </button>
                          <button
                            type="button"
                            onClick={() => onTogglePin(msg.id)}
                            className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                          >
                            إلغاء التثبيت
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

        {activeTab === 'members' && (
          <ul className="space-y-2">
            {onlineUsers.map((member) => (
              <li
                key={member.id}
                className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-[#0B1117]"
              >
                <Avatar name={member.name} color={member.color} size="md" isOnline />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {member.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {member.status}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        {activeTab === 'search' && (
          <div className="space-y-4">
            <div className="relative flex items-center">
              <Search
                className="h-4 w-4 text-slate-400 absolute start-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="ابحث داخل هذه الغرفة"
                placeholder="ابحث في رسائل الغرفة..."
                className="w-full rounded-xl bg-slate-100 dark:bg-[#0B1117] border border-transparent focus:border-teal-600/50 ps-9 pe-8 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="مسح نص البحث"
                  onClick={() => setSearchQuery('')}
                  className="absolute end-2 h-6 w-6 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {!searchQuery.trim() ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-6">
                اكتب كلمة للبحث في رسائل غرفة #{room.name}.
              </p>
            ) : searchResults.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-6">
                لا توجد نتائج مطابقة لـ «{searchQuery}».
              </p>
            ) : (
              <ul className="space-y-2">
                {searchResults.map((msg) => (
                  <li key={msg.id}>
                    <button
                      type="button"
                      onClick={() => onJumpToMessage(msg.id)}
                      className="w-full text-start rounded-xl bg-slate-50 dark:bg-[#0B1117] hover:bg-teal-50/70 dark:hover:bg-teal-950/40 border border-slate-200/80 dark:border-slate-800 p-3 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {msg.authorName}
                        </span>
                        <span className="font-mono tabular-nums shrink-0">
                          {formatArabicTime(msg.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-3 leading-relaxed">
                        {msg.content}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        </div>
      </aside>
    </>
  );
}
