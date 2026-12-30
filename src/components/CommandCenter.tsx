import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  ArrowRight,
  FileDown,
  UserCheck,
  Sparkles,
  Github,
  Mail,
  Layers,
  X,
  Code2,
  FileText,
  Trophy,
  Activity,
  Terminal,
  Compass,
  GitCompare,
  Award,
  Briefcase,
  Presentation,
  Network,
  Palette,
  BookmarkCheck,
  Sun,
  Moon,
  Link2,
  Shield,
} from 'lucide-react';
import { useCmsPortfolio } from '../context/CmsContext';
import { useTheme } from '../context/ThemeContext';
import { THEME_VARIANTS } from '../utils/theme';
import { searchPortfolioQuery } from '../utils/portfolioIntelligence';
import { APEX_ENVIRONMENT_PRESETS } from '../utils/sceneDirector';
import { useSavedProjects, buildShortlistShareUrl } from '../utils/savedProjects';

interface CommandCenterProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenResume: () => void;
  onOpenRecruiterView: () => void;
  onOpenAIAssistant: () => void;
  onOpenArchitectureExplorer?: (projectId?: string) => void;
  onOpenReadmeGenerator?: (projectId?: string) => void;
  onOpenTerminal?: () => void;
  onStartTour?: (tourId?: string) => void;
  onOpenProjectCompare?: () => void;
  onOpenPresentation?: () => void;
  onOpenPortfolioMap?: () => void;
  onNavigate?: (path: string) => void;
  onSelectProject: (projectId: string) => void;
}

type CommandCategory =
  | 'All'
  | 'Actions'
  | 'Projects'
  | 'Navigation'
  | 'Skills'
  | 'Experience'
  | 'Credentials';

const CATEGORY_ORDER: readonly CommandCategory[] = [
  'All',
  'Actions',
  'Projects',
  'Navigation',
  'Skills',
  'Experience',
  'Credentials',
];

const QUICK_FILTER_CHIPS: readonly { id: string; label: string; query: string; category?: CommandCategory }[] = [
  { id: 'ai', label: 'AI Builds', query: 'AI', category: 'Projects' },
  { id: 'react', label: 'React / TS', query: 'React', category: 'All' },
  { id: 'arch', label: 'Architecture', query: 'architecture', category: 'All' },
  { id: 'shortlist', label: 'Shortlist', query: 'shortlist', category: 'Actions' },
  { id: 'themes', label: 'Themes', query: 'Theme:', category: 'Actions' },
  { id: 'privacy', label: 'Privacy', query: 'privacy', category: 'Navigation' },
];

interface CommandItem {
  id: string;
  category: Exclude<CommandCategory, 'All'>;
  title: string;
  subtitle?: string;
  icon: React.ElementType;
  action: () => void;
}

