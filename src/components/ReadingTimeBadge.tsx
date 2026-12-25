import React, { useState, useMemo } from 'react';
import { Clock, ChevronDown, Check } from 'lucide-react';
import { calculateReadingTime } from '../utils/readingTime';

interface ReadingTimeBadgeProps {
  content: string | string[];
  defaultWpm?: number;
  className?: string;
}

export const ReadingTimeBadge: React.FC<ReadingTimeBadgeProps> = ({
  content,
  defaultWpm = 200,
  className = ''
}) => {
  const [wpm, setWpm] = useState<number>(defaultWpm);
  const [showWpmMenu, setShowWpmMenu] = useState<boolean>(false);

  const stats = useMemo(() => {
    return calculateReadingTime(content, wpm);
  }, [content, wpm]);

  const wpmOptions = [
    { label: 'Deep Read', rate: 150 },
    { label: 'Average (Default)', rate: 200 },
    { label: 'Fast Skim', rate: 250 }
  ];

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <button
        type="button"
        onClick={() => setShowWpmMenu((prev) => !prev)}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-medium rounded-xl bg-[var(--bg-surface)] hover:border-[var(--border-accent)] border border-[var(--border-subtle)] text-[var(--text-secondary)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-accent)] select-none"
        title={`Estimated reading time based on ${stats.wordCount} words at ${wpm} WPM. Click to adjust reading speed.`}
        aria-label={`Estimated Reading Time: ${stats.formatted} at ${wpm} words per minute`}
        aria-expanded={showWpmMenu}
      >
        <Clock className="w-3.5 h-3.5 theme-text-accent shrink-0" />
        <span className="text-[var(--text-secondary)] font-medium">Estimated Reading Time:</span>
        <span className="font-semibold text-[var(--text-primary)]">{stats.formatted}</span>
        <span className="text-[var(--text-muted)]">·</span>
        <span className="theme-text-accent font-mono text-[11px] font-semibold">{wpm} WPM</span>
        <ChevronDown className="w-3 h-3 text-[var(--text-muted)] ml-0.5" />
      </button>

      {/* Speed Adjustment Popover */}
      {showWpmMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowWpmMenu(false)}
          />
          <div className="absolute top-full left-0 mt-1.5 z-50 w-48 p-1.5 rounded-xl bg-[var(--bg-card-elevated)] border border-[var(--border-subtle)]">
            <div className="px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] font-semibold border-b border-[var(--border-subtle)] mb-1">
              Reading Speed (WPM)
            </div>
            {wpmOptions.map((opt) => (
              <button
                key={opt.rate}
                type="button"
                onClick={() => {
                  setWpm(opt.rate);
                  setShowWpmMenu(false);
                }}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-mono rounded-xl transition-colors cursor-pointer ${
                  wpm === opt.rate
                    ? 'theme-accent-soft font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                }`}
              >
                <span>{opt.label}</span>
                <span className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                  <span>{opt.rate} WPM</span>
                  {wpm === opt.rate && <Check className="w-3 h-3 theme-text-accent" />}
                </span>
              </button>
            ))}
            <div className="mt-1 pt-1 border-t border-[var(--border-subtle)] px-2 py-0.5 text-[10px] font-mono text-[var(--text-muted)]">
              Total words: ~{stats.wordCount}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
