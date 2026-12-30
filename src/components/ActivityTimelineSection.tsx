import React, { useState, useEffect, useMemo } from 'react';
import {
  Activity,
  Github,
  Linkedin,
  Trophy,
  Award,
  Code2,
  Briefcase,
  Compass,
  ExternalLink,
  ShieldCheck,
  Calendar,
} from 'lucide-react';
import { useCmsPortfolio } from '../context/CmsContext';
import { buildUnifiedActivityFeed, getActivitySourceLabel } from '../utils/activityFeed';
import { FALLBACK_GITHUB_REPOS } from '../lib/githubSync';
import { fetchGithubReposShared } from '../utils/githubReposClient';
import { extractLinkedInEmbedUrl, sanitizeHttpUrl } from '../utils/urlSanitizer';
import type { ActivitySourceType, NormalizedGithubRepo } from '../types/cms';
import { TiltGlowCard } from './ui/TiltGlowCard';

type ActivityFilter = 'all' | ActivitySourceType;

const FILTER_OPTIONS: { id: ActivityFilter; label: string }[] = [
  { id: 'all', label: 'All Activity' },
  { id: 'github', label: 'GitHub' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'project', label: 'Projects' },
  { id: 'achievement', label: 'Achievements' },
  { id: 'certification', label: 'Certifications' },
  { id: 'experience', label: 'Experience' },
];

