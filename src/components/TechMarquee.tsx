import React, { useMemo } from 'react';
import { useCmsPortfolio } from '../context/CmsContext';

/**
 * Horizontal tech marquee displaying real technologies from the portfolio/CMS.
 * Pauses smoothly on hover/focus and stays static under prefers-reduced-motion or low-power mode.
 */
export const TechMarquee: React.FC = () => {
  const { portfolio } = useCmsPortfolio();

  const items = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const cat of portfolio.skillCategories) {
      for (const skill of cat.skills) {
        const name = skill.name.trim();
        if (!name) continue;
        const key = name.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          list.push(name);
        }
      }
    }
    return list;
  }, [portfolio.skillCategories]);

  if (items.length === 0) return null;

  return (
    <div
      aria-label="Core technologies marquee"
      className="console-marquee-wrap relative w-full overflow-hidden border-y border-[var(--border-subtle)] bg-[var(--bg-canvas-subtle)] py-3.5 select-none"
    >
      <div className="console-marquee-track items-center gap-0">
        {[0, 1].map((dupIdx) => (
          <div
            key={dupIdx}
            aria-hidden={dupIdx === 1}
            className="flex items-center shrink-0"
          >
            {items.map((tech, idx) => (
              <span
                key={`${dupIdx}-${tech}-${idx}`}
                className="inline-flex items-center gap-5 pr-5 font-mono text-xs uppercase tracking-[0.12em] text-[var(--text-muted)] whitespace-nowrap"
              >
                <span className="hover:text-[var(--text-primary)] transition-colors">
                  {tech}
                </span>
                <span
                  aria-hidden="true"
                  className="inline-block w-1.5 h-1.5 bg-[var(--text-accent)] opacity-75"
                />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
