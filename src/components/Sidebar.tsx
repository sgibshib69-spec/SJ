import { useMemo, useState } from 'react';
import { Hash, Moon, Plus, Search, Settings2, Sun, X } from 'lucide-react';
import type { ChatRoom, UserProfile } from '../types/chat';
import { filterRooms, formatRoomPreviewTime } from '../lib/chatLogic';
import { Avatar } from './Avatar';

interface SidebarProps {
  rooms: ChatRoom[];
  activeRoomId: string;
  unreadCounts: Record<string, number>;
  onlineUsers: UserProfile[];
  currentUser: UserProfile;
  isDark: boolean;
  hasLoaded: boolean;
  onSelectRoom: (roomId: string) => void;
  onOpenCreateRoom: () => void;
  onOpenProfile: () => void;
  onToggleTheme: () => void;
}

export function Sidebar({
  rooms,
  activeRoomId,
  unreadCounts,
  onlineUsers,
  currentUser,
  isDark,
  hasLoaded,
  onSelectRoom,
  onOpenCreateRoom,
  onOpenProfile,
  onToggleTheme,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredRooms = useMemo(
    () => filterRooms(rooms, searchQuery),
    [rooms, searchQuery]
  );

  return (
    <aside
      aria-label="قائمة الغرف والمستخدمين"
      className="flex h-full w-full flex-col bg-white dark:bg-[#111820] border-e border-slate-200 dark:border-slate-800/90"
    >
      {/* Brand header */}
      <div className="flex items-center justify-between px-4 h-16 shrink-0 border-b border-slate-200 dark:border-slate-800/90">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-teal-700 text-white flex items-center justify-center font-extrabold text-sm tracking-tight shrink-0">
            SJ
          </div>
          <span
            dir="ltr"
            className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            SJ 14
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          title={isDark ? 'الوضع الفاتح' : 'الوضع الداكن'}
          aria-label={isDark ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن'}
          className="h-9 w-9 rounded-xl flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>

      {/* Room search */}
      <div className="p-3 shrink-0">
        <div className="relative flex items-center">
          <Search
            className="h-4 w-4 text-slate-400 absolute start-3 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="ابحث في الغرف"
            placeholder="ابحث في الغرف..."
            className="w-full rounded-xl bg-slate-100 dark:bg-[#0B1117] border border-transparent focus:border-teal-600/50 focus:bg-white dark:focus:bg-[#0B1117] ps-9 pe-8 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="مسح بحث الغرف"
              className="absolute end-2 h-6 w-6 rounded-md flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable rooms + online users */}
      <div className="flex-1 overflow-y-auto chat-scroll px-2.5 pb-3 space-y-5">
        <section aria-labelledby="rooms-heading">
          <div className="flex items-center justify-between px-2 mb-1.5">
            <h2
              id="rooms-heading"
              className="text-xs font-semibold text-slate-500 dark:text-slate-400"
            >
              الغرف
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span className="tabular-nums">{rooms.length}</span>
            </h2>
            <button
              type="button"
              onClick={onOpenCreateRoom}
              aria-label="إنشاء غرفة جديدة"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/50 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              غرفة جديدة
            </button>
          </div>

          {!hasLoaded ? (
            <div className="space-y-2 px-1 py-1 animate-pulse" aria-label="جارٍ تحميل الغرف">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-2.5 px-2 py-2.5">
                  <div className="h-8 w-8 rounded-lg bg-slate-200 dark:bg-slate-800 shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 w-20 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-2.5 w-4/5 rounded bg-slate-100 dark:bg-slate-800/70" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredRooms.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              لا توجد غرف مطابقة للبحث.
            </div>
          ) : (
            <ul className="space-y-0.5">
              {filteredRooms.map((room) => {
                const isActive = room.id === activeRoomId;
                const unread = unreadCounts[room.id] || 0;
                return (
                  <li key={room.id}>
                    <button
                      type="button"
                      onClick={() => onSelectRoom(room.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full text-start rounded-xl px-2.5 py-2.5 flex items-start gap-2.5 transition-colors min-h-[52px] ${
                        isActive
                          ? 'bg-teal-50/90 dark:bg-teal-950/45 text-slate-900 dark:text-slate-50'
                          : 'hover:bg-slate-100/80 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div
                        className={`mt-0.5 h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isActive
                            ? 'bg-teal-700 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        <Hash className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold truncate">
                            {room.name}
                          </span>
                          {room.lastMessage && (
                            <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                              {formatRoomPreviewTime(room.lastMessage.createdAt)}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {room.lastMessage ? (
                              <>
                                <bdi>{room.lastMessage.authorName}</bdi>
                                {': '}
                                <bdi>{room.lastMessage.content}</bdi>
                              </>
                            ) : (
                              room.description
                            )}
                          </span>
                          {unread > 0 && (
                            <span
                              aria-label={`${unread} رسائل غير مقروءة`}
                              className="min-w-[20px] h-5 px-1.5 rounded-full bg-teal-700 text-white text-[11px] font-semibold tabular-nums flex items-center justify-center shrink-0"
                            >
                              {unread}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Online users */}
        <section aria-labelledby="online-heading">
          <div className="flex items-center justify-between px-2 mb-1.5">
            <h2
              id="online-heading"
              className="text-xs font-semibold text-slate-500 dark:text-slate-400"
            >
              المتصلون الآن
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span className="tabular-nums">{onlineUsers.length}</span>
            </h2>
          </div>

          <ul className="space-y-0.5">
            {onlineUsers.map((member) => {
              const isSelf = member.id === currentUser.id;
              return (
                <li
                  key={member.id}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm"
                >
                  <Avatar name={member.name} color={member.color} size="sm" isOnline />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {member.name}
                      </span>
                      {isSelf && (
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                          (أنت)
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {member.status}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Current user profile footer */}
      <div className="p-2.5 shrink-0 border-t border-slate-200 dark:border-slate-800/90">
        <button
          type="button"
          onClick={onOpenProfile}
          aria-label="تعديل الملف الشخصي"
          className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors text-start"
        >
          <Avatar
            name={currentUser.name}
            color={currentUser.color}
            size="md"
            isOnline
          />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {currentUser.name}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {currentUser.status}
            </div>
          </div>
          <Settings2
            className="h-4 w-4 text-slate-400 shrink-0"
            aria-hidden="true"
          />
        </button>
      </div>
    </aside>
  );
}
