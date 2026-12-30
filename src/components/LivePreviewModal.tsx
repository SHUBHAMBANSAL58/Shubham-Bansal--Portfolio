import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Monitor,
  Tablet,
  Smartphone,
  RotateCw,
  ExternalLink,
  Lock,
  Sparkles,
  CheckCircle2,
  Circle,
  Layers,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Share2,
  Check
} from 'lucide-react';
import { Project } from '../types/portfolio';
import { useSavedProjects, buildProjectShareUrl } from '../utils/savedProjects';
import {
  AethergridSimulatedApp,
  NexoraSimulatedApp,
  TracenestSimulatedApp,
  QuizverseSimulatedApp,
  GenericProjectSimulatedApp,
} from './LivePreviewExtraApps';

export type PreviewViewport = 'desktop' | 'tablet' | 'mobile';

interface LivePreviewModalProps {
  project: Project | null;
  onClose: () => void;
  onOpenCaseStudy?: (project: Project) => void;
}

const VIEWPORT_META: Record<
  PreviewViewport,
  { label: string; widthClass: string; dimensions: string }
> = {
  desktop: { label: 'Desktop', widthClass: 'w-full max-w-5xl', dimensions: '1280 × 800' },
  tablet: { label: 'Tablet', widthClass: 'w-full max-w-[768px]', dimensions: '768 × 1024' },
  mobile: { label: 'Mobile', widthClass: 'w-full max-w-[390px]', dimensions: '390 × 844' }
};

/* -------------------------------------------------------------------------- */
/* Simulated Project UIs (Interactive Mockups adapted per viewport breakpoint) */
/* -------------------------------------------------------------------------- */