export const ActivityTimelineSection: React.FC = () => {
  const { portfolio } = useCmsPortfolio();
  const [githubRepos, setGithubRepos] = useState<NormalizedGithubRepo[]>(FALLBACK_GITHUB_REPOS);
  const [activeFilter, setActiveFilter] = useState<ActivityFilter>('all');
  const [showAllTimeline, setShowAllTimeline] = useState(false);

  useEffect(() => {
    let active = true;
    fetchGithubReposShared()
      .then((data) => {
        if (active && Array.isArray(data?.repos) && data.repos.length > 0) {
          setGithubRepos(data.repos.filter((r: NormalizedGithubRepo) => !r.hidden));
        }
      })
      .catch(() => {
        // Fallback repos remain active
      });
    return () => {
      active = false;
    };
  }, []);

  const unifiedFeed = useMemo(
    () =>
      buildUnifiedActivityFeed({
        explicitEvents: portfolio.activityFeed,
        githubRepos,
        linkedinUpdates: portfolio.linkedinUpdates,
        achievements: portfolio.achievements,
        certifications: portfolio.certifications,
        experiences: portfolio.experiences,
        projects: portfolio.projects,
        milestones: portfolio.milestones,
        suppressedEventIds: portfolio.profile.suppressedIds?.activityFeed || [],
      }),
    [portfolio, githubRepos]
  );

  const filteredEvents = useMemo(() => {
    const base =
      activeFilter === 'all'
        ? unifiedFeed
        : unifiedFeed.filter((item) => item.sourceType === activeFilter);
    return showAllTimeline ? base : base.slice(0, 8);
  }, [unifiedFeed, activeFilter, showAllTimeline]);

  const totalMatches = useMemo(
    () =>
      activeFilter === 'all'
        ? unifiedFeed.length
        : unifiedFeed.filter((item) => item.sourceType === activeFilter).length,
    [unifiedFeed, activeFilter]
  );

  const featuredLinkedIn = useMemo(
    () => portfolio.linkedinUpdates.slice(0, 4),
    [portfolio.linkedinUpdates]
  );

  const getIcon = (sourceType: ActivitySourceType) => {
    switch (sourceType) {
      case 'github':
        return Github;
      case 'linkedin':
        return Linkedin;
      case 'achievement':
        return Trophy;
      case 'certification':
        return Award;
      case 'project':
        return Code2;
      case 'experience':
        return Briefcase;
      default:
        return Compass;
    }
  };

  return (
    <section
      id="activity"
      className="py-24 border-t border-slate-200 dark:border-slate-800/60 relative"
    >
      <div className="max-w-7xl mx-auto px-6 space-y-16">
        {/* Featured LinkedIn Engineering & Community Posts */}
        {featuredLinkedIn.length > 0 && (
          <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-2xl space-y-2.5">
                <span className="text-xs font-mono uppercase tracking-widest theme-text-accent font-semibold block">
                  LinkedIn Highlights &amp; Updates
                </span>
                <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
                  Engineering Notes &amp; Public Posts
                </h2>
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  Selected technical updates, internship reflections, and build announcements curated in Shubham's portfolio CMS.
                </p>
              </div>
              <a
                href={portfolio.profile.linkedin}
                target="_blank"
                rel="noreferrer noopener"
                className="theme-btn-secondary gap-2 px-4 py-2 text-xs font-semibold rounded-lg w-fit"
              >
                <Linkedin className="w-4 h-4 theme-text-accent" />
                <span>Follow on LinkedIn</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {featuredLinkedIn.map((post) => {
                const safePostUrl = sanitizeHttpUrl(post.postUrl) || portfolio.profile.linkedin;
                const safeEmbedUrl = post.useOfficialEmbed
                  ? extractLinkedInEmbedUrl(post.postUrl)
                  : null;
                const relatedProj = post.relatedProjectId
                  ? portfolio.projects.find((p) => p.id === post.relatedProjectId)
                  : undefined;

                return (
                  <article
                    key={post.id}
                    className="theme-card-surface rounded-2xl p-6 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                        <div className="flex items-center gap-2 theme-text-accent font-semibold">
                          <Linkedin className="w-3.5 h-3.5" />
                          <span>LinkedIn Post</span>
                          {post.featured && (
                            <>
                              <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
                                ·
                              </span>
                              <span className="theme-text-secondary-accent">Featured</span>
                            </>
                          )}
                        </div>
                        <span className="text-slate-600 dark:text-slate-400 inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {post.publishedDate}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                        {post.title}
                      </h3>

                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                        {post.summary}
                      </p>

                      {post.imageUrl && !safeEmbedUrl && (
                        <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 max-h-52 bg-slate-100 dark:bg-slate-900">
                          <img
                            src={post.imageUrl}
                            alt={post.title}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}

                      {safeEmbedUrl && (
                        <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white">
                          <iframe
                            src={safeEmbedUrl}
                            title={post.title}
                            height="320"
                            width="100%"
                            loading="lazy"
                            className="w-full border-0"
                          />
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                      <div className="text-slate-600 dark:text-slate-400">
                        {relatedProj ? (
                          <span>
                            Related:{' '}
                            <a
                              href={`#project-card-${relatedProj.id}`}
                              className="theme-text-accent hover:underline font-medium"
                            >
                              {relatedProj.title}
                            </a>
                          </span>
                        ) : (
                          <span>Curated Update</span>
                        )}
                      </div>

                      <a
                        href={safePostUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1 theme-text-accent hover:underline font-semibold"
                      >
                        <span>View Post</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* Unified Engineering Activity Feed */}
        <div className="space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-2.5">
              <span className="text-xs font-mono uppercase tracking-widest theme-text-accent font-semibold flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5" />
                <span>Unified Activity Feed</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                Chronological Engineering &amp; Career Stream
              </h2>
              <p className="text-sm text-slate-700 dark:text-slate-300">
                Real GitHub repository updates combined with published projects, LinkedIn posts, certifications, internships, and achievements.
              </p>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              {FILTER_OPTIONS.map((opt) => {
                const isActive = activeFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      setActiveFilter(opt.id);
                      setShowAllTimeline(false);
                    }}
                    className={`px-3 py-1.5 text-xs font-mono rounded-lg border transition-colors cursor-pointer ${
                      isActive
                        ? 'theme-accent-active font-semibold shadow-xs'
                        : 'bg-white dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredEvents.length === 0 ? (
            <div className="theme-card-surface rounded-2xl p-8 text-center text-sm text-slate-600 dark:text-slate-400">
              No published events match the selected filter yet.
            </div>
          ) : (
            <div className="relative border-l border-slate-200 dark:border-slate-800 ml-3 sm:ml-6 space-y-5 pl-6 sm:pl-8">
              {filteredEvents.map((ev) => {
                const Icon = getIcon(ev.sourceType);
                const safeExternal = sanitizeHttpUrl(ev.externalUrl);
                return (
                  <div key={ev.id} className="relative group">
                    <div className="absolute -left-[35px] sm:-left-[43px] top-4 w-6 h-6 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-accent)] flex items-center justify-center theme-text-accent shadow-[0_0_8px_-2px_rgba(99,102,241,0.4)] group-hover:shadow-[0_0_12px_rgba(6,182,212,0.5)] transition-shadow">
                      <Icon className="w-3 h-3" />
                    </div>

                    <TiltGlowCard
                      maxTilt={2.2}
                      glowColor={ev.verifiedSource ? 'emerald' : 'accent'}
                      className="theme-card-surface rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                          <span className="theme-text-accent font-semibold">
                            {getActivitySourceLabel(ev.sourceType)}
                          </span>
                          <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
                            ·
                          </span>
                          <span className="text-slate-600 dark:text-slate-400">
                            {ev.occurredAt}
                          </span>
                          <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
                            ·
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 ${
                              ev.verifiedSource
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {ev.verifiedSource && (
                              <>
                                <span
                                  aria-hidden="true"
                                  className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)] shrink-0"
                                />
                                <ShieldCheck className="w-3 h-3" />
                              </>
                            )}
                            <span>{ev.verifiedSource ? 'Verified Source' : 'Curated Entry'}</span>
                          </span>
                        </div>

                        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                          {ev.title}
                        </h3>
                        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed line-clamp-2">
                          {ev.summary}
                        </p>
                      </div>

                      {safeExternal && (
                        <a
                          href={safeExternal}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="theme-btn-secondary px-3 py-1.5 text-xs font-mono font-semibold rounded-lg gap-1.5 shrink-0 w-fit"
                        >
                          <span>Open</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </TiltGlowCard>
                  </div>
                );
              })}
            </div>
          )}

          {totalMatches > 8 && (
            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAllTimeline((prev) => !prev)}
                className="theme-btn-secondary px-5 py-2 text-xs font-mono font-semibold rounded-lg cursor-pointer"
              >
                {showAllTimeline
                  ? 'Show Fewer Activity Items'
                  : `View Full Timeline (${totalMatches} events)`}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
