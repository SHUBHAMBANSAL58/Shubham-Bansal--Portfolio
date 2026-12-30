import React, { Suspense } from 'react';
import { ArrowUpRight, ExternalLink, Megaphone, Sparkles } from 'lucide-react';
import type { CmsSectionBlock } from '../types/cms';
import { sanitizeHttpUrl } from '../utils/urlSanitizer';
import { lazyWithRetry } from '../utils/lazyWithRetry';
import { Hero } from './Hero';
import { About } from './About';
import { ScrollReveal } from './ScrollReveal';
import type { SectionVisibilityConfig } from '../types/cms';

const Skills = lazyWithRetry(
  () => import('./Skills').then((m) => ({ default: m.Skills })),
  'SectionSkills'
);
const Experience = lazyWithRetry(
  () => import('./Experience').then((m) => ({ default: m.Experience })),
  'SectionExperience'
);
const Projects = lazyWithRetry(
  () => import('./Projects').then((m) => ({ default: m.Projects })),
  'SectionProjects'
);
const DeveloperJourney = lazyWithRetry(
  () => import('./DeveloperJourney').then((m) => ({ default: m.DeveloperJourney })),
  'SectionDeveloperJourney'
);
const AchievementsSection = lazyWithRetry(
  () => import('./AchievementsSection').then((m) => ({ default: m.AchievementsSection })),
  'SectionAchievements'
);
const Certifications = lazyWithRetry(
  () => import('./Certifications').then((m) => ({ default: m.Certifications })),
  'SectionCertifications'
);
const Education = lazyWithRetry(
  () => import('./Education').then((m) => ({ default: m.Education })),
  'SectionEducation'
);
const ActivityTimelineSection = lazyWithRetry(
  () => import('./ActivityTimelineSection').then((m) => ({ default: m.ActivityTimelineSection })),
  'SectionActivityTimeline'
);
const GitHubActivity = lazyWithRetry(
  () => import('./GitHubActivity').then((m) => ({ default: m.GitHubActivity })),
  'SectionGitHubActivity'
);
const Contact = lazyWithRetry(
  () => import('./Contact').then((m) => ({ default: m.Contact })),
  'SectionContact'
);

const SectionFallback: React.FC<{ id: string }> = ({ id }) => (
  <section id={id} className="min-h-[160px]" aria-hidden="true" />
);

function safeHref(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return trimmed;
  }
  return sanitizeHttpUrl(trimmed);
}

interface CustomBlockViewProps {
  section: CmsSectionBlock;
  onNavigate?: (path: string) => void;
  onOpenResume?: () => void;
}

