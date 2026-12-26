import type { PorongiMood } from '../../types/songbook';

interface PorongiStickerProps {
  mood: PorongiMood;
  alt?: string;
  className?: string;
  /** Zoom slightly to counter animation headroom in the square WebP canvas */
  framed?: boolean;
}

const PORONGI_SRC: Record<PorongiMood, string> = {
  idle: './images/porongi/idle.webp',
  heart: './images/porongi/heart.webp',
  party: './images/porongi/party.webp',
  cheese: './images/porongi/cheese.webp',
  tears: './images/porongi/tears.webp',
  faint: './images/porongi/faint.webp',
  bonk: './images/porongi/bonk.webp',
  rage: './images/porongi/rage.webp',
};

export function PorongiSticker({
  mood,
  alt = '포롱이',
  className = 'w-10 h-10',
  framed = true,
}: PorongiStickerProps) {
  return (
    <img
      src={PORONGI_SRC[mood]}
      alt={alt}
      loading="lazy"
      draggable={false}
      className={`select-none object-contain pointer-events-none ${
        framed ? 'scale-[1.24] -translate-y-[4%]' : ''
      } ${className}`}
    />
  );
}
