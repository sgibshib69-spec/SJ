import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Hash,
  Info,
  MessageSquare,
  Pin,
  Search,
  Users,
  X,
} from 'lucide-react';
import type { ChatMessage } from './types/chat';
import {
  groupMessagesByDateAndAuthor,
  loadOrCreateUserProfile,
} from './lib/chatLogic';
import { useChatSocket } from './hooks/useChatSocket';
import { Sidebar } from './components/Sidebar';
import { MessageClusterRow } from './components/MessageClusterRow';
import { MessageComposer } from './components/MessageComposer';
import { InfoDrawer, type DrawerTab } from './components/InfoDrawer';
import { CreateRoomModal } from './components/CreateRoomModal';
import { ProfileModal } from './components/ProfileModal';

const THEME_STORAGE_KEY = 'sj14_theme_v1';

export default function App() {
  const [initialUser] = useState(() => loadOrCreateUserProfile());
  const {
    user,
    connectionState,
    rooms,
    activeRoomId,
    messages,
    unreadCounts,
    onlineUsers,
    typingUsers,
    errorBanner,
    hasLoaded,
    clearError,
    selectRoom,
    createRoom,
    sendMessage,
    editMessage,
    deleteMessage,
    toggleReaction,
    togglePin,
    notifyTyping,
    updateProfile,
  } = useChatSocket(initialUser);

  const [isDark, setIsDark] = useState(() => {
    try {
      return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [mobileShowChat, setMobileShowChat] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('info');
  const [createRoomOpen, setCreateRoomOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const prevMessageCountRef = useRef(0);
  const prevRoomIdRef = useRef(activeRoomId);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  // Auto-select newly created room when created by current user
  const prevRoomCountRef = useRef(rooms.length);
  useEffect(() => {
    if (prevRoomCountRef.current > 0 && rooms.length > prevRoomCountRef.current) {
      const newest = rooms[rooms.length - 1];
      if (newest && newest.createdBy === user.name) {
        selectRoom(newest.id);
        setMobileShowChat(true);
      }
    }
    prevRoomCountRef.current = rooms.length;
  }, [rooms, selectRoom, user.name]);

  const activeRoom = useMemo(
    () => rooms.find((r) => r.id === activeRoomId),
    [rooms, activeRoomId]
  );

  const pinnedMessages = useMemo(
    () => messages.filter((m) => m.pinned),
    [messages]
  );
  const latestPinned = pinnedMessages[pinnedMessages.length - 1];

  const groupedMessages = useMemo(
    () => groupMessagesByDateAndAuthor(messages),
    [messages]
  );

  // Scroll to bottom on room change or new incoming message when near bottom
  useEffect(() => {
    const container = scrollContainerRef.current;
    const roomChanged = prevRoomIdRef.current !== activeRoomId;
    const countIncreased = messages.length > prevMessageCountRef.current;

    prevRoomIdRef.current = activeRoomId;
    prevMessageCountRef.current = messages.length;

    if (!container) return;

    if (roomChanged) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
      setShowScrollBottom(false);
      return;
    }

    if (countIncreased) {
      const distanceFromBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight;
      const lastMsg = messages[messages.length - 1];
      if (distanceFromBottom < 220 || lastMsg?.authorId === user.id) {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        setShowScrollBottom(false);
      } else {
        setShowScrollBottom(true);
      }
    }
  }, [activeRoomId, messages, user.id]);

  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const distance =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    setShowScrollBottom(distance > 260);
  };

  const handleSelectRoom = useCallback(
    (roomId: string) => {
      selectRoom(roomId);
      setReplyTo(null);
      setEditingMessage(null);
      setMobileShowChat(true);
    },
    [selectRoom]
  );

  const handleJumpToMessage = useCallback((messageId: string) => {
    const el = document.getElementById(`msg-${messageId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedId(messageId);
      setTimeout(() => {
        setHighlightedId((prev) => (prev === messageId ? null : prev));
      }, 2200);
      if (window.innerWidth < 1024) {
        setDrawerOpen(false);
      }
    }
  }, []);

  const openDrawer = (tab: DrawerTab) => {
    if (drawerOpen && drawerTab === tab) {
      setDrawerOpen(false);
    } else {
      setDrawerTab(tab);
      setDrawerOpen(true);
    }
  };

  const typingText = useMemo(() => {
    if (typingUsers.length === 0) return '';
    if (typingUsers.length === 1) return `${typingUsers[0].userName} يكتب الآن...`;
    if (typingUsers.length === 2)
      return `${typingUsers[0].userName} و${typingUsers[1].userName} يكتبان الآن...`;
    return `${typingUsers.length} أعضاء يكتبون الآن...`;
  }, [typingUsers]);

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex bg-[#F7F8FA] dark:bg-[#0B1117] text-slate-900 dark:text-slate-100">
      {/* Sidebar (right side in RTL) */}
      <div
        className={`${
          mobileShowChat ? 'hidden md:flex' : 'flex'
        } w-full md:w-[300px] lg:w-[320px] shrink-0 h-full`}
      >
        <Sidebar
          rooms={rooms}
          activeRoomId={activeRoomId}
          unreadCounts={unreadCounts}
          onlineUsers={onlineUsers}
          currentUser={user}
          isDark={isDark}
          hasLoaded={hasLoaded}
          onSelectRoom={handleSelectRoom}
          onOpenCreateRoom={() => setCreateRoomOpen(true)}
          onOpenProfile={() => setProfileOpen(true)}
          onToggleTheme={() => setIsDark((prev) => !prev)}
        />
      </div>

      {/* Main chat pane */}
      <main
        className={`${
          mobileShowChat ? 'flex' : 'hidden md:flex'
        } flex-1 min-w-0 h-full flex-col relative`}
      >
        {/* Top room header */}
        <header className="h-16 px-3 md:px-5 flex items-center justify-between gap-3 bg-white dark:bg-[#111820] border-b border-slate-200 dark:border-slate-800/90 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileShowChat(false)}
              aria-label="العودة لقائمة الغرف"
              title="قائمة الغرف"
              className="md:hidden h-10 w-10 rounded-xl flex items-center justify-center text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 shrink-0"
            >
              <ArrowRight className="h-5 w-5" />
            </button>

            <div className="h-9 w-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
              <Hash className="h-4 w-4" aria-hidden="true" />
            </div>

            <div className="min-w-0">
              <h1
                className="text-base font-bold text-slate-900 dark:text-slate-50 truncate leading-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {activeRoom ? activeRoom.name : 'SJ 14'}
              </h1>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                <span className="truncate">
                  <bdi>{activeRoom?.description || 'دردشة فورية'}</bdi>
                </span>
                <span className="hidden sm:inline" aria-hidden="true">
                  ·
                </span>
                <span className="hidden sm:inline tabular-nums shrink-0">
                  {onlineUsers.length} متصل
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => openDrawer('search')}
              title="البحث في الغرفة"
              aria-label="البحث في الغرفة"
              aria-pressed={drawerOpen && drawerTab === 'search'}
              className={`h-9 w-9 rounded-xl flex items-center justify-center transition-colors ${
                drawerOpen && drawerTab === 'search'
                  ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => openDrawer('members')}
              title="المتصلون الآن"
              aria-label="عرض المتصلين"
              aria-pressed={drawerOpen && drawerTab === 'members'}
              className={`h-9 w-9 rounded-xl flex items-center justify-center transition-colors ${
                drawerOpen && drawerTab === 'members'
                  ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Users className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => openDrawer('info')}
              title="تفاصيل الغرفة"
              aria-label="تفاصيل الغرفة"
              aria-pressed={drawerOpen && drawerTab === 'info'}
              className={`h-9 w-9 rounded-xl flex items-center justify-center transition-colors ${
                drawerOpen && drawerTab === 'info'
                  ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Info className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Connection / error banner (only shown on real issue) */}
        {(connectionState === 'reconnecting' || errorBanner) && (
          <div
            role="status"
            className={`px-4 py-2 text-xs font-medium flex items-center justify-between gap-3 shrink-0 ${
              errorBanner
                ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-200 border-b border-rose-200 dark:border-rose-900'
                : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border-b border-amber-200 dark:border-amber-900'
            }`}
          >
            <span>
              {errorBanner || 'انقطع الاتصال بالخادم، جارٍ إعادة الاتصال تلقائياً...'}
            </span>
            {errorBanner && (
              <button
                type="button"
                aria-label="إخفاء التنبيه"
                onClick={clearError}
                className="p-0.5 rounded hover:bg-rose-100 dark:hover:bg-rose-900"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Latest pinned message bar */}
        {latestPinned && (
          <div className="bg-white/90 dark:bg-[#111820]/90 border-b border-slate-200 dark:border-slate-800/90 px-4 md:px-5 py-2 flex items-center justify-between gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleJumpToMessage(latestPinned.id)}
              className="flex items-center gap-2 min-w-0 text-start hover:opacity-80 transition-opacity"
            >
              <Pin
                className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400 shrink-0"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold text-teal-700 dark:text-teal-400 shrink-0">
                رسالة مثبتة:
              </span>
              <span className="text-xs text-slate-700 dark:text-slate-300 truncate">
                {latestPinned.content}
              </span>
            </button>
            {pinnedMessages.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setDrawerTab('info');
                  setDrawerOpen(true);
                }}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap shrink-0 tabular-nums"
              >
                الكل ({pinnedMessages.length})
              </button>
            )}
          </div>
        )}

        {/* Message stream */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto chat-scroll py-5 space-y-6"
          data-testid="message-stream"
        >
          {!hasLoaded ? (
            <div className="px-6 py-10 space-y-5 animate-pulse" aria-label="جارٍ تحميل الرسائل">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
                  <div className="space-y-2 w-2/3">
                    <div className="h-3 w-28 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-12 w-full rounded-2xl bg-slate-200 dark:bg-slate-800" />
                  </div>
                </div>
              ))}
            </div>
          ) : groupedMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12">
              <div className="h-12 w-12 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center mb-3">
                <MessageSquare className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2
                className="text-lg font-bold text-slate-900 dark:text-slate-100"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                بداية غرفة {activeRoom?.name}
              </h2>
              <p className="mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                لا توجد رسائل هنا بعد. اكتب أول رسالة لبدء المحادثة الفورية مع الأعضاء.
              </p>
            </div>
          ) : (
            groupedMessages.map((group) => (
              <section key={group.dateKey} aria-label={group.label} className="space-y-5">
                <div className="flex items-center gap-3 px-4 md:px-6">
                  <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {group.label}
                  </span>
                  <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                </div>

                {group.clusters.map((cluster) => (
                  <MessageClusterRow
                    key={cluster.id}
                    cluster={cluster}
                    currentUserId={user.id}
                    highlightedId={highlightedId}
                    onReply={(msg) => {
                      setEditingMessage(null);
                      setReplyTo(msg);
                    }}
                    onStartEdit={(msg) => {
                      setReplyTo(null);
                      setEditingMessage(msg);
                    }}
                    onDelete={(messageId) => deleteMessage(activeRoomId, messageId)}
                    onToggleReaction={(messageId, emoji) =>
                      toggleReaction(activeRoomId, messageId, emoji)
                    }
                    onTogglePin={(messageId) => togglePin(activeRoomId, messageId)}
                    onJumpToMessage={handleJumpToMessage}
                  />
                ))}
              </section>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Scroll to bottom button */}
        {showScrollBottom && (
          <button
            type="button"
            aria-label="الانتقال إلى أحدث رسالة"
            onClick={() => {
              messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
              setShowScrollBottom(false);
            }}
            className="absolute bottom-24 start-5 z-20 h-10 w-10 rounded-full bg-white dark:bg-[#16202A] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 shadow-md flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
        )}

        {/* Typing indicator line */}
        <div className="h-6 px-4 md:px-6 flex items-center text-xs text-slate-500 dark:text-slate-400 shrink-0">
          {typingText && <span role="status">{typingText}</span>}
        </div>

        {/* Composer */}
        <MessageComposer
          roomName={activeRoom?.name || 'عام'}
          replyTo={replyTo}
          editingMessage={editingMessage}
          onCancelContext={() => {
            setReplyTo(null);
            setEditingMessage(null);
          }}
          onSend={(content) => {
            sendMessage(
              activeRoomId,
              content,
              replyTo
                ? {
                    id: replyTo.id,
                    authorName: replyTo.authorName,
                    content: replyTo.content.slice(0, 120),
                  }
                : undefined
            );
            setReplyTo(null);
          }}
          onSaveEdit={(messageId, content) => {
            editMessage(activeRoomId, messageId, content);
            setEditingMessage(null);
          }}
          onTyping={(isTyping) => notifyTyping(activeRoomId, isTyping)}
        />
      </main>

      {/* Optional Info / Members / Search Drawer */}
      <InfoDrawer
        isOpen={drawerOpen}
        activeTab={drawerTab}
        room={activeRoom}
        messages={messages}
        onlineUsers={onlineUsers}
        onTabChange={setDrawerTab}
        onClose={() => setDrawerOpen(false)}
        onJumpToMessage={handleJumpToMessage}
        onTogglePin={(messageId) => togglePin(activeRoomId, messageId)}
      />

      {/* Modals */}
      <CreateRoomModal
        isOpen={createRoomOpen}
        existingNames={rooms.map((r) => r.name)}
        onClose={() => setCreateRoomOpen(false)}
        onCreate={createRoom}
      />

      <ProfileModal
        isOpen={profileOpen}
        user={user}
        onClose={() => setProfileOpen(false)}
        onSave={updateProfile}
      />
    </div>
  );
}
