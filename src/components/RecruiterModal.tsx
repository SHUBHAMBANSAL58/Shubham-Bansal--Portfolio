import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  FileDown,
  Mail,
  Check,
  Copy,
  ExternalLink,
  Award,
  ArrowUpRight,
  GraduationCap,
  ClipboardCheck,
  Printer,
  Link2,
  Globe,
  BookmarkCheck,
} from 'lucide-react';
import { useCmsPortfolio } from '../context/CmsContext';
import {
  RECRUITER_ROLE_LENSES,
  buildRoleTailoredSummary,
  rankProjectsForRoleLens,
  type RecruiterRoleLens,
} from '../utils/portfolioIntelligence';
import {
  useSavedProjects,
  resolveSavedProjects,
  parseSavedIdsFromSearch,
  writeSavedProjectIds,
} from '../utils/savedProjects';

interface RecruiterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenResume: (lens?: RecruiterRoleLens) => void;
  onSelectProject?: (projectId: string) => void;
  initialLens?: RecruiterRoleLens;
}

const LENS_ORDER: RecruiterRoleLens[] = ['fullstack', 'ai', 'frontend'];

export const RecruiterModal: React.FC<RecruiterModalProps> = ({
  isOpen,
  onClose,
  onOpenResume,
  onSelectProject,
  initialLens = 'fullstack',
}) => {
  const { portfolio } = useCmsPortfolio();
  const profile = portfolio.profile;
  const experiences = portfolio.experiences;
  const projects = portfolio.projects;
  const education = portfolio.education;
  const skillCategories = portfolio.skillCategories;
  const [activeLens, setActiveLens] = useState<RecruiterRoleLens>(initialLens);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedDossier, setCopiedDossier] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const { savedIds } = useSavedProjects();
  const hydratedSavedRef = useRef(false);

  useEffect(() => {
    setActiveLens(initialLens);
  }, [initialLens]);

  useEffect(() => {
    if (!isOpen || hydratedSavedRef.current || projects.length === 0 || typeof window === 'undefined') {
      return;
    }
    hydratedSavedRef.current = true;
    const urlIds = parseSavedIdsFromSearch(
      window.location.search,
      projects.map((p) => p.id)
    );
    if (urlIds.length > 0) {
      writeSavedProjectIds(urlIds);
    }
  }, [isOpen, projects]);

  const lensConfig = RECRUITER_ROLE_LENSES[activeLens];

  const savedShortlistProjects = useMemo(
    () => resolveSavedProjects(projects, savedIds),
    [projects, savedIds]
  );

  const rankedProjects = useMemo(
    () => rankProjectsForRoleLens(projects, activeLens, 4),
    [projects, activeLens]
  );

  const orderedSkillCategories = useMemo(() => {
    return [...skillCategories].sort((a, b) => {
      const aIdx = lensConfig.preferredSkillCategories.findIndex((k) =>
        a.title.toLowerCase().includes(k.toLowerCase())
      );
      const bIdx = lensConfig.preferredSkillCategories.findIndex((k) =>
        b.title.toLowerCase().includes(k.toLowerCase())
      );
      return (aIdx === -1 ? 99 : aIdx) - (bIdx === -1 ? 99 : bIdx);
    });
  }, [skillCategories, lensConfig]);

  const primaryEdu = education[0];

  const getShareUrl = () => {
    if (typeof window === 'undefined') return '';
    const url = new URL(window.location.href);
    url.pathname = '/';
    url.hash = '';
    url.searchParams.set('recruiter', activeLens);
    if (savedShortlistProjects.length > 0) {
      url.searchParams.set(
        'saved',
        savedShortlistProjects.map((p) => p.id).join(',')
      );
    } else {
      url.searchParams.delete('saved');
    }
    return url.toString();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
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

  const copyTextWithFallback = async (text: string): Promise<boolean> => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fall through to execCommand fallback
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopyEmail = async () => {
    const ok = await copyTextWithFallback(profile.email);
    if (ok) {
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    }
  };

  const handleCopyDossier = async () => {
    const baseSummary = buildRoleTailoredSummary(portfolio, activeLens, getShareUrl());
    const shortlistSection =
      savedShortlistProjects.length > 0
        ? [
            '',
            `Saved Shortlist (${savedShortlistProjects.length}):`,
            ...savedShortlistProjects.map(
              (p) => `- ${p.title} (${p.liveUrl || p.githubUrl})`
            ),
          ].join('\n')
        : '';
    const ok = await copyTextWithFallback(`${baseSummary}${shortlistSection}`);
    if (ok) {
      setCopiedDossier(true);
      setTimeout(() => setCopiedDossier(false), 2200);
    }
  };

  const handleCopyShareLink = async () => {
    const url = getShareUrl();
    if (!url) return;
    const ok = await copyTextWithFallback(url);
    if (ok) {
      setCopiedShareLink(true);
      setTimeout(() => setCopiedShareLink(false), 2200);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="recruiter-modal-title"
      className="print-dossier-portal fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="print-dossier-sheet relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-card-elevated)] border border-[var(--border-subtle)] shadow-2xl p-6 sm:p-8 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close recruiter quick view"
          className="no-print absolute top-5 right-5 p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800/60 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="space-y-3 pr-8">
          <div className="flex items-center gap-2 text-xs font-mono theme-text-secondary-accent">
            <Award className="w-3.5 h-3.5" />
            <span>Role-Tailored Candidate Dossier</span>
          </div>
          <h2 id="recruiter-modal-title" className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            {profile.name} — {lensConfig.label}
          </h2>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {lensConfig.pitchHeadline}
          </p>

          {/* Role Lens Switcher */}
          <div
            role="tablist"
            aria-label="Tailor candidate dossier by target role"
            className="no-print inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800"
          >
            {LENS_ORDER.map((lensId) => {
              const cfg = RECRUITER_ROLE_LENSES[lensId];
              const isSelected = activeLens === lensId;
              return (
                <button
                  key={lensId}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  data-testid={`recruiter-lens-${lensId}`}
                  onClick={() => setActiveLens(lensId)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? 'theme-btn-primary shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {cfg.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Executive Quick Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 font-mono text-xs">
          <div>
            <span className="text-slate-600 dark:text-slate-400 block text-[11px]">Case Studies</span>
            <span className="font-bold text-slate-900 dark:text-white">
              {projects.filter((p) => !p.status || p.status === 'published').length} Published
            </span>
          </div>
          <div>
            <span className="text-slate-600 dark:text-slate-400 block text-[11px]">Education</span>
            <span className="font-bold text-slate-900 dark:text-white line-clamp-1">
              {primaryEdu ? primaryEdu.degree : 'B.Tech CSE'}
            </span>
          </div>
          <div>
            <span className="text-slate-600 dark:text-slate-400 block text-[11px]">Verified Roles</span>
            <span className="font-bold text-slate-900 dark:text-white">
              {experiences.length} Positions
            </span>
          </div>
          <div>
            <span className="text-slate-600 dark:text-slate-400 block text-[11px]">Certifications</span>
            <span className="font-bold text-emerald-700 dark:text-emerald-400">
              {portfolio.certifications.length} Verified
            </span>
          </div>
        </div>

        {/* Prioritized Deliverables for Selected Role */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-700 dark:text-slate-400 font-semibold">
              Top Matched Projects · {lensConfig.label}
            </h3>
            {onSelectProject && (
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                Click any project to inspect full case study
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {rankedProjects.map(({ project: proj, matchTag }) => (
              <div
                key={proj.id}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 hover:border-[var(--border-accent)] transition-colors space-y-2 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2 font-bold text-slate-900 dark:text-white">
                    {onSelectProject ? (
                      <button
                        type="button"
                        onClick={() => onSelectProject(proj.id)}
                        className="inline-flex items-center gap-1 text-left hover:text-[var(--text-accent)] transition-colors cursor-pointer"
                      >
                        <span>{proj.title}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    ) : (
                      <span>{proj.title}</span>
                    )}
                    <span className="text-[10px] font-mono theme-text-secondary-accent font-medium shrink-0">
                      {matchTag}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug line-clamp-2">
                    {proj.tagline}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-800/70">
                  <span className="text-[10px] font-mono theme-text-accent truncate">
                    {proj.technologies.slice(0, 3).join(' · ')}
                  </span>
                  <div className="flex items-center gap-2.5 shrink-0 font-mono text-[10px]">
                    {proj.liveUrl && (
                      <a
                        href={proj.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 hover:underline"
                      >
                        <Globe className="w-3 h-3" />
                        <span>Live</span>
                      </a>
                    )}
                    <a
                      href={proj.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 theme-text-secondary-accent hover:underline"
                    >
                      <span>GitHub</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Prioritized Core Stack Snapshot */}
        <div className="space-y-2">
          <h3 className="text-xs font-mono uppercase tracking-wider text-slate-700 dark:text-slate-400 font-semibold">
            Relevant Technical Stack
          </h3>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            {orderedSkillCategories.slice(0, 5).map((cat) => (
              <div key={cat.title} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-slate-600 dark:text-slate-400 font-mono">{cat.title}:</span>
                <span className="text-slate-900 dark:text-white font-medium">
                  {cat.skills.map((s) => s.name).join(', ')}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Saved Shortlist Projects (also included in Copy Summary, Share Link & Print) */}
        {savedShortlistProjects.length > 0 && (
          <div
            data-testid="recruiter-saved-shortlist"
            className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/35 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-mono font-semibold text-amber-800 dark:text-amber-300">
                <BookmarkCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Bookmarked Shortlist ({savedShortlistProjects.length})</span>
              </div>
              <span className="no-print text-[10px] font-mono text-amber-700/80 dark:text-amber-300/80">
                Included in Share &amp; Print
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {savedShortlistProjects.map((proj) => (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => {
                    if (onSelectProject) {
                      onClose();
                      onSelectProject(proj.id);
                    }
                  }}
                  className="text-left p-2.5 rounded-lg bg-white/85 dark:bg-slate-900/75 border border-amber-200/60 dark:border-amber-500/25 hover:border-amber-400/70 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {proj.title}
                    </span>
                    <ArrowUpRight className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate mt-0.5">
                    {proj.tagline}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Education Snapshot */}
        {primaryEdu && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5">
              <GraduationCap className="w-4 h-4 theme-text-accent shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-slate-900 dark:text-white">{primaryEdu.degree}</div>
                <div className="text-slate-600 dark:text-slate-400">
                  {primaryEdu.institution}{primaryEdu.affiliation ? ` · ${primaryEdu.affiliation}` : ''}
                </div>
              </div>
            </div>
            <span className="font-mono text-[11px] theme-text-secondary-accent font-semibold">
              {primaryEdu.period}
            </span>
          </div>
        )}

        {/* Verified Internships Summary */}
        <div className="space-y-2">
          <h3 className="text-xs font-mono uppercase tracking-wider text-slate-700 dark:text-slate-400 font-semibold">
            Verified Internship &amp; Engineering Experience
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {experiences.slice(0, 4).map((exp) => (
              <div key={exp.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="flex justify-between items-baseline gap-2 font-bold text-slate-900 dark:text-white">
                  <span className="truncate">{exp.organization}</span>
                  <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 shrink-0">
                    {exp.period}
                  </span>
                </div>
                <div className="theme-text-accent font-medium">{exp.role}</div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                  {exp.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Contact & Share Actions Footer */}
        <div className="no-print pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="recruiter-copy-share-link"
              onClick={handleCopyShareLink}
              className="theme-btn-secondary gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg cursor-pointer"
            >
              {copiedShareLink ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Link2 className="w-3.5 h-3.5" />}
              <span>{copiedShareLink ? 'Link Copied!' : 'Copy Share Link'}</span>
            </button>
            <button
              type="button"
              data-testid="recruiter-copy-dossier"
              onClick={handleCopyDossier}
              className="theme-btn-cyan gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg cursor-pointer"
            >
              {copiedDossier ? <Check className="w-3.5 h-3.5" /> : <ClipboardCheck className="w-3.5 h-3.5" />}
              <span>{copiedDossier ? 'Summary Copied!' : 'Copy Role Summary'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyEmail}
              className="theme-btn-ghost gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg cursor-pointer"
            >
              {copiedEmail ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedEmail ? 'Email Copied!' : 'Copy Email'}</span>
            </button>
            <a
              href={`mailto:${profile.email}`}
              className="theme-btn-primary gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email {profile.name.split(' ')[0]}</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="recruiter-print-dossier"
              onClick={() => window.print()}
              className="theme-btn-ghost gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" aria-hidden="true" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenResume(activeLens);
              }}
              className="theme-btn-secondary gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5 theme-text-accent" />
              <span>Full CV</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
