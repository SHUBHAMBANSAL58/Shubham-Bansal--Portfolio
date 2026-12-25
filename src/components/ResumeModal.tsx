import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  FileDown,
  Printer,
  MapPin,
  GraduationCap,
  Briefcase,
  Award,
  Code2,
  Cpu,
  Globe,
  ExternalLink,
  ClipboardCopy,
  Check,
  BookmarkCheck,
} from 'lucide-react';
import { useCmsPortfolio } from '../context/CmsContext';
import {
  RECRUITER_ROLE_LENSES,
  rankProjectsForRoleLens,
  type RecruiterRoleLens,
} from '../utils/portfolioIntelligence';
import { useSavedProjects } from '../utils/savedProjects';

interface ResumeModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialLens?: RecruiterRoleLens;
}

const LENS_ORDER: RecruiterRoleLens[] = ['fullstack', 'ai', 'frontend'];

export const ResumeModal: React.FC<ResumeModalProps> = ({
  isOpen,
  onClose,
  initialLens = 'fullstack',
}) => {
  const { portfolio } = useCmsPortfolio();
  const profile = portfolio.profile;
  const projects = portfolio.projects;
  const experiences = portfolio.experiences;
  const education = portfolio.education;
  const skillCategories = portfolio.skillCategories;
  const certifications = portfolio.certifications;
  const resumeDownloadUrl = profile.resumeUrl || '/Shubham_Bansal_Resume.pdf';
  const resumeFilename = profile.resumeFilename || 'Shubham_Bansal_Resume.pdf';

  const [activeLens, setActiveLens] = useState<RecruiterRoleLens>(initialLens);
  const [prioritizeShortlist, setPrioritizeShortlist] = useState<boolean>(true);
  const [copiedTextCv, setCopiedTextCv] = useState<boolean>(false);
  const { savedIds } = useSavedProjects();

  useEffect(() => {
    setActiveLens(initialLens);
  }, [initialLens]);

  const lensConfig = RECRUITER_ROLE_LENSES[activeLens];
  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);

  const rankedProjects = useMemo(() => {
    const base = rankProjectsForRoleLens(projects, activeLens, projects.length);
    if (!prioritizeShortlist || savedIds.length === 0) {
      return base.slice(0, 6);
    }
    const saved = base.filter((entry) => savedSet.has(entry.project.id));
    const rest = base.filter((entry) => !savedSet.has(entry.project.id));
    return [...saved, ...rest].slice(0, 6);
  }, [projects, activeLens, prioritizeShortlist, savedIds.length, savedSet]);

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

  const handlePrint = () => {
    window.print();
  };

  const handleCopyPlainTextCv = async () => {
    const lines = [
      `${profile.name} — ${lensConfig.label}`,
      lensConfig.pitchHeadline,
      `${profile.location} | ${profile.email} | GitHub: ${profile.github} | LinkedIn: ${profile.linkedin}`,
      '',
      'TECHNICAL SKILLS',
      ...orderedSkillCategories
        .slice(0, 5)
        .map((cat) => `- ${cat.title}: ${cat.skills.map((s) => s.name).join(', ')}`),
      '',
      'EDUCATION',
      ...education.map(
        (edu) =>
          `- ${edu.degree} — ${edu.institution}${edu.affiliation ? ` (${edu.affiliation})` : ''} (${edu.period})${edu.score ? ` · Score: ${edu.score}` : ''}`
      ),
      '',
      `FEATURED PROJECTS (${lensConfig.shortLabel}${prioritizeShortlist && savedIds.length > 0 ? ' · Shortlist First' : ''})`,
      ...rankedProjects.map(
        ({ project: proj }) =>
          `- ${proj.title}${savedSet.has(proj.id) ? ' [Saved]' : ''} (${proj.category}) — ${proj.description}\n  Stack: ${proj.technologies.slice(0, 7).join(', ')} | ${proj.liveUrl || proj.githubUrl}`
      ),
      '',
      'EXPERIENCE & LEADERSHIP',
      ...experiences.flatMap((exp) => [
        `- ${exp.role} — ${exp.organization} (${exp.period})`,
        ...exp.responsibilities.map((r) => `  * ${r}`),
      ]),
      '',
      'CERTIFICATIONS',
      ...certifications.map((cert) => `- ${cert.title} — ${cert.issuer}`),
    ];
    const text = lines.join('\n');
    let ok = false;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      // Fallback below
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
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
      setCopiedTextCv(true);
      window.setTimeout(() => setCopiedTextCv(false), 2000);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-resume-title"
      className="print-dossier-portal fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="print-dossier-sheet relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-xl bg-[var(--bg-card-elevated)] border border-[var(--border-medium)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar */}
        <div className="no-print p-4 sm:px-6 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] space-y-3 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="modal-resume-title" className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2" style={{ fontFamily: 'var(--font-heading)' }}>
                <span>{profile.name} — Live Tailored CV</span>
              </h2>
              <p className="text-xs font-mono text-[var(--text-muted)]">
                Tailored to {lensConfig.label} · {projects.filter((p) => !p.status || p.status === 'published').length} published projects{profile.resumeUpdatedAt ? ` · PDF updated ${profile.resumeUpdatedAt.slice(0, 10)}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl border border-transparent hover:border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)] transition-colors cursor-pointer shrink-0"
              aria-label="Close resume viewer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="Tailor CV by target role"
                className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]"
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
                      data-testid={`resume-lens-${lensId}`}
                      onClick={() => setActiveLens(lensId)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
                        isSelected
                          ? 'theme-btn-primary'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {cfg.label}
                    </button>
                  );
                })}
              </div>
              {savedIds.length > 0 && (
                <button
                  type="button"
                  data-testid="resume-shortlist-toggle"
                  aria-pressed={prioritizeShortlist}
                  onClick={() => setPrioritizeShortlist((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-mono font-semibold border cursor-pointer transition-colors ${
                    prioritizeShortlist
                      ? 'theme-accent-soft'
                      : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <BookmarkCheck className="w-3.5 h-3.5 theme-text-accent" />
                  <span>Shortlist First ({savedIds.length})</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="resume-copy-plaintext"
                onClick={handleCopyPlainTextCv}
                className="theme-btn-cyan gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold rounded-xl cursor-pointer"
              >
                {copiedTextCv ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--text-cyan-accent)]" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Copy Text CV</span>
                  </>
                )}
              </button>
              <a
                href={resumeDownloadUrl}
                download={resumeFilename}
                target={resumeDownloadUrl.startsWith('http') ? '_blank' : undefined}
                rel={resumeDownloadUrl.startsWith('http') ? 'noreferrer' : undefined}
                className="theme-btn-primary gap-2 px-3.5 py-1.5 text-xs font-mono font-semibold rounded-xl cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>PDF</span>
              </a>
              <button
                type="button"
                onClick={handlePrint}
                className="hidden sm:inline-flex theme-btn-secondary gap-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-xl cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Printable Resume Sheet */}
        <div className="p-6 sm:p-10 overflow-y-auto space-y-7 bg-[var(--bg-canvas)] text-[var(--text-body)]">
          {/* Header */}
          <div className="border-b border-[var(--border-subtle)] pb-5 space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="text-3xl font-extrabold text-[var(--text-primary)] tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
                {profile.name}
              </h1>
              <span className="text-xs font-mono font-semibold theme-text-secondary-accent">
                {lensConfig.label}
              </span>
            </div>
            <p className="text-sm font-medium text-[var(--text-secondary)] leading-relaxed">
              {lensConfig.pitchHeadline}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)] font-mono pt-1">
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {profile.location}
              </span>
              <span>·</span>
              <a href={`mailto:${profile.email}`} className="text-[var(--text-primary)] hover:underline">
                {profile.email}
              </a>
              <span>·</span>
              <a href={profile.linkedin} target="_blank" rel="noreferrer" className="theme-text-accent hover:underline">
                LinkedIn Profile
              </a>
              <span>·</span>
              <a href={profile.github} target="_blank" rel="noreferrer" className="theme-text-secondary-accent hover:underline">
                GitHub: SHUBHAMBANSAL58
              </a>
            </div>
          </div>

          {/* Prioritized Technical Skills */}
          <div className="space-y-2.5">
            <h2 className="text-xs font-mono uppercase tracking-widest theme-text-accent font-bold flex items-center gap-2">
              <Cpu className="w-4 h-4" />
              <span>Technical Skills</span>
            </h2>
            <div className="space-y-1.5 text-xs">
              {orderedSkillCategories.slice(0, 5).map((cat) => (
                <div key={cat.title} className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-semibold text-[var(--text-primary)]">{cat.title}:</span>
                  <span className="text-[var(--text-body)]">
                    {cat.skills.map((s) => s.name).join(', ')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Education */}
          <div className="space-y-3">
            <h2 className="text-xs font-mono uppercase tracking-widest theme-text-accent font-bold flex items-center gap-2">
              <GraduationCap className="w-4 h-4" />
              <span>Education</span>
            </h2>
            <div className="space-y-3">
              {education.map((edu, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex flex-wrap justify-between items-baseline gap-2 text-sm">
                    <span className="font-bold text-[var(--text-primary)]">{edu.degree}</span>
                    <span className="text-xs font-mono text-[var(--text-muted)]">{edu.period}</span>
                  </div>
                  <div className="flex flex-wrap justify-between items-center gap-2 text-xs text-[var(--text-body)]">
                    <span>{edu.institution} {edu.affiliation ? `(${edu.affiliation})` : ''}</span>
                    {edu.score && <span className="font-mono font-semibold theme-text-secondary-accent">Score: {edu.score}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Role-Ranked Projects */}
          <div className="space-y-3">
            <h2 className="text-xs font-mono uppercase tracking-widest theme-text-accent font-bold flex items-center gap-2">
              <Code2 className="w-4 h-4" />
              <span>Top Matched Projects ({lensConfig.shortLabel})</span>
            </h2>
            <div className="space-y-4">
              {rankedProjects.map(({ project: proj }) => (
                <div key={proj.id} className="space-y-1">
                  <div className="flex flex-wrap justify-between items-baseline gap-2 text-sm">
                    <span className="font-bold text-[var(--text-primary)] inline-flex flex-wrap items-center gap-1.5">
                      <span>{proj.title}</span>
                      <span className="text-xs text-[var(--text-muted)] font-normal">({proj.category})</span>
                      {savedSet.has(proj.id) && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xl theme-accent-soft border text-[10px] font-mono font-semibold">
                          Saved
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-3 text-xs font-mono">
                      {proj.liveUrl && (
                        <a
                          href={proj.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 theme-text-secondary-accent hover:underline"
                        >
                          <Globe className="w-3 h-3" />
                          <span>Live Demo</span>
                        </a>
                      )}
                      <a
                        href={proj.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 theme-text-accent hover:underline"
                      >
                        <span>GitHub</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--text-body)] leading-relaxed">{proj.description}</p>
                  <p className="text-[11px] font-mono text-[var(--text-muted)]">
                    Stack: {proj.technologies.slice(0, 7).join(' · ')}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Experience */}
          <div className="space-y-3">
            <h2 className="text-xs font-mono uppercase tracking-widest theme-text-accent font-bold flex items-center gap-2">
              <Briefcase className="w-4 h-4" />
              <span>Internship &amp; Leadership Experience</span>
            </h2>
            <div className="space-y-4">
              {experiences.map((exp) => (
                <div key={exp.id} className="space-y-1.5">
                  <div className="flex flex-wrap justify-between items-baseline gap-2 text-sm">
                    <span className="font-bold text-[var(--text-primary)]">{exp.role} — <span className="theme-text-accent">{exp.organization}</span></span>
                    <span className="text-xs font-mono text-[var(--text-muted)]">{exp.period}</span>
                  </div>
                  <ul className="list-disc list-inside text-xs text-[var(--text-body)] space-y-1">
                    {exp.responsibilities.map((r, rIdx) => (
                      <li key={rIdx}>{r}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Certifications */}
          <div className="space-y-3">
            <h2 className="text-xs font-mono uppercase tracking-widest theme-text-accent font-bold flex items-center gap-2">
              <Award className="w-4 h-4" />
              <span>Certifications &amp; Verified Credentials</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {certifications.map((cert) => (
                <div key={cert.id} className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]">
                  <span className="font-bold text-[var(--text-primary)] block">{cert.title}</span>
                  <span className="text-[var(--text-muted)] font-mono text-[11px]">{cert.issuer}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