const SafeCustomSectionBlock: React.FC<CustomBlockViewProps> = ({
  section,
  onNavigate,
  onOpenResume,
}) => {
  const imgSrc = safeHref(section.imageUrl);
  const primaryHref = safeHref(section.ctaUrl);
  const secondaryHref = safeHref(section.secondaryCtaUrl);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (href.startsWith('/p/') && onNavigate) {
      e.preventDefault();
      onNavigate(href);
    } else if (href === '#resume' && onOpenResume) {
      e.preventDefault();
      onOpenResume();
    }
  };

  if (section.blockType === 'announcement_banner') {
    return (
      <section className="py-6 border-t border-slate-200 dark:border-slate-800/60">
        <div className="max-w-7xl mx-auto px-6">
          <div className="theme-card-surface px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-indigo-50/90 via-white to-cyan-50/80 dark:from-indigo-950/50 dark:via-slate-900/90 dark:to-cyan-950/40">
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-indigo-100 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
                <Megaphone className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{section.title}</h3>
                {(section.subtitle || section.description) && (
                  <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">
                    {section.subtitle || section.description}
                  </p>
                )}
              </div>
            </div>
            {primaryHref && section.ctaLabel && (
              <a
                href={primaryHref}
                target={primaryHref.startsWith('http') ? '_blank' : undefined}
                rel={primaryHref.startsWith('http') ? 'noreferrer' : undefined}
                onClick={(e) => handleLinkClick(e, primaryHref)}
                className="theme-btn-primary px-4 py-2 text-xs font-semibold gap-1.5 shrink-0"
              >
                <span>{section.ctaLabel}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="cms-section-spacing border-t border-slate-200 dark:border-slate-800/60 relative">
      <div className="max-w-7xl mx-auto px-6 space-y-8">
        <div className="max-w-3xl space-y-2.5">
          {section.subtitle && (
            <span className="text-xs font-mono uppercase tracking-widest text-indigo-600 dark:text-indigo-400 font-semibold block">
              {section.subtitle}
            </span>
          )}
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
            {section.title}
          </h2>
          {section.description && section.blockType !== 'image_content' && (
            <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {section.description}
            </p>
          )}
        </div>

        {/* image_content layout */}
        {section.blockType === 'image_content' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {imgSrc && (
              <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
                <img
                  src={imgSrc}
                  alt={section.title}
                  loading="lazy"
                  className="w-full h-auto max-h-[420px] object-cover"
                />
              </div>
            )}
            <div className={imgSrc ? 'lg:col-span-6 space-y-4' : 'lg:col-span-12 space-y-4'}>
              {section.description && (
                <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {section.description}
                </p>
              )}
            </div>
          </div>
        )}

        {/* image_gallery layout */}
        {section.blockType === 'image_gallery' && (section.galleryUrls?.length || 0) > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {section.galleryUrls!.map((rawUrl, idx) => {
              const safeUrl = safeHref(rawUrl);
              if (!safeUrl) return null;
              return (
                <div
                  key={`${section.id}-gal-${idx}`}
                  className="theme-card-surface overflow-hidden group"
                >
                  <img
                    src={safeUrl}
                    alt={`${section.title} visual ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-56 object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* verified_stats layout */}
        {section.blockType === 'verified_stats' && (section.items?.length || 0) > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {section.items!.map((item, idx) => (
              <div key={`${section.id}-stat-${idx}`} className="theme-card-surface p-5 space-y-1">
                <div className="text-2xl sm:text-3xl font-extrabold font-mono text-slate-900 dark:text-white">
                  {item.value || item.label}
                </div>
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {item.label}
                </div>
                {item.description && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.description}</p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* custom_links or structured text_description items */}
        {(section.blockType === 'custom_links' || section.blockType === 'text_description') &&
          (section.items?.length || 0) > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {section.items!.map((item, idx) => {
                const itemHref = safeHref(item.url);
                return (
                  <div
                    key={`${section.id}-item-${idx}`}
                    className="theme-card-surface p-5 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {item.label}
                        </h3>
                        {item.value && (
                          <span className="text-xs font-mono text-indigo-600 dark:text-indigo-400 font-semibold">
                            {item.value}
                          </span>
                        )}
                      </div>
                      {item.description && (
                        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                          {item.description}
                        </p>
                      )}
                    </div>
                    {itemHref && (
                      <a
                        href={itemHref}
                        target={itemHref.startsWith('http') ? '_blank' : undefined}
                        rel={itemHref.startsWith('http') ? 'noreferrer' : undefined}
                        onClick={(e) => handleLinkClick(e, itemHref)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline w-fit"
                      >
                        <span>Open Resource</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}

        {/* CTA banner */}
        {(section.blockType === 'cta' || (primaryHref && section.ctaLabel)) && (
          <div className="theme-card-surface p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-700 dark:text-cyan-400 font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{section.subtitle || 'Action Callout'}</span>
              </div>
              <p className="text-base font-bold text-slate-900 dark:text-white">
                {section.title}
              </p>
              {section.blockType === 'cta' && section.description && (
                <p className="text-xs text-slate-700 dark:text-slate-300">{section.description}</p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {primaryHref && section.ctaLabel && (
                <a
                  href={primaryHref}
                  target={primaryHref.startsWith('http') ? '_blank' : undefined}
                  rel={primaryHref.startsWith('http') ? 'noreferrer' : undefined}
                  onClick={(e) => handleLinkClick(e, primaryHref)}
                  className="theme-btn-primary px-5 py-2.5 text-xs font-semibold gap-1.5"
                >
                  <span>{section.ctaLabel}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              )}
              {secondaryHref && section.secondaryCtaLabel && (
                <a
                  href={secondaryHref}
                  target={secondaryHref.startsWith('http') ? '_blank' : undefined}
                  rel={secondaryHref.startsWith('http') ? 'noreferrer' : undefined}
                  onClick={(e) => handleLinkClick(e, secondaryHref)}
                  className="theme-btn-secondary px-4 py-2.5 text-xs font-semibold gap-1.5"
                >
                  <span>{section.secondaryCtaLabel}</span>
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

interface DynamicSectionRendererProps {
  sections: CmsSectionBlock[];
  visibleSections: SectionVisibilityConfig;
  selectedProjectId: string | null;
  onClearExternalSelectedProject: () => void;
  isArchitectureOpen: boolean;
  onClearExternalOpenArchitecture: () => void;
  isCompareOpen?: boolean;
  onClearExternalOpenCompare?: () => void;
  onOpenResume: () => void;
  onOpenCommandCenter: () => void;
  onOpenRecruiterView: () => void;
  onOpenReadmeGenerator: (projectId?: string) => void;
  onOpenPresentation?: () => void;
  onOpenPortfolioMap?: () => void;
  onNavigate?: (path: string) => void;
}

export const DynamicSectionRenderer: React.FC<DynamicSectionRendererProps> = ({
  sections,
  visibleSections,
  selectedProjectId,
  onClearExternalSelectedProject,
  isArchitectureOpen,
  onClearExternalOpenArchitecture,
  isCompareOpen,
  onClearExternalOpenCompare,
  onOpenResume,
  onOpenCommandCenter,
  onOpenRecruiterView,
  onOpenReadmeGenerator,
  onOpenPresentation,
  onOpenPortfolioMap,
  onNavigate,
}) => {
  const ordered = [...sections]
    .filter((s) => s.status === 'published')
    .sort((a, b) => a.displayOrder - b.displayOrder);

  return (
    <>
      {ordered.map((section) => {
        switch (section.blockType) {
          case 'hero':
            return (
              <ScrollReveal key={section.id} options={{ distance: 20, duration: 0.7, amount: 0.05 }}>
                <Hero
                  onOpenResume={onOpenResume}
                  onOpenCommandCenter={onOpenCommandCenter}
                  onOpenRecruiterView={onOpenRecruiterView}
                  onOpenPresentation={onOpenPresentation}
                  onOpenPortfolioMap={onOpenPortfolioMap}
                />
              </ScrollReveal>
            );
          case 'about':
            if (!visibleSections.about) return null;
            return (
              <ScrollReveal key={section.id} options={{ distance: 28, duration: 0.6, amount: 0.1 }}>
                <About />
              </ScrollReveal>
            );
          case 'skills_grid':
            if (!visibleSections.skills) return null;
            return (
              <div key={section.id} className="cv-auto-section">
                <Suspense fallback={<SectionFallback id="skills" />}>
                  <ScrollReveal options={{ distance: 24, duration: 0.55, amount: 'some' }}>
                    <Skills />
                  </ScrollReveal>
                </Suspense>
              </div>
            );
          case 'experience_timeline':
            if (!visibleSections.experience) return null;
            return (
              <div key={section.id} className="cv-auto-section">
                <Suspense fallback={<SectionFallback id="experience" />}>
                  <ScrollReveal options={{ distance: 24, duration: 0.55, amount: 'some' }}>
                    <Experience />
                  </ScrollReveal>
                </Suspense>
              </div>
            );
          case 'projects_showcase':
            if (!visibleSections.projects) return null;
            return (
              <div key={section.id} className="cv-auto-section">
                <Suspense fallback={<SectionFallback id="projects" />}>
                  <ScrollReveal options={{ distance: 20, duration: 0.5, amount: 'some' }}>
                    <Projects
                      externalSelectedProjectId={selectedProjectId}
                      onClearExternalSelectedProject={onClearExternalSelectedProject}
                      externalOpenArchitecture={isArchitectureOpen}
                      onClearExternalOpenArchitecture={onClearExternalOpenArchitecture}
                      externalOpenCompare={isCompareOpen}
                      onClearExternalOpenCompare={onClearExternalOpenCompare}
                      onOpenReadmeGenerator={onOpenReadmeGenerator}
                      onNavigate={onNavigate}
                    />
                  </ScrollReveal>
                </Suspense>
              </div>
            );
          case 'developer_journey':
            if (!visibleSections.journey) return null;
            return (
              <div key={section.id} className="cv-auto-section">
                <Suspense fallback={<SectionFallback id="journey" />}>
                  <ScrollReveal options={{ distance: 24, duration: 0.55, amount: 'some' }}>
                    <DeveloperJourney />
                  </ScrollReveal>
                </Suspense>
              </div>
            );
          case 'achievements':
            if (!visibleSections.achievements) return null;
            return (
              <div key={section.id} className="cv-auto-section">
                <Suspense fallback={<SectionFallback id="achievements" />}>
                  <ScrollReveal options={{ distance: 24, duration: 0.55, amount: 'some' }}>
                    <AchievementsSection />
                  </ScrollReveal>
                </Suspense>
              </div>
            );
          case 'certifications_grid':
            if (!visibleSections.certifications) return null;
            return (
              <div key={section.id} className="cv-auto-section">
                <Suspense fallback={<SectionFallback id="certifications" />}>
                  <ScrollReveal options={{ distance: 24, duration: 0.55, amount: 'some' }}>
                    <Certifications />
                  </ScrollReveal>
                </Suspense>
              </div>
            );
          case 'education_timeline':
            if (!visibleSections.education) return null;
            return (
              <div key={section.id} className="cv-auto-section">
                <Suspense fallback={<SectionFallback id="education" />}>
                  <ScrollReveal options={{ distance: 24, duration: 0.55, amount: 'some' }}>
                    <Education />
                  </ScrollReveal>
                </Suspense>
              </div>
            );
          case 'activity_feed':
            if (!visibleSections.activity) return null;
            return (
              <div key={section.id} className="cv-auto-section">
                <Suspense fallback={<SectionFallback id="activity" />}>
                  <ScrollReveal options={{ distance: 24, duration: 0.55, amount: 'some' }}>
                    <ActivityTimelineSection />
                  </ScrollReveal>
                </Suspense>
              </div>
            );
          case 'github_activity':
            if (!visibleSections.github) return null;
            return (
              <div key={section.id} className="cv-auto-section">
                <Suspense fallback={<SectionFallback id="github" />}>
                  <ScrollReveal options={{ distance: 24, duration: 0.55, amount: 'some' }}>
                    <GitHubActivity />
                  </ScrollReveal>
                </Suspense>
              </div>
            );
          case 'contact':
            if (!visibleSections.contact) return null;
            return (
              <div key={section.id} className="cv-auto-section">
                <Suspense fallback={<SectionFallback id="contact" />}>
                  <ScrollReveal options={{ distance: 24, duration: 0.55, amount: 'some' }}>
                    <Contact />
                  </ScrollReveal>
                </Suspense>
              </div>
            );
          default:
            return (
              <ScrollReveal key={section.id} options={{ distance: 24, duration: 0.5, amount: 0.1 }}>
                <SafeCustomSectionBlock
                  section={section}
                  onNavigate={onNavigate}
                  onOpenResume={onOpenResume}
                />
              </ScrollReveal>
            );
        }
      })}
    </>
  );
};
