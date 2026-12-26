import { Check } from 'lucide-react';
import type { PorongiMood } from '../../types/songbook';
import { PorongiSticker } from './PorongiSticker';

interface ToastProps {
  message: string | null;
  variant?: 'copy' | 'info';
  mood?: PorongiMood;
}

export function Toast({ message, variant = 'copy', mood }: ToastProps) {
  if (!message) return null;

  const stickerMood: PorongiMood = mood ?? (variant === 'copy' ? 'party' : 'idle');

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 left-1/2 z-50 animate-toast-in pointer-events-none px-4 max-w-[92vw]"
    >
      <div
        className="flex items-center gap-2.5 pl-2 pr-4 py-1.5 rounded-full text-[13px] font-bold"
        style={{
          backgroundColor: 'var(--accent)',
          color: 'var(--accent-on)',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.48)',
        }}
      >
        <span className="w-7 h-7 rounded-full bg-white/90 overflow-hidden flex items-center justify-center shrink-0">
          <PorongiSticker mood={stickerMood} className="w-7 h-7" />
        </span>
        <span className="truncate">{message}</span>
        {variant === 'copy' && <Check className="w-3.5 h-3.5 stroke-[2.8] shrink-0" />}
      </div>
    </div>
  );
}