export const CommandCenter: React.FC<CommandCenterProps> = ({
  isOpen,
  onClose,
  onOpenResume,
  onOpenRecruiterView,
  onOpenAIAssistant,
  onOpenArchitectureExplorer,
  onOpenReadmeGenerator,
  onOpenTerminal,
  onStartTour,
  onOpenProjectCompare,
  onOpenPresentation,
  onOpenPortfolioMap,
  onNavigate,
  onSelectProject
}) => {
  const { portfolio, updateVisitorPreferences } = useCmsPortfolio();
  const { theme, toggleTheme, setThemeVariant } = useTheme();
  const { savedIds } = useSavedProjects();
  const profile = portfolio.profile;
  const projects = portfolio.projects;
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CommandCategory>('All');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const selectedItemRef = useRef<HTMLButtonElement | null>(null);

  const allItems: CommandItem[] = useMemo(() => [
    // Quick Actions
    {
      id: 'action-resume',
      category: 'Actions',
      title: 'Download Resume (PDF)',
      subtitle: 'Open Curriculum Vitae dossier and download PDF',
      icon: FileDown,
      action: () => {
        onClose();
        onOpenResume();
      }
    },
    {
      id: 'action-architecture',
      category: 'Actions',
      title: 'Architecture Explorer',
      subtitle: 'Interactive 4-tier visual diagrams (Frontend / API / Backend / Database)',
      icon: Layers,
      action: () => {
        onClose();
        onOpenArchitectureExplorer?.();
      }
    },
    {
      id: 'action-readme',
      category: 'Actions',
      title: 'Generate Project README.md',
      subtitle: 'Generate professional GitHub documentation with badges & architecture specs',
      icon: FileText,
      action: () => {
        onClose();
        onOpenReadmeGenerator?.();
      }
    },
    {
      id: 'action-recruiter',
      category: 'Actions',
      title: 'Recruiter Quick View',
      subtitle: '30-second candidate executive summary & highlights',
      icon: UserCheck,
      action: () => {
        onClose();
        onOpenRecruiterView();
      }
    },
    {
      id: 'action-ai',
      category: 'Actions',
      title: 'Ask AI Portfolio Assistant',
      subtitle: 'Ask verified questions about Shubham\'s background and stack',
      icon: Sparkles,
      action: () => {
        onClose();
        onOpenAIAssistant();
      }
    },
    {
      id: 'action-shortlist',
      category: 'Actions',
      title: 'Open Saved Shortlist',
      subtitle: `${savedIds.length} ${savedIds.length === 1 ? 'project' : 'projects'} bookmarked · share link or attach to inquiry`,
      icon: BookmarkCheck,
      action: () => {
        onClose();
        window.dispatchEvent(new CustomEvent('nexus:open-shortlist'));
        document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
      },
    },
    ...(savedIds.length > 0
      ? [
          {
            id: 'action-copy-shortlist-link',
            category: 'Actions' as const,
            title: 'Copy Shareable Shortlist Link',
            subtitle: `Copy ?saved= URL for your ${savedIds.length} bookmarked ${savedIds.length === 1 ? 'project' : 'projects'}`,
            icon: Link2,
            action: async () => {
              if (typeof window !== 'undefined') {
                const url = buildShortlistShareUrl(window.location.origin, savedIds);
                if (url) {
                  let ok = false;
                  try {
                    if (navigator?.clipboard?.writeText) {
                      await navigator.clipboard.writeText(url);
                      ok = true;
                    }
                  } catch {
                    // fallback below
                  }
                  if (!ok) {
                    try {
                      const ta = document.createElement('textarea');
                      ta.value = url;
                      ta.setAttribute('readonly', '');
                      ta.style.position = 'fixed';
                      ta.style.opacity = '0';
                      document.body.appendChild(ta);
                      ta.select();
                      document.execCommand('copy');
                      document.body.removeChild(ta);
                    } catch {
                      // ignore
                    }
                  }
                }
              }
              onClose();
            },
          },
          ...(onOpenReadmeGenerator
            ? [
                {
                  id: 'action-shortlist-readme',
                  category: 'Actions' as const,
                  title: 'Generate Shortlist README Pack',
                  subtitle: `Compile a combined Markdown pack for ${savedIds.length} saved ${savedIds.length === 1 ? 'project' : 'projects'}`,
                  icon: FileText,
                  action: () => {
                    onClose();
                    onOpenReadmeGenerator('__shortlist__');
                  },
                },
              ]
            : []),
        ]
      : []),
    {
      id: 'action-toggle-theme',
      category: 'Actions',
      title: `Toggle ${theme === 'dark' ? 'Light' : 'Dark'} Mode`,
      subtitle: `Currently in ${theme === 'dark' ? 'Dark' : 'Light'} Mode · switch polarity instantly`,
      icon: theme === 'dark' ? Sun : Moon,
      action: () => {
        toggleTheme();
        onClose();
      },
    },
    ...(onOpenTerminal
      ? [
          {
            id: 'action-terminal',
            category: 'Actions' as const,
            title: 'Open Developer Terminal',
            subtitle: 'Interactive command shell (`help`, `projects`, `skills`, `tour`, `theme`)',
            icon: Terminal,
            action: () => {
              onClose();
              onOpenTerminal();
            },
          },
        ]
      : []),
    ...(onStartTour
      ? [
          {
            id: 'action-tour',
            category: 'Actions' as const,
            title: 'Start Guided Portfolio Tour',
            subtitle: 'Step-by-step interactive walkthrough for Recruiters & Architects',
            icon: Compass,
            action: () => {
              onClose();
              onStartTour('recruiter');
            },
          },
        ]
      : []),
    ...(onOpenProjectCompare
      ? [
          {
            id: 'action-compare',
            category: 'Actions' as const,
            title: 'Compare Projects Side-by-Side',
            subtitle: 'Contrast tech stacks, architecture patterns, and deliverables',
            icon: GitCompare,
            action: () => {
              onClose();
              onOpenProjectCompare();
            },
          },
        ]
      : []),
    ...(onOpenPresentation
      ? [
          {
            id: 'action-presentation',
            category: 'Actions' as const,
            title: 'Launch Presentation Deck',
            subtitle: 'Fullscreen slide deck walkthrough of profile, projects & architecture',
            icon: Presentation,
            action: () => {
              onClose();
              onOpenPresentation();
            },
          },
        ]
      : []),
    ...(onOpenPortfolioMap
      ? [
          {
            id: 'action-map',
            category: 'Actions' as const,
            title: 'Open Portfolio Knowledge Map',
            subtitle: 'Interactive graph linking projects, technologies, roles & credentials',
            icon: Network,
            action: () => {
              onClose();
              onOpenPortfolioMap();
            },
          },
        ]
      : []),
    ...(onNavigate
      ? [
          {
            id: 'case-study-skillsync-ai',
            category: 'Projects' as const,
            title: 'Case Study: SkillSync AI',
            subtitle: 'Shareable deep-dive page (/case-study/skillsync-ai)',
            icon: Layers,
            action: () => {
              onClose();
              onNavigate('/case-study/skillsync-ai');
            },
          },
          {
            id: 'case-study-aethergrid',
            category: 'Projects' as const,
            title: 'Case Study: AETHERGRID',
            subtitle: 'Shareable deep-dive page (/case-study/aethergrid)',
            icon: Layers,
            action: () => {
              onClose();
              onNavigate('/case-study/aethergrid');
            },
          },
          {
            id: 'case-study-tracenest',
            category: 'Projects' as const,
            title: 'Case Study: TRACENEST',
            subtitle: 'Shareable deep-dive page (/case-study/tracenest)',
            icon: Layers,
            action: () => {
              onClose();
              onNavigate('/case-study/tracenest');
            },
          },
          {
            id: 'case-study-nexora-v3',
            category: 'Projects' as const,
            title: 'Case Study: NEXORA V3',
            subtitle: 'Shareable deep-dive page (/case-study/nexora-v3)',
            icon: Layers,
            action: () => {
              onClose();
              onNavigate('/case-study/nexora-v3');
            },
          },
          {
            id: 'case-study-quizverse-nexus',
            category: 'Projects' as const,
            title: 'Case Study: QuizVerse Nexus',
            subtitle: 'Shareable deep-dive page (/case-study/quizverse-nexus)',
            icon: Layers,
            action: () => {
              onClose();
              onNavigate('/case-study/quizverse-nexus');
            },
          },
        ]
      : []),
    {
      id: 'action-email',
      category: 'Actions',
      title: 'Copy Email Address',
      subtitle: profile.email,
      icon: Mail,
      action: () => {
        try {
          if (navigator?.clipboard?.writeText) {
            navigator.clipboard.writeText(profile.email).catch(() => {});
          } else {
            const ta = document.createElement('textarea');
            ta.value = profile.email;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
          }
        } catch {
          // Non-blocking clipboard fallback
        }
        onClose();
      }
    },
    // Visual Theme Presets (6 Distinct Palettes)
    ...THEME_VARIANTS.map((variant) => ({
      id: `theme-${variant.id}`,
      category: 'Actions' as const,
      title: `Theme: ${variant.label}`,
      subtitle: variant.description,
      icon: Palette,
      action: () => {
        setThemeVariant(variant.id);
        onClose();
      },
    })),
    // Living Background Environment Presets (12 Distinct Environments)
    ...APEX_ENVIRONMENT_PRESETS.map((preset) => ({
      id: `bg-${preset.id}`,
      category: 'Actions' as const,
      title: `Environment: ${preset.label}`,
      subtitle: preset.description,
      icon: Sparkles,
      action: () => {
        updateVisitorPreferences({
          backgroundOverride: preset.backgroundMode,
          environmentPresetId: preset.id,
        });
        onClose();
      },
    })),
    {
      id: 'action-github',
      category: 'Actions',
      title: 'Visit GitHub Profile',
      subtitle: 'github.com/SHUBHAMBANSAL58',
      icon: Github,
      action: () => {
        try {
          const a = document.createElement('a');
          a.href = profile.github;
          a.target = '_blank';
          a.rel = 'noreferrer noopener';
          a.click();
        } catch {
          window.location.href = profile.github;
        }
        onClose();
      }
    },

    // Navigation sections
    {
      id: 'nav-home',
      category: 'Navigation',
      title: 'Home / Hero',
      subtitle: 'Top hero section and dynamic intro',
      icon: ArrowRight,
      action: () => {
        document.getElementById('home')?.scrollIntoView({ behavior: 'smooth' });
        onClose();
      }
    },
    {
      id: 'nav-about',
      category: 'Navigation',
      title: 'About Me',
      subtitle: 'Personal journey, education, and development focus',
      icon: ArrowRight,
      action: () => {
        document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' });
        onClose();
      }
    },
    {
      id: 'nav-skills',
      category: 'Navigation',
      title: 'Technical Skills',
      subtitle: 'Frontend, Backend, Databases, and Tools',
      icon: ArrowRight,
      action: () => {
        document.getElementById('skills')?.scrollIntoView({ behavior: 'smooth' });
        onClose();
      }
    },
    {
      id: 'nav-experience',
      category: 'Navigation',
      title: 'Experience & Internships',
      subtitle: 'Codec Technologies India, CodSoft, InternNova, Google Student Ambassador & MyGov India',
      icon: ArrowRight,
      action: () => {
        document.getElementById('experience')?.scrollIntoView({ behavior: 'smooth' });
        onClose();
      }
    },
    {
      id: 'nav-projects',
      category: 'Navigation',
      title: 'Featured Projects',
      subtitle: 'All 8 featured projects: SkillSync AI 4.0, NEXORA V3, AETHERGRID, TRACENEST, QUANTUM CORE X, QuizVerse Nexus, INKWAVE Nexus & Portfolio',
      icon: ArrowRight,
      action: () => {
        document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
        onClose();
      }
    },
    {
      id: 'nav-journey',
      category: 'Navigation',
      title: 'Developer Journey Timeline',
      subtitle: 'Progression from academic milestones to live software products',
      icon: ArrowRight,
      action: () => {
        document.getElementById('journey')?.scrollIntoView({ behavior: 'smooth' });
        onClose();
      }
    },
    {
      id: 'nav-certificates',
      category: 'Navigation',
      title: 'Certifications & Badges',
      subtitle: 'IBM SkillsBuild, Google Skills, be10x, and Unstop',
      icon: ArrowRight,
      action: () => {
        document.getElementById('certificates')?.scrollIntoView({ behavior: 'smooth' });
        onClose();
      }
    },
    {
      id: 'nav-achievements',
      category: 'Navigation',
      title: 'Achievements & Milestones',
      subtitle: 'Verified competitions, honors, and leadership highlights',
      icon: Trophy,
      action: () => {
        document.getElementById('achievements')?.scrollIntoView({ behavior: 'smooth' });
        onClose();
      }
    },
    {
      id: 'nav-activity',
      category: 'Navigation',
      title: 'Unified Activity & LinkedIn Feed',
      subtitle: 'GitHub syncs, LinkedIn posts, certifications, and project launches',
      icon: Activity,
      action: () => {
        document.getElementById('activity')?.scrollIntoView({ behavior: 'smooth' });
        onClose();
      }
    },
    {
      id: 'nav-contact',
      category: 'Navigation',
      title: 'Contact Form',
      subtitle: 'Send direct inquiries and collaboration messages',
      icon: ArrowRight,
      action: () => {
        document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
        onClose();
      }
    },
    {
      id: 'nav-privacy-policy',
      category: 'Navigation',
      title: 'Privacy Policy',
      subtitle: 'Data collection, contact handling, storage & owner-only LinkedIn OAuth',
      icon: Shield,
      action: () => {
        onClose();
        if (onNavigate) {
          onNavigate('/privacy-policy');
        } else if (typeof window !== 'undefined') {
          window.history.pushState({}, '', '/privacy-policy');
          window.dispatchEvent(new PopStateEvent('popstate'));
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      }
    },

    // Projects Direct Launch
    ...projects.map((proj) => ({
      id: `proj-${proj.id}`,
      category: 'Projects' as const,
      title: proj.title,
      subtitle: `${proj.category} · ${proj.technologies.slice(0, 3).join(', ')}`,
      icon: Code2,
      action: () => {
        onClose();
        onSelectProject(proj.id);
      }
    })),

    // Technical Skills Direct Jump
    ...portfolio.skillCategories.flatMap((cat) =>
      cat.skills.map((skill, idx) => ({
        id: `skill-${cat.title}-${idx}`,
        category: 'Skills' as const,
        title: skill.name,
        subtitle: `${cat.title}${skill.description ? ` · ${skill.description}` : ''}`,
        icon: Code2,
        action: () => {
          onClose();
          document.getElementById('skills')?.scrollIntoView({ behavior: 'smooth' });
        },
      }))
    ),

    // Verified Experience Direct Jump
    ...portfolio.experiences.map((exp) => ({
      id: `exp-${exp.id}`,
      category: 'Experience' as const,
      title: `${exp.role} @ ${exp.organization}`,
      subtitle: `${exp.period} · ${exp.type}`,
      icon: Briefcase,
      action: () => {
        onClose();
        document.getElementById('experience')?.scrollIntoView({ behavior: 'smooth' });
      },
    })),

    // Certifications & Credentials Direct Jump
    ...portfolio.certifications.map((cert) => ({
      id: `cert-${cert.id}`,
      category: 'Credentials' as const,
      title: cert.title,
      subtitle: cert.date
        ? `${cert.issuer} · ${cert.date}`
        : `${cert.issuer} · Verified Credential`,
      icon: Award,
      action: () => {
        onClose();
        document.getElementById('certificates')?.scrollIntoView({ behavior: 'smooth' });
      },
    })),
  ], [
    onClose,
    onOpenResume,
    onOpenRecruiterView,
    onOpenAIAssistant,
    onOpenArchitectureExplorer,
    onOpenReadmeGenerator,
    onOpenTerminal,
    onStartTour,
    onOpenProjectCompare,
    onOpenPresentation,
    onOpenPortfolioMap,
    onNavigate,
    onSelectProject,
    profile.email,
    profile.github,
    projects,
    portfolio.skillCategories,
    portfolio.experiences,
    portfolio.certifications,
    setThemeVariant,
    theme,
    toggleTheme,
    savedIds.length,
    updateVisitorPreferences,
  ]);

  const queryMatchedItems = useMemo(() => {
    if (!query.trim()) return allItems;
    const q = query.toLowerCase().trim();
    const baseMatches = allItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
        item.category.toLowerCase().includes(q)
    );

    if (q.length < 2) return baseMatches;

    const existingTitles = new Set(baseMatches.map((m) => m.title.toLowerCase()));
    const flatSkills = portfolio.skillCategories.flatMap((cat) =>
      cat.skills.map((s, idx) => ({
        id: `${cat.title}_${idx}`,
        categoryTitle: cat.title,
        name: s.name,
        description: s.description,
        displayOrder: idx,
        status: 'published' as const,
      }))
    );
    const rankedDynamic = searchPortfolioQuery(q, {
      projects,
      skills: flatSkills,
      experiences: portfolio.experiences,
      certifications: portfolio.certifications,
    });

    const dynamicItems: CommandItem[] = [];
    for (const hit of rankedDynamic) {
      const normalizedTitle =
        hit.kind === 'experience'
          ? hit.title.toLowerCase()
          : hit.title.toLowerCase();
      if (existingTitles.has(normalizedTitle)) {
        continue;
      }
      if (
        hit.kind === 'experience' &&
        baseMatches.some((m) => m.category === 'Experience' && m.title.toLowerCase().includes(hit.title.toLowerCase()))
      ) {
        continue;
      }
      const categoryMap: Record<typeof hit.kind, CommandItem['category']> = {
        project: 'Projects',
        skill: 'Skills',
        experience: 'Experience',
        certification: 'Credentials',
      };
      const iconMap: Record<typeof hit.kind, React.ElementType> = {
        project: Code2,
        skill: Code2,
        experience: Briefcase,
        certification: Award,
      };
      dynamicItems.push({
        id: hit.id,
        category: categoryMap[hit.kind],
        title: hit.title,
        subtitle: hit.subtitle,
        icon: iconMap[hit.kind],
        action: () => {
          onClose();
          if (hit.kind === 'project' && hit.projectId) {
            onSelectProject(hit.projectId);
          } else {
            const targetId = hit.sectionHref.replace(/^#/, '');
            document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
          }
        },
      });
    }

    return [...baseMatches, ...dynamicItems];
  }, [
    allItems,
    query,
    projects,
    portfolio.skillCategories,
    portfolio.experiences,
    portfolio.certifications,
    onClose,
    onSelectProject,
  ]);

  const categoryCounts = useMemo(() => {
    const counts: Record<CommandCategory, number> = {
      All: queryMatchedItems.length,
      Actions: 0,
      Projects: 0,
      Navigation: 0,
      Skills: 0,
      Experience: 0,
      Credentials: 0,
    };
    for (const item of queryMatchedItems) {
      counts[item.category] += 1;
    }
    return counts;
  }, [queryMatchedItems]);

  const filteredItems = useMemo(() => {
    if (activeCategory === 'All') return queryMatchedItems;
    return queryMatchedItems.filter((item) => item.category === activeCategory);
  }, [queryMatchedItems, activeCategory]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, activeCategory]);

  useEffect(() => {
    if (selectedItemRef.current) {
      selectedItemRef.current.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex, filteredItems.length]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      document.body.style.overflow = 'hidden';
    } else {
      setQuery('');
      setActiveCategory('All');
      document.body.style.overflow = 'auto';
    }
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredItems.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % Math.max(1, filteredItems.length));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredItems[selectedIndex]) {
          filteredItems[selectedIndex].action();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, filteredItems, selectedIndex]);

  if (!isOpen || typeof document === 'undefined') return null;

  const hasFilters = Boolean(query.trim()) || activeCategory !== 'All';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Developer Command Centre"
      className="fixed inset-0 z-[70] flex items-start justify-center pt-16 sm:pt-24 p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl rounded-2xl bg-[var(--bg-card-elevated)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden flex flex-col max-h-[78vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas-subtle)]">
          <Search className="w-5 h-5 theme-text-accent shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search commands, projects, skills, roles, or credentials..."
            className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none"
          />
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveCategory('All');
                inputRef.current?.focus();
              }}
              className="px-2 py-1 text-[11px] font-mono rounded-md bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer shrink-0"
            aria-label="Close command center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Filter Strip */}
        <div className="flex flex-wrap items-center gap-1.5 px-4 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
          {CATEGORY_ORDER.map((category) => {
            const count = categoryCounts[category];
            const active = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                data-testid={`command-filter-${category.toLowerCase()}`}
                onClick={() => setActiveCategory(category)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-medium inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer border ${
                  active
                    ? 'theme-accent-active font-semibold shadow-sm'
                    : 'bg-[var(--bg-surface)] text-[var(--text-body)] border-[var(--border-subtle)] hover:border-[var(--border-accent)]'
                }`}
              >
                <span>{category}</span>
                <span
                  className={`text-[10px] px-1 rounded ${
                    active
                      ? 'bg-black/15 text-current'
                      : 'bg-slate-200/80 dark:bg-slate-800 text-[var(--text-muted)]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* One-Click Quick Filter Chips */}
        <div
          data-testid="command-quick-chips"
          className="flex items-center gap-1.5 px-4 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas-subtle)] overflow-x-auto"
        >
          <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] shrink-0 mr-1">
            Quick:
          </span>
          {QUICK_FILTER_CHIPS.map((chip) => {
            const targetCategory = chip.category ?? 'All';
            const isChipActive =
              query.trim().toLowerCase() === chip.query.toLowerCase() &&
              activeCategory === targetCategory;
            return (
              <button
                key={chip.id}
                type="button"
                data-testid={`command-quick-chip-${chip.id}`}
                onClick={() => {
                  if (isChipActive) {
                    setQuery('');
                    setActiveCategory('All');
                  } else {
                    setQuery(chip.query);
                    setActiveCategory(targetCategory);
                  }
                  inputRef.current?.focus();
                }}
                className={`px-2 py-0.5 rounded-md text-[11px] font-mono shrink-0 transition-colors cursor-pointer border ${
                  isChipActive
                    ? 'theme-accent-soft font-semibold'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-accent)]'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* Results List */}
        <div className="overflow-y-auto p-2 divide-y divide-slate-100 dark:divide-slate-800/40">
          {filteredItems.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-3">
              <div className="text-xs text-slate-600 dark:text-slate-400">
                No matching items in <span className="font-semibold">{activeCategory}</span>
                {query.trim() ? ` for "${query}"` : ''}.
              </div>
              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setActiveCategory('All');
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-mono bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 cursor-pointer"
                >
                  Reset filters
                </button>
              )}
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  ref={isSelected ? selectedItemRef : null}
                  type="button"
                  onClick={item.action}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`w-full text-left px-4 py-3 rounded-xl flex items-center justify-between gap-4 transition-colors cursor-pointer border ${
                    isSelected
                      ? 'theme-accent-soft'
                      : 'border-transparent text-[var(--text-body)] hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`p-2 rounded-lg shrink-0 ${
                      isSelected ? 'theme-accent-active' : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                    }`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-semibold truncate">
                        {item.title}
                      </div>
                      {item.subtitle && (
                        <div className={`text-[11px] truncate font-mono ${
                          isSelected ? 'opacity-90' : 'text-[var(--text-muted)]'
                        }`}>
                          {item.subtitle}
                        </div>
                      )}
                    </div>
                  </div>

                  <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase px-2 py-0.5 rounded bg-[var(--bg-canvas)] border border-[var(--border-subtle)] shrink-0">
                    {item.category}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hint Bar */}
        <div className="px-5 py-2.5 bg-[var(--bg-canvas-subtle)] border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[var(--text-muted)]">
          <div className="flex items-center gap-3">
            <span className="theme-text-secondary-accent font-semibold">
              Showing {filteredItems.length} {filteredItems.length === 1 ? 'result' : 'results'}
            </span>
            <span className="hidden sm:inline">Use <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-700 dark:text-slate-300">↑</kbd> <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-700 dark:text-slate-300">↓</kbd> to navigate</span>
            <span className="hidden sm:inline"><kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-700 dark:text-slate-300">↵</kbd> to select</span>
          </div>
          <span><kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 text-slate-700 dark:text-slate-300">ESC</kbd> to close</span>
        </div>
      </div>
    </div>,
    document.body
  );
};
