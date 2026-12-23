import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  Info,
  Sparkles,
  Send,
  ArrowRight,
  Bot,
  CheckCircle2,
  Wand2,
  Copy,
  FileText,
} from 'lucide-react';
import { auth } from '../../lib/firebase';
import type { AdminCmsDataset } from '../../services/portfolioCms';
import {
  runPortfolioTechnicalAudit,
  type PortfolioAuditFinding,
} from '../../utils/portfolioIntelligence';
import { generateReadmeFromProject } from '../../utils/readmeGenerator';

export type AuditTargetTab = PortfolioAuditFinding['targetTab'];

interface AdminAiCopilotPanelProps {
  dataset: AdminCmsDataset;
  onNavigateTab: (targetTab: AuditTargetTab) => void;
  onNotify: (kind: 'success' | 'error', text: string) => void;
}

const QUICK_COPILOT_PROMPTS = [
  'Suggest improvements for my hero headline and bio for SDE internships.',
  'Review my published projects for missing case studies or recruiter clarity.',
  'Audit first-impression readiness across skills, experience, and resume.',
];

export const AdminAiCopilotPanel: React.FC<AdminAiCopilotPanelProps> = ({
  dataset,
  onNavigateTab,
  onNotify,
}) => {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [copilotResult, setCopilotResult] = useState<{
    answer: string;
    actionItems: string[];
    usedGemini: boolean;
  } | null>(null);

  // AI Content Studio state (strictly advisory / owner copy-paste)
  const [studioMode, setStudioMode] = useState<
    'project_draft' | 'bio_polish' | 'achievement_polish' | 'readme_draft'
  >('project_draft');
  const [studioTitle, setStudioTitle] = useState('');
  const [studioTech, setStudioTech] = useState('');
  const [studioNotes, setStudioNotes] = useState('');
  const [studioProjectId, setStudioProjectId] = useState<string>(
    () => dataset.projects[0]?.id || ''
  );
  const [studioLoading, setStudioLoading] = useState(false);
  const [studioOutput, setStudioOutput] = useState<{
    heading: string;
    text: string;
    sourceLabel: string;
  } | null>(null);

  const auditReport = useMemo(
    () =>
      runPortfolioTechnicalAudit({
        profile: dataset.siteConfig,
        designSettings: dataset.designSettings,
        projects: dataset.projects,
        skills: dataset.skills,
        experiences: dataset.experiences,
        certifications: dataset.certifications,
        navigation: dataset.navigation,
        githubRepos: dataset.githubRepos,
      }),
    [dataset]
  );

  const buildPortfolioSummaryText = () => {
    const publishedProjs = dataset.projects
      .filter((p) => p.status === 'published')
      .map((p) => `${p.title} (${p.technologies.slice(0, 4).join(', ')})`)
      .join('; ');
    return [
      `Owner: ${dataset.siteConfig.name} — ${dataset.siteConfig.role}`,
      `Tagline: ${dataset.siteConfig.tagline}`,
      `Published Projects (${dataset.projects.filter((p) => p.status === 'published').length}): ${publishedProjs || 'None'}`,
      `Skills: ${dataset.skills.filter((s) => s.status === 'published').length} published`,
      `Experience: ${dataset.experiences.filter((e) => e.status === 'published').length} roles`,
      `Certifications: ${dataset.certifications.filter((c) => c.status === 'published').length} badges`,
      `Resume active: ${dataset.siteConfig.resumeVisible ? dataset.siteConfig.resumeFilename : 'Hidden'}`,
    ].join('\n');
  };

  const buildAuditSummaryText = () =>
    auditReport.findings
      .map((f) => `[${f.severity.toUpperCase()}] ${f.area}: ${f.title} (${f.fixHint})`)
      .join('\n') || 'All deterministic checks passed cleanly (Score 100/100).';

  const handleAskCopilot = async (customPrompt?: string) => {
    const promptText = (customPrompt ?? question).trim();
    if (!promptText) {
      onNotify('error', 'Enter a question or select a quick prompt first.');
      return;
    }
    if (customPrompt) setQuestion(customPrompt);
    setLoading(true);
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Owner authentication required.');
      const token = await user.getIdToken();
      const res = await fetch('/api/admin/ai/copilot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          question: promptText,
          portfolioSummary: buildPortfolioSummaryText(),
          auditSummary: buildAuditSummaryText(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Copilot request failed.');
      setCopilotResult({
        answer: String(json.answer || ''),
        actionItems: Array.isArray(json.actionItems) ? json.actionItems.map(String) : [],
        usedGemini: Boolean(json.usedGemini),
      });
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to reach Admin AI Copilot.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateStudioDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (studioMode === 'readme_draft') {
      const match = dataset.projects.find((p) => p.id === studioProjectId) || dataset.projects[0];
      if (!match) {
        onNotify('error', 'No projects available in CMS to generate a README.');
        return;
      }
      const md = generateReadmeFromProject(match);
      setStudioOutput({
        heading: `GitHub README.md — ${match.title}`,
        text: md,
        sourceLabel: 'Deterministic README Generator',
      });
      return;
    }

    setStudioLoading(true);
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Owner authentication required.');
      const token = await user.getIdToken();
      const techs = studioTech
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      if (studioMode === 'project_draft') {
        const title = studioTitle.trim();
        if (!title) {
          onNotify('error', 'Enter a project title to generate case study & SEO drafts.');
          return;
        }
        const res = await fetch('/api/admin/ai/project-draft', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title,
            technologies: techs,
            rawNotes: studioNotes.trim(),
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Project draft failed.');
        const formatted = [
          `Tagline: ${json.tagline || ''}`,
          '',
          `Description:\n${json.description || ''}`,
          '',
          `Problem Statement:\n${json.problem || ''}`,
          '',
          `Engineering Solution:\n${json.solution || ''}`,
          '',
          `Key Features:\n${Array.isArray(json.features) ? json.features.map((f: string) => `• ${f}`).join('\n') : ''}`,
          '',
          `SEO Title: ${json.seoTitle || ''}`,
          `SEO Description: ${json.seoDescription || ''}`,
        ].join('\n');
        setStudioOutput({
          heading: `Case Study & SEO Draft — ${title}`,
          text: formatted,
          sourceLabel: json.usedGemini ? 'Gemini Interactions API' : 'Deterministic Case Study Builder',
        });
      } else {
        const contentType = studioMode === 'bio_polish' ? 'bio' : 'achievement';
        const draftText = studioNotes.trim() || dataset.siteConfig.bio;
        const title = studioTitle.trim() || dataset.siteConfig.name;
        const res = await fetch('/api/admin/ai/polish', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            contentType,
            title,
            draftText,
            technologies: techs,
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Copy polish failed.');
        setStudioOutput({
          heading: studioMode === 'bio_polish' ? 'Polished Profile Bio' : 'Polished Achievement Summary',
          text: String(json.polishedText || ''),
          sourceLabel: json.usedGemini ? 'Gemini Interactions API' : 'Deterministic Copy Editor',
        });
      }
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'AI Content Studio request failed.');
    } finally {
      setStudioLoading(false);
    }
  };

  const handleCopyStudioOutput = () => {
    if (!studioOutput?.text) return;
    navigator.clipboard
      .writeText(studioOutput.text)
      .then(() => onNotify('success', 'Copied draft to clipboard. Paste into your target CMS tab when ready.'))
      .catch(() => onNotify('error', 'Clipboard copy not permitted in this browser context.'));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <span>AI Copilot &amp; Portfolio Technical Auditor</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Deterministic readiness checks across your live CMS plus read-only advisory drafts powered by Gemini free-tier models.
          </p>
        </div>

        <div className="flex items-center gap-3 px-4 py-2 rounded-xl theme-card-surface">
          <span className="text-xs font-mono text-slate-500">Health Score</span>
          <span
            className={`text-xl font-bold font-mono tabular-nums ${
              auditReport.score >= 85
                ? 'text-emerald-700 dark:text-emerald-400'
                : auditReport.score >= 60
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-rose-700 dark:text-rose-400'
            }`}
          >
            {auditReport.score}/100
          </span>
        </div>
      </div>

      {/* Deterministic Technical Auditor */}
      <div className="theme-card-surface rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-cyan-700 dark:text-cyan-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Deterministic Portfolio Readiness Checks
            </h3>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300">
              {auditReport.summary.critical} Critical
            </span>
            <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
              {auditReport.summary.warning} Warning
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              {auditReport.summary.info} Info
            </span>
          </div>
        </div>

        {auditReport.findings.length === 0 ? (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              All deterministic checks passed cleanly: active profile, SEO metadata, resume link, published projects, and valid URLs verified.
            </span>
          </div>
        ) : (
          <div className="space-y-2.5">
            {auditReport.findings.map((finding) => (
              <div
                key={finding.id}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {finding.severity === 'critical' ? (
                      <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                    ) : finding.severity === 'warning' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    ) : (
                      <Info className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    )}
                    <span className="font-bold text-slate-900 dark:text-white">{finding.title}</span>
                    <span className="font-mono text-[11px] text-slate-500">· {finding.area}</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 pl-6">{finding.detail}</p>
                  <p className="text-indigo-700 dark:text-indigo-300 font-medium pl-6">
                    Suggested fix: {finding.fixHint}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateTab(finding.targetTab)}
                  className="theme-btn-secondary px-3 py-1.5 text-xs font-semibold rounded-lg gap-1.5 shrink-0 cursor-pointer self-start sm:self-center"
                >
                  <span>Fix in Tab</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Advisory AI Copilot */}
      <div className="theme-card-surface rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Owner AI Copilot (Advisory Drafts Only)
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-500">
            Never mutates Firestore directly
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK_COPILOT_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={loading}
              onClick={() => handleAskCopilot(prompt)}
              className="px-3 py-1.5 rounded-lg text-xs bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 text-slate-700 dark:text-slate-300 cursor-pointer transition-colors"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleAskCopilot();
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask for headline rewrites, recruiter audit feedback, or project storytelling advice..."
            className="flex-1 px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
          />
          <button
            type="submit"
            disabled={loading}
            className="theme-btn-primary px-5 py-2.5 text-xs font-semibold rounded-xl gap-1.5 cursor-pointer shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{loading ? 'Analyzing...' : 'Ask Copilot'}</span>
          </button>
        </form>

        {copilotResult && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
              <span>
                Source:{' '}
                {copilotResult.usedGemini
                  ? 'Gemini Interactions API (Free Tier)'
                  : 'Deterministic Portfolio Advisor'}
              </span>
            </div>
            <div className="text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
              {copilotResult.answer}
            </div>
            {copilotResult.actionItems.length > 0 && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                <div className="font-semibold text-slate-900 dark:text-white">
                  Recommended Next Steps:
                </div>
                <ul className="space-y-1 list-disc list-inside text-slate-700 dark:text-slate-300">
                  {copilotResult.actionItems.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* AI Content Studio (Project Drafts, Copy Polish, GitHub README) */}
      <div className="theme-card-surface rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                AI Content Studio (Copy &amp; Approval Drafts)
              </h3>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Draft project case studies, polish profile/achievement copy, or export GitHub README markdown without touching live records.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {(
            [
              { id: 'project_draft', label: 'Project Case Study & SEO' },
              { id: 'bio_polish', label: 'Profile Bio Polish' },
              { id: 'achievement_polish', label: 'Achievement Summary' },
              { id: 'readme_draft', label: 'GitHub README Draft' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setStudioMode(m.id);
                setStudioOutput(null);
              }}
              className={`px-3 py-1.5 rounded-lg border font-medium cursor-pointer transition-colors ${
                studioMode === m.id
                  ? 'bg-indigo-600 text-white border-indigo-500'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleGenerateStudioDraft} className="space-y-3 text-xs">
          {studioMode === 'readme_draft' ? (
            <div className="flex flex-col sm:flex-row gap-2.5">
              <select
                value={studioProjectId}
                onChange={(e) => setStudioProjectId(e.target.value)}
                aria-label="Select project for README draft"
                className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              >
                {dataset.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.category})
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="theme-btn-cyan px-5 py-2.5 font-semibold rounded-xl gap-1.5 cursor-pointer shrink-0"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Generate README Draft</span>
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={studioTitle}
                  onChange={(e) => setStudioTitle(e.target.value)}
                  placeholder={
                    studioMode === 'project_draft'
                      ? 'Project Title (e.g. Distributed Task Queue)'
                      : studioMode === 'bio_polish'
                        ? 'Role / Headline Context'
                        : 'Achievement / Event Title'
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
                <input
                  type="text"
                  value={studioTech}
                  onChange={(e) => setStudioTech(e.target.value)}
                  placeholder="Technologies or Tags (comma separated, e.g. React, Node.js, PostgreSQL)"
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <textarea
                rows={3}
                value={studioNotes}
                onChange={(e) => setStudioNotes(e.target.value)}
                placeholder={
                  studioMode === 'project_draft'
                    ? 'Optional engineering notes, key features, or architectural highlights...'
                    : 'Paste rough draft paragraph to polish for recruiter readability...'
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={studioLoading}
                  className="theme-btn-cyan px-5 py-2.5 font-semibold rounded-xl gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{studioLoading ? 'Drafting...' : 'Generate Advisory Draft'}</span>
                </button>
              </div>
            </>
          )}
        </form>

        {studioOutput && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="font-bold text-slate-900 dark:text-white">{studioOutput.heading}</div>
                <div className="text-[11px] font-mono text-slate-500">{studioOutput.sourceLabel}</div>
              </div>
              <button
                type="button"
                onClick={handleCopyStudioOutput}
                className="theme-btn-secondary px-3 py-1.5 rounded-lg gap-1.5 text-xs font-semibold cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Draft</span>
              </button>
            </div>
            <pre className="whitespace-pre-wrap font-mono text-[11.5px] leading-relaxed text-slate-800 dark:text-slate-200 max-h-72 overflow-y-auto">
              {studioOutput.text}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
