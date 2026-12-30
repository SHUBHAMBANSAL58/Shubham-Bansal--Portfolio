import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  ArrowUpRight,
  Presentation,
  Layers,
  Bookmark,
  BookmarkCheck,
} from 'lucide-react';
import { useCmsPortfolio } from '../context/CmsContext';
import { buildPresentationSlides, type PresentationSlide } from '../utils/portfolioUniverse';
import { useSavedProjects } from '../utils/savedProjects';

interface PresentationModeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProject: (projectId: string) => void;
}

export const PresentationModeModal: React.FC<PresentationModeModalProps> = ({
  isOpen,
  onClose,
  onSelectProject,
}) => {
  const { portfolio } = useCmsPortfolio();
  const { savedIds, toggleSaved } = useSavedProjects();
  const allSlides = useMemo(() => buildPresentationSlides(portfolio), [portfolio]);
  const [shortlistOnly, setShortlistOnly] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [imgErrorMap, setImgErrorMap] = useState<Record<string, boolean>>({});

  const savedProjectSlides = useMemo<PresentationSlide[]>(() => {
    if (savedIds.length === 0) return [];
    const savedSet = new Set(savedIds);
    return portfolio.projects
      .filter((p) => p.status === 'published' && savedSet.has(p.id))
      .sort((a, b) => savedIds.indexOf(a.id) - savedIds.indexOf(b.id))
      .map((proj) => ({
        id: `slide-saved-proj-${proj.id}`,
        kind: 'project',
        eyebrow: `${proj.category} · Shortlisted Build`,
        title: proj.title,
        subtitle: proj.tagline,
        summary: proj.solution || proj.description,
        highlights: proj.features.slice(0, 4),
        tags: proj.technologies.slice(0, 7),
        targetHref: '#projects',
        projectId: proj.id,
        imageUrl: proj.image,
      }));
  }, [portfolio.projects, savedIds]);

  const effectiveShortlistOnly = shortlistOnly && savedProjectSlides.length > 0;
  const slides = effectiveShortlistOnly ? savedProjectSlides : allSlides;

  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(0);
      setImgErrorMap({});
      setShortlistOnly(false);
    }
  }, [isOpen]);

  useEffect(() => {
    setCurrentIndex((prev) => Math.min(prev, Math.max(0, slides.length - 1)));
  }, [slides.length]);

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setCurrentIndex((prev) => Math.min(slides.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'auto';
    };
  }, [isOpen, onClose, slides.length]);

  if (!isOpen || typeof document === 'undefined' || slides.length === 0) return null;

  const slide = slides[Math.min(currentIndex, slides.length - 1)];
  const progressPct = Math.round(((currentIndex + 1) / slides.length) * 100);
  const hasImage = Boolean(slide.imageUrl) && !imgErrorMap[slide.id];
  const isSlideProject = slide.kind === 'project' && Boolean(slide.projectId);
  const isSlideSaved = Boolean(isSlideProject && slide.projectId && savedIds.includes(slide.projectId));

  const handleJumpToTarget = () => {
    onClose();
    if (slide.projectId && slide.kind === 'project') {
      onSelectProject(slide.projectId);
      return;
    }
    const targetId = slide.targetHref.replace(/^#/, '');
    setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  };

  return createPortal(
    <div
      data-testid="presentation-mode-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="presentation-slide-title"
      style={{ zIndex: 80 }}
      className="fixed inset-0 bg-slate-950/92 backdrop-blur-lg flex flex-col text-slate-100"
    >
      {/* Top Progress & Deck Bar */}
      <div className="px-4 sm:px-8 py-4 border-b border-slate-800/80 bg-slate-950/80 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-300 shrink-0">
            <Presentation className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-300 font-semibold">
              Presentation Mode · Slide {currentIndex + 1} of {slides.length}
            </div>
            <div className="text-xs text-slate-400 truncate">
              {portfolio.profile.name} — Interactive Portfolio Walkthrough
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {savedProjectSlides.length > 0 && (
            <button
              type="button"
              data-testid="presentation-shortlist-toggle"
              aria-pressed={effectiveShortlistOnly}
              onClick={() => {
                setShortlistOnly((prev) => !prev);
                setCurrentIndex(0);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                effectiveShortlistOnly
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
              }`}
            >
              <BookmarkCheck className={`w-3.5 h-3.5 ${effectiveShortlistOnly ? 'text-amber-300' : 'text-amber-400'}`} />
              <span className="hidden sm:inline">Shortlist Only</span>
              <span className="font-mono text-[11px] opacity-90">({savedProjectSlides.length})</span>
            </button>
          )}
          <span className="hidden md:inline text-[11px] font-mono text-slate-400">
            Use <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700">←</kbd>{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700">→</kbd> or{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700">ESC</kbd>
          </span>
          <button
            type="button"
            data-testid="presentation-close"
            onClick={onClose}
            aria-label="Exit Presentation Mode"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Exit Deck</span>
          </button>
        </div>
      </div>

      {/* Slim Progress Track */}
      <div className="h-1 w-full bg-slate-900 shrink-0">
        <div
          className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Main Slide Canvas */}
      <div className="flex-1 overflow-y-auto flex items-center justify-center p-4 sm:p-8 lg:p-12">
        <div className="w-full max-w-5xl rounded-2xl bg-slate-900/75 border border-slate-800/90 shadow-2xl p-6 sm:p-10 space-y-8">
          <div className={`grid grid-cols-1 ${hasImage ? 'lg:grid-cols-12' : ''} gap-8 items-center`}>
            <div className={`${hasImage ? 'lg:col-span-7' : ''} space-y-4`}>
              <span className="inline-block text-xs font-mono uppercase tracking-widest text-cyan-300 font-semibold">
                {slide.eyebrow}
              </span>
              <h2
                id="presentation-slide-title"
                className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-tight"
              >
                {slide.title}
              </h2>
              <p className="text-sm sm:text-base font-medium text-indigo-300">
                {slide.subtitle}
              </p>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                {slide.summary}
              </p>
            </div>

            {hasImage && (
              <div className="lg:col-span-5 rounded-xl overflow-hidden border border-slate-700/80 bg-slate-950 aspect-video lg:aspect-square max-h-72 lg:max-h-none mx-auto w-full">
                <img
                  src={slide.imageUrl}
                  alt={slide.title}
                  onError={() =>
                    setImgErrorMap((prev) => ({ ...prev, [slide.id]: true }))
                  }
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          {/* Stats Strip on Hero Slide */}
          {slide.stats && slide.stats.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {slide.stats.map((st, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800"
                >
                  <div className="text-xl sm:text-2xl font-bold font-mono text-white tabular-nums">
                    {st.value}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{st.label}</div>
                </div>
              ))}
            </div>
          )}

          {/* Key Highlights */}
          {slide.highlights.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-slate-800/80">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
                Key Takeaways
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {slide.highlights.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs sm:text-sm text-slate-200"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Technology / Topic Strip + Jump CTA */}
          <div className="pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-slate-300">
              {slide.tags.map((tag, idx) => (
                <React.Fragment key={tag}>
                  {idx > 0 && <span aria-hidden="true" className="text-slate-600">·</span>}
                  <span className="text-cyan-300">{tag}</span>
                </React.Fragment>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isSlideProject && slide.projectId && (
                <button
                  type="button"
                  data-testid="presentation-bookmark-btn"
                  aria-pressed={isSlideSaved}
                  onClick={() => toggleSaved(slide.projectId!)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    isSlideSaved
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-200 hover:bg-amber-500/30'
                      : 'bg-slate-950/80 border-slate-700 text-slate-200 hover:border-amber-400/60 hover:text-amber-200'
                  }`}
                >
                  {isSlideSaved ? (
                    <BookmarkCheck className="w-3.5 h-3.5 text-amber-300" />
                  ) : (
                    <Bookmark className="w-3.5 h-3.5" />
                  )}
                  <span>{isSlideSaved ? 'Saved' : 'Save'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleJumpToTarget}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shrink-0 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{slide.kind === 'project' ? 'Inspect Case Study' : 'Jump to Section'}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Slide Switcher & Controls */}
      <div className="px-4 sm:px-8 py-4 border-t border-slate-800/80 bg-slate-950/90 flex items-center justify-between gap-4 shrink-0">
        <button
          type="button"
          data-testid="presentation-prev"
          onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
          disabled={currentIndex === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed border border-slate-700 text-xs font-semibold text-white cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous</span>
        </button>

        {/* Slide Index Dots */}
        <div className="flex items-center gap-1.5 overflow-x-auto max-w-md py-1">
          {slides.map((s, idx) => {
            const active = idx === currentIndex;
            const dotSaved = s.kind === 'project' && Boolean(s.projectId && savedIds.includes(s.projectId));
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Go to slide ${idx + 1}: ${s.title}${dotSaved ? ' (Saved)' : ''}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  active
                    ? dotSaved
                      ? 'w-7 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]'
                      : 'w-7 bg-cyan-400'
                    : dotSaved
                      ? 'w-2 bg-amber-400/80 shadow-[0_0_6px_rgba(251,191,36,0.55)] hover:bg-amber-300'
                      : 'w-2 bg-slate-700 hover:bg-slate-500'
                }`}
              />
            );
          })}
        </div>

        <button
          type="button"
          data-testid="presentation-next"
          onClick={() => setCurrentIndex((prev) => Math.min(slides.length - 1, prev + 1))}
          disabled={currentIndex >= slides.length - 1}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-white cursor-pointer"
        >
          <span>Next Slide</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>,
    document.body
  );
};
