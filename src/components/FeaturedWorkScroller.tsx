import React, { useRef, useState, useEffect, useCallback } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Github, ExternalLink } from 'lucide-react';
import type { CmsProject } from '../types/cms';
import { getProjectWebpSrcSet } from '../utils/responsiveImage';
import { navigateWithViewTransition } from '../utils/viewTransition';

interface FeaturedWorkScrollerProps {
  projects: CmsProject[];
  onOpenProjectModal?: (project: CmsProject) => void;
  onNavigate?: (path: string) => void;
}

/**
 * 01 — WORK Selected Showcase
 * Desktop: horizontal scrollable numbered card rail with progress bar & ArrowLeft/ArrowRight nav.
 * Mobile: crisp vertical stack. Each card links to /work/:slug with View Transitions API.
 */
export const FeaturedWorkScroller: React.FC<FeaturedWorkScrollerProps> = ({
  projects,
  onNavigate,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);

  const visibleProjects = projects.slice(0, 8);
  const count = visibleProjects.length;

  const updateProgress = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 4) {
      setScrollProgress(0);
      setActiveIndex(0);
      return;
    }
    const pct = Math.min(1, Math.max(0, el.scrollLeft / maxScroll));
    setScrollProgress(pct);
    const approxIdx = Math.round(pct * (count - 1));
    setActiveIndex(Math.min(count - 1, Math.max(0, approxIdx)));
  }, [count]);

  useEffect(() => {
    updateProgress();
    window.addEventListener('resize', updateProgress, { passive: true });
    return () => window.removeEventListener('resize', updateProgress);
  }, [updateProgress]);

  const scrollToIndex = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(count - 1, idx));
      setActiveIndex(clamped);
      const el = trackRef.current;
      if (!el) return;
      const card = el.children[clamped] as HTMLElement | undefined;
      if (card) {
        el.scrollTo({
          left: Math.max(0, card.offsetLeft - 8),
          behavior: 'smooth',
        });
      }
    },
    [count]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      scrollToIndex(activeIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      scrollToIndex(activeIndex - 1);
    }
  };

  const handleCaseStudyClick = (e: React.MouseEvent<HTMLAnchorElement>, slug: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigateWithViewTransition(`/work/${slug}`, onNavigate);
  };

  if (count === 0) return null;

  return (
    <div
      className="mb-14 space-y-5"
      role="region"
      aria-label="Selected work horizontal showcase"
      onKeyDown={handleKeyDown}
    >
      {/* Controls & Progress */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-4">
          <span className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--text-accent)] font-semibold tabular-nums">
            {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
          <div
            aria-hidden="true"
            className="hidden md:block w-36 lg:w-56 h-[2px] bg-[var(--border-subtle)] relative overflow-hidden"
          >
            <div
              className="h-full bg-[#FF5B2E] origin-left transition-transform duration-200"
              style={{
                transform: `scaleX(${Math.max(1 / count, scrollProgress || 1 / count)})`,
              }}
            />
          </div>
          <span className="hidden lg:inline font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--text-muted)]">
            Use ← → keys or scroll
          </span>
        </div>

        <div className="hidden md:flex items-center gap-2">
          <button
            type="button"
            data-testid="work-scroller-prev"
            aria-label="Previous featured project"
            disabled={activeIndex === 0}
            onClick={() => scrollToIndex(activeIndex - 1)}
            className="w-10 h-10 rounded-[2px] border border-[var(--border-medium)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--text-accent)] hover:text-[var(--text-accent)] disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            data-testid="work-scroller-next"
            aria-label="Next featured project"
            disabled={activeIndex >= count - 1}
            onClick={() => scrollToIndex(activeIndex + 1)}
            className="w-10 h-10 rounded-[2px] border border-[var(--border-medium)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--text-accent)] hover:text-[var(--text-accent)] disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Desktop horizontal snap rail / Mobile vertical stack */}
      <div
        ref={trackRef}
        onScroll={updateProgress}
        tabIndex={0}
        aria-label="Scrollable project cards"
        className="console-no-scrollbar flex flex-col md:flex-row gap-5 md:overflow-x-auto md:snap-x md:snap-mandatory pb-2 outline-none"
      >
        {visibleProjects.map((project, idx) => {
          const indexStr = String(idx + 1).padStart(2, '0');
          const webpSrcSet = getProjectWebpSrcSet(project.image);
          const externalHref = project.liveUrl || project.githubUrl;
          const isLive = Boolean(project.liveUrl);

          return (
            <article
              key={project.id}
              data-testid={`featured-work-card-${project.id}`}
              className="console-card md:shrink-0 md:w-[540px] lg:w-[640px] md:snap-start flex flex-col overflow-hidden group hover:border-[var(--border-accent)] transition-colors"
            >
              {/* Image preview */}
              <a
                href={`/work/${project.id}`}
                onClick={(e) => handleCaseStudyClick(e, project.id)}
                data-cursor-label="VIEW"
                className="relative block aspect-[16/9] overflow-hidden bg-[var(--bg-surface)] border-b border-[var(--border-subtle)]"
              >
                <picture className="block w-full h-full">
                  {webpSrcSet && (
                    <source
                      type="image/webp"
                      srcSet={webpSrcSet}
                      sizes="(max-width: 768px) 100vw, 640px"
                    />
                  )}
                  <img
                    src={project.image}
                    alt={`${project.title} preview`}
                    width={640}
                    height={360}
                    loading={idx < 2 ? 'eager' : 'lazy'}
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    style={{ viewTransitionName: `project-cover-${project.id}` }}
                  />
                </picture>
                <span className="absolute top-3 left-3 px-2.5 py-1 bg-[var(--bg-canvas)]/92 border border-[var(--border-medium)] text-[var(--text-accent)] font-mono text-xs font-semibold tracking-[0.12em]">
                  {indexStr}
                </span>
                {project.category && (
                  <span className="absolute top-3 right-3 px-2.5 py-1 bg-[var(--bg-canvas)]/92 border border-[var(--border-subtle)] text-[var(--text-primary)] font-mono text-[10px] uppercase tracking-[0.12em]">
                    {project.category}
                  </span>
                )}
              </a>

              {/* Body */}
              <div className="p-5 sm:p-6 flex flex-col flex-1 justify-between gap-5">
                <div className="space-y-2.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3
                      className="text-2xl sm:text-[1.75rem] font-extrabold tracking-tight text-[var(--text-primary)] leading-tight"
                      style={{ fontFamily: 'var(--font-heading)' }}
                    >
                      {project.title}
                    </h3>
                    {project.timeline && (
                      <span className="font-mono text-[11px] text-[var(--text-muted)] shrink-0">
                        {project.timeline}
                      </span>
                    )}
                  </div>

                  <p className="text-[15px] text-[var(--text-body)] leading-relaxed line-clamp-2">
                    {project.tagline}
                  </p>

                  {/* Stack chips (pill shapes only for chips) */}
                  <div className="pt-1 flex flex-wrap gap-1.5">
                    {project.technologies.slice(0, 4).map((tech) => (
                      <span
                        key={tech}
                        className="px-2.5 py-0.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-body)] font-mono text-[11px]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Strictly 2 clean links: Case Study + Source/Live */}
                <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-4">
                  <a
                    href={`/work/${project.id}`}
                    onClick={(e) => handleCaseStudyClick(e, project.id)}
                    data-cursor-label="OPEN"
                    className="min-h-[44px] inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-accent)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    <span>Case study</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </a>

                  {externalHref && (
                    <a
                      href={externalHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.12em] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                    >
                      {isLive ? (
                        <>
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Live</span>
                        </>
                      ) : (
                        <>
                          <Github className="w-3.5 h-3.5" />
                          <span>Source</span>
                        </>
                      )}
                    </a>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
