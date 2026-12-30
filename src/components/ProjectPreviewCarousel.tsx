import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Project, ProjectPreviewSnippet } from '../types/portfolio';
import {
  ChevronLeft,
  ChevronRight,
  Code2,
  Layout,
  Layers,
  ArrowUpRight,
  Calendar,
  Copy,
  Check,
  Terminal,
  Maximize2
} from 'lucide-react';
import { PrimaryTechConfig } from '../utils/projectBadges';
import { playProjectCardClickSound } from '../utils/soundEffects';
import { portfolioImageCache } from '../utils/imageCache';
import { isConceptMockupImage } from '../utils/caseStudies';

interface ProjectPreviewCarouselProps {
  project: Project;
  onInspect: () => void;
  primaryBadges: PrimaryTechConfig[];
  selectedTech: string;
  onToggleTech: (techKey: string) => void;
}

const LOCAL_PROJECT_JPG_RE = /^(\/assets\/images\/project_[a-zA-Z0-9_-]+)\.jpg$/;

function getResponsiveWebpSource(src: string | undefined): {
  srcSet: string;
  sizes: string;
  preloadUrl: string;
} | null {
  if (!src) return null;
  const match = LOCAL_PROJECT_JPG_RE.exec(src);
  if (!match) return null;
  const base = match[1];
  return {
    srcSet: `${base}-640.webp 640w, ${base}-960.webp 960w, ${base}-1280.webp 1280w`,
    sizes: '(max-width: 1024px) 100vw, 46vw',
    preloadUrl: `${base}-640.webp`,
  };
}

