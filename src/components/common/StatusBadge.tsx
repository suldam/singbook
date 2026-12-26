import type { SongStatus } from '../../types/songbook';
import { STATUS_META } from '../../types/songbook';

interface StatusBadgeProps {
  status: SongStatus;
  /** In Spotify track rows, only render exceptions (1절 / 연습 / 스페셜) like Spotify's E badge */
  onlySpecial?: boolean;
  subtle?: boolean;
  isLight?: boolean;
}

export function StatusBadge({
  status,
  onlySpecial = false,
  subtle = false,
  isLight = false,
}: StatusBadgeProps) {
  if (onlySpecial && status === 'ready') return null;

  const meta = STATUS_META[status];

  if (subtle) {
    // Spotify "E" explicit-style compact micro-badge for inline track metadata
    const styles: Record<SongStatus, { bg: string; fg: string }> = isLight
      ? {
          ready: { bg: 'rgba(24,24,27,0.08)', fg: '#52525b' },
          one_verse: { bg: 'rgba(217,119,6,0.14)', fg: '#b45309' },
          practicing: { bg: 'rgba(2,132,199,0.12)', fg: '#0369a1' },
          special: { bg: 'rgba(var(--accent-rgb), 0.16)', fg: 'var(--accent)' },
        }
      : {
          ready: { bg: 'rgba(255,255,255,0.12)', fg: '#b3b3b3' },
          one_verse: { bg: 'rgba(251,191,36,0.16)', fg: '#fcd34d' },
          practicing: { bg: 'rgba(56,189,248,0.15)', fg: '#7dd3fc' },
          special: { bg: 'rgba(var(--accent-rgb), 0.18)', fg: 'var(--accent)' },
        };

    const st = styles[status];
    return (
      <span
        className="inline-flex items-center px-1.5 py-[1px] rounded-[3px] text-[10px] font-bold tracking-tight whitespace-nowrap shrink-0 leading-4"
        style={{ backgroundColor: st.bg, color: st.fg }}
        title={meta.description}
      >
        {meta.shortLabel}
      </span>
    );
  }

  // Full detail pill (used inside DetailPanel, RulesModal, Admin)
  const fullStyles: Record<SongStatus, { bg: string; fg: string }> = isLight
    ? {
        ready: { bg: 'rgba(16,185,129,0.12)', fg: '#047857' },
        one_verse: { bg: 'rgba(217,119,6,0.13)', fg: '#b45309' },
        practicing: { bg: 'rgba(2,132,199,0.12)', fg: '#0369a1' },
        special: { bg: 'rgba(var(--accent-rgb), 0.15)', fg: 'var(--accent)' },
      }
    : {
        ready: { bg: 'rgba(52,211,153,0.14)', fg: '#6ee7b7' },
        one_verse: { bg: 'rgba(251,191,36,0.15)', fg: '#fcd34d' },
        practicing: { bg: 'rgba(56,189,248,0.15)', fg: '#7dd3fc' },
        special: { bg: 'rgba(var(--accent-rgb), 0.18)', fg: 'var(--accent)' },
      };

  const st = fullStyles[status];
  return (
    <span
      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap"
      style={{ backgroundColor: st.bg, color: st.fg }}
      title={meta.description}
    >
      {meta.label}
    </span>
  );
}
