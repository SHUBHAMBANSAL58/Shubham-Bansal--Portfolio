import React, { useEffect, useState } from 'react';
import { GitCommitHorizontal, ExternalLink } from 'lucide-react';

interface RepoItem {
  name?: string;
  html_url?: string;
  url?: string;
  pushed_at?: string;
  pushedAt?: string;
  language?: string | null;
  description?: string | null;
}

/**
 * Compact "Right now" status strip fetching the latest real GitHub push from /api/github/repos.
 * Renders nothing if the API is unavailable or returns no repositories.
 */
export const RightNowPanel: React.FC = () => {
  const [latest, setLatest] = useState<{
    name: string;
    href: string;
    pushedDate: string;
    language?: string | null;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/github/repos')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const repos: RepoItem[] = Array.isArray(data)
          ? data
          : Array.isArray(data.repos)
            ? data.repos
            : Array.isArray(data.data)
              ? data.data
              : [];
        if (repos.length === 0) return;

        const sorted = [...repos].sort((a, b) => {
          const da = new Date(a.pushed_at || a.pushedAt || 0).getTime();
          const db = new Date(b.pushed_at || b.pushedAt || 0).getTime();
          return db - da;
        });

        const top = sorted[0];
        const href = top.html_url || top.url;
        const pushed = top.pushed_at || top.pushedAt;
        if (!top.name || !href || !pushed) return;

        const parsed = new Date(pushed);
        if (Number.isNaN(parsed.getTime())) return;

        setLatest({
          name: top.name,
          href,
          pushedDate: parsed.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
          language: top.language,
        });
      })
      .catch(() => {
        // Hide cleanly if unavailable
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!latest) return null;

  return (
    <div
      data-testid="right-now-panel"
      className="console-card px-4 py-3 sm:px-5 sm:py-3.5 flex flex-wrap items-center justify-between gap-3 mb-10"
    >
      <div className="flex items-center gap-3 min-w-0">
        <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-cyan-accent)] shrink-0">
          <span
            aria-hidden="true"
            className="console-mint-dot inline-block w-2 h-2 rounded-full bg-[var(--text-cyan-accent)]"
          />
          <span>Right now</span>
        </span>
        <span aria-hidden="true" className="hidden sm:inline text-[var(--border-strong)]">/</span>
        <span className="inline-flex items-center gap-1.5 text-sm text-[var(--text-primary)] truncate">
          <GitCommitHorizontal className="w-4 h-4 text-[var(--text-accent)] shrink-0" aria-hidden="true" />
          <span className="text-[var(--text-muted)]">Latest push:</span>
          <a
            href={latest.href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono font-semibold text-[var(--text-primary)] hover:text-[var(--text-accent)] underline underline-offset-4 decoration-[var(--border-strong)] hover:decoration-[var(--text-accent)] inline-flex items-center gap-1 truncate"
          >
            <span className="truncate">{latest.name}</span>
            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
          </a>
        </span>
      </div>
      <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--text-muted)] shrink-0 tabular-nums">
        {latest.language ? `${latest.language} · ` : ''}
        {latest.pushedDate}
      </div>
    </div>
  );
};
