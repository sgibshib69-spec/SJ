import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  ROOM_DESC_MAX_LENGTH,
  ROOM_NAME_MAX_LENGTH,
  validateRoomName,
} from '../lib/chatLogic';

interface CreateRoomModalProps {
  isOpen: boolean;
  existingNames: string[];
  onClose: () => void;
  onCreate: (name: string, description: string) => void;
}

export function CreateRoomModal({
  isOpen,
  existingNames,
  onClose,
  onCreate,
}: CreateRoomModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setDescription('');
      setError(null);
    }
  }, [isOpen]);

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
    const check = validateRoomName(name, existingNames);
    if (!check.valid) {
      setError(check.error || 'يرجى إدخال اسم غرفة صحيح.');
      return;
    }
    onCreate(check.value, description.trim().slice(0, ROOM_DESC_MAX_LENGTH));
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
        aria-labelledby="create-room-title"
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111820] border border-slate-200 dark:border-slate-800 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2
            id="create-room-title"
            className="text-base font-bold text-slate-900 dark:text-slate-100"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            إنشاء غرفة جديدة
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة إنشاء الغرفة"
            className="h-9 w-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label
              htmlFor="room-name-input"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
            >
              اسم الغرفة
            </label>
            <input
              id="room-name-input"
              type="text"
              autoFocus
              value={name}
              maxLength={ROOM_NAME_MAX_LENGTH}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="مثال: أفكار جديدة"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1117] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
            {error && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="room-desc-input"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
            >
              وصف مختصر
            </label>
            <textarea
              id="room-desc-input"
              rows={3}
              value={description}
              maxLength={ROOM_DESC_MAX_LENGTH}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="ما موضوع النقاش في هذه الغرفة؟"
              className="w-full resize-none rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1117] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums text-end">
              {description.length} / {ROOM_DESC_MAX_LENGTH}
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
              إنشاء الغرفة
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
