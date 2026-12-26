import { useEffect, useRef, useState, type RefObject } from 'react';
import { ArrowUpDown, Check, ChevronDown, RotateCcw, Search, X } from 'lucide-react';
import type { SortOption } from '../../types/songbook';

interface SearchFilterBarProps {
  searchInputRef?: RefObject<HTMLInputElement | null>;
  query: string;
  onQueryChange: (val: string) => void;
  difficultyFilter: number | null;
  onDifficultyChange: (val: number | null) => void;
  moodFilter: string | null;
  onMoodChange: (val: string | null) => void;
  sortBy: SortOption;
  onSortChange: (val: SortOption) => void;
  elevated?: boolean;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

const DIFFICULTY_LEVELS = [1, 2, 3, 4, 5] as const;

const SORT_OPTIONS: Array<{ value: SortOption; label: string; desc: string }> = [
  { value: 'recommended', label: '추천 · 신곡순', desc: '최근 추가곡 우선' },
  { value: 'newest', label: '최신 추가순', desc: '최근 등록한 순' },
  { value: 'title', label: '제목순', desc: '가나다 / ABC' },
  { value: 'artist', label: '아티스트순', desc: '가수 이름순' },
];

export function SearchFilterBar({
  searchInputRef,
  query,
  onQueryChange,
  difficultyFilter,
  onDifficultyChange,
  moodFilter,
  onMoodChange,
  sortBy,
  onSortChange,
  elevated = false,
  hasActiveFilters,
  onResetFilters,
}: SearchFilterBarProps) {
  const [sortOpen, setSortOpen] = useState(false);
  const sortMenuRef = useRef<HTMLDivElement | null>(null);

  const currentSort =
    SORT_OPTIONS.find((opt) => opt.value === sortBy) ?? SORT_OPTIONS[0];

  useEffect(() => {
    if (!sortOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target as Node)) {
        setSortOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSortOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [sortOpen]);

  return (
    <div
      className="sticky top-0 z-20 px-5 sm:px-8 py-3 space-y-2.5 backdrop-blur-xl transition-shadow duration-200"
      style={{
        backgroundColor: elevated ? 'var(--glass-bar)' : 'transparent',
        boxShadow: elevated ? '0 8px 24px rgba(0, 0, 0, 0.12)' : 'none',
      }}
    >
      <div className="flex items-center gap-2.5">
        {/* Clean Spotify-Grade Search Input */}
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
            className="w-full h-10 pl-10 pr-9 rounded-full text-[13px] transition-colors border border-transparent focus:border-[var(--border-strong)]"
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

        {/* Optional Active Tag Chip (only appears if a user clicks a #mood tag in a row) */}
        {moodFilter && (
          <button
            type="button"
            onClick={() => onMoodChange(null)}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-xs font-semibold cursor-pointer shrink-0 transition-colors"
            style={{
              backgroundColor: 'rgba(var(--accent-rgb), 0.14)',
              color: 'var(--accent)',
            }}
          >
            <span>#{moodFilter}</span>
            <X className="w-3 h-3" />
          </button>
        )}

        {/* Right Controls: Custom Elevated Sort Dropdown + Reset */}
        <div className="flex items-center gap-2 ml-auto shrink-0">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 h-9 px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer hover:bg-[var(--chip-hover)] whitespace-nowrap"
              style={{
                backgroundColor: 'var(--chip-bg)',
                color: 'var(--accent)',
              }}
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">초기화</span>
            </button>
          )}

          <div ref={sortMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setSortOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={sortOpen}
              aria-label="정렬 기준 선택"
              className="inline-flex items-center gap-2 h-10 pl-3.5 pr-3 rounded-full text-xs font-bold border transition-[background-color,border-color,box-shadow] duration-150 cursor-pointer whitespace-nowrap hover:bg-[var(--chip-hover)]"
              style={{
                backgroundColor: sortOpen ? 'var(--bg-panel)' : 'var(--bg-elevated)',
                borderColor: sortOpen ? 'rgba(var(--accent-rgb), 0.55)' : 'var(--border-subtle)',
                color: 'var(--text-primary)',
                boxShadow: sortOpen ? '0 4px 16px rgba(var(--accent-rgb), 0.14)' : undefined,
              }}
            >
              <ArrowUpDown className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
              <span>{currentSort.label}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                  sortOpen ? 'rotate-180' : ''
                }`}
                style={{ color: 'var(--text-muted)' }}
              />
            </button>

            {sortOpen && (
              <div
                role="listbox"
                aria-label="정렬 기준"
                className="absolute right-0 mt-2 w-48 rounded-2xl p-1.5 border z-40 animate-modal-in"
                style={{
                  backgroundColor: 'var(--bg-panel)',
                  borderColor: 'var(--border-strong)',
                  boxShadow: 'var(--shadow-soft)',
                }}
              >
                {SORT_OPTIONS.map((opt) => {
                  const active = opt.value === sortBy;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        onSortChange(opt.value);
                        setSortOpen(false);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer hover:bg-[var(--bg-hover)]"
                      style={{
                        backgroundColor: active ? 'rgba(var(--accent-rgb), 0.12)' : undefined,
                      }}
                    >
                      <div className="min-w-0">
                        <div
                          className="text-xs font-bold leading-tight"
                          style={{ color: active ? 'var(--accent)' : 'var(--text-primary)' }}
                        >
                          {opt.label}
                        </div>
                        <div
                          className="text-[11px] mt-0.5 leading-tight"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {opt.desc}
                        </div>
                      </div>
                      {active && (
                        <Check
                          className="w-4 h-4 shrink-0 stroke-[2.5]"
                          style={{ color: 'var(--accent)' }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dedicated Clean Difficulty Filter Buttons */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        <span
          className="text-[11px] font-bold mr-1 shrink-0 select-none"
          style={{ color: 'var(--text-muted)' }}
        >
          난이도
        </span>
        <button
          type="button"
          onClick={() => onDifficultyChange(null)}
          className="px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 hover:bg-[var(--chip-hover)]"
          style={{
            backgroundColor: difficultyFilter === null ? 'var(--text-primary)' : 'var(--chip-bg)',
            color: difficultyFilter === null ? 'var(--bg-panel)' : 'var(--text-secondary)',
          }}
        >
          전체
        </button>
        {DIFFICULTY_LEVELS.map((lv) => {
          const active = difficultyFilter === lv;
          return (
            <button
              key={lv}
              type="button"
              onClick={() => onDifficultyChange(active ? null : lv)}
              aria-pressed={active}
              aria-label={`난이도 ${lv}단계`}
              className="px-2.5 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 hover:bg-[var(--chip-hover)]"
              style={{
                backgroundColor: active ? 'var(--accent)' : 'var(--chip-bg)',
                color: active ? 'var(--accent-on)' : 'var(--accent)',
              }}
            >
              {'★'.repeat(lv)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
