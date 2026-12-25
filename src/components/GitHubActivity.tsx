import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Github,
  Star,
  GitFork,
  BookOpen,
  ExternalLink,
  Code2,
  ShieldCheck,
  Search,
  Globe,
  Archive,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Clock,
} from 'lucide-react';
import { useCmsPortfolio } from '../context/CmsContext';
import { FALLBACK_GITHUB_REPOS } from '../lib/githubSync';
import { computeGithubAnalytics } from '../utils/portfolioIntelligence';
import type { NormalizedGithubRepo } from '../types/cms';
import { TiltGlowCard } from './ui/TiltGlowCard';

const LANG_COLORS: Record<string, string> = {
  TypeScript: 'bg-[var(--text-accent)]',
  JavaScript: 'bg-amber-400',
  Python: 'bg-cyan-500',
  HTML: 'bg-orange-500',
  CSS: 'bg-sky-500',
  Java: 'bg-rose-500',
  Markdown: 'bg-emerald-500',
  Other: 'bg-slate-400',
};

export const GitHubActivity: React.FC = () => {
  const { portfolio } = useCmsPortfolio();
  const [allVisibleRepos, setAllVisibleRepos] = useState<NormalizedGithubRepo[]>(
    FALLBACK_GITHUB_REPOS
  );
  const [loading, setLoading] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string>('fallback');
  const [isComplete, setIsComplete] = useState<boolean>(false);
  const [pagesFetched, setPagesFetched] = useState<number>(0);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [languageFilter, setLanguageFilter] = useState('All');
  const [showAll, setShowAll] = useState(false);

  const fetchControllerRef = useRef<AbortController | null>(null);

  const fetchGitHubData = useCallback(async () => {
    fetchControllerRef.current?.abort();
    const controller = new AbortController();
    fetchControllerRef.current = controller;
    setLoading(true);
    try {
      const res = await fetch('/api/github/repos', { signal: controller.signal });
      if (res.ok && !controller.signal.aborted) {
        const data = await res.json();
        if (Array.isArray(data?.repos) && data.repos.length > 0) {
          const visible = data.repos.filter(
            (r: NormalizedGithubRepo) =>
              !r.hidden && !r.unavailable && r.visibility !== 'private'
          );
          setAllVisibleRepos(visible);
          setSyncStatus(data.status || 'success');
          setIsComplete(Boolean(data.isComplete));
          setPagesFetched(Number(data.pagesFetched) || 0);
          setLastSyncedAt(data.lastSyncedAt || '');
        }
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      if (!controller.signal.aborted) {
        setAllVisibleRepos(FALLBACK_GITHUB_REPOS);
        setSyncStatus('fallback');
        setIsComplete(false);
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchGitHubData();
    return () => {
      fetchControllerRef.current?.abort();
    };
  }, [fetchGitHubData]);

  const analytics = useMemo(
    () => computeGithubAnalytics(allVisibleRepos),
    [allVisibleRepos]
  );

  const availableLanguages = useMemo(() => {
    const langs = new Set<string>();
    for (const r of allVisibleRepos) {
      if (r.language) langs.add(r.language);
    }
    return ['All', ...Array.from(langs).sort()];
  }, [allVisibleRepos]);

  const filteredRepos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allVisibleRepos.filter((repo) => {
      if (languageFilter !== 'All' && repo.language !== languageFilter) return false;
      if (!q) return true;
      return (
        repo.repoName.toLowerCase().includes(q) ||
        repo.description.toLowerCase().includes(q) ||
        repo.language.toLowerCase().includes(q) ||
        (repo.topics || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [allVisibleRepos, languageFilter, searchQuery]);

  const displayedRepos = useMemo(
    () => (showAll || searchQuery.trim().length > 0 || languageFilter !== 'All' ? filteredRepos : filteredRepos.slice(0, 6)),
    [filteredRepos, showAll, searchQuery, languageFilter]
  );

  const recentUpdates = useMemo(() => {
    return allVisibleRepos
      .filter((r) => Boolean(r.updatedAt))
      .slice()
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 4);
  }, [allVisibleRepos]);

  return (
    <section id="github" className="py-24 border-t border-slate-200 dark:border-slate-800/60 relative">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
          <div className="max-w-xl space-y-3">
            <span className="text-xs font-mono uppercase tracking-widest theme-text-accent font-semibold">
              Open Source &amp; Synchronized Repositories
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
              GitHub Engineering Activity
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Automatically paginated public repository catalog, topics, licenses, and activity for @SHUBHAMBANSAL58.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-testid="github-refresh-btn"
              onClick={() => void fetchGitHubData()}
              disabled={loading}
              aria-label="Refresh GitHub repository catalog"
              className="theme-btn-secondary gap-2 px-3.5 py-2 text-xs font-mono font-semibold rounded-xl disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
            </button>

            <a
              href={portfolio.profile.github}
              target="_blank"
              rel="noreferrer"
              className="theme-btn-secondary gap-2 px-4 py-2 text-xs font-mono font-semibold rounded-xl"
            >
              <Github className="w-4 h-4" />
              <span>Visit GitHub Profile</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Computed Repository Telemetry & Language Distribution */}
        {analytics.totalVisibleRepos > 0 && (
          <div
            data-testid="github-analytics-bar"
            className="mb-8 p-5 rounded-xl theme-card-surface space-y-4"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Public Repos
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {analytics.totalVisibleRepos}
                </div>
              </div>
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Total Stars
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {analytics.totalStars}
                </div>
              </div>
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Total Forks
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {analytics.totalForks}
                </div>
              </div>
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Primary Stack
                </div>
                <div className="text-xl font-bold font-mono theme-text-secondary-accent mt-0.5 truncate">
                  {analytics.topLanguage || 'TypeScript'}
                </div>
              </div>
            </div>

            {analytics.languages.length > 0 && (
              <div className="space-y-2">
                <div className="h-2.5 w-full rounded-full overflow-hidden bg-slate-200 dark:bg-slate-800 flex">
                  {analytics.languages.map((item) => (
                    <div
                      key={item.language}
                      style={{ width: `${item.percentage}%` }}
                      className={LANG_COLORS[item.language] || 'bg-emerald-500'}
                      title={`${item.language}: ${item.percentage}% (${item.count} repos)`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-slate-700 dark:text-slate-300">
                  {analytics.languages.map((item) => (
                    <span key={item.language} className="inline-flex items-center gap-1.5">
                      <span
                        className={`w-2 h-2 rounded-full ${LANG_COLORS[item.language] || 'bg-emerald-500'}`}
                      />
                      <span className="font-semibold">{item.language}</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {item.percentage}% ({item.count})
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {recentUpdates.length > 0 && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  <Clock className="w-3.5 h-3.5 theme-text-secondary-accent" />
                  <span>Recent Repository Updates</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                  {recentUpdates.map((repo) => (
                    <a
                      key={`timeline-${repo.id}`}
                      href={repo.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex flex-col gap-0.5 p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-accent)] transition-colors min-w-0"
                    >
                      <span className="font-semibold text-slate-900 dark:text-white truncate">
                        {repo.repoName}
                      </span>
                      <span className="text-[11px] font-mono text-slate-600 dark:text-slate-400 truncate">
                        {repo.language || 'Code'} · {repo.updatedAt.slice(0, 10)}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Filter & Search Bar (Shown when catalog has > 4 repos) */}
        {allVisibleRepos.length > 4 && (
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search repositories, topics, or languages..."
                aria-label="Search GitHub repositories"
                className="w-full pl-9 pr-3 py-2 text-xs font-mono rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring-color)]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {availableLanguages.slice(0, 7).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguageFilter(lang)}
                  className={`px-2.5 py-1.5 text-[11px] font-mono rounded-xl border transition-colors cursor-pointer ${
                    languageFilter === lang
                      ? 'theme-accent-active font-semibold'
                      : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-accent)]'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Repositories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {displayedRepos.map((repo) => (
            <TiltGlowCard
              key={repo.id}
              maxTilt={3.2}
              glowColor={repo.isLinkedToProject ? 'emerald' : repo.homepageUrl ? 'cyan' : 'accent'}
              className="theme-card-surface p-6 rounded-xl flex flex-col justify-between group"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2 theme-text-accent min-w-0">
                    <BookOpen className="w-4 h-4 shrink-0" />
                    <a
                      href={repo.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-base font-bold text-slate-900 dark:text-white group-hover:text-[var(--text-accent)] transition-colors tracking-tight truncate focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus-ring-color)] rounded"
                    >
                      {repo.repoName}
                    </a>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {repo.homepageUrl && (
                      <a
                        href={repo.homepageUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="theme-text-secondary-accent hover:opacity-80"
                        aria-label={`Open live demo for ${repo.repoName}`}
                        title="Live Demo"
                      >
                        <Globe className="w-4 h-4" />
                      </a>
                    )}
                    <a
                      href={repo.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                      aria-label={`Open ${repo.repoName} repository`}
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>

                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed min-h-[38px]">
                  {repo.description || 'Public software repository maintained by Shubham Bansal.'}
                </p>

                {((repo.topics && repo.topics.length > 0) || repo.archived || repo.license) && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                    {repo.archived && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                        <Archive className="w-3 h-3" />
                        Archived
                      </span>
                    )}
                    {repo.license && (
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300">
                        {repo.license}
                      </span>
                    )}
                    {(repo.topics || []).slice(0, 4).map((topic) => (
                      <span
                        key={topic}
                        className="px-2 py-0.5 rounded theme-accent-soft border"
                      >
                        #{topic}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-2 text-xs font-mono text-slate-600 dark:text-slate-400">
                <div className="flex items-center gap-2 min-w-0">
                  <Code2 className="w-3.5 h-3.5 theme-text-secondary-accent shrink-0" />
                  <span className="truncate">{repo.language || 'Full Stack'}</span>
                  {repo.isLinkedToProject && (
                    <>
                      <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>
                      <span className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5 shrink-0">
                        <span
                          aria-hidden="true"
                          className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)] shrink-0"
                        />
                        <ShieldCheck className="w-3 h-3" />
                        GitHub Synced
                      </span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-4 tabular-nums shrink-0">
                  <span className="flex items-center gap-1">
                    <Star className="w-3 h-3 text-amber-500 dark:text-amber-400" />
                    {repo.stars}
                  </span>
                  <span className="flex items-center gap-1">
                    <GitFork className="w-3 h-3 text-slate-600 dark:text-slate-400" />
                    {repo.forks}
                  </span>
                </div>
              </div>
            </TiltGlowCard>
          ))}
        </div>

        {filteredRepos.length === 0 && (
          <div className="theme-card-surface p-8 rounded-xl text-center text-xs text-[var(--text-muted)] mt-4">
            No public repositories match &ldquo;{searchQuery}&rdquo; ({languageFilter}).
          </div>
        )}

        {/* Expand / Collapse All Synchronized Repos */}
        {filteredRepos.length > 6 && searchQuery.trim().length === 0 && languageFilter === 'All' && (
          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="theme-btn-secondary px-5 py-2.5 text-xs font-semibold rounded-xl gap-2 cursor-pointer"
            >
              {showAll ? (
                <>
                  <ChevronUp className="w-4 h-4" />
                  <span>Show Top 6 Repositories</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4" />
                  <span>View All {filteredRepos.length} Synchronized Repositories</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* GitHub Status Line */}
        <div className="mt-8 text-center">
          <p data-testid="github-sync-status" className="text-xs font-mono text-slate-600 dark:text-slate-400">
            Official GitHub repositories from{' '}
            <a
              href={portfolio.profile.github}
              target="_blank"
              rel="noreferrer"
              className="theme-text-accent hover:underline"
            >
              github.com/SHUBHAMBANSAL58
            </a>
            {loading
              ? ' · Syncing via paginated GitHub REST cache...'
              : syncStatus === 'success' || syncStatus === 'not_modified'
              ? ` · ${isComplete ? 'Complete' : 'Cached'} sync via GitHub REST API${pagesFetched > 0 ? ` (${pagesFetched}p)` : ''}${lastSyncedAt ? ` · ${lastSyncedAt.slice(0, 10)}` : ''}`
              : syncStatus === 'partial'
              ? ` · Partial sync cached (${lastSyncedAt ? lastSyncedAt.slice(0, 10) : 'active'})`
              : syncStatus === 'fallback'
              ? ' · Built-in snapshot (live API unreachable)'
              : ' · Serving cached archive data'}
          </p>
        </div>
      </div>
    </section>
  );
};
