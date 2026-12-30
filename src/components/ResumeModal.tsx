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
        className="print-dossier-sheet relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-[#090d1c] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar */}
        <div className="no-print p-4 sm:px-6 bg-slate-50 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="space-y-2">
            <div>
              <h2 id="modal-resume-title" className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>{profile.name} — Live Tailored CV</span>
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Tailored to {lensConfig.label} · {projects.filter((p) => !p.status || p.status === 'published').length} published projects{profile.resumeUpdatedAt ? ` · PDF updated ${profile.resumeUpdatedAt.slice(0, 10)}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="Tailor CV by target role"
                className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800"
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
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                        isSelected
                          ? 'theme-btn-primary shadow-xs'
                          : 'text-slate-700 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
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
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                    prioritizeShortlist
                      ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/50 text-amber-800 dark:text-amber-300'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <BookmarkCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>Shortlist First ({savedIds.length})</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="resume-copy-plaintext"
              onClick={handleCopyPlainTextCv}
              className="theme-btn-cyan gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer"
            >
              {copiedTextCv ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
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
              target="_blank"
              rel="noopener noreferrer"
              data-testid="resume-modal-view-cv"
              aria-label="View CV PDF in a new tab"
              className="theme-btn-secondary gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>View CV</span>
            </a>
            <a
              href={resumeDownloadUrl}
              download={resumeFilename}
              data-testid="resume-modal-download-cv"
              aria-label="Download CV as PDF"
              className="theme-btn-primary gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download CV</span>
            </a>
            <button
              type="button"
              onClick={handlePrint}
              className="hidden sm:inline-flex theme-btn-secondary gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Close resume viewer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Printable Resume Sheet */}
        <div className="p-6 sm:p-10 overflow-y-auto space-y-7 bg-slate-50 dark:bg-[#0b1022] text-slate-800 dark:text-slate-200">
          {/* Header */}
          <div className="border-b border-slate-200 dark:border-slate-800 pb-5 space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {profile.name}
              </h1>
              <span className="text-xs font-mono font-semibold text-indigo-700 dark:text-cyan-400">
                {lensConfig.label}
              </span>
            </div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed">
              {lensConfig.pitchHeadline}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400 font-mono pt-1">
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                {profile.location}
              </span>
              <span>·</span>
              <a href={`mailto:${profile.email}`} className="text-slate-800 dark:text-slate-300 hover:underline">
                {profile.email}
              </a>
              <span>·</span>
              <a href={profile.linkedin} target="_blank" rel="noreferrer" className="text-indigo-600 dark:text-indigo-400 hover:underline">
                LinkedIn Profile
              </a>
              <span>·</span>
              <a href={profile.github} target="_blank" rel="noreferrer" className="text-cyan-700 dark:text-cyan-400 hover:underline">
                GitHub: SHUBHAMBANSAL58
              </a>
            </div>
          </div>

          {/* Prioritized Technical Skills */}
          <div className="space-y-2.5">
            <h2 className="text-xs font-mono uppercase tracking-widest text-indigo-600 dark:text-indigo-400 font-bold flex items-center gap-2">
              <Cpu className="w-4 h-4" />
              <span>Technical Skills</span>
            </h2>
            <div className="space-y-1.5 text-xs">
              {orderedSkillCategories.slice(0, 5).map((cat) => (
                <div key={cat.title} className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-semibold text-slate-900 dark:text-white">{cat.title}:</span>
                  <span className="text-slate-700 dark:text-slate-300">
                    {cat.skills.map((s) => s.name).join(', ')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Education */}
          <div className="space-y-3">
            <h2 className="text-xs font-mono uppercase tracking-widest text-indigo-600 dark:text-indigo-400 font-bold flex items-center gap-2">
              <GraduationCap className="w-4 h-4" />
              <span>Education</span>
            </h2>
            <div className="space-y-3">
              {education.map((edu, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex flex-wrap justify-between items-baseline gap-2 text-sm">
                    <span className="font-bold text-slate-900 dark:text-white">{edu.degree}</span>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">{edu.period}</span>
                  </div>
                  <div className="flex flex-wrap justify-between items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                    <span>{edu.institution} {edu.affiliation ? `(${edu.affiliation})` : ''}</span>
                    {edu.score && <span className="font-mono font-semibold text-cyan-700 dark:text-cyan-400">Score: {edu.score}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Role-Ranked Projects */}
          <div className="space-y-3">
            <h2 className="text-xs font-mono uppercase tracking-widest text-indigo-600 dark:text-indigo-400 font-bold flex items-center gap-2">
              <Code2 className="w-4 h-4" />
              <span>Top Matched Projects ({lensConfig.shortLabel})</span>
            </h2>
            <div className="space-y-4">
              {rankedProjects.map(({ project: proj }) => (
                <div key={proj.id} className="space-y-1">
                  <div className="flex flex-wrap justify-between items-baseline gap-2 text-sm">
                    <span className="font-bold text-slate-900 dark:text-white inline-flex flex-wrap items-center gap-1.5">
                      <span>{proj.title}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">({proj.category})</span>
                      {savedSet.has(proj.id) && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[10px] font-mono font-semibold">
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
                          className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 hover:underline"
                        >
                          <Globe className="w-3 h-3" />
                          <span>Live Demo</span>
                        </a>
                      )}
                      <a
                        href={proj.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-cyan-700 dark:text-cyan-400 hover:underline"
                      >
                        <span>GitHub</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{proj.description}</p>
                  <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    Stack: {proj.technologies.slice(0, 7).join(' · ')}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Experience */}
          <div className="space-y-3">
            <h2 className="text-xs font-mono uppercase tracking-widest text-indigo-600 dark:text-indigo-400 font-bold flex items-center gap-2">
              <Briefcase className="w-4 h-4" />
              <span>Internship &amp; Leadership Experience</span>
            </h2>
            <div className="space-y-4">
              {experiences.map((exp) => (
                <div key={exp.id} className="space-y-1.5">
                  <div className="flex flex-wrap justify-between items-baseline gap-2 text-sm">
                    <span className="font-bold text-slate-900 dark:text-white">{exp.role} — <span className="text-indigo-600 dark:text-indigo-300">{exp.organization}</span></span>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">{exp.period}</span>
                  </div>
                  <ul className="list-disc list-inside text-xs text-slate-700 dark:text-slate-300 space-y-1">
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
            <h2 className="text-xs font-mono uppercase tracking-widest text-indigo-600 dark:text-indigo-400 font-bold flex items-center gap-2">
              <Award className="w-4 h-4" />
              <span>Certifications &amp; Verified Credentials</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {certifications.map((cert) => (
                <div key={cert.id} className="p-2.5 rounded bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                  <span className="font-bold text-slate-900 dark:text-white block">{cert.title}</span>
                  <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">{cert.issuer}</span>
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
