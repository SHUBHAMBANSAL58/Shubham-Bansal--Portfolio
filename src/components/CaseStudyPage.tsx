import React, { useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Github,
  Layers,
  CheckCircle2,
  Lightbulb,
  Sparkles,
  Calendar,
  UserCheck,
  Code2,
} from 'lucide-react';
import { useCmsPortfolio } from '../context/CmsContext';
import { ProjectStackMetrics } from './ProjectStackMetrics';
import { getProjectWebpSrcSet } from '../utils/responsiveImage';
import { Navbar } from './Navbar';
import { Footer } from './Footer';

interface CaseStudyPageProps {
  slug: string;
  onNavigate: (path: string) => void;
  onOpenAdmin: () => void;
}

export const CaseStudyPage: React.FC<CaseStudyPageProps> = ({
  slug,
  onNavigate,
  onOpenAdmin,
}) => {
  const { portfolio } = useCmsPortfolio();
  const projects = portfolio.projects;
  const projectIndex = useMemo(
    () => projects.findIndex((p) => p.id.toLowerCase() === slug.toLowerCase()),
    [projects, slug]
  );
  const project = projectIndex >= 0 ? projects[projectIndex] : undefined;
  const prevProject = projectIndex > 0 ? projects[projectIndex - 1] : undefined;
  const nextProject =
    projectIndex >= 0 && projectIndex < projects.length - 1
      ? projects[projectIndex + 1]
      : undefined;

  useEffect(() => {
    if (!project) return;
    const scriptId = 'case-study-jsonld';
    let scriptEl = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = scriptId;
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    const payload = {
      '@context': 'https://schema.org',
      '@type': 'SoftwareSourceCode',
      name: project.title,
      description: project.description,
      url: `${window.location.origin}/work/${project.id}`,
      codeRepository: project.githubUrl,
      programmingLanguage: project.primaryTechnologies || project.technologies.slice(0, 4),
      author: {
        '@type': 'Person',
        name: portfolio.profile.name,
      },
    };
    scriptEl.textContent = JSON.stringify(payload);
    return () => {
      scriptEl?.remove();
    };
  }, [project, portfolio.profile.name]);

  const handleAskAi = () => {
    if (!project) return;
    onNavigate('/');
    setTimeout(() => {
      window.dispatchEvent(
        new CustomEvent('nexus:ask-ai-project', {
          detail: {
            projectId: project.id,
            title: project.title,
            prompt: `Walk me through ${project.title} (${project.category}): what problem does it solve, how is it architected, and which technologies power it?`,
          },
        })
      );
    }, 150);
  };

  if (!project) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
        <Navbar
          onNavigate={onNavigate}
          onOpenResume={() => onNavigate('/#contact')}
          onOpenCommandCenter={() => onNavigate('/')}
          onOpenRecruiterView={() => onNavigate('/')}
          onOpenAIAssistant={handleAskAi}
        />
        <main className="flex-1 max-w-4xl mx-auto px-6 py-28 text-center space-y-5">
          <p className="text-xs font-mono uppercase tracking-widest theme-text-accent font-semibold">
            Case Study Not Found
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            We couldn&apos;t find &ldquo;{slug}&rdquo;
          </h1>
          <p className="text-sm text-[var(--text-muted)] max-w-xl mx-auto">
            This case study may have been renamed or unpublished. Browse all featured projects back on the portfolio.
          </p>
          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={() => onNavigate('/#projects')}
              className="theme-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold min-h-[44px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Projects</span>
            </button>
          </div>
        </main>
        <Footer onNavigate={onNavigate} onOpenAdmin={onOpenAdmin} />
      </div>
    );
  }

  const webpSrcSet = getProjectWebpSrcSet(project.image);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      <Navbar
        onNavigate={onNavigate}
        onOpenResume={() => onNavigate('/#contact')}
        onOpenCommandCenter={() => onNavigate('/')}
        onOpenRecruiterView={() => onNavigate('/')}
        onOpenAIAssistant={handleAskAi}
      />

      <main id="main-content" className="flex-1 max-w-5xl w-full mx-auto px-6 pt-28 pb-20 space-y-12">
        {/* Back Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <button
            type="button"
            onClick={() => onNavigate('/#projects')}
            className="inline-flex items-center gap-2 text-xs font-mono text-[var(--text-muted)] hover:text-[var(--text-accent)] transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)] rounded-lg px-2 -ml-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>All Projects</span>
          </button>
          <span className="text-xs font-mono text-[var(--text-muted)]">
            {project.category}
            {project.timeline ? ` · ${project.timeline}` : ''}
          </span>
        </div>

        {/* Hero Header */}
        <header className="space-y-6">
          <div className="space-y-3">
            <h1
              className="text-3xl sm:text-5xl font-bold uppercase tracking-tight text-[var(--text-primary)] leading-tight"
              style={{ fontFamily: 'var(--font-heading)' }}
            >
              {project.title}
            </h1>
            <p className="text-base sm:text-xl font-medium theme-text-accent">
              {project.tagline}
            </p>
            <p className="text-sm sm:text-base text-[var(--text-body)] leading-relaxed max-w-3xl">
              {project.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="theme-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold min-h-[44px]"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Live Demo</span>
              </a>
            )}
            <a
              href={project.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="theme-btn-secondary inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold min-h-[44px]"
            >
              <Github className="w-4 h-4" />
              <span>Source Code</span>
            </a>
            <button
              type="button"
              onClick={handleAskAi}
              className="theme-btn-cyan inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold min-h-[44px] cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Ask AI About This</span>
            </button>
          </div>
        </header>

        {/* Hero Image */}
        <div className="rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl aspect-video">
          <picture className="block w-full h-full">
            {webpSrcSet && (
              <source
                type="image/webp"
                srcSet={webpSrcSet}
                sizes="(max-width: 1024px) 100vw, 1024px"
              />
            )}
            <img
              src={project.image}
              alt={`${project.title} interface preview`}
              width={1280}
              height={720}
              fetchPriority="high"
              decoding="async"
              className="w-full h-full object-cover"
              style={{ viewTransitionName: `project-cover-${project.id}` }}
            />
          </picture>
        </div>

        {/* Meta Summary Row */}
        <section className="theme-card-surface grid grid-cols-1 md:grid-cols-3 rounded-2xl divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)]">
          <div className="p-5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.12em] text-[var(--text-muted)]">
              <UserCheck className="w-3.5 h-3.5 theme-text-accent" />
              <span>Role</span>
            </div>
            <p className="text-sm text-[var(--text-primary)] leading-relaxed">
              {project.caseStudy.role}
            </p>
          </div>
          <div className="p-5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.12em] text-[var(--text-muted)]">
              <Calendar className="w-3.5 h-3.5 theme-text-accent" />
              <span>Timeline</span>
            </div>
            <p className="text-sm text-[var(--text-primary)]">
              {project.timeline || project.dateCompleted || 'Active Project'}
            </p>
          </div>
          <div className="p-5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.12em] text-[var(--text-muted)]">
              <Code2 className="w-3.5 h-3.5 theme-text-accent" />
              <span>Primary Stack</span>
            </div>
            <p className="text-sm text-[var(--text-primary)]">
              {(project.primaryTechnologies || project.technologies.slice(0, 4)).join(' · ')}
            </p>
          </div>
        </section>

        {/* Problem & Overview */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="theme-card-surface rounded-2xl p-6 space-y-3">
            <h2 className="text-lg font-bold text-[var(--text-primary)]" style={{ fontFamily: 'var(--font-heading)' }}>Overview</h2>
            <p className="text-sm sm:text-base text-[var(--text-body)] leading-relaxed">
              {project.caseStudy.overview}
            </p>
          </div>
          <div className="theme-card-surface rounded-2xl p-6 space-y-3">
            <h2 className="text-lg font-bold text-[var(--text-primary)]" style={{ fontFamily: 'var(--font-heading)' }}>Problem Statement</h2>
            <p className="text-sm sm:text-base text-[var(--text-body)] leading-relaxed">
              {project.caseStudy.problem}
            </p>
          </div>
        </section>

        {/* Stack Profile */}
        {project.stackMetrics && (
          <section className="theme-card-surface rounded-2xl p-6">
            <ProjectStackMetrics metrics={project.stackMetrics} projectTitle={project.title} />
          </section>
        )}

        {/* Architecture Layers */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 theme-text-accent" />
            <h2 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight" style={{ fontFamily: 'var(--font-heading)' }}>
              Architecture Breakdown
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {project.caseStudy.architecture.map((node, idx) => (
              <div key={idx} className="theme-card-surface rounded-2xl p-5 space-y-2">
                <p className="text-xs font-mono uppercase tracking-[0.12em] theme-text-accent font-semibold">
                  {node.layer}
                </p>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  {node.component}
                </h3>
                <p className="text-sm text-[var(--text-body)] leading-relaxed">
                  {node.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Features & Challenges */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="theme-card-surface rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2" style={{ fontFamily: 'var(--font-heading)' }}>
              <CheckCircle2 className="w-5 h-5 text-[var(--text-cyan-accent)]" />
              <span>Key Capabilities</span>
            </h2>
            <ul className="space-y-2.5 text-sm text-[var(--text-body)]">
              {project.features.map((feat, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[var(--text-cyan-accent)] shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="theme-card-surface rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2" style={{ fontFamily: 'var(--font-heading)' }}>
              <Lightbulb className="w-5 h-5 theme-text-accent" />
              <span>Technical Decisions</span>
            </h2>
            <div className="space-y-4">
              {project.caseStudy.challenges.map((item, idx) => (
                <div key={idx} className="space-y-1">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {item.challenge}
                  </p>
                  <p className="text-sm text-[var(--text-body)] leading-relaxed">
                    {item.solution}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Full Technology List */}
        <section className="theme-card-surface rounded-2xl p-6 space-y-3">
          <h2 className="text-base font-bold text-[var(--text-primary)]" style={{ fontFamily: 'var(--font-heading)' }}>Technologies Used</h2>
          <div className="flex flex-wrap gap-2">
            {project.technologies.map((tech) => (
              <span
                key={tech}
                className="px-3 py-1 rounded-full text-xs font-mono border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
              >
                {tech}
              </span>
            ))}
          </div>
        </section>

        {/* Next / Previous Navigation */}
        <nav
          aria-label="Case study pagination"
          className="pt-6 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4"
        >
          {prevProject ? (
            <button
              type="button"
              onClick={() => onNavigate(`/work/${prevProject.id}`)}
              className="theme-card-surface flex items-center gap-3 px-4 py-3 rounded-2xl text-left hover:border-[var(--border-accent)] transition-colors min-h-[44px] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0 theme-text-accent" />
              <div className="min-w-0">
                <p className="text-[11px] font-mono uppercase tracking-[0.1em] text-[var(--text-muted)]">Previous</p>
                <p className="text-sm font-semibold text-[var(--text-primary)] truncate">{prevProject.title}</p>
              </div>
            </button>
          ) : (
            <span />
          )}

          {nextProject && (
            <button
              type="button"
              onClick={() => onNavigate(`/work/${nextProject.id}`)}
              className="theme-card-surface flex items-center justify-end gap-3 px-4 py-3 rounded-2xl text-right hover:border-[var(--border-accent)] transition-colors min-h-[44px] cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-mono uppercase tracking-[0.1em] text-[var(--text-muted)]">Next Case Study</p>
                <p className="text-sm font-semibold text-[var(--text-primary)] truncate">{nextProject.title}</p>
              </div>
              <ArrowRight className="w-4 h-4 shrink-0 theme-text-accent" />
            </button>
          )}
        </nav>
      </main>

      <Footer onNavigate={onNavigate} onOpenAdmin={onOpenAdmin} />
    </div>
  );
};
