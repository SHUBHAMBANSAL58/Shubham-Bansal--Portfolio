import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Github, Globe, Layers, ArrowUpRight, GitCompare, Link2, ClipboardCopy, Check } from 'lucide-react';
import type { CmsProject } from '../types/cms';
import { PROJECT_ARCHITECTURES } from '../data/projectArchitectures';
import { buildProjectComparisonRows } from '../utils/portfolioIntelligence';
import { sanitizeHttpUrl } from '../utils/urlSanitizer';
import { buildCompareShareUrl, buildComparisonMarkdown } from '../utils/savedProjects';

interface ProjectComparisonModalProps {
  isOpen: boolean;
  projects: CmsProject[];
  onClose: () => void;
  onInspectProject: (project: CmsProject) => void;
  onOpenArchitecture: (projectId: string) => void;
}

export const ProjectComparisonModal: React.FC<ProjectComparisonModalProps> = ({
  isOpen,
  projects,
  onClose,
  onInspectProject,
  onOpenArchitecture,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = 'auto';
    };
  }, [isOpen, onClose]);

  const [linkCopied, setLinkCopied] = useState(false);
  const [markdownCopied, setMarkdownCopied] = useState(false);

  const rows = useMemo(
    () => buildProjectComparisonRows(projects, PROJECT_ARCHITECTURES),
    [projects]
  );

  const copyText = async (text: string): Promise<boolean> => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopyShareLink = async () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const url = buildCompareShareUrl(origin, projects.map((p) => p.id));
    if (!url) return;
    if (await copyText(url)) {
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2000);
    }
  };

  const handleCopyMarkdown = async () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const md = buildComparisonMarkdown(projects, rows, origin);
    if (!md) return;
    if (await copyText(md)) {
      setMarkdownCopied(true);
      window.setTimeout(() => setMarkdownCopied(false), 2000);
    }
  };

  if (!isOpen || projects.length < 2 || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-comparison-title"
      className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[88vh] flex flex-col rounded-xl bg-[var(--bg-card-elevated)] border border-[var(--border-subtle)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-4 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl theme-accent-soft border border-[var(--border-accent)] flex items-center justify-center">
              <GitCompare className="w-4 h-4" />
            </div>
            <div>
              <h2 id="project-comparison-title" className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                Side-by-Side Architecture &amp; Stack Comparison
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Comparing {projects.length} verified software builds strictly across stored metadata
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              data-testid="compare-copy-share-link"
              onClick={handleCopyShareLink}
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
            <button
              type="button"
              data-testid="compare-copy-markdown"
              onClick={handleCopyMarkdown}
              className="theme-btn-secondary gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-xl cursor-pointer"
            >
              {markdownCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="hidden sm:inline">Copied!</span>
                </>
              ) : (
                <>
                  <ClipboardCopy className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Copy Markdown</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Project Comparison"
              className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-canvas)] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Comparison Table */}
        <div className="flex-1 overflow-auto p-4 sm:p-6">
          <div className="min-w-[640px] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--bg-surface)] border-b border-[var(--border-subtle)]">
                  <th className="p-4 w-44 font-mono uppercase tracking-wider text-[11px] text-[var(--text-muted)] align-top">
                    Dimension
                  </th>
                  {projects.map((proj) => {
                    const safeGithub = sanitizeHttpUrl(proj.githubUrl);
                    const safeLive = sanitizeHttpUrl(proj.liveUrl);
                    return (
                      <th key={proj.id} className="p-4 align-top border-l border-[var(--border-subtle)]">
                        <div className="space-y-2">
                          <div>
                            <div className="text-sm font-bold text-[var(--text-primary)]">
                              {proj.title}
                            </div>
                            <div className="text-[11px] font-normal theme-text-accent mt-0.5">
                              {proj.tagline}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 pt-1 font-normal">
                            {safeGithub && (
                              <a
                                href={safeGithub}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-xl border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-accent)]"
                              >
                                <Github className="w-3 h-3" />
                                <span>Repo</span>
                              </a>
                            )}
                            {safeLive && (
                              <a
                                href={safeLive}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-xl border border-[var(--border-subtle)] text-[11px] theme-text-accent hover:underline"
                              >
                                <Globe className="w-3 h-3" />
                                <span>Live</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenArchitecture(proj.id);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[11px] text-[var(--text-primary)] hover:border-[var(--border-accent)] cursor-pointer"
                            >
                              <Layers className="w-3 h-3" />
                              <span>Diagram</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onInspectProject(proj);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-xl border border-[var(--border-accent)] theme-accent-soft text-[11px] cursor-pointer"
                            >
                              <span>Case Study</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {rows.map((row) => (
                  <tr key={row.label} className="hover:bg-[var(--bg-surface)]">
                    <td className="p-4 font-mono text-[11px] font-semibold text-[var(--text-primary)] align-top bg-[var(--bg-surface)]">
                      {row.label}
                    </td>
                    {row.values.map((val, idx) => (
                      <td
                        key={`${row.label}-${projects[idx]?.id || idx}`}
                        className="p-4 text-xs text-[var(--text-secondary)] leading-relaxed align-top border-l border-[var(--border-subtle)]"
                      >
                        {val}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
