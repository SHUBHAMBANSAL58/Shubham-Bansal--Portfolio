import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Copy, Check, Download, FileText, Sparkles, BookmarkCheck } from 'lucide-react';
import { useCmsPortfolio } from '../context/CmsContext';
import {
  generateReadmeFromProject,
  generateProjectReadme,
  generateShortlistPackReadme,
} from '../utils/readmeGenerator';
import { useSavedProjects, resolveSavedProjects } from '../utils/savedProjects';
import { AnalyticsEvents } from '../utils/firebaseAnalytics';

interface ReadmeGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProjectId?: string | null;
}

export const ReadmeGeneratorModal: React.FC<ReadmeGeneratorModalProps> = ({
  isOpen,
  onClose,
  initialProjectId,
}) => {
  const { portfolio } = useCmsPortfolio();
  const projects = portfolio.projects;
  const { savedIds } = useSavedProjects();
  const savedProjects = resolveSavedProjects(projects, savedIds);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    initialProjectId || projects[0]?.id || ''
  );
  const [copied, setCopied] = useState<boolean>(false);
  const [mode, setMode] = useState<'project' | 'shortlist' | 'custom'>('project');
  const customMode = mode === 'custom';
  const shortlistMode = mode === 'shortlist' && savedProjects.length > 0;
  const [customTitle, setCustomTitle] = useState<string>('My Awesome Engineering Project');
  const [customTagline, setCustomTagline] = useState<string>('High-Performance Full-Stack Web Platform');
  const [customDesc, setCustomDesc] = useState<string>('A modern, scalable web service engineered with production-ready standards.');
  const [customTech, setCustomTech] = useState<string>('React, TypeScript, Node.js, Express, PostgreSQL, Tailwind CSS');

  // Sync selected project or shortlist mode whenever modal opens
  useEffect(() => {
    if (isOpen && initialProjectId) {
      if (initialProjectId === '__shortlist__' && savedProjects.length > 0) {
        setMode('shortlist');
        return;
      }
      const exists = projects.some((p) => p.id === initialProjectId);
      if (exists) {
        setSelectedProjectId(initialProjectId);
        setMode('project');
      }
    }
  }, [isOpen, initialProjectId, projects, savedProjects.length]);

  // Escape key & body scroll lock
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'auto';
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const currentProject = projects.find((p) => p.id === selectedProjectId) || projects[0];

  const generatedMarkdown = shortlistMode
    ? generateShortlistPackReadme(
        savedProjects,
        typeof window !== 'undefined' ? window.location.origin : ''
      )
    : customMode
      ? generateProjectReadme({
          projectTitle: customTitle,
          tagline: customTagline,
          description: customDesc,
          technologies: customTech.split(',').map((t) => t.trim()).filter(Boolean),
          features: [
            'Modular Component Architecture',
            'Type-Safe REST API Endpoints',
            'Responsive Cross-Platform UI Design',
            'Automated CI/CD & Production Build Pipeline',
          ],
          problem: 'Engineering teams often need clear architectural specifications and standardized documentation.',
          solution: 'Built with layered separation of concerns and end-to-end data flow validation.',
        })
      : generateReadmeFromProject(currentProject);

  const handleCopy = async () => {
    let didCopy = false;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(generatedMarkdown);
        didCopy = true;
      }
    } catch {
      // Fallback below
    }
    if (!didCopy) {
      try {
        const ta = document.createElement('textarea');
        ta.value = generatedMarkdown;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        didCopy = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        didCopy = false;
      }
    }
    if (didCopy) {
      setCopied(true);
      AnalyticsEvents.trackReadmeGenerated(
        shortlistMode
          ? `Shortlist Pack (${savedProjects.length})`
          : customMode
            ? customTitle
            : currentProject.title
      );
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([generatedMarkdown], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const baseName = shortlistMode
      ? 'shortlist-pack'
      : (customMode ? customTitle : currentProject.title).toLowerCase().replace(/[^a-z0-9]/g, '-');
    link.download = `${baseName}-README.md`;
    link.click();
    URL.revokeObjectURL(url);
    AnalyticsEvents.trackReadmeGenerated(
      shortlistMode
        ? `Shortlist Pack (${savedProjects.length})`
        : customMode
          ? customTitle
          : currentProject.title
    );
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Professional README.md Generator"
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] rounded-xl bg-[var(--bg-card-elevated)] border border-[var(--border-subtle)] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl theme-accent-soft border border-[var(--border-accent)] flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--text-primary)] tracking-tight flex items-center gap-2">
                <span>Professional README.md Generator</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-xl theme-accent-soft border border-[var(--border-accent)]">
                  Markdown v2.0
                </span>
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Generate production-ready GitHub documentation with badges, stack specs, and setup instructions.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-canvas)] transition-colors cursor-pointer"
            aria-label="Close README generator"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Project Selector & Mode Switch */}
        <div className="px-6 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)] font-semibold mr-1">
              Select Project Template:
            </span>
            {savedProjects.length > 0 && (
              <button
                type="button"
                data-testid="readme-shortlist-mode"
                onClick={() => setMode('shortlist')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono rounded-xl border transition-all cursor-pointer ${
                  shortlistMode
                    ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                    : 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-500/50 hover:bg-amber-100 dark:hover:bg-amber-500/25'
                }`}
              >
                <BookmarkCheck className="w-3.5 h-3.5" />
                <span>Shortlist Pack ({savedProjects.length})</span>
              </button>
            )}
            {projects.map((p) => {
              const isSelected = !customMode && !shortlistMode && selectedProjectId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedProjectId(p.id);
                    setMode('project');
                  }}
                  className={`px-3 py-1 text-xs font-mono rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'theme-btn-primary font-semibold'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--border-accent)]'
                  }`}
                >
                  {p.title}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setMode('custom')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono rounded-xl border transition-all cursor-pointer ${
                customMode
                  ? 'theme-accent-soft border-[var(--border-accent)] font-semibold'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--border-accent)]'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>Custom Project</span>
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="theme-btn-secondary gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-emerald-700 dark:text-emerald-400">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 theme-text-accent" />
                  <span>Copy Markdown</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="theme-btn-primary gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-xl cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .md</span>
            </button>
          </div>
        </div>

        {/* Custom Edit Inputs if in Custom Mode */}
        {customMode && (
          <div className="px-6 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[11px] font-mono text-[var(--text-muted)] mb-1">Project Title</label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs focus:outline-none focus:border-[var(--border-accent)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono text-[var(--text-muted)] mb-1">Tagline / Subtitle</label>
              <input
                type="text"
                value={customTagline}
                onChange={(e) => setCustomTagline(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs focus:outline-none focus:border-[var(--border-accent)]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-mono text-[var(--text-muted)] mb-1">Technologies (comma-separated)</label>
              <input
                type="text"
                value={customTech}
                onChange={(e) => setCustomTech(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs focus:outline-none focus:border-[var(--border-accent)]"
              />
            </div>
          </div>
        )}

        {/* Markdown Preview Area */}
        <div className="flex-1 overflow-y-auto p-6 bg-[var(--bg-canvas)]">
          <pre className="text-xs font-mono text-[var(--text-primary)] whitespace-pre-wrap select-all leading-relaxed bg-[var(--bg-surface)] p-5 rounded-xl border border-[var(--border-subtle)]">
            {generatedMarkdown}
          </pre>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)] font-mono">
          <span className="flex items-center gap-1.5 theme-text-accent font-medium">
            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>
              {shortlistMode
                ? `Combined shortlist summary (${savedProjects.length} projects) ready to copy or download`
                : 'Ready to place in repository root as README.md'}
            </span>
          </span>
          <span className="text-[11px] text-[var(--text-muted)]">
            {generatedMarkdown.length} characters
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
};
