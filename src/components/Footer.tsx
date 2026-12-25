import React from 'react';
import { ArrowUp, Github, Linkedin, Mail, Award, Lock, Globe, Twitter, Youtube, Link2, BookmarkCheck, Terminal } from 'lucide-react';
import { useCmsPortfolio } from '../context/CmsContext';
import type { SocialPlatform } from '../types/cms';
import { useSavedProjects } from '../utils/savedProjects';

interface FooterProps {
  onOpenAdmin?: () => void;
  onOpenTerminal?: () => void;
  onNavigate?: (path: string) => void;
}

const ANCHOR_VISIBILITY_MAP: Record<string, keyof ReturnType<typeof useCmsPortfolio>['portfolio']['profile']['visibleSections']> = {
  '#about': 'about',
  '#skills': 'skills',
  '#experience': 'experience',
  '#projects': 'projects',
  '#journey': 'journey',
  '#achievements': 'achievements',
  '#certificates': 'certifications',
  '#education': 'education',
  '#activity': 'activity',
  '#github': 'github',
  '#contact': 'contact',
};

function SocialIcon({ platform }: { platform: SocialPlatform }) {
  switch (platform) {
    case 'github':
      return <Github className="w-4 h-4" />;
    case 'linkedin':
      return <Linkedin className="w-4 h-4" />;
    case 'google_skills':
      return <Award className="w-4 h-4" />;
    case 'email':
      return <Mail className="w-4 h-4" />;
    case 'twitter':
      return <Twitter className="w-4 h-4" />;
    case 'youtube':
      return <Youtube className="w-4 h-4" />;
    case 'website':
      return <Globe className="w-4 h-4" />;
    default:
      return <Link2 className="w-4 h-4" />;
  }
}

