import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Cpu,
  ExternalLink,
  Github,
  Layers,
  Lightbulb,
  Printer,
  Share2,
  Sparkles,
  Sun,
  Moon,
  AlertCircle,
} from 'lucide-react';
import { BackgroundGlow } from './BackgroundGlow';
import { Footer } from './Footer';
import { CustomCursor } from './CustomCursor';
import { useCmsPortfolio } from '../context/CmsContext';
import { useTheme } from '../context/ThemeContext';
import { PROJECT_ARCHITECTURES } from '../data/projectArchitectures';
import {
  getAdjacentCaseStudies,
  getCaseStudyPath,
  getResponsiveProjectWebpSource,
  isConceptMockupImage,
  isFeaturedCaseStudyId,
} from '../utils/caseStudies';
import { getGitHubLinkCopy } from '../utils/githubLinkLabel';

interface CaseStudyPageProps {
  slug: string;
  onNavigate: (path: string) => void;
  onOpenAdmin: () => void;
}

export const CaseStudyPage: React.FC<CaseStudyPageProps> = ({
  slug,
  onNavigate,
  onOpenAdmin,
}) => {
  const { portfolio } = useCmsPortfolio();
  const { theme, setTheme } = useTheme();
  const [linkCopied, setLinkCopied] = useState(false);
  const [imgError, setImgError] = useState(false);

  const normalizedSlug = slug.toLowerCase();
  const isFeatured = isFeaturedCaseStudyId(normalizedSlug);

  const project = useMemo(
    () =>
      isFeatured
        ? portfolio.projects.find((p) => p.id.toLowerCase() === normalizedSlug) || null
        : null,
    [portfolio.projects, normalizedSlug, isFeatured]
  );

  const architecture = useMemo(
    () =>
      project
        ? PROJECT_ARCHITECTURES.find(
            (arch) => arch.projectId.toLowerCase() === project.id.toLowerCase()
          ) || null
        : null,
    [project]
  );

  const { prevId, nextId } = useMemo(
    () => getAdjacentCaseStudies(normalizedSlug),
    [normalizedSlug]
  );

  const prevProject = useMemo(
    () => (prevId ? portfolio.projects.find((p) => p.id === prevId) || null : null),
    [portfolio.projects, prevId]
  );
  const nextProject = useMemo(
    () => (nextId ? portfolio.projects.find((p) => p.id === nextId) || null : null),
    [portfolio.projects, nextId]
  );

  useEffect(() => {
    setImgError(false);
    setLinkCopied(false);
  }, [normalizedSlug]);

  const webp = useMemo(
    () => getResponsiveProjectWebpSource(project?.image),
    [project?.image]
  );

  const handleCopyShareLink = async () => {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}${getCaseStudyPath(normalizedSlug)}`;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      }
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2200);
    } catch {
      // Non-blocking fallback
    }
  };

  return (
    <div className="case-study-print-sheet min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] relative selection:bg-[var(--accent-soft-bg)] selection:text-[var(--accent-soft-text)] transition-colors duration-200 flex flex-col">
      <CustomCursor />
      <BackgroundGlow />

      <a href="#main-content" className="no-print skip-to-content">
        Skip to main content
      </a>

      {/* Sticky header (keeps blur strictly on navbar) */}
      <header className="no-print sticky top-0 z-40 border-b border-slate-200/80 dark:border-[var(--border-subtle)] bg-white/88 dark:bg-[var(--bg-canvas)]/88 backdrop-blur-md transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <a
              href="/#projects"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/#projects');
              }}
              data-testid="case-study-back-link"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-[var(--text-accent)] transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Projects</span>
            </a>
            <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-700">
              /
            </span>
            <span className="hidden sm:inline text-xs font-mono text-slate-600 dark:text-slate-400 truncate">
              {project ? project.title : normalizedSlug}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {project && (
              <>
                <button
                  type="button"
                  onClick={() => window.print()}
                  data-testid="case-study-print-btn"
                  className="theme-btn-secondary inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg cursor-pointer"
                  aria-label="Print or save case study as PDF"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Print / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  data-testid="case-study-copy-link"
                  className="theme-btn-secondary inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg cursor-pointer"
                  aria-label="Copy shareable case study link"
                >
                  {linkCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span className="hidden sm:inline text-emerald-700 dark:text-emerald-400">
                        Link Copied
                      </span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Share</span>
                    </>
                  )}
                </button>
              </>
            )}

            <div
              role="group"
              aria-label="Theme Mode"
              className="inline-flex items-center gap-0.5 p-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 shadow-xs"
            >
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={theme === 'light'}
                aria-label="Light Mode"
                title="Light Mode"
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  theme === 'light'
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sun className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={theme === 'dark'}
                aria-label="Dark Mode"
                title="Dark Mode"
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-indigo-500/20 text-indigo-700 dark:text-cyan-300'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Moon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="relative z-10 flex-1 py-10 sm:py-16 focus:outline-none">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-10">
          {!project ? (
            <section className="theme-card-surface rounded-2xl p-8 sm:p-12 text-center space-y-4">
              <span className="text-xs font-mono uppercase tracking-widest text-rose-600 dark:text-rose-400 font-semibold">
                Case Study Not Found
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                No dedicated case study page exists for &ldquo;{normalizedSlug}&rdquo;
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed">
                Dedicated shareable case study pages are currently published for SkillSync AI, AETHERGRID, TRACENEST, NEXORA V3, and QuizVerse Nexus.
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-3">
                <a
                  href="/#projects"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/#projects');
                  }}
                  className="theme-btn-primary px-5 py-2.5 text-xs font-semibold rounded-lg gap-2 inline-flex items-center"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Projects</span>
                </a>
              </div>
            </section>
          ) : (
            <>
              {/* Hero Summary */}
              <section className="space-y-6">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-mono">
                  <span className="theme-text-accent font-semibold uppercase tracking-widest">
                    Engineering Case Study
                  </span>
                  <span className="inline-flex items-center gap-2 theme-text-secondary-accent font-semibold">
                    <span aria-hidden="true" className="hidden sm:inline text-slate-400 dark:text-slate-600">
                      ·
                    </span>
                    <span>{project.category}</span>
                  </span>
                  {(project.timeline || project.dateCompleted) && (
                    <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                      <span aria-hidden="true" className="hidden sm:inline text-slate-400 dark:text-slate-600 mr-1.5">
                        ·
                      </span>
                      <Calendar className="w-3.5 h-3.5 theme-text-accent shrink-0" />
                      <span>{project.timeline || project.dateCompleted}</span>
                    </span>
                  )}
                </div>

                <div className="space-y-3">
                  <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                    {project.title}
                  </h1>
                  <p className="text-base sm:text-lg text-slate-700 dark:text-slate-300 leading-relaxed max-w-3xl">
                    {project.tagline}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="theme-btn-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Open Live Demo</span>
                    </a>
                  )}
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="theme-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold"
                  >
                    <Github className="w-4 h-4" />
                    <span>
                      {getGitHubLinkCopy(project.githubUrl).isProfileOnly
                        ? 'Open GitHub Profile'
                        : 'View GitHub Repository'}
                    </span>
                  </a>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {project.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="px-2.5 py-1 rounded-md text-xs font-mono border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900/80 text-slate-700 dark:text-slate-300"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </section>

              {/* Preview Image */}
              {project.image && !imgError && (() => {
                const isConcept = isConceptMockupImage(project.image);
                return (
                  <figure className="space-y-2">
                    <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 aspect-video shadow-lg">
                      <picture className="block w-full h-full">
                        {webp && (
                          <source type="image/webp" srcSet={webp.srcSet} sizes={webp.sizes} />
                        )}
                        <img
                          src={project.image}
                          alt={
                            isConcept
                              ? `Concept preview of ${project.title}`
                              : `Screenshot of ${project.title}`
                          }
                          decoding="sync"
                          fetchPriority="high"
                          onError={() => setImgError(true)}
                          className="w-full h-full object-cover"
                        />
                      </picture>
                      {isConcept && (
                        <span
                          data-testid="case-study-concept-label"
                          className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md text-[10px] font-mono font-semibold uppercase tracking-wider bg-slate-950/88 text-slate-200 border border-slate-700/80 shadow-md"
                        >
                          Concept Preview
                        </span>
                      )}
                    </div>
                    {isConcept && (
                      <figcaption className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
                        Illustrative concept mockup — open the live demo or repository for the current build.
                      </figcaption>
                    )}
                  </figure>
                );
              })()}

              {/* Overview, Problem & Role */}
              <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="theme-card-surface rounded-2xl p-6 sm:p-7 space-y-3 md:col-span-2">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Overview
                  </h2>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {project.caseStudy.overview || project.description}
                  </p>
                </div>

                <div className="theme-card-surface rounded-2xl p-6 sm:p-7 space-y-3">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Problem
                    </h2>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {project.caseStudy.problem}
                  </p>
                </div>

                <div className="theme-card-surface rounded-2xl p-6 sm:p-7 space-y-3">
                  <div className="flex items-center gap-2">
                    <Cpu className="w-4 h-4 theme-text-accent shrink-0" />
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      My Role
                    </h2>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {project.caseStudy.role}
                  </p>
                </div>
              </section>

              {/* Architecture */}
              <section className="theme-card-surface rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex items-center gap-2.5">
                  <Layers className="w-5 h-5 theme-text-secondary-accent shrink-0" />
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    System Architecture
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {project.caseStudy.architecture.map((item, idx) => (
                    <div
                      key={`${item.layer}-${idx}`}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 p-4 space-y-1.5"
                    >
                      <span className="text-[11px] font-mono uppercase tracking-wider theme-text-accent font-semibold">
                        {item.layer}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {item.component}
                      </h3>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>

                {architecture?.tiers && (
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                    <h3 className="text-xs font-mono uppercase tracking-wider text-slate-600 dark:text-slate-400 font-semibold">
                      4-Tier Breakdown
                    </h3>
                    <div className="space-y-2.5">
                      {Object.values(architecture.tiers).map((tier) => (
                        <div
                          key={tier.id}
                          className="rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-slate-950/60 p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[10px] font-mono uppercase tracking-wider theme-text-accent font-semibold">
                                {tier.name}
                              </span>
                              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                {tier.title}
                              </span>
                            </div>
                            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                              {tier.description}
                            </p>
                          </div>
                          <span className="text-[11px] font-mono theme-text-secondary-accent shrink-0">
                            {tier.technologies.slice(0, 3).join(' · ')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              {/* Key Features */}
              <section className="theme-card-surface rounded-2xl p-6 sm:p-8 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  Key Features
                </h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {project.features.map((feat, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed"
                    >
                      <CheckCircle2 className="w-4 h-4 theme-text-accent shrink-0 mt-1" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Challenges & Solutions */}
              <section className="theme-card-surface rounded-2xl p-6 sm:p-8 space-y-5">
                <div className="flex items-center gap-2.5">
                  <Lightbulb className="w-5 h-5 theme-text-secondary-accent shrink-0" />
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Engineering Challenges &amp; Solutions
                  </h2>
                </div>
                <div className="space-y-4">
                  {project.caseStudy.challenges.map((ch, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 p-4 sm:p-5 space-y-2"
                    >
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {ch.challenge}
                      </p>
                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                        <strong className="theme-text-accent font-semibold">Solution: </strong>
                        {ch.solution}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Learnings & Next Steps */}
              <section className="theme-card-surface rounded-2xl p-6 sm:p-8 space-y-4">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-5 h-5 theme-text-accent shrink-0" />
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    Learnings &amp; Next Improvements
                  </h2>
                </div>
                <ul className="space-y-2.5">
                  {project.caseStudy.futureImprovements.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-accent)] shrink-0 mt-2" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Adjacent Case Studies Navigation */}
              <nav
                aria-label="More featured case studies"
                className="no-print grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2"
              >
                {prevProject && (
                  <a
                    href={getCaseStudyPath(prevProject.id)}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(getCaseStudyPath(prevProject.id));
                    }}
                    className="theme-card-surface rounded-2xl p-5 flex items-center gap-3 group"
                  >
                    <ArrowLeft className="w-4 h-4 theme-text-accent shrink-0 group-hover:-translate-x-0.5 transition-transform" />
                    <div className="min-w-0">
                      <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                        Previous Case Study
                      </span>
                      <span className="text-sm font-bold text-slate-900 dark:text-white truncate block">
                        {prevProject.title}
                      </span>
                    </div>
                  </a>
                )}

                {nextProject && (
                  <a
                    href={getCaseStudyPath(nextProject.id)}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(getCaseStudyPath(nextProject.id));
                    }}
                    className="theme-card-surface rounded-2xl p-5 flex items-center justify-end gap-3 text-right group sm:ml-auto sm:w-full"
                  >
                    <div className="min-w-0">
                      <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                        Next Case Study
                      </span>
                      <span className="text-sm font-bold text-slate-900 dark:text-white truncate block">
                        {nextProject.title}
                      </span>
                    </div>
                    <ArrowRight className="w-4 h-4 theme-text-accent shrink-0 group-hover:translate-x-0.5 transition-transform" />
                  </a>
                )}
              </nav>
            </>
          )}
        </div>
      </main>

      <Footer onOpenAdmin={onOpenAdmin} onNavigate={onNavigate} />
    </div>
  );
};
