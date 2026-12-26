import { ArrowUpDown, RotateCcw, Search, X } from 'lucide-react';
import type { RefObject } from 'react';
import type { SongLanguage, SongStatus, SortOption, ThemeMode } from '../../types/songbook';
import { LANGUAGE_LABELS, STATUS_META } from '../../types/songbook';

interface SearchFilterBarProps {
  searchInputRef?: RefObject<HTMLInputElement | null>;
  query: string;
  onQueryChange: (val: string) => void;
  languageFilter: SongLanguage | 'ALL';
  onLanguageChange: (val: SongLanguage | 'ALL') => void;
  statusFilter: SongStatus | 'ALL';
  onStatusChange: (val: SongStatus | 'ALL') => void;
  moodFilter: string | null;
  onMoodChange: (val: string | null) => void;
  availableMoods: string[];
  sortBy: SortOption;
  onSortChange: (val: SortOption) => void;
  mode: ThemeMode;
  elevated?: boolean;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

const LANGUAGES: Array<SongLanguage | 'ALL'> = ['ALL', 'KR', 'JP', 'EN', 'ETC'];
const STATUSES: SongStatus[] = ['ready', 'one_verse', 'practicing', 'special'];

export function SearchFilterBar({
  searchInputRef,
  query,
  onQueryChange,
  languageFilter,
  onLanguageChange,
  statusFilter,
  onStatusChange,
  moodFilter,
  onMoodChange,
  availableMoods,
  sortBy,
  onSortChange,
  mode,
  elevated = false,
  hasActiveFilters,
  onResetFilters,
}: SearchFilterBarProps) {
  const activePillBg = mode === 'dark' ? '#ffffff' : '#18181b';
  const activePillFg = mode === 'dark' ? '#121212' : '#ffffff';

  return (
    <div
      className="sticky top-0 z-20 px-5 sm:px-8 py-3 backdrop-blur-xl space-y-2.5 transition-shadow duration-200"
      style={{
        backgroundColor: elevated ? 'var(--glass-bar)' : 'transparent',
        boxShadow: elevated ? '0 8px 24px rgba(0, 0, 0, 0.24)' : 'none',
      }}
    >
      {/* Top Row: Clean Spotify Search + Quiet Sort */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="곡명, 가수, 초성(ㅂㅍㅈ), 원제 검색"
            aria-label="노래 검색"
            className="w-full pl-10 pr-9 py-2 rounded-full text-[13px] transition-colors border border-transparent focus:border-[var(--border-strong)]"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
            }}
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="검색어 지우기"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center hover:bg-[var(--chip-hover)] cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 sm:ml-auto">
          <div
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium"
            style={{
              backgroundColor: 'var(--chip-bg)',
              color: 'var(--text-secondary)',
            }}
          >
            <ArrowUpDown className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              aria-label="정렬 기준"
              className="bg-transparent outline-none text-xs font-semibold cursor-pointer pr-1"
              style={{ color: 'var(--text-primary)' }}
            >
              <option value="recommended" style={{ backgroundColor: 'var(--bg-panel)' }}>
                추천순
              </option>
              <option value="newest" style={{ backgroundColor: 'var(--bg-panel)' }}>
                최신 추가순
              </option>
              <option value="title" style={{ backgroundColor: 'var(--bg-panel)' }}>
                제목순
              </option>
              <option value="artist" style={{ backgroundColor: 'var(--bg-panel)' }}>
                아티스트순
              </option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer hover:bg-[var(--chip-hover)] whitespace-nowrap"
              style={{
                backgroundColor: 'var(--chip-bg)',
                color: 'var(--accent)',
              }}
            >
              <RotateCcw className="w-3 h-3" />
              <span>초기화</span>
            </button>
          )}
        </div>
      </div>

      {/* Spotify-Authentic Clean Pill Strip (Active = High-Contrast Neutral White/Charcoal) */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pr-6 [mask-image:linear-gradient(to_right,black_92%,transparent_100%)]">
        {LANGUAGES.map((lang) => {
          const active = languageFilter === lang;
          return (
            <button
              key={lang}
              type="button"
              onClick={() => onLanguageChange(lang)}
              className="px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap hover:bg-[var(--chip-hover)]"
              style={{
                backgroundColor: active ? activePillBg : 'var(--chip-bg)',
                color: active ? activePillFg : 'var(--text-secondary)',
              }}
            >
              {lang === 'ALL' ? '전체' : LANGUAGE_LABELS[lang]}
            </button>
          );
        })}

        {STATUSES.map((st) => {
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => onStatusChange(active ? 'ALL' : st)}
              className="px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap hover:bg-[var(--chip-hover)]"
              style={{
                backgroundColor: active ? activePillBg : 'var(--chip-bg)',
                color: active ? activePillFg : 'var(--text-secondary)',
              }}
            >
              {STATUS_META[st].shortLabel}
            </button>
          );
        })}

        {availableMoods.slice(0, 7).map((mood) => {
          const active = moodFilter === mood;
          return (
            <button
              key={mood}
              type="button"
              onClick={() => onMoodChange(active ? null : mood)}
              className="px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap hover:bg-[var(--chip-hover)]"
              style={{
                backgroundColor: active ? activePillBg : 'var(--chip-bg)',
                color: active ? activePillFg : 'var(--text-muted)',
              }}
            >
              #{mood}
            </button>
          );
        })}
      </div>
    </div>
  );
}