const SkillSyncSimulatedApp: React.FC<{ viewport: PreviewViewport }> = ({ viewport }) => {
  const [targetRole, setTargetRole] = useState<'fullstack' | 'ai' | 'frontend'>('fullstack');
  const [completedMilestones, setCompletedMilestones] = useState<Record<string, boolean>>({
    m1: true,
    m2: false,
    m3: false
  });

  const roleConfigs = {
    fullstack: {
      title: 'Full Stack Software Engineer',
      readiness: 88,
      matched: ['React 19', 'TypeScript', 'Node.js', 'Express.js', 'REST APIs'],
      gaps: ['Distributed Caching (Redis)', 'Docker Multi-Stage CI'],
      milestones: [
        { id: 'm1', title: 'RESTful Service & Auth Architecture', eta: 'Completed' },
        { id: 'm2', title: 'Containerized Microservice Deployment', eta: 'Week 2' },
        { id: 'm3', title: 'Automated Integration Test Pipeline', eta: 'Week 3' }
      ]
    },
    ai: {
      title: 'AI Systems & LLM Developer',
      readiness: 82,
      matched: ['Python', 'Prompt Orchestration', 'Gemini SDK', 'Search Grounding'],
      gaps: ['Vector Embeddings Tuning', 'Evaluation Benchmarks'],
      milestones: [
        { id: 'm1', title: 'Grounded Multi-Turn AI Orchestration', eta: 'Completed' },
        { id: 'm2', title: 'Semantic Skill Vector Matching', eta: 'Week 2' },
        { id: 'm3', title: 'Retrieval Augmented Generation Pipeline', eta: 'Week 4' }
      ]
    },
    frontend: {
      title: 'Senior Frontend UI Architect',
      readiness: 92,
      matched: ['React.js', 'Tailwind CSS', 'WCAG 2.2 AA', 'Framer Motion'],
      gaps: ['WebAssembly Workers'],
      milestones: [
        { id: 'm1', title: 'Design System Tokens & Dual-Theme Parity', eta: 'Completed' },
        { id: 'm2', title: 'Core Web Vitals & Route Prefetching', eta: 'Week 2' },
        { id: 'm3', title: 'Zero-Runtime CSS Performance Audit', eta: 'Week 3' }
      ]
    }
  };

  const active = roleConfigs[targetRole];
  const completedCount = Object.values(completedMilestones).filter(Boolean).length;
  const dynamicScore = Math.min(99, active.readiness + (completedCount - 1) * 3);

  const toggleMilestone = (id: string) => {
    setCompletedMilestones((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 text-slate-900 dark:text-slate-100">
      {/* Simulated App Nav */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-bold">SkillSync AI Workspace</div>
            <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
              Career Readiness &amp; Gap Simulator
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'fullstack', label: 'Full Stack' },
              { id: 'ai', label: 'AI / LLM' },
              { id: 'frontend', label: 'Frontend' }
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTargetRole(tab.id)}
              className={`px-2.5 py-1 text-[11px] font-mono rounded-lg border transition-colors cursor-pointer ${
                targetRole === tab.id
                  ? 'bg-indigo-600 text-white border-indigo-500 font-semibold'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Responsive Grid */}
      <div
        className={`grid gap-4 ${
          viewport === 'mobile'
            ? 'grid-cols-1'
            : viewport === 'tablet'
            ? 'grid-cols-1 md:grid-cols-2'
            : 'grid-cols-1 lg:grid-cols-3'
        }`}
      >
        {/* Readiness Score Card */}
        <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70 space-y-3">
          <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-700 dark:text-indigo-300 font-semibold">
            Target Role Match
          </span>
          <div className="text-base font-bold">{active.title}</div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-indigo-700 dark:text-cyan-300 font-mono">
              {dynamicScore}%
            </span>
            <span className="text-xs text-slate-600 dark:text-slate-400">readiness index</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-600 to-cyan-500 transition-all duration-300"
              style={{ width: `${dynamicScore}%` }}
            />
          </div>
          <div className="pt-1 flex flex-wrap gap-1.5">
            {active.matched.map((s) => (
              <span
                key={s}
                className="px-2 py-0.5 text-[10px] font-mono rounded bg-white dark:bg-slate-900 border border-indigo-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              >
                ✓ {s}
              </span>
            ))}
          </div>
        </div>

        {/* Skill Gap Diagnosis */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-3">
          <span className="text-[11px] font-mono uppercase tracking-wider text-amber-700 dark:text-amber-300 font-semibold">
            Priority Growth Targets
          </span>
          <ul className="space-y-2">
            {active.gaps.map((gap) => (
              <li
                key={gap}
                className="p-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-medium flex items-center justify-between gap-2"
              >
                <span>{gap}</span>
                <span className="text-[10px] font-mono text-amber-700 dark:text-amber-300 font-semibold">
                  Queued
                </span>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-slate-600 dark:text-slate-400">
            Click milestones to simulate completion and watch readiness update live.
          </p>
        </div>

        {/* Interactive Learning Roadmap */}
        <div
          className={`p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-3 ${
            viewport === 'tablet' ? 'md:col-span-2' : ''
          }`}
        >
          <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-semibold">
            Interactive Milestone Graph
          </span>
          <div className="space-y-2">
            {active.milestones.map((m) => {
              const done = Boolean(completedMilestones[m.id]);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleMilestone(m.id)}
                  className={`w-full text-left p-2.5 rounded-lg border flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    done
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700/70'
                      : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span className={`text-xs font-medium truncate ${done ? 'line-through opacity-75' : ''}`}>
                      {m.title}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-600 dark:text-slate-400 shrink-0">
                    {done ? 'Done' : m.eta}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Main LivePreviewModal Shell                                                */
/* -------------------------------------------------------------------------- */

export const LivePreviewModal: React.FC<LivePreviewModalProps> = ({
  project,
  onClose,
  onOpenCaseStudy
}) => {
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');
  const [isReloading, setIsReloading] = useState<boolean>(false);
  const [shareCopied, setShareCopied] = useState<boolean>(false);
  const { savedIds, toggleSaved } = useSavedProjects();
  const isSaved = Boolean(project && savedIds.includes(project.id));

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (project) {
      setViewport('desktop');
      setShareCopied(false);
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'auto';
    };
  }, [project, onClose]);

  const handleCopyShareLink = async () => {
    if (!project || typeof window === 'undefined') return;
    const url = buildProjectShareUrl(window.location.origin, project.id);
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
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2000);
    }
  };

  const handleSimulatedReload = () => {
    setIsReloading(true);
    setTimeout(() => setIsReloading(false), 380);
  };

  if (typeof document === 'undefined') return null;

  const viewportConfig = VIEWPORT_META[viewport];

  return createPortal(
    <AnimatePresence>
      {project && (
        <motion.div
          key="live-preview-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-black/80 backdrop-blur-md"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="live-preview-modal-title"
        >
          <motion.div
            key="live-preview-dialog"
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-6xl max-h-[92vh] bg-slate-100 dark:bg-[#090d1c] border border-slate-300 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Toolbar: Browser Title, Responsive Device Switcher, Actions */}
            <div className="px-4 py-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="hidden sm:flex items-center gap-1.5 shrink-0" aria-hidden="true">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500/85" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500/85" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/85" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <h2
                      id="live-preview-modal-title"
                      className="text-sm font-bold text-slate-900 dark:text-white truncate"
                    >
                      {project.title} — Simulated Live Preview
                    </h2>
                    <span className="text-[10px] font-mono font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap shrink-0">
                      Interactive Sandbox
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-600 dark:text-slate-400">
                    <Lock className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="truncate">https://{project.id}.shubham.local</span>
                  </div>
                </div>
              </div>

              {/* Viewport Switcher (Desktop / Tablet / Mobile) */}
              <div
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                role="group"
                aria-label="Simulated viewport size"
              >
                {(
                  [
                    { id: 'desktop', icon: Monitor, label: 'Desktop' },
                    { id: 'tablet', icon: Tablet, label: 'Tablet' },
                    { id: 'mobile', icon: Smartphone, label: 'Mobile' }
                  ] as const
                ).map((mode) => {
                  const Icon = mode.icon;
                  const active = viewport === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setViewport(mode.id)}
                      aria-pressed={active}
                      aria-label={`${mode.label} viewport`}
                      title={`${mode.label} viewport (${VIEWPORT_META[mode.id].dimensions})`}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded-lg transition-colors cursor-pointer ${
                        active
                          ? 'bg-indigo-600 text-white font-semibold shadow-2xs'
                          : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{mode.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Action Controls */}
              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden lg:inline text-[11px] font-mono text-slate-600 dark:text-slate-400">
                  {viewportConfig.dimensions}
                </span>

                <button
                  type="button"
                  data-testid="live-preview-bookmark-btn"
                  aria-pressed={isSaved}
                  onClick={() => toggleSaved(project.id)}
                  title={isSaved ? 'Remove from saved shortlist' : 'Save project to shortlist'}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    isSaved
                      ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/50 text-amber-800 dark:text-amber-300'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-400/60 hover:text-amber-700 dark:hover:text-amber-300'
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
                  data-testid="live-preview-share-btn"
                  onClick={handleCopyShareLink}
                  title="Copy direct link to this project case study"
                  aria-label={shareCopied ? 'Project link copied' : `Copy share link for ${project.title}`}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    shareCopied
                      ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-500/50 text-emerald-800 dark:text-emerald-300'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400/60 hover:text-indigo-700 dark:hover:text-indigo-300'
                  }`}
                >
                  {shareCopied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">{shareCopied ? 'Copied!' : 'Share'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSimulatedReload}
                  title="Reload simulated preview"
                  aria-label="Reload simulated preview"
                  className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                >
                  <RotateCw className={`w-4 h-4 ${isReloading ? 'animate-spin text-indigo-600 dark:text-cyan-400' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Live Preview"
                  className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Responsive Mockup Stage */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-6 bg-slate-200/70 dark:bg-[#050814] flex flex-col items-center">
              <div
                data-testid="live-preview-viewport-frame"
                data-viewport={viewport}
                className={`${viewportConfig.widthClass} transition-all duration-300 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 shadow-2xl overflow-hidden`}
              >
                {/* Simulated Page Hero Banner inside Viewport */}
                <div className="px-4 sm:px-6 py-3 bg-gradient-to-r from-indigo-600 via-indigo-700 to-cyan-700 text-white flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-cyan-200" />
                    <span>{project.title}</span>
                  </span>
                  <span className="font-mono text-[11px] text-indigo-100">
                    Viewport: {viewportConfig.label} ({viewportConfig.dimensions})
                  </span>
                </div>

                {/* Simulated Interactive App Canvas */}
                <div className={`transition-opacity duration-200 ${isReloading ? 'opacity-40' : 'opacity-100'}`}>
                  {project.id === 'skillsync-ai' ? (
                    <SkillSyncSimulatedApp viewport={viewport} />
                  ) : project.id === 'aethergrid' ? (
                    <AethergridSimulatedApp viewport={viewport} />
                  ) : project.id === 'nexora-v3' ? (
                    <NexoraSimulatedApp viewport={viewport} />
                  ) : project.id === 'tracenest' ? (
                    <TracenestSimulatedApp viewport={viewport} />
                  ) : project.id === 'quizverse-nexus' ? (
                    <QuizverseSimulatedApp viewport={viewport} />
                  ) : (
                    <GenericProjectSimulatedApp project={project} />
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-4 sm:px-6 py-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors"
                >
                  <span>Inspect Source on GitHub</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                {onOpenCaseStudy && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCaseStudy(project);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-400 hover:text-cyan-900 dark:hover:text-cyan-300 transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Read Full Case Study</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                className="theme-btn-secondary px-4 py-1.5 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
