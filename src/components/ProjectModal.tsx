import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ExternalLink, Github, CheckCircle2, Layers, Sparkles, AlertCircle, ArrowUpRight, Calendar, Eye, MonitorPlay, Maximize2, ChevronLeft, ChevronRight, Bookmark, BookmarkCheck, Share2, Check } from 'lucide-react';
import { Project } from '../types/portfolio';
import { CmsProject } from '../types/cms';
import { ProjectStackMetrics } from './ProjectStackMetrics';
import { getPrimaryTechBadge } from '../utils/projectBadges';
import { findRelatedProjects } from '../utils/portfolioIntelligence';
import { useSavedProjects, buildProjectShareUrl } from '../utils/savedProjects';
import {
  getResponsiveProjectWebpSource,
  isConceptMockupImage,
  isFeaturedCaseStudyId,
} from '../utils/caseStudies';
import { getGitHubLinkCopy } from '../utils/githubLinkLabel';

type ModalProject = Project & Partial<CmsProject>;

interface ProjectModalProps {
  project: Project | null;
  allProjects?: Project[];
  onSelectProject?: (project: Project) => void;
  onClose: () => void;
  onOpenArchitectureExplorer?: (projectId: string) => void;
  onOpenLivePreview?: (project: Project) => void;
  onOpenCaseStudyPage?: (projectId: string) => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({
  project,
  allProjects = [],
  onSelectProject,
  onClose,
  onOpenArchitectureExplorer,
  onOpenLivePreview,
  onOpenCaseStudyPage
}) => {
  const scrollBodyRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'architecture' | 'challenges' | 'roadmap'>('overview');
  const [cachedProject, setCachedProject] = useState<Project | null>(project);
  const [modalImgError, setModalImgError] = useState(false);
  const [logoImgError, setLogoImgError] = useState(false);
  const [brokenGalleryUrls, setBrokenGalleryUrls] = useState<Record<string, boolean>>({});
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [lightboxImgError, setLightboxImgError] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  const displayProject = (project || cachedProject) as ModalProject | null;

  const lightboxImages = displayProject
    ? [
        ...(displayProject.image && !modalImgError
          ? [{ url: displayProject.image, caption: `${displayProject.title} — Primary Preview` }]
          : []),
        ...(displayProject.galleryImages || [])
          .filter((url) => Boolean(url) && !brokenGalleryUrls[url])
          .map((url, idx) => ({ url, caption: `${displayProject.title} — Gallery Screenshot ${idx + 1}` })),
      ]
    : [];

  const { savedIds, toggleSaved } = useSavedProjects();
  const isSaved = Boolean(displayProject && savedIds.includes(displayProject.id));

  const currentProjectIndex = useMemo(() => {
    if (!displayProject || allProjects.length === 0) return -1;
    return allProjects.findIndex((p) => p.id === displayProject.id);
  }, [displayProject, allProjects]);

  const canNavigateProjects = Boolean(onSelectProject && allProjects.length > 1 && currentProjectIndex !== -1);
  const prevProject = canNavigateProjects
    ? allProjects[(currentProjectIndex - 1 + allProjects.length) % allProjects.length]
    : null;
  const nextProject = canNavigateProjects
    ? allProjects[(currentProjectIndex + 1) % allProjects.length]
    : null;

  const relatedProjects = useMemo(
    () => findRelatedProjects(displayProject, allProjects, 3),
    [displayProject, allProjects]
  );

  useEffect(() => {
    if (project) {
      setCachedProject(project);
      setActiveTab('overview');
      setModalImgError(false);
      setLogoImgError(false);
      setBrokenGalleryUrls({});
      setLightboxIndex(null);
      setLightboxImgError(false);
      setShareCopied(false);
      if (scrollBodyRef.current) {
        scrollBodyRef.current.scrollTop = 0;
      }
    }
  }, [project]);

  const handleCopyShareLink = async () => {
    if (!displayProject || typeof window === 'undefined') return;
    const url = buildProjectShareUrl(window.location.origin, displayProject.id);
    if (!url) return;
    let copied = false;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        copied = true;
      }
    } catch {
      // Fallback below
    }
    if (!copied) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = url;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2000);
    }
  };

  useEffect(() => {
    setLightboxImgError(false);
  }, [lightboxIndex]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (lightboxIndex !== null && lightboxImages.length > 0) {
        if (e.key === 'Escape') {
          e.stopPropagation();
          setLightboxIndex(null);
          return;
        }
        if (e.key === 'ArrowRight') {
          setLightboxIndex((prev) => (prev === null ? 0 : (prev + 1) % lightboxImages.length));
          return;
        }
        if (e.key === 'ArrowLeft') {
          setLightboxIndex((prev) =>
            prev === null ? 0 : (prev - 1 + lightboxImages.length) % lightboxImages.length
          );
          return;
        }
      }
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      const target = e.target as HTMLElement | null;
      const isFormField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isFormField) return;
      if (lightboxIndex === null && onSelectProject && prevProject && e.key === 'ArrowLeft') {
        e.preventDefault();
        onSelectProject(prevProject);
      } else if (lightboxIndex === null && onSelectProject && nextProject && e.key === 'ArrowRight') {
        e.preventDefault();
        onSelectProject(nextProject);
      }
    };
    if (project) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'auto';
    };
  }, [project, onClose, lightboxIndex, lightboxImages.length, onSelectProject, prevProject, nextProject]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {project && displayProject && (
        <motion.div
          key="project-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-project-title"
          style={{ zIndex: 70 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="fixed inset-0 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            key="project-modal-container"
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12, transition: { duration: 0.18, ease: 'easeIn' } }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-[#090d1c] border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Bar */}
            <div className="p-4 sm:px-6 bg-slate-50 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
              <div className="space-y-0.5 pr-4">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono text-cyan-700 dark:text-cyan-400">
                  <span className="font-semibold">{displayProject.category}</span>
                  <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-cyan-800 dark:text-cyan-300">
                    <Eye className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                    <span>Live Verified Dossier</span>
                  </span>
                  {(displayProject.dateCompleted || displayProject.timeline) && (
                    <span
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-mono text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/70 whitespace-nowrap"
                      title={displayProject.timeline ? `Timeline: ${displayProject.timeline}` : `Date Completed: ${displayProject.dateCompleted}`}
                    >
                      <Calendar className="w-3 h-3 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      <span>{displayProject.timeline || displayProject.dateCompleted}</span>
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2.5">
                  {displayProject.logoUrl && !logoImgError && (
                    <img
                      src={displayProject.logoUrl}
                      alt=""
                      onError={() => setLogoImgError(true)}
                      className="w-7 h-7 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  )}
                  <h2 id="modal-project-title" className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                    {displayProject.title}
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {canNavigateProjects && prevProject && nextProject && onSelectProject && (
                  <div className="hidden sm:inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 overflow-hidden mr-0.5">
                    <button
                      type="button"
                      data-testid="modal-prev-project"
                      onClick={() => onSelectProject(prevProject)}
                      title={`Previous: ${prevProject.title} (←)`}
                      aria-label={`Previous project: ${prevProject.title}`}
                      className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="px-1.5 text-[10px] font-mono text-slate-500 dark:text-slate-400 border-x border-slate-200 dark:border-slate-800 select-none">
                      {currentProjectIndex + 1}/{allProjects.length}
                    </span>
                    <button
                      type="button"
                      data-testid="modal-next-project"
                      onClick={() => onSelectProject(nextProject)}
                      title={`Next: ${nextProject.title} (→)`}
                      aria-label={`Next project: ${nextProject.title}`}
                      className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  data-testid="modal-bookmark-btn"
                  aria-pressed={isSaved}
                  onClick={() => toggleSaved(displayProject.id)}
                  title={isSaved ? 'Remove from saved shortlist' : 'Save project to shortlist'}
                  className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    isSaved
                      ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/50 text-amber-800 dark:text-amber-300'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:border-amber-400/60 hover:text-amber-700 dark:hover:text-amber-300'
                  }`}
                >
                  {isSaved ? (
                    <BookmarkCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  ) : (
                    <Bookmark className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  data-testid="modal-copy-share-link"
                  onClick={handleCopyShareLink}
                  title="Copy direct link to this case study"
                  aria-label={shareCopied ? 'Project link copied' : `Copy share link for ${displayProject.title}`}
                  className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                    shareCopied
                      ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-500/50 text-emerald-800 dark:text-emerald-300'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:border-indigo-400/60 hover:text-indigo-700 dark:hover:text-indigo-300'
                  }`}
                >
                  {shareCopied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">{shareCopied ? 'Copied!' : 'Share'}</span>
                </button>
                {onOpenArchitectureExplorer && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenArchitectureExplorer(displayProject.id);
                    }}
                    className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-cyan-800 dark:text-cyan-300 hover:text-cyan-950 dark:hover:text-white bg-cyan-50 dark:bg-cyan-950/40 hover:bg-cyan-100 dark:hover:bg-cyan-900/60 border border-cyan-200 dark:border-cyan-800/60 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 cursor-pointer"
                    title="Launch interactive 4-tier system architecture explorer"
                  >
                    <Layers className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                    <span>Architecture</span>
                  </button>
                )}
                {(() => {
                  const githubCopy = getGitHubLinkCopy(displayProject.githubUrl);
                  return (
                    <a
                      href={displayProject.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      title={`${githubCopy.titlePrefix}: ${displayProject.title}`}
                      aria-label={`${githubCopy.titlePrefix} for ${displayProject.title}`}
                      className="theme-btn-secondary gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      <Github className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300" />
                      <span className="hidden sm:inline">{githubCopy.shortLabel}</span>
                    </a>
                  );
                })()}
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  aria-label="Close project modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Tab Navigation */}
            <div className="flex items-center gap-2 px-6 pt-3 border-b border-slate-200 dark:border-slate-800/80 bg-slate-100/60 dark:bg-slate-950/40 text-xs font-medium shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={`pb-2.5 transition-colors relative cursor-pointer ${
                  activeTab === 'overview' ? 'text-indigo-600 dark:text-white font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Overview & Features
                {activeTab === 'overview' && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-full" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('architecture')}
                className={`pb-2.5 transition-colors relative cursor-pointer ${
                  activeTab === 'architecture' ? 'text-indigo-600 dark:text-white font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Architecture Diagram
                {activeTab === 'architecture' && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-full" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('challenges')}
                className={`pb-2.5 transition-colors relative cursor-pointer ${
                  activeTab === 'challenges' ? 'text-indigo-600 dark:text-white font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Challenges & Solutions
                {activeTab === 'challenges' && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-full" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('roadmap')}
                className={`pb-2.5 transition-colors relative cursor-pointer ${
                  activeTab === 'roadmap' ? 'text-indigo-600 dark:text-white font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Future Improvements
                {activeTab === 'roadmap' && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-full" />
                )}
              </button>
            </div>

            {/* Scrollable Content Body */}
            <div
              ref={scrollBodyRef}
              className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-1 text-slate-700 dark:text-slate-300 text-xs sm:text-sm"
            >
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Image Preview */}
                  <div className="relative aspect-video rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 group">
                    {displayProject.image && !modalImgError ? (
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(0)}
                        data-testid="project-hero-lightbox-trigger"
                        aria-label={`Inspect ${displayProject.title} preview image in fullscreen`}
                        className="w-full h-full block relative cursor-zoom-in"
                      >
                        {(() => {
                          const heroWebp = getResponsiveProjectWebpSource(displayProject.image);
                          const isConcept = isConceptMockupImage(displayProject.image);
                          return (
                            <>
                              <picture className="block w-full h-full">
                                {heroWebp && (
                                  <source
                                    type="image/webp"
                                    srcSet={heroWebp.srcSet}
                                    sizes="(max-width: 1024px) 95vw, 860px"
                                  />
                                )}
                                <img
                                  src={displayProject.image}
                                  alt={
                                    isConcept
                                      ? `Concept preview of ${displayProject.title}`
                                      : `Preview of ${displayProject.title}`
                                  }
                                  decoding="async"
                                  onError={() => setModalImgError(true)}
                                  className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-300"
                                />
                              </picture>
                              {isConcept && (
                                <span
                                  data-testid="project-modal-concept-label"
                                  className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-slate-950/88 text-slate-200 text-[10px] font-mono font-semibold uppercase tracking-wider border border-slate-700/80 shadow-md"
                                >
                                  Concept Preview
                                </span>
                              )}
                            </>
                          );
                        })()}
                        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/75 text-white text-[11px] font-mono opacity-90 group-hover:opacity-100 transition-opacity border border-white/15">
                          <Maximize2 className="w-3 h-3" />
                          <span>Expand Image</span>
                        </span>
                      </button>
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-indigo-950 via-slate-900 to-cyan-950 flex flex-col items-center justify-center p-6 text-center">
                        <Layers className="w-10 h-10 text-indigo-400 mb-2" />
                        <p className="text-sm font-bold text-white">{displayProject.title}</p>
                        <p className="text-xs text-slate-300 mt-1">{displayProject.tagline}</p>
                      </div>
                    )}
                  </div>

                  {/* Problem & Role Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1">
                      <span className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400 uppercase font-semibold">Problem Solved</span>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{displayProject.caseStudy.problem}</p>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1">
                      <span className="text-[11px] font-mono text-cyan-700 dark:text-cyan-400 uppercase font-semibold">My Role & Contribution</span>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        {displayProject.myContribution || displayProject.caseStudy.role}
                      </p>
                    </div>
                  </div>

                  {displayProject.solution && (
                    <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/50 space-y-1">
                      <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 uppercase font-semibold">
                        Delivered Solution & Outcome
                      </span>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        {displayProject.solution}
                      </p>
                    </div>
                  )}

                  {/* Executive Description */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-mono uppercase tracking-wider text-slate-700 dark:text-slate-400 font-semibold">
                      Detailed Case Overview
                    </h3>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {displayProject.caseStudy.overview}
                    </p>
                  </div>

                  {displayProject.galleryImages && displayProject.galleryImages.length > 0 && (
                    <div className="space-y-2.5">
                      <h3 className="text-xs font-mono uppercase tracking-wider text-slate-700 dark:text-slate-400 font-semibold">
                        Project Gallery
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {displayProject.galleryImages.map((imgUrl, idx) => {
                          const isBroken = !imgUrl || brokenGalleryUrls[imgUrl];
                          const targetIdx = lightboxImages.findIndex((item) => item.url === imgUrl);
                          return (
                            <div
                              key={`${displayProject.id}-gal-${idx}`}
                              className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 group relative"
                            >
                              {!isBroken ? (
                                <button
                                  type="button"
                                  onClick={() => targetIdx >= 0 && setLightboxIndex(targetIdx)}
                                  aria-label={`View screenshot ${idx + 1} in lightbox`}
                                  className="w-full block relative cursor-zoom-in"
                                >
                                  <div className="aspect-video w-full overflow-hidden">
                                    {(() => {
                                      const galWebp = getResponsiveProjectWebpSource(imgUrl);
                                      const isConceptGal = isConceptMockupImage(imgUrl);
                                      return (
                                        <picture className="block w-full h-full">
                                          {galWebp && (
                                            <source
                                              type="image/webp"
                                              srcSet={galWebp.srcSet}
                                              sizes="(max-width: 640px) 95vw, 420px"
                                            />
                                          )}
                                          <img
                                            src={imgUrl}
                                            alt={
                                              isConceptGal
                                                ? `Concept preview ${idx + 1} of ${displayProject.title}`
                                                : `${displayProject.title} screenshot ${idx + 1}`
                                            }
                                            loading="lazy"
                                            decoding="async"
                                            onError={() =>
                                              setBrokenGalleryUrls((prev) => ({ ...prev, [imgUrl]: true }))
                                            }
                                            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                                          />
                                        </picture>
                                      );
                                    })()}
                                  </div>
                                  <span className="absolute bottom-2 right-2 p-1.5 rounded-md bg-slate-950/75 text-white border border-white/15">
                                    <Maximize2 className="w-3 h-3" />
                                  </span>
                                </button>
                              ) : (
                                <div className="aspect-video w-full bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 flex flex-col items-center justify-center p-4 text-center">
                                  <Layers className="w-6 h-6 text-indigo-400 mb-1.5" />
                                  <span className="text-[11px] font-mono text-slate-300">
                                    Preview Unavailable
                                  </span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Implemented Features */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-mono uppercase tracking-wider text-slate-700 dark:text-slate-400 font-semibold">
                      Key Implemented Capabilities
                    </h3>
                    <ul className="space-y-2">
                      {displayProject.features.map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Primary Technologies & Full Stack */}
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono text-slate-600 dark:text-slate-400 uppercase tracking-wider font-semibold">
                        Primary Stack:
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(displayProject.primaryTechnologies || displayProject.technologies.slice(0, 3))
                          .map(getPrimaryTechBadge)
                          .map((tech) => (
                            <span
                              key={tech.id}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-medium rounded-lg border ${tech.badgeStyle}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${tech.dotColor}`} />
                              {tech.icon}
                              <span>{tech.label}</span>
                            </span>
                          ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[11px] font-mono text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                        Full Tech Stack:
                      </span>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-slate-700 dark:text-slate-200">
                        {displayProject.technologies.map((tech, idx) => (
                          <React.Fragment key={tech}>
                            {idx > 0 && <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>}
                            <span className="text-indigo-700 dark:text-indigo-300 font-medium">{tech}</span>
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Technical Metrics & Stack Weight Profile */}
                  <ProjectStackMetrics metrics={displayProject.stackMetrics} projectTitle={displayProject.title} />

                  {/* Related Engineering Case Studies */}
                  {relatedProjects.length > 0 && onSelectProject && (
                    <div
                      data-testid="related-projects-section"
                      className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-mono uppercase tracking-wider text-slate-700 dark:text-slate-400 font-semibold">
                          Related Engineering Case Studies
                        </h3>
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          Matched by stack &amp; domain
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {relatedProjects.map(({ project: rel, sharedTechnologies }) => (
                          <button
                            key={rel.id}
                            type="button"
                            onClick={() => onSelectProject(rel)}
                            className="group text-left p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500/60 transition-colors flex flex-col justify-between gap-2.5 cursor-pointer"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-mono text-cyan-700 dark:text-cyan-400 font-semibold truncate">
                                  {rel.category}
                                </span>
                                <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-cyan-400 shrink-0 transition-colors" />
                              </div>
                              <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors line-clamp-1">
                                {rel.title}
                              </div>
                              <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2 leading-snug">
                                {rel.tagline}
                              </p>
                            </div>
                            {sharedTechnologies.length > 0 && (
                              <div className="text-[10px] font-mono text-indigo-700 dark:text-indigo-300 truncate pt-1 border-t border-slate-200/80 dark:border-slate-800/80">
                                Shared: {sharedTechnologies.slice(0, 3).join(' · ')}
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'architecture' && (
                <div className="space-y-6">
                  {/* Architecture Explorer CTA Banner */}
                  {onOpenArchitectureExplorer && (
                    <div className="p-4 sm:p-5 rounded-xl bg-gradient-to-r from-cyan-50 via-indigo-50 to-purple-50 dark:from-cyan-950/40 dark:via-indigo-950/40 dark:to-purple-950/30 border border-cyan-200 dark:border-cyan-800/60 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                          <span className="text-xs font-mono font-semibold text-cyan-800 dark:text-cyan-300 uppercase tracking-wider">
                            Interactive 4-Tier Visualizer
                          </span>
                          <span className="px-2 py-0.5 text-[10px] font-mono text-cyan-800 dark:text-cyan-300 bg-cyan-100 dark:bg-cyan-950/80 border border-cyan-300 dark:border-cyan-700/60 rounded">
                            Full Stack Trace
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 dark:text-slate-300">
                          Explore live frontend, API gateway, backend logic, and database persistence with end-to-end request tracing.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenArchitectureExplorer(displayProject.id);
                        }}
                        className="theme-btn-primary gap-2 px-4 py-2 text-xs font-semibold rounded-lg shrink-0 shadow-sm cursor-pointer"
                      >
                        <Layers className="w-4 h-4 text-cyan-200" />
                        <span>Launch 4-Tier Explorer</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="space-y-2">
                    <h3 className="text-xs font-mono uppercase tracking-wider text-slate-700 dark:text-slate-400 font-semibold">
                      System Architecture Flow
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Layer-by-layer architectural breakdown illustrating request routing, state management, controller logic, and persistence.
                    </p>
                  </div>

                  {/* Architecture Nodes Flow */}
                  <div className="space-y-4">
                    {displayProject.caseStudy.architecture.map((node, idx) => (
                      <div
                        key={idx}
                        className="p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono text-cyan-700 dark:text-cyan-400 font-semibold">Layer {idx + 1}:</span>
                            <span className="text-sm font-bold text-slate-900 dark:text-white">{node.layer}</span>
                          </div>
                          <p className="text-xs text-slate-700 dark:text-slate-300">{node.description}</p>
                        </div>

                        <div className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono text-indigo-700 dark:text-indigo-300 shrink-0 w-fit">
                          {node.component}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'challenges' && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h3 className="text-xs font-mono uppercase tracking-wider text-slate-700 dark:text-slate-400 font-semibold">
                      Engineering Obstacles & Implemented Solutions
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Authentic problem-solving scenarios encountered and resolved during development.
                    </p>
                  </div>

                  <div className="space-y-4">
                    {displayProject.caseStudy.challenges.map((c, idx) => (
                      <div key={idx} className="p-5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
                        <div className="space-y-1">
                          <span className="text-[11px] font-mono text-rose-600 dark:text-rose-400 font-semibold flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Challenge #{idx + 1}
                          </span>
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">{c.challenge}</p>
                        </div>

                        <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 space-y-1">
                          <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Engineering Solution
                          </span>
                          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{c.solution}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'roadmap' && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <h3 className="text-xs font-mono uppercase tracking-wider text-slate-700 dark:text-slate-400 font-semibold">
                      Future Roadmap & Scalability Improvements
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Planned architectural iterations, integration expansion, and production optimizations.
                    </p>
                  </div>

                  <ul className="space-y-3">
                    {displayProject.caseStudy.futureImprovements.map((imp, idx) => (
                      <li key={idx} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 flex items-start gap-3 text-xs sm:text-sm text-slate-800 dark:text-slate-200">
                        <Sparkles className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
                        <span>{imp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Footer Bar */}
            <div className="p-4 sm:px-6 bg-slate-50 dark:bg-slate-950/90 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-4">
                {displayProject.liveUrl && (
                  <a
                    href={displayProject.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                  >
                    <span>Live Demo</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                <a
                  href={displayProject.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors"
                >
                  <span>{getGitHubLinkCopy(displayProject.githubUrl).modalFooterLabel}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                {onOpenCaseStudyPage && isFeaturedCaseStudyId(displayProject.id) && (
                  <button
                    type="button"
                    onClick={() => onOpenCaseStudyPage(displayProject.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold theme-text-accent hover:underline cursor-pointer"
                  >
                    <span>Open Case Study Page</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
                {onOpenArchitectureExplorer && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenArchitectureExplorer(displayProject.id);
                    }}
                    className="hidden md:inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-400 hover:text-cyan-900 dark:hover:text-cyan-300 transition-colors cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Open 4-Tier Explorer</span>
                  </button>
                )}
                {onOpenLivePreview && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLivePreview(displayProject);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <MonitorPlay className="w-3.5 h-3.5" />
                    <span>Simulated Live Preview</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="theme-btn-secondary px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Close Dossier
              </button>
            </div>
          </motion.div>

          {/* Interactive Fullscreen Image Lightbox */}
          {lightboxIndex !== null && lightboxImages[lightboxIndex] && (
            <div
              data-testid="project-image-lightbox"
              role="dialog"
              aria-modal="true"
              aria-label="Fullscreen project media viewer"
              style={{ zIndex: 90 }}
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex(null);
              }}
              className="fixed inset-0 bg-slate-950/92 backdrop-blur-md flex flex-col items-center justify-center p-4 sm:p-8"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-5xl flex items-center justify-between gap-4 pb-3 text-white"
              >
                <div className="text-xs sm:text-sm font-medium truncate">
                  {lightboxImages[lightboxIndex].caption}
                  <span className="ml-2 font-mono text-xs text-slate-400">
                    ({lightboxIndex + 1} / {lightboxImages.length})
                  </span>
                </div>
                <button
                  type="button"
                  data-testid="lightbox-close-btn"
                  onClick={() => setLightboxIndex(null)}
                  aria-label="Close fullscreen image"
                  className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 hover:text-white hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-5xl max-h-[78vh] flex items-center justify-center rounded-2xl overflow-hidden border border-slate-800 bg-slate-950"
              >
                {!lightboxImgError ? (
                  (() => {
                    const lbUrl = lightboxImages[lightboxIndex].url;
                    const lbWebp = getResponsiveProjectWebpSource(lbUrl);
                    const isConceptLb = isConceptMockupImage(lbUrl);
                    return (
                      <picture className="flex items-center justify-center max-h-[78vh] max-w-full">
                        {lbWebp && (
                          <source
                            type="image/webp"
                            srcSet={lbWebp.srcSet}
                            sizes="(max-width: 1024px) 96vw, 1024px"
                          />
                        )}
                        <img
                          src={lbUrl}
                          alt={
                            isConceptLb
                              ? `Concept preview: ${lightboxImages[lightboxIndex].caption}`
                              : lightboxImages[lightboxIndex].caption
                          }
                          decoding="async"
                          onError={() => setLightboxImgError(true)}
                          className="max-h-[78vh] w-auto max-w-full object-contain"
                        />
                      </picture>
                    );
                  })()
                ) : (
                  <div className="py-20 px-8 text-center text-slate-300 text-sm">
                    Image preview unavailable.
                  </div>
                )}

                {lightboxImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxIndex((prev) =>
                          prev === null ? 0 : (prev - 1 + lightboxImages.length) % lightboxImages.length
                        )
                      }
                      aria-label="Previous project image"
                      className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-slate-950/80 border border-slate-700 text-white hover:bg-slate-900 cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxIndex((prev) =>
                          prev === null ? 0 : (prev + 1) % lightboxImages.length
                        )
                      }
                      aria-label="Next project image"
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-slate-950/80 border border-slate-700 text-white hover:bg-slate-900 cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
