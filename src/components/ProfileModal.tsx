import { useEffect, useState, type FormEvent } from 'react';
import { X, Check } from 'lucide-react';
import type { AvatarColor, UserProfile } from '../types/chat';
import {
  AVATAR_COLOR_OPTIONS,
  USER_NAME_MAX_LENGTH,
  validateUserName,
} from '../lib/chatLogic';
import { Avatar } from './Avatar';

interface ProfileModalProps {
  isOpen: boolean;
  user: UserProfile;
  onClose: () => void;
  onSave: (next: UserProfile) => void;
}

export function ProfileModal({ isOpen, user, onClose, onSave }: ProfileModalProps) {
  const [name, setName] = useState(user.name);
  const [status, setStatus] = useState(user.status);
  const [color, setColor] = useState<AvatarColor>(user.color);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setName(user.name);
      setStatus(user.status);
      setColor(user.color);
      setError(null);
    }
  }, [isOpen, user]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const check = validateUserName(name);
    if (!check.valid) {
      setError(check.error || 'الاسم غير صالح.');
      return;
    }
    onSave({
      ...user,
      name: check.value,
      status: status.trim().slice(0, 60) || 'متاح للدردشة',
      color,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2
            id="profile-modal-title"
            className="text-base font-bold text-slate-900 dark:text-slate-100"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            إعدادات الملف الشخصي
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق إعدادات الملف الشخصي"
            className="h-9 w-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          <div className="flex items-center gap-3.5">
            <Avatar name={name || user.name} color={color} size="lg" isOnline />
            <div className="min-w-0">
              <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {name.trim() || 'اسم العرض'}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {status.trim() || 'متاح للدردشة'}
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-name-input"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
            >
              الاسم الظاهر
            </label>
            <input
              id="profile-name-input"
              type="text"
              autoFocus
              value={name}
              maxLength={USER_NAME_MAX_LENGTH}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1117] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
            {error && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="profile-status-input"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
            >
              الحالة الشخصية
            </label>
            <input
              id="profile-status-input"
              type="text"
              value={status}
              maxLength={60}
              onChange={(e) => setStatus(e.target.value)}
              placeholder="مثال: متاح للدردشة"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1117] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-2">
              لون الصورة الرمزية
            </span>
            <div className="flex items-center gap-2.5 flex-wrap">
              {AVATAR_COLOR_OPTIONS.map((option) => {
                const selected = option.id === color;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-label={`اختيار اللون ${option.label}`}
                    aria-pressed={selected}
                    onClick={() => setColor(option.id)}
                    className={`h-9 w-9 rounded-full ${option.bgClass} ${option.textClass} flex items-center justify-center transition-transform ${
                      selected
                        ? 'ring-2 ring-offset-2 ring-teal-600 dark:ring-offset-[#111820] scale-105'
                        : 'hover:scale-105 opacity-85 hover:opacity-100'
                    }`}
                  >
                    {selected && <Check className="h-4 w-4" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              حفظ التغييرات
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