export const Footer: React.FC<FooterProps> = ({ onOpenAdmin, onOpenTerminal, onNavigate }) => {
  const { portfolio } = useCmsPortfolio();
  const { savedIds } = useSavedProjects();
  const profile = portfolio.profile;
  const vis = profile.visibleSections;

  if (profile.footerVisible === false) {
    return null;
  }

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenShortlist = () => {
    if (
      typeof window !== 'undefined' &&
      (window.location.pathname.startsWith('/p/') ||
        window.location.pathname === '/privacy-policy' ||
        window.location.pathname === '/privacy-policy/') &&
      onNavigate
    ) {
      onNavigate('/#projects');
      window.setTimeout(() => {
        window.dispatchEvent(new CustomEvent('nexus:open-shortlist'));
      }, 160);
      return;
    }
    window.dispatchEvent(new CustomEvent('nexus:open-shortlist'));
    document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
  };

  const navLinks = [...portfolio.navigation.footerLinks]
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .filter((l) => {
      if (!l.visible) return false;
      if (l.linkType === 'anchor') {
        const key = ANCHOR_VISIBILITY_MAP[l.href];
        if (key && !vis[key]) return false;
      }
      return true;
    });

  const socialItems = (profile.socialLinks && profile.socialLinks.length > 0
    ? [...profile.socialLinks].filter((s) => s.visible).sort((a, b) => a.displayOrder - b.displayOrder)
    : [
        { id: 'gh', label: 'GitHub', platform: 'github' as SocialPlatform, url: profile.github, visible: true, displayOrder: 1 },
        { id: 'li', label: 'LinkedIn', platform: 'linkedin' as SocialPlatform, url: profile.linkedin, visible: true, displayOrder: 2 },
        { id: 'gs', label: 'Google Skills', platform: 'google_skills' as SocialPlatform, url: profile.googleSkills, visible: true, displayOrder: 3 },
        { id: 'em', label: 'Email', platform: 'email' as SocialPlatform, url: `mailto:${profile.email}`, visible: true, displayOrder: 4 },
      ]);

  const currentPath = typeof window !== 'undefined' ? window.location.pathname : '/';
  const isCustomPage =
    currentPath.startsWith('/p/') ||
    currentPath === '/privacy-policy' ||
    currentPath === '/privacy-policy/';

  const lastUpdatedLabel = new Date().toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });

  return (
    <footer className="no-print border-t border-[var(--border-subtle)] bg-[var(--bg-canvas-subtle)] text-[var(--text-muted)] pt-14 pb-20 sm:pb-12 relative z-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 space-y-10">
        {/* Compact Brand Header */}
        <div className="pb-8 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <a
              href={isCustomPage ? '/' : '#home'}
              onClick={(e) => {
                if (isCustomPage && onNavigate) {
                  e.preventDefault();
                  onNavigate('/');
                }
              }}
              className="inline-flex items-center gap-2.5 group"
            >
              <span className="theme-brand-mark w-8 h-8 rounded-lg font-bold text-xs tracking-wide inline-flex items-center justify-center shrink-0 shadow-sm">
                SB
              </span>
              <span
                className="text-lg font-bold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--text-accent)] transition-colors"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                {profile.name}
              </span>
            </a>
            <p className="text-xs text-[var(--text-muted)] max-w-md">
              {profile.footerDescription || `${profile.role} · ${profile.location}`} · Updated {lastUpdatedLabel}
            </p>
          </div>

          {/* Dynamic Social Icons */}
          {profile.footerShowSocials !== false && (
            <div className="flex flex-wrap items-center gap-2">
              {socialItems.map((soc) => {
                const isMail = soc.platform === 'email' || soc.url.startsWith('mailto:');
                return (
                  <a
                    key={soc.id}
                    href={soc.url}
                    target={isMail ? undefined : '_blank'}
                    rel={isMail ? undefined : 'noreferrer'}
                    className="w-9 h-9 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-accent)] hover:border-[var(--border-accent)] inline-flex items-center justify-center transition-colors"
                    aria-label={soc.label}
                    title={soc.label}
                  >
                    <SocialIcon platform={soc.platform} />
                  </a>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick Nav Links */}
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {navLinks.map((link) => (
              <a
                key={link.id}
                href={link.href}
                target={link.linkType === 'external' ? '_blank' : undefined}
                rel={link.linkType === 'external' ? 'noreferrer' : undefined}
                onClick={(e) => {
                  if (link.linkType === 'internal_page' && onNavigate) {
                    e.preventDefault();
                    onNavigate(link.href);
                  } else if (link.linkType === 'anchor' && isCustomPage && onNavigate) {
                    e.preventDefault();
                    onNavigate(`/${link.href.startsWith('#') ? link.href : `#${link.href}`}`);
                  }
                }}
                className="text-slate-600 dark:text-slate-400 hover:text-[var(--text-accent)] transition-colors"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              data-testid="footer-shortlist-btn"
              onClick={handleOpenShortlist}
              className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-600 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer"
            >
              <BookmarkCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Shortlist{savedIds.length > 0 ? ` (${savedIds.length})` : ''}</span>
            </button>

            {onOpenTerminal && (
              <button
                type="button"
                data-testid="footer-terminal-btn"
                onClick={onOpenTerminal}
                className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-600 dark:text-slate-400 hover:text-[var(--text-accent)] transition-colors cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Terminal</span>
              </button>
            )}

            {onOpenAdmin && (
              <a
                href="/admin"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenAdmin();
                }}
                className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-600 dark:text-slate-400 hover:text-[var(--text-accent)] transition-colors"
                aria-label="Owner CMS Sign In"
              >
                <Lock className="w-3 h-3" />
                <span>Owner CMS</span>
              </a>
            )}

            {/* Back to top button */}
            {profile.footerShowBackToTop !== false && (
              <button
                type="button"
                onClick={scrollToTop}
                className="theme-btn-secondary gap-1.5 text-xs font-medium py-1.5 px-3 rounded-lg cursor-pointer"
              >
                <span>Back to top</span>
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Copyright notice & Privacy Policy link */}
        <div className="pt-4 sm:pr-48 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono text-slate-600 dark:text-slate-400">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1">
            <p>{profile.footerCopyright || `© ${new Date().getFullYear()} ${profile.name}. All rights reserved.`}</p>
            <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>
            <a
              href="/privacy-policy"
              data-testid="footer-privacy-link"
              onClick={(e) => {
                if (onNavigate) {
                  e.preventDefault();
                  onNavigate('/privacy-policy');
                }
              }}
              className="hover:text-[var(--text-accent)] underline underline-offset-4 decoration-slate-400/60 dark:decoration-slate-600 hover:decoration-[var(--text-accent)] transition-colors"
            >
              Privacy Policy
            </a>
          </div>
          <p>Engineered with React, TypeScript &amp; Tailwind CSS</p>
        </div>
      </div>
    </footer>
  );
};
