import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { PROJECT_ARCHITECTURES } from '../data/projectArchitectures';
import {
  X,
  Layers,
  Globe,
  Network,
  Cpu,
  Database,
  ArrowRight,
  ShieldCheck,
  Code2,
  ExternalLink,
  Github,
  CheckCircle2,
  Workflow,
  Info,
  Search,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Bookmark,
  BookmarkCheck,
  Link2,
  Check
} from 'lucide-react';
import { useSavedProjects, buildArchitectureShareUrl } from '../utils/savedProjects';

interface ArchitectureExplorerModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProjectId?: string | null;
}

export const ArchitectureExplorerModal: React.FC<ArchitectureExplorerModalProps> = ({
  isOpen,
  onClose,
  initialProjectId
}) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    initialProjectId || PROJECT_ARCHITECTURES[0].projectId
  );
  const [activeTab, setActiveTab] = useState<'diagram' | 'dataflow'>('diagram');
  const [selectedTierKey, setSelectedTierKey] = useState<'frontend' | 'api' | 'backend' | 'database'>('frontend');
  const [activeDataFlowStep, setActiveDataFlowStep] = useState<number>(1);
  const [archSearch, setArchSearch] = useState<string>('');
  const [zoom, setZoom] = useState<number>(1);
  const [linkCopied, setLinkCopied] = useState<boolean>(false);
  const { savedIds, toggleSaved } = useSavedProjects();
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const dragStateRef = React.useRef<{ active: boolean; startX: number; origScrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    origScrollLeft: 0,
    moved: false
  });

  // Sync initialProjectId when opened
  useEffect(() => {
    if (initialProjectId) {
      const match = PROJECT_ARCHITECTURES.find((p) => p.projectId === initialProjectId);
      if (match) {
        setSelectedProjectId(match.projectId);
      }
    }
  }, [initialProjectId]);

  useEffect(() => {
    setZoom(1);
    if (stageRef.current) {
      stageRef.current.scrollLeft = 0;
    }
  }, [selectedProjectId, isOpen]);

  // Handle escape key, arrow step navigation, and body scroll lock
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isEditing || activeTab !== 'dataflow') return;
      const totalSteps =
        (
          PROJECT_ARCHITECTURES.find((p) => p.projectId === selectedProjectId) ||
          PROJECT_ARCHITECTURES[0]
        ).dataFlowSteps.length;
      if (e.key === 'ArrowRight') {
        setActiveDataFlowStep((prev) => Math.min(totalSteps, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setActiveDataFlowStep((prev) => Math.max(1, prev - 1));
      }
    };

    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = 'auto';
    }

    return () => {
      document.body.style.overflow = 'auto';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, activeTab, selectedProjectId]);

  const currentProject =
    PROJECT_ARCHITECTURES.find((p) => p.projectId === selectedProjectId) ||
    PROJECT_ARCHITECTURES[0];

  const tiers = [
    {
      key: 'frontend' as const,
      tier: currentProject.tiers.frontend,
      icon: Globe,
      color: 'text-cyan-700 dark:text-cyan-400',
      borderColor: 'border-cyan-300 dark:border-cyan-500/30',
      activeBorder: 'border-cyan-500 dark:border-cyan-400 ring-2 ring-cyan-500/20',
      bgColor: 'bg-cyan-50/70 dark:bg-cyan-950/20',
      accentBg: 'bg-cyan-100 dark:bg-cyan-500/10'
    },
    {
      key: 'api' as const,
      tier: currentProject.tiers.api,
      icon: Network,
      color: 'theme-text-accent',
      borderColor: 'border-[var(--border-accent)]',
      activeBorder: 'border-[var(--border-accent)] ring-1 ring-[var(--border-accent)]',
      bgColor: 'bg-[var(--bg-surface)]',
      accentBg: 'theme-accent-soft'
    },
    {
      key: 'backend' as const,
      tier: currentProject.tiers.backend,
      icon: Cpu,
      color: 'text-purple-700 dark:text-purple-400',
      borderColor: 'border-purple-300 dark:border-purple-500/30',
      activeBorder: 'border-purple-500 dark:border-purple-400 ring-2 ring-purple-500/20',
      bgColor: 'bg-purple-50/70 dark:bg-purple-950/20',
      accentBg: 'bg-purple-100 dark:bg-purple-500/10'
    },
    {
      key: 'database' as const,
      tier: currentProject.tiers.database,
      icon: Database,
      color: 'text-emerald-700 dark:text-emerald-400',
      borderColor: 'border-emerald-300 dark:border-emerald-500/30',
      activeBorder: 'border-emerald-500 dark:border-emerald-400 ring-2 ring-emerald-500/20',
      bgColor: 'bg-emerald-50/70 dark:bg-emerald-950/20',
      accentBg: 'bg-emerald-100 dark:bg-emerald-500/10'
    }
  ];

  const activeTierConfig = tiers.find((t) => t.key === selectedTierKey) || tiers[0];
  const activeStep =
    currentProject.dataFlowSteps.find((s) => s.step === activeDataFlowStep) ||
    currentProject.dataFlowSteps[0];

  const normalizedQuery = archSearch.trim().toLowerCase();
  const tierMatchesQuery = (t: (typeof tiers)[number]): boolean => {
    if (!normalizedQuery) return true;
    const haystack = [
      t.tier.name,
      t.tier.title,
      t.tier.description,
      t.tier.securityOrOptimization,
      ...t.tier.technologies,
      ...t.tier.keyComponents,
      ...t.tier.protocolsOrFormats,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  };

  const stepMatchesQuery = (s: (typeof currentProject.dataFlowSteps)[number]): boolean => {
    if (!normalizedQuery) return true;
    const haystack = [s.source, s.target, s.action, s.description, s.payloadType]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  };

  const resetView = () => {
    setZoom(1);
    if (stageRef.current) {
      stageRef.current.scrollLeft = 0;
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="arch-explorer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="architecture-explorer-title"
          style={{ zIndex: 70 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="fixed inset-0 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            key="arch-explorer-container"
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12, transition: { duration: 0.18, ease: 'easeIn' } }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-5xl max-h-[92vh] flex flex-col rounded-xl bg-[var(--bg-card-elevated)] border border-[var(--border-subtle)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Header Bar */}
            <div className="p-4 sm:px-6 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl theme-accent-soft border border-[var(--border-accent)] flex items-center justify-center">
                  <Layers className="w-5 h-5" />
                </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-wider theme-text-accent font-semibold">
                  System Architecture Explorer
                </span>
                <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-mono text-[var(--text-secondary)] bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-xl">
                  4-Tier Stack
                </span>
              </div>
              <h2 id="architecture-explorer-title" className="text-lg sm:text-xl font-bold text-[var(--text-primary)] tracking-tight">
                Tech Stack Architecture Diagram
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              data-testid="arch-bookmark-btn"
              aria-pressed={savedIds.includes(currentProject.projectId)}
              onClick={() => toggleSaved(currentProject.projectId)}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                savedIds.includes(currentProject.projectId)
                  ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/50 text-amber-800 dark:text-amber-300'
                  : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-amber-400/60 hover:text-amber-700 dark:hover:text-amber-300'
              }`}
            >
              {savedIds.includes(currentProject.projectId) ? (
                <BookmarkCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              ) : (
                <Bookmark className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {savedIds.includes(currentProject.projectId) ? 'Saved' : 'Save'}
              </span>
            </button>
            <button
              type="button"
              data-testid="arch-copy-share-link"
              onClick={async () => {
                const origin = typeof window !== 'undefined' ? window.location.origin : '';
                const url = buildArchitectureShareUrl(origin, currentProject.projectId);
                if (!url) return;
                let ok = false;
                try {
                  if (navigator?.clipboard?.writeText) {
                    await navigator.clipboard.writeText(url);
                    ok = true;
                  }
                } catch {
                  // Fallback below
                }
                if (!ok) {
                  try {
                    const ta = document.createElement('textarea');
                    ta.value = url;
                    ta.setAttribute('readonly', '');
                    ta.style.position = 'fixed';
                    ta.style.opacity = '0';
                    document.body.appendChild(ta);
                    ta.select();
                    ok = document.execCommand('copy');
                    document.body.removeChild(ta);
                  } catch {
                    ok = false;
                  }
                }
                if (ok) {
                  setLinkCopied(true);
                  window.setTimeout(() => setLinkCopied(false), 2000);
                }
              }}
              className="theme-btn-cyan gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-xl cursor-pointer"
            >
              {linkCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="hidden sm:inline">Link Copied!</span>
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Share Link</span>
                </>
              )}
            </button>
            <span className="hidden lg:inline-block text-[11px] font-mono text-slate-600 dark:text-slate-400 ml-1">
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">ESC</kbd>
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close architecture explorer"
              className="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-canvas)] rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-accent)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Project Selector Pills */}
        <div className="p-3 sm:px-6 bg-[var(--bg-canvas)] border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono text-[var(--text-muted)] shrink-0 hidden lg:inline">
              Select Project:
            </span>
            {PROJECT_ARCHITECTURES.map((p) => {
              const isSelected = p.projectId === selectedProjectId;
              return (
                <button
                  key={p.projectId}
                  type="button"
                  onClick={() => {
                    setSelectedProjectId(p.projectId);
                    setActiveDataFlowStep(1);
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-xl whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer border ${
                    isSelected
                      ? 'theme-btn-primary'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--border-accent)]'
                  }`}
                >
                  <span>{p.projectTitle}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-xl font-mono ${
                    isSelected ? 'bg-black/20 text-current' : 'bg-[var(--bg-canvas)] text-[var(--text-muted)]'
                  }`}>
                    {p.category}
                  </span>
                </button>
              );
            })}
          </div>

          {/* View Mode Toggle: Diagram vs Flow */}
          <div className="flex items-center gap-1 bg-[var(--bg-surface)] p-1 rounded-xl border border-[var(--border-subtle)] shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('diagram')}
              className={`px-2.5 py-1 text-xs font-medium rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'diagram'
                  ? 'theme-accent-soft font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Stack Diagram</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('dataflow')}
              className={`px-2.5 py-1 text-xs font-medium rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'dataflow'
                  ? 'theme-accent-soft font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Workflow className="w-3.5 h-3.5" />
              <span>Data Flow Trace</span>
            </button>
          </div>
        </div>

        {/* Scrollable Main Content Area */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1 text-[var(--text-secondary)]">
          {/* Active Project Dossier Strip */}
          <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <span className="theme-text-accent font-semibold">{currentProject.category}</span>
                <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                <span className="text-[var(--text-muted)]">{currentProject.architecturePattern}</span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] tracking-tight">
                {currentProject.projectTitle}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                {currentProject.tagline}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="text-xs font-mono px-3 py-1.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                <span className="text-[var(--text-muted)]">DB: </span>
                <span className="text-emerald-700 dark:text-emerald-400 font-semibold">{currentProject.databaseEngine}</span>
              </div>

              <a
                href={currentProject.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="theme-btn-secondary gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl"
              >
                <Github className="w-3.5 h-3.5" />
                <span>GitHub Repo</span>
                <ExternalLink className="w-3 h-3 text-[var(--text-muted)]" />
              </a>
            </div>
          </div>

          {/* Search & Diagram Zoom Controls Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={archSearch}
                onChange={(e) => setArchSearch(e.target.value)}
                data-testid="arch-search-input"
                placeholder="Search tiers, stack, or flow steps (e.g. JWT, Firestore)..."
                aria-label="Filter architecture components"
                className="w-full pl-8 pr-8 py-1.5 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-accent)]"
              />
              {archSearch && (
                <button
                  type="button"
                  onClick={() => setArchSearch('')}
                  aria-label="Clear filter"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {activeTab === 'diagram' && (
              <div className="flex items-center gap-1.5 self-start sm:self-auto">
                <span className="hidden lg:inline text-[11px] font-mono text-[var(--text-muted)] mr-1">
                  Drag or scroll stage to pan
                </span>
                <button
                  type="button"
                  data-testid="arch-zoom-out"
                  onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
                  aria-label="Zoom out diagram"
                  className="p-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-accent)] cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-mono px-2 py-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] tabular-nums min-w-[46px] text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  data-testid="arch-zoom-in"
                  onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
                  aria-label="Zoom in diagram"
                  className="p-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-accent)] cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  data-testid="arch-zoom-reset"
                  onClick={resetView}
                  aria-label="Reset zoom and pan"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-mono rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--border-accent)] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>
            )}
          </div>

          {activeTab === 'diagram' ? (
            /* ==============================================================
               DIAGRAM VIEW: 4 Core Tiers with Interactive Zoom/Pan & Inspector
               ============================================================== */
            <div className="space-y-6">
              {/* Interactive Pan & Zoom Stage */}
              <div
                ref={stageRef}
                onPointerDown={(e) => {
                  dragStateRef.current = {
                    active: true,
                    startX: e.clientX,
                    origScrollLeft: stageRef.current?.scrollLeft ?? 0,
                    moved: false
                  };
                }}
                onPointerMove={(e) => {
                  const ds = dragStateRef.current;
                  if (!ds.active || !stageRef.current) return;
                  const dx = e.clientX - ds.startX;
                  if (Math.abs(dx) > 5) {
                    ds.moved = true;
                    stageRef.current.scrollLeft = ds.origScrollLeft - dx;
                  }
                }}
                onPointerUp={() => {
                  dragStateRef.current.active = false;
                }}
                onPointerCancel={() => {
                  dragStateRef.current.active = false;
                }}
                className="overflow-x-auto overflow-y-hidden touch-pan-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 sm:p-4 select-none cursor-grab active:cursor-grabbing"
              >
                <div
                  style={{
                    width: `${Math.round(zoom * 100)}%`,
                    minWidth: zoom > 1 ? `${Math.round(zoom * 680)}px` : undefined,
                    marginInline: zoom < 1 ? 'auto' : undefined,
                    transition: dragStateRef.current.active ? 'none' : 'width 160ms ease-out'
                  }}
                  className="space-y-4"
                >
                  {/* Visual Pipeline Flow */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 relative">
                    {tiers.map((t, idx) => {
                      const Icon = t.icon;
                      const isSelected = selectedTierKey === t.key;
                      const isMatched = tierMatchesQuery(t);

                      return (
                        <button
                          key={t.key}
                          type="button"
                          onClick={() => {
                            if (dragStateRef.current.moved) return;
                            setSelectedTierKey(t.key);
                          }}
                          className={`text-left w-full cursor-pointer rounded-xl p-4 transition-all duration-200 border flex flex-col justify-between relative group ${
                            t.bgColor
                          } ${isSelected ? t.activeBorder : `${t.borderColor} hover:border-[var(--border-accent)]`} ${
                            normalizedQuery && !isMatched ? 'opacity-40' : 'opacity-100'
                          } ${normalizedQuery && isMatched ? 'ring-1 ring-[var(--border-accent)]' : ''}`}
                        >
                          <div className="space-y-3 w-full">
                            <div className="flex items-center justify-between gap-2">
                              <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${t.accentBg} ${t.color}`}>
                                <Icon className="w-4 h-4" />
                              </div>
                              <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                                Tier {idx + 1}
                              </span>
                            </div>

                            <div>
                              <span className={`text-xs font-mono uppercase tracking-wider font-semibold ${t.color}`}>
                                {t.tier.name}
                              </span>
                              <h4 className="text-sm font-bold text-[var(--text-primary)] line-clamp-1 mt-0.5">
                                {t.tier.title}
                              </h4>
                            </div>

                            {/* Technology List (Unboxed dot separated per zero-pill) */}
                            <div className="text-[11px] font-mono text-[var(--text-muted)] leading-relaxed pt-2 border-t border-[var(--border-subtle)]">
                              {t.tier.technologies.slice(0, 3).map((tech, tIdx) => (
                                <span key={tech}>
                                  {tIdx > 0 && <span className="mx-1 text-[var(--text-muted)]">·</span>}
                                  <span className="text-[var(--text-primary)]">{tech}</span>
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="pt-3 mt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] w-full">
                            <span className="text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors">
                              {isSelected ? 'Inspecting Tier' : 'Click to inspect'}
                            </span>
                            <ArrowRight className={`w-3.5 h-3.5 transition-transform ${
                              isSelected ? `${t.color} translate-x-1` : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                            }`} />
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Data Flow Directional Indicators */}
                  <div className="hidden md:flex items-center justify-around px-8 text-xs font-mono text-[var(--text-muted)]">
                    <div className="flex items-center gap-1.5">
                      <span>Client Request</span>
                      <ArrowRight className="w-3.5 h-3.5 theme-text-accent" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span>Routing & Auth</span>
                      <ArrowRight className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span>Queries & Commits</span>
                      <ArrowRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Deep-Dive Tier Inspector Card */}
              <div className={`rounded-xl border p-5 sm:p-6 transition-all bg-[var(--bg-surface)] ${activeTierConfig.borderColor}`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${activeTierConfig.accentBg} ${activeTierConfig.color}`}>
                      <activeTierConfig.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-mono uppercase tracking-wider font-semibold ${activeTierConfig.color}`}>
                          Tier Focus: {activeTierConfig.tier.name} Layer
                        </span>
                      </div>
                      <h4 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                        {activeTierConfig.tier.title}
                      </h4>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {activeTierConfig.tier.protocolsOrFormats.map((p, pIdx) => (
                      <span
                        key={pIdx}
                        className="px-2 py-0.5 text-[11px] font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 rounded"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5">
                  {/* Left Column: Description & Security/Optimization (7 cols) */}
                  <div className="lg:col-span-7 space-y-4">
                    <div>
                      <span className="text-xs font-mono uppercase tracking-wider text-slate-600 dark:text-slate-400 font-semibold">
                        Layer Role & Architecture
                      </span>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed mt-1">
                        {activeTierConfig.tier.description}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-mono theme-text-accent font-semibold">
                        <ShieldCheck className="w-3.5 h-3.5 theme-text-accent" />
                        <span>Security & Performance Rationale:</span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {activeTierConfig.tier.securityOrOptimization}
                      </p>
                    </div>

                    <div>
                      <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)] font-semibold">
                        Technologies Deployed
                      </span>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-[var(--text-secondary)] mt-1">
                        {activeTierConfig.tier.technologies.map((t, idx) => (
                          <span key={t}>
                            {idx > 0 && <span className="text-[var(--text-muted)] mr-2">·</span>}
                            <span className="text-[var(--text-primary)] font-medium">{t}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Key Components & Handlers (5 cols) */}
                  <div className="lg:col-span-5 space-y-3 bg-[var(--bg-canvas)] p-4 rounded-xl border border-[var(--border-subtle)]">
                    <span className="text-xs font-mono uppercase tracking-wider text-slate-700 dark:text-slate-400 font-semibold flex items-center gap-1.5">
                      <Code2 className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                      <span>Key Architectural Components</span>
                    </span>
                    <ul className="space-y-2">
                      {activeTierConfig.tier.keyComponents.map((comp, cIdx) => (
                        <li key={cIdx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                          <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${activeTierConfig.color}`} />
                          <span>{comp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* ==============================================================
               DATA FLOW TRACE VIEW: End-to-End Request/Response Lifecycle
               ============================================================== */
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-mono uppercase tracking-wider theme-text-accent font-semibold">
                    End-to-End Request & Response Pipeline
                  </span>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Step-by-step trace showing how user interactions travel through each architectural tier.
                  </p>
                </div>

                <div className="flex items-center gap-1.5 text-xs font-mono text-[var(--text-muted)] shrink-0">
                  <span data-testid="arch-step-counter">
                    Step {activeStep.step} of {currentProject.dataFlowSteps.length}
                  </span>
                </div>
              </div>

              {/* Pipeline Progress Track */}
              <div
                aria-hidden="true"
                className="h-1 w-full bg-[var(--border-subtle)] overflow-hidden"
              >
                <div
                  className="h-full bg-[var(--text-accent)] transition-all duration-300 ease-out"
                  style={{
                    width: `${Math.round((activeStep.step / Math.max(1, currentProject.dataFlowSteps.length)) * 100)}%`
                  }}
                />
              </div>

              {/* Step Navigation Pill Stepper */}
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                {currentProject.dataFlowSteps.map((s) => {
                  const isActive = s.step === activeDataFlowStep;
                  const stepMatched = stepMatchesQuery(s);
                  return (
                    <button
                      key={s.step}
                      type="button"
                      onClick={() => setActiveDataFlowStep(s.step)}
                      className={`p-2.5 rounded-xl text-left transition-all border cursor-pointer ${
                        isActive
                          ? 'theme-accent-soft border-[var(--border-accent)]'
                          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-accent)]'
                      } ${normalizedQuery && !stepMatched ? 'opacity-40' : 'opacity-100'}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] font-mono font-bold ${
                          isActive ? 'theme-text-accent' : 'text-[var(--text-muted)]'
                        }`}>
                          0{s.step}
                        </span>
                        {isActive && <span className="w-1.5 h-1.5 bg-[var(--text-accent)]" />}
                      </div>
                      <span className="text-[11px] font-semibold block truncate mt-1">
                        {s.source.split(' ')[0]} → {s.target.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Step Card */}
              <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl theme-accent-soft border border-[var(--border-accent)] flex items-center justify-center font-mono font-bold text-xs">
                      {activeStep.step}
                    </div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                      <span className="theme-text-accent font-mono">{activeStep.source}</span>
                      <ArrowRight className="w-4 h-4 text-[var(--text-muted)]" />
                      <span className="text-purple-700 dark:text-purple-400 font-mono">{activeStep.target}</span>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 text-xs font-mono bg-[var(--bg-canvas)] theme-text-accent rounded-xl border border-[var(--border-subtle)]">
                    {activeStep.payloadType}
                  </span>
                </div>

                <div className="space-y-3">
                  <div>
                    <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)] font-semibold">
                      Action Executed
                    </span>
                    <p className="text-sm font-medium text-[var(--text-primary)] mt-1 leading-relaxed">
                      {activeStep.action}
                    </p>
                  </div>

                  <div>
                    <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)] font-semibold">
                      Architectural Handling Rationale
                    </span>
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
                      {activeStep.description}
                    </p>
                  </div>
                </div>

                {/* Stepper Controls */}
                <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setActiveDataFlowStep((prev) => Math.max(1, prev - 1))}
                    disabled={activeDataFlowStep === 1}
                    className="theme-btn-secondary px-3 py-1.5 text-xs font-semibold rounded-xl disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    Previous Step
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setActiveDataFlowStep((prev) =>
                        Math.min(currentProject.dataFlowSteps.length, prev + 1)
                      )
                    }
                    disabled={activeDataFlowStep === currentProject.dataFlowSteps.length}
                    className="theme-btn-primary px-3 py-1.5 text-xs font-semibold rounded-xl disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    Next Step
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:px-6 bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-muted)]">
            <Info className="w-3.5 h-3.5 theme-text-accent shrink-0" />
            <span className="hidden sm:inline">
              Architecture represents real implementation in Shubham's GitHub repositories.
            </span>
            <span className="sm:hidden">Verified architecture blueprints.</span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 w-full sm:w-auto justify-end">
            <a
              href={currentProject.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="theme-btn-secondary gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-xl whitespace-nowrap shrink-0"
            >
              <Github className="w-3.5 h-3.5" />
              <span>Inspect Source</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="theme-btn-primary px-4 py-1.5 text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              Done Exploring
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
