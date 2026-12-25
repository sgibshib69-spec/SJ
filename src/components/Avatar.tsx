import type { AvatarColor } from '../types/chat';
import { getAvatarColorClasses, getInitials } from '../lib/chatLogic';

interface AvatarProps {
  name: string;
  color: AvatarColor;
  size?: 'sm' | 'md' | 'lg';
  isOnline?: boolean;
}

export function Avatar({ name, color, size = 'md', isOnline }: AvatarProps) {
  const sizeClass =
    size === 'sm'
      ? 'h-8 w-8 text-xs'
      : size === 'lg'
        ? 'h-12 w-12 text-base'
        : 'h-9 w-9 text-sm';

  return (
    <div className="relative shrink-0 inline-flex">
      <div
        aria-hidden="true"
        className={`${sizeClass} ${getAvatarColorClasses(
          color
        )} rounded-full flex items-center justify-center font-semibold select-none`}
      >
        {getInitials(name)}
      </div>
      {isOnline && (
        <span
          aria-label="متصل الآن"
          className="absolute bottom-0 start-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900"
        />
      )}
    </div>
  );
}