export const ProjectPreviewCarousel: React.FC<ProjectPreviewCarouselProps> = ({
  project,
  onInspect,
  primaryBadges,
  selectedTech,
  onToggleTech
}) => {
  const snippets: ProjectPreviewSnippet[] = useMemo(() => {
    const baseSnippets =
      project.previewSnippets && project.previewSnippets.length > 0
        ? project.previewSnippets
        : [];
    const hasUiSlide = baseSnippets.some((s) => s.type === 'ui_screenshot');
    if (project.image && !hasUiSlide) {
      return [
        {
          id: `${project.id}-default-ui`,
          title: project.title,
          subtitle: project.tagline,
          type: 'ui_screenshot',
          badge: 'UI View',
          image: project.image
        },
        ...baseSnippets
      ];
    }
    return baseSnippets.length > 0
      ? baseSnippets
      : [
          {
            id: 'default-ui',
            title: project.title,
            subtitle: project.tagline,
            type: 'ui_screenshot',
            badge: 'UI View',
            image: project.image
          }
        ];
  }, [project.id, project.previewSnippets, project.title, project.tagline, project.image]);

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [transitionTick, setTransitionTick] = useState<number>(0);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [imgError, setImgError] = useState<boolean>(false);

  const activeSnippet = snippets[currentIndex] || snippets[0];
  const activeImgSrc = activeSnippet.image || project.image;
  const activeWebp = useMemo(() => getResponsiveWebpSource(activeImgSrc), [activeImgSrc]);

  useEffect(() => {
    setImgError(false);
  }, [activeImgSrc]);

  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const preload = () => {
      const urls = [project.image, ...snippets.map((s) => s.image)]
        .filter((u): u is string => Boolean(u))
        .map((u) => getResponsiveWebpSource(u)?.preloadUrl || u);
      if (urls.length > 0) {
        void portfolioImageCache.preloadMany(urls);
      }
    };
    if (typeof IntersectionObserver === 'undefined') {
      preload();
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          obs.disconnect();
          preload();
        }
      },
      { rootMargin: '300px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [project.id, project.image, snippets]);

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    playProjectCardClickSound();
    setCurrentIndex((prev) => (prev === 0 ? snippets.length - 1 : prev - 1));
    setTransitionTick((t) => t + 1);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    playProjectCardClickSound();
    setCurrentIndex((prev) => (prev === snippets.length - 1 ? 0 : prev + 1));
    setTransitionTick((t) => t + 1);
  };

  const handleSelectTab = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    if (index !== currentIndex) {
      playProjectCardClickSound();
      setCurrentIndex(index);
      setTransitionTick((t) => t + 1);
    }
  };

  const handleCopyCode = async (e: React.MouseEvent, code?: string) => {
    e.stopPropagation();
    if (!code) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      }
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      // Non-blocking fallback
    }
  };

  // Keyboard navigation when focused
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      setCurrentIndex((prev) => (prev === 0 ? snippets.length - 1 : prev - 1));
      setTransitionTick((t) => t + 1);
    } else if (e.key === 'ArrowRight') {
      setCurrentIndex((prev) => (prev === snippets.length - 1 ? 0 : prev + 1));
      setTransitionTick((t) => t + 1);
    }
  };

  const getTabIcon = (type: string) => {
    switch (type) {
      case 'code_snippet':
        return <Code2 className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />;
      case 'architecture_diagram':
        return <Layers className="w-3 h-3 text-purple-600 dark:text-purple-400" />;
      case 'ui_screenshot':
      default:
        return <Layout className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />;
    }
  };

  const isImageSlide = activeSnippet.type === 'ui_screenshot';

  const renderPrimaryBadges = (isOverlay: boolean) => (
    <div
      className={
        isOverlay
          ? 'absolute top-3 left-3 z-30 flex flex-wrap items-center gap-1.5 max-w-[70%]'
          : 'flex flex-wrap items-center gap-1.5 min-w-0'
      }
    >
      {primaryBadges.map((tech) => {
        const isSelected = selectedTech.toLowerCase() === tech.filterKey.toLowerCase();
        return (
          <button
            key={tech.id}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleTech(tech.filterKey);
            }}
            title={`Click to filter by ${tech.label}`}
            aria-label={`Filter projects by ${tech.label}`}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono font-semibold rounded-lg transition-all duration-200 border shadow-sm cursor-pointer ${
              isSelected ? tech.overlayActiveStyle : tech.overlayBadgeStyle
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${tech.dotColor} ${
                isSelected ? 'animate-pulse' : ''
              }`}
            />
            {tech.icon}
            <span>{tech.label}</span>
          </button>
        );
      })}
    </div>
  );

  const renderDateBadge = (isOverlay: boolean) =>
    project.dateCompleted || project.timeline ? (
      <div
        className={`${
          isOverlay ? 'absolute bottom-3 right-3 z-30' : 'shrink-0'
        } hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono text-slate-700 dark:text-slate-300 bg-white/95 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-700/80 shadow-md pointer-events-none`}
        title={`Completed: ${project.dateCompleted || project.timeline}`}
      >
        <Calendar className="w-3 h-3 text-cyan-600 dark:text-cyan-400 shrink-0" />
        <span>{project.dateCompleted || project.timeline}</span>
      </div>
    ) : null;

  const renderSwitcherTabs = (isOverlay: boolean) =>
    snippets.length > 1 ? (
      <div
        className={`${
          isOverlay ? 'absolute bottom-3 left-3 sm:left-1/2 sm:-translate-x-1/2 z-30' : ''
        } flex items-center gap-1 p-1 rounded-xl bg-white/95 dark:bg-slate-950/95 border border-slate-200 dark:border-slate-800/90 shadow-lg max-w-full overflow-x-auto`}
      >
        {snippets.map((snip, sIdx) => {
          const isActive = sIdx === currentIndex;
          return (
            <button
              key={snip.id || sIdx}
              type="button"
              onClick={(e) => handleSelectTab(e, sIdx)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] sm:text-[11px] font-mono rounded-lg whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer ${
                isActive
                  ? 'bg-indigo-600 text-white font-semibold shadow-xs shadow-indigo-500/30'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80'
              }`}
              aria-label={`Switch to ${snip.badge || snip.title}`}
            >
              {getTabIcon(snip.type)}
              <span>{snip.badge || `Slide ${sIdx + 1}`}</span>
            </button>
          );
        })}
      </div>
    ) : null;

  const renderNavChevrons = () =>
    snippets.length > 1 ? (
      <>
        <button
          type="button"
          onClick={handlePrev}
          data-cursor-label="PREV"
          aria-label="Previous preview slide"
          className="absolute left-2.5 top-1/2 -translate-y-1/2 z-30 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/95 dark:bg-slate-950/90 hover:bg-white dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-300 dark:border-slate-700/80 flex items-center justify-center transition-all opacity-0 group-hover/carousel:opacity-100 hover:scale-110 shadow-lg cursor-pointer focus-visible:opacity-100"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleNext}
          data-cursor-label="NEXT"
          aria-label="Next preview slide"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 z-30 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/95 dark:bg-slate-950/90 hover:bg-white dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-300 dark:border-slate-700/80 flex items-center justify-center transition-all opacity-0 group-hover/carousel:opacity-100 hover:scale-110 shadow-lg cursor-pointer focus-visible:opacity-100"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </>
    ) : null;

  return (
    <div
      ref={rootRef}
      className="group/carousel relative w-full max-w-full rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700/70 bg-slate-100 dark:bg-slate-950 shadow-inner select-none flex flex-col"
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label={`Interactive preview carousel for ${project.title}`}
    >
      {/* Dedicated Top Bar above every slide (keeps screenshots unobstructed & removes duplicate GitHub link) */}
      <div className="shrink-0 px-3 py-2 border-b border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-slate-950/95 flex items-center justify-between gap-2">
        {renderPrimaryBadges(false)}
      </div>

      {/* Slide Content Renderers */}
      <div
        key={`${activeSnippet.id || currentIndex}-${transitionTick}`}
        className={`relative w-full ${
          isImageSlide ? 'aspect-video' : 'h-[350px] sm:h-[390px]'
        } ${transitionTick > 0 ? 'nexus-slide-rgb-enter' : ''}`}
      >
        {/* Type 1: UI Screenshot */}
        {activeSnippet.type === 'ui_screenshot' && (
          <div
            onClick={() => {
              playProjectCardClickSound();
              onInspect();
            }}
            data-cursor-label="VIEW"
            className="cursor-pointer w-full h-full relative"
            title={`Click to inspect case study of ${project.title}`}
          >
            {activeImgSrc && !imgError ? (
              <picture className="block w-full h-full">
                {activeWebp && (
                  <source
                    type="image/webp"
                    srcSet={activeWebp.srcSet}
                    sizes={activeWebp.sizes}
                  />
                )}
                <img
                  src={activeImgSrc}
                  alt={
                    isConceptMockupImage(activeImgSrc)
                      ? `Concept preview of ${project.title}`
                      : `Preview of ${project.title}`
                  }
                  width={640}
                  height={360}
                  loading="lazy"
                  decoding="async"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover group-hover/carousel:scale-[1.03] transition-transform duration-700 ease-out"
                />
              </picture>
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-indigo-950 via-slate-900 to-cyan-950 flex flex-col items-center justify-center p-6 text-center">
                <Layout className="w-10 h-10 text-indigo-400 mb-2" />
                <p className="text-sm font-bold text-white">{project.title}</p>
                <p className="text-xs text-slate-300 mt-1">{project.tagline}</p>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent opacity-60 group-hover/carousel:opacity-30 transition-opacity" />

            {activeImgSrc && !imgError && isConceptMockupImage(activeImgSrc) && (
              <span
                data-testid={`concept-preview-badge-${project.id}`}
                className="absolute bottom-3 left-3 z-20 px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold uppercase tracking-wider bg-slate-950/88 text-slate-200 border border-slate-700/80 pointer-events-none shadow-sm"
              >
                Concept Preview
              </span>
            )}

            {/* Hover Overlay Prompt */}
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/carousel:opacity-100 transition-opacity bg-black/50">
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold shadow-xl border border-indigo-400/40 transform group-hover/carousel:scale-105 transition-transform duration-300">
                <span>Inspect Full Case Study & Architecture</span>
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
          </div>
        )}

        {/* Type 2: Code Snippet Frame */}
        {activeSnippet.type === 'code_snippet' && (
          <div
            onClick={() => {
              playProjectCardClickSound();
              onInspect();
            }}
            className="cursor-pointer w-full h-full flex flex-col bg-slate-50 dark:bg-gradient-to-b dark:from-slate-900 dark:via-slate-950 dark:to-black text-slate-800 dark:text-slate-200 p-3 sm:p-4 font-mono text-xs overflow-hidden"
          >
            {/* Terminal Header */}
            <div className="flex items-center justify-between gap-2 pb-2.5 mb-2 border-b border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                </div>
                <div className="flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-400 pl-1 sm:pl-2 min-w-0">
                  <Terminal className="w-3 h-3 text-cyan-600 dark:text-cyan-400 shrink-0" />
                  <span className="font-semibold text-slate-800 dark:text-slate-300 truncate">{activeSnippet.title}</span>
                  <span className="text-slate-400 dark:text-slate-600 hidden sm:inline">·</span>
                  <span className="text-indigo-600 dark:text-indigo-400 shrink-0 hidden sm:inline">{activeSnippet.codeLanguage || 'TypeScript'}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => handleCopyCode(e, activeSnippet.codeSnippet)}
                className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono rounded bg-white dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors border border-slate-300 dark:border-slate-700 cursor-pointer"
                title="Copy code snippet to clipboard"
                aria-label="Copy code snippet"
              >
                {isCopied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            {/* Code Body with Line Numbers */}
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto pr-1 text-[11px] leading-relaxed scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-800">
              <pre className="text-slate-800 dark:text-slate-300 font-mono whitespace-pre-wrap select-text">
                {activeSnippet.codeSnippet?.split('\n').map((line, idx) => (
                  <div key={idx} className="flex">
                    <span className="w-6 shrink-0 text-slate-500 dark:text-slate-400 text-right pr-2.5 select-none text-[10px]">
                      {idx + 1}
                    </span>
                    <span
                      className={
                        line.trim().startsWith('//')
                          ? 'text-slate-600 dark:text-slate-400 italic'
                          : line.includes('import') || line.includes('export') || line.includes('const') || line.includes('return')
                          ? 'text-cyan-700 dark:text-cyan-300 font-semibold'
                          : line.includes('function') || line.includes('class')
                          ? 'text-purple-700 dark:text-purple-300 font-semibold'
                          : 'text-slate-800 dark:text-slate-200'
                      }
                    >
                      {line}
                    </span>
                  </div>
                ))}
              </pre>
            </div>

            {/* Footer with Subtitle */}
            <div className="pt-2 mt-2 border-t border-slate-200 dark:border-slate-800/60 flex items-center justify-between gap-2 text-[10px] text-slate-600 dark:text-slate-400 shrink-0">
              <span className="truncate pr-2">{activeSnippet.subtitle}</span>
              <span className="text-indigo-600 dark:text-indigo-400 font-semibold shrink-0">Click to expand case study ↗</span>
            </div>
          </div>
        )}

        {/* Type 3: Architecture Diagram Frame */}
        {activeSnippet.type === 'architecture_diagram' && (
          <div
            onClick={() => {
              playProjectCardClickSound();
              onInspect();
            }}
            className="cursor-pointer w-full h-full flex flex-col bg-slate-50 dark:bg-gradient-to-br dark:from-indigo-950/30 dark:via-slate-950 dark:to-slate-900 text-slate-800 dark:text-slate-200 p-3 sm:p-4 font-mono overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-200 dark:border-indigo-900/40 shrink-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <Layers className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                <span className="text-xs font-semibold text-purple-700 dark:text-purple-300 truncate">{activeSnippet.title}</span>
              </div>
              <span className="shrink-0 text-[9px] sm:text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60 font-semibold whitespace-nowrap">
                Architecture Blueprint
              </span>
            </div>

            {/* Visual Schematic Diagram */}
            <div className="flex-1 min-h-0 flex flex-col justify-center items-center py-2 px-3 bg-white dark:bg-slate-950/80 rounded-lg border border-slate-200 dark:border-slate-800/90 text-[10px] sm:text-[11px] leading-relaxed shadow-inner overflow-auto">
              <pre className="text-indigo-900 dark:text-indigo-200 font-mono text-left whitespace-pre select-text max-w-full">
                {activeSnippet.codeSnippet}
              </pre>
            </div>

            {/* Subtitle */}
            <div className="pt-2 mt-2 border-t border-slate-200 dark:border-slate-800/60 flex items-center justify-between gap-2 text-[10px] text-slate-600 dark:text-slate-400 shrink-0">
              <span className="truncate pr-2">{activeSnippet.subtitle}</span>
              <span className="text-cyan-700 dark:text-cyan-400 font-semibold shrink-0">Explore Layer Details ↗</span>
            </div>
          </div>
        )}

        {/* Transient chromatic RGB edge flash overlay on slide swap */}
        {transitionTick > 0 && (
          <div
            key={`chroma-${transitionTick}`}
            aria-hidden="true"
            className="nexus-slide-chroma-flash pointer-events-none absolute inset-0 rounded-xl z-20"
          />
        )}

        {/* Navigation Chevron Arrows inside the slide viewport */}
        {renderNavChevrons()}
      </div>

      {/* Dedicated Bottom Bar for all slides (keeps screenshots completely unobstructed in compact 2-column grid) */}
      {(snippets.length > 1 || project.dateCompleted || project.timeline) && (
        <div
          className={`shrink-0 px-3 py-2 border-t border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-slate-950/95 items-center justify-between gap-2 ${
            snippets.length > 1 ? 'flex' : 'hidden sm:flex'
          }`}
        >
          {renderSwitcherTabs(false)}
          {renderDateBadge(false)}
        </div>
      )}
    </div>
  );
};
