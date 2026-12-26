import { useEffect, useState } from 'react';
import type { Song } from '../../types/songbook';
import { extractYouTubeMeta, getGeneratedSleeve, getSongCoverImage } from '../../utils/coverArt';

interface CoverThumbnailProps {
  song: Song;
  size?: 'sm' | 'md' | 'lg';
  isActive?: boolean;
}

const SIZE_CLASSES = {
  sm: 'w-10 h-10 rounded-[5px]',
  md: 'w-12 h-12 rounded-[6px]',
  lg: 'w-full aspect-square rounded-xl',
};

export function CoverThumbnail({ song, size = 'sm', isActive = false }: CoverThumbnailProps) {
  const preferLarge = size === 'lg';
  const primaryUrl = getSongCoverImage(song, preferLarge);
  const fallbackYtUrl = preferLarge ? extractYouTubeMeta(song.youtubeUrl)?.thumbnailUrl ?? null : null;

  const [src, setSrc] = useState<string | null>(primaryUrl);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setSrc(primaryUrl);
    setFailed(false);
  }, [primaryUrl]);

  const sleeve = getGeneratedSleeve(song);
  const showImage = Boolean(src && !failed);

  const handleImgError = () => {
    if (src && fallbackYtUrl && src !== fallbackYtUrl) {
      setSrc(fallbackYtUrl);
    } else {
      setFailed(true);
    }
  };

  return (
    <div
      className={`relative shrink-0 overflow-hidden select-none flex items-center justify-center ${SIZE_CLASSES[size]}`}
      style={{
        boxShadow: 'inset 0 0 0 1px var(--img-ring)',
        background: showImage
          ? '#18181b'
          : `linear-gradient(145deg, ${sleeve.bgFrom} 0%, ${sleeve.bgTo} 100%)`,
      }}
    >
      {showImage ? (
        <img
          src={src!}
          alt={`${song.title} 커버`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={handleImgError}
          className="w-full h-full object-cover object-center"
        />
      ) : (
        /* Refined Editorial Vinyl Sleeve Artwork */
        <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id={`glow-${song.id}`} cx="80%" cy="20%" r="75%">
                <stop offset="0%" stopColor={sleeve.accent} stopOpacity="0.28" />
                <stop offset="100%" stopColor={sleeve.accent} stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="100" height="100" fill={`url(#glow-${song.id})`} />
            {sleeve.variant === 0 && (
              <>
                <circle cx="78" cy="78" r="42" fill="none" stroke={sleeve.accent} strokeOpacity="0.16" strokeWidth="1" />
                <circle cx="78" cy="78" r="28" fill="none" stroke="#ffffff" strokeOpacity="0.08" strokeWidth="0.8" />
                <circle cx="78" cy="78" r="10" fill={sleeve.accent} fillOpacity="0.14" />
              </>
            )}
            {sleeve.variant === 1 && (
              <>
                <circle cx="50" cy="50" r="38" fill="none" stroke="#ffffff" strokeOpacity="0.08" strokeWidth="1" />
                <circle cx="50" cy="50" r="26" fill="none" stroke={sleeve.accent} strokeOpacity="0.2" strokeWidth="0.9" />
              </>
            )}
            {sleeve.variant === 2 && (
              <>
                <line x1="0" y1="82" x2="100" y2="54" stroke={sleeve.accent} strokeOpacity="0.22" strokeWidth="1" />
                <line x1="0" y1="90" x2="100" y2="62" stroke="#ffffff" strokeOpacity="0.08" strokeWidth="0.8" />
              </>
            )}
          </svg>

          <span
            className={`relative z-10 font-display font-semibold tracking-tight ${
              size === 'lg' ? 'text-5xl' : size === 'md' ? 'text-sm' : 'text-[13px]'
            }`}
            style={{ color: sleeve.accent }}
            aria-hidden="true"
          >
            {sleeve.monogram}
          </span>
        </div>
      )}

      {/* Subtle neutral inner edge outline (no colored fringe) */}
      <span
        className="pointer-events-none absolute inset-0 rounded-[inherit]"
        style={{ boxShadow: 'inset 0 0 0 1px var(--img-ring)' }}
      />

      {isActive && (
        <div className="absolute inset-0 bg-black/50 flex items-end justify-center gap-[3px] pb-2">
          <span className="w-[2.5px] h-3 rounded-full bg-[var(--accent)] eq-bar-1" />
          <span className="w-[2.5px] h-4 rounded-full bg-white eq-bar-2" />
          <span className="w-[2.5px] h-2.5 rounded-full bg-[var(--accent)] eq-bar-3" />
        </div>
      )}
    </div>
  );
}
