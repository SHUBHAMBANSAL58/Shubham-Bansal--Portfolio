import type {
  CmsCertification,
  CmsEducation,
  CmsExperience,
  CmsProject,
  PortfolioSiteConfig,
} from '../types/cms';
import type { SkillCategory } from '../types/portfolio';
import {
  resolveThemeVariantFromInput,
  THEME_VARIANTS,
  type ThemeVariant,
} from './theme';

export type TerminalEffect =
  | { type: 'none' }
  | { type: 'clear' }
  | { type: 'navigate'; href: string }
  | { type: 'open_project'; projectId: string }
  | { type: 'open_resume' }
  | { type: 'open_presentation' }
  | { type: 'open_map' }
  | { type: 'open_shortlist' }
  | { type: 'open_compare' }
  | { type: 'toggle_theme' }
  | { type: 'set_mode'; mode: 'light' | 'dark' }
  | { type: 'set_theme'; variant: ThemeVariant }
  | { type: 'start_tour'; tourId: string };

export interface TerminalEvaluationResult {
  lines: string[];
  effect: TerminalEffect;
}

export interface TerminalPortfolioContext {
  profile: PortfolioSiteConfig;
  projects: CmsProject[];
  skillCategories: SkillCategory[];
  experiences: CmsExperience[];
  education: CmsEducation[];
  certifications: CmsCertification[];
  savedProjectIds?: string[];
}

export const TERMINAL_COMMANDS_LIST = [
  'help',
  'about',
  'projects',
  'shortlist',
  'compare',
  'skills',
  'stack',
  'search',
  'experience',
  'education',
  'certifications',
  'github',
  'links',
  'status',
  'contact',
  'resume',
  'theme',
  'tour',
  'presentation',
  'map',
  'clear',
] as const;

export function evaluateTerminalCommand(
  rawInput: string,
  context: TerminalPortfolioContext
): TerminalEvaluationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { lines: [], effect: { type: 'none' } };
  }

  const parts = trimmed.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const arg = parts.slice(1).join(' ').trim();
  const argLower = arg.toLowerCase();

  switch (cmd) {
    case 'help':
    case '?':
      return {
        lines: [
          'Available safe portfolio commands:',
          '  about            Show profile summary & current focus',
          '  projects         List published projects (`open <name>` to inspect)',
          '  shortlist        Show & open your saved project shortlist drawer',
          '  compare          Open side-by-side project comparison modal',
          '  skills           Display engineering skill categories',
          '  stack            Show technology frequency across published builds',
          '  search <term>    Search projects, skills, credentials & roles',
          '  experience       Show internships & leadership milestones',
          '  education        Show academic background',
          '  certifications   List verified credentials',
          '  github           Show GitHub profile & jump to live activity',
          '  links            Display verified external profile links',
          '  status           Show live portfolio content summary',
          '  resume           Open active resume document',
          '  contact          Navigate to contact pipeline',
          '  theme [mode]     Toggle or set signal|paper|omega-dark|neural-light|midnight|aurora|cosmic-blue|monochrome',
          '  tour             Launch Guided Portfolio Tour',
          '  presentation     Launch interactive Presentation Deck',
          '  map              Open Portfolio Knowledge Map',
          '  clear            Clear terminal output',
        ],
        effect: { type: 'none' },
      };

    case 'clear':
    case 'cls':
      return { lines: [], effect: { type: 'clear' } };

    case 'whoami':
    case 'about':
      return {
        lines: [
          `${context.profile.name} — ${context.profile.role}`,
          `Location : ${context.profile.location}`,
          `Summary  : ${context.profile.bio}`,
          `GitHub   : ${context.profile.github}`,
        ],
        effect: { type: 'navigate', href: '#about' },
      };

    case 'projects':
    case 'ls': {
      const published = context.projects.filter((p) => p.status === 'published');
      if (argLower) {
        const match = published.find(
          (p) =>
            p.id.toLowerCase() === argLower ||
            p.title.toLowerCase().includes(argLower)
        );
        if (match) {
          return {
            lines: [
              `[${match.title}] (${match.category})`,
              `  ${match.tagline}`,
              `  Stack: ${match.technologies.join(', ')}`,
              `  Repo : ${match.githubUrl}`,
            ],
            effect: { type: 'open_project', projectId: match.id },
          };
        }
        return {
          lines: [`No published project matched "${arg}". Try \`projects\` to list all.`],
          effect: { type: 'none' },
        };
      }
      return {
        lines: [
          `Published Projects (${published.length}):`,
          ...published.map(
            (p) => `  • ${p.title} [${p.category}] — ${p.primaryTechnologies?.slice(0, 3).join(', ') || p.technologies.slice(0, 3).join(', ')}`
          ),
          'Tip: run `open <project-name>` to inspect full details & case study.',
        ],
        effect: { type: 'navigate', href: '#projects' },
      };
    }

    case 'open': {
      if (!argLower) {
        return {
          lines: ['Usage: open <project-name>  (example: open SkillSync)'],
          effect: { type: 'none' },
        };
      }
      const match = context.projects
        .filter((p) => p.status === 'published')
        .find(
          (p) =>
            p.id.toLowerCase() === argLower ||
            p.title.toLowerCase().includes(argLower)
        );
      if (!match) {
        return {
          lines: [`Project "${arg}" not found in published projects.`],
          effect: { type: 'none' },
        };
      }
      return {
        lines: [`Navigating to ${match.title} in Projects showcase...`],
        effect: { type: 'open_project', projectId: match.id },
      };
    }

    case 'skills':
      return {
        lines: [
          `Technical Capabilities (${context.skillCategories.length} domains):`,
          ...context.skillCategories.map(
            (cat) => `  • ${cat.title}: ${cat.skills.map((s) => s.name).join(', ')}`
          ),
        ],
        effect: { type: 'navigate', href: '#skills' },
      };

    case 'experience':
      return {
        lines: [
          `Experience & Leadership (${context.experiences.length}):`,
          ...context.experiences.map(
            (e) => `  • ${e.role} @ ${e.organization} (${e.period})`
          ),
        ],
        effect: { type: 'navigate', href: '#experience' },
      };

    case 'education':
      return {
        lines: [
          'Academic Background:',
          ...context.education.map(
            (ed) => `  • ${ed.degree} — ${ed.institution} (${ed.period})`
          ),
        ],
        effect: { type: 'navigate', href: '#education' },
      };

    case 'certifications':
    case 'certs':
      return {
        lines: [
          `Verified Certifications (${context.certifications.length}):`,
          ...context.certifications.map(
            (c) => `  • ${c.title} — ${c.issuer}${c.date ? ` (${c.date})` : ''}`
          ),
        ],
        effect: { type: 'navigate', href: '#certificates' },
      };

    case 'github':
      return {
        lines: [
          `GitHub Profile: ${context.profile.github}`,
          'Jumping to live GitHub Repository Activity...',
        ],
        effect: { type: 'navigate', href: '#github' },
      };

    case 'contact':
      return {
        lines: [
          `Email   : ${context.profile.email}`,
          `LinkedIn: ${context.profile.linkedin}`,
          'Scrolling to Contact pipeline...',
        ],
        effect: { type: 'navigate', href: '#contact' },
      };

    case 'resume':
      return {
        lines: [`Opening active resume (${context.profile.resumeFilename})...`],
        effect: { type: 'open_resume' },
      };

    case 'shortlist':
    case 'saved': {
      const savedSet = new Set(context.savedProjectIds || []);
      const savedProjects = context.projects.filter((p) => savedSet.has(p.id));
      if (savedProjects.length === 0) {
        return {
          lines: [
            'Saved Shortlist is currently empty.',
            'Click Save on any project card or case study modal, then run `shortlist` again.',
          ],
          effect: { type: 'open_shortlist' },
        };
      }
      return {
        lines: [
          `Saved Shortlist (${savedProjects.length}):`,
          ...savedProjects.map((p) => `  • ${p.title} [${p.category}]`),
          'Opening Saved Shortlist drawer...',
        ],
        effect: { type: 'open_shortlist' },
      };
    }

    case 'compare':
      return {
        lines: ['Launching Side-by-Side Project Comparison modal...'],
        effect: { type: 'open_compare' },
      };

    case 'theme': {
      if (!argLower) {
        return {
          lines: [
            'Toggling portfolio appearance mode (Dark / Light)...',
            `Available modes: light, dark · Themes: ${THEME_VARIANTS.map((v) => v.id).join(', ')}`,
          ],
          effect: { type: 'toggle_theme' },
        };
      }
      if (argLower === 'light' || argLower === 'dark') {
        return {
          lines: [`Switching appearance polarity to ${argLower === 'light' ? 'Light' : 'Dark'} Mode...`],
          effect: { type: 'set_mode', mode: argLower },
        };
      }
      const resolved = resolveThemeVariantFromInput(argLower);
      if (!resolved) {
        return {
          lines: [
            `Unknown theme "${arg}".`,
            `Available modes: light, dark · Themes: ${THEME_VARIANTS.map((v) => v.id).join(', ')}`,
          ],
          effect: { type: 'none' },
        };
      }
      const meta = THEME_VARIANTS.find((v) => v.id === resolved);
      return {
        lines: [`Switching portfolio theme to ${meta?.label ?? resolved}...`],
        effect: { type: 'set_theme', variant: resolved },
      };
    }

    case 'tour':
      return {
        lines: ['Launching Guided Portfolio Tour...'],
        effect: { type: 'start_tour', tourId: argLower || 'recruiter' },
      };

    case 'presentation':
    case 'deck':
      return {
        lines: ['Launching fullscreen Presentation Deck...'],
        effect: { type: 'open_presentation' },
      };

    case 'map':
    case 'universe':
      return {
        lines: ['Opening Portfolio Knowledge Map...'],
        effect: { type: 'open_map' },
      };

    case 'stack': {
      const published = context.projects.filter((p) => p.status === 'published');
      const counts = new Map<string, number>();
      for (const proj of published) {
        const seen = new Set<string>();
        for (const tech of proj.technologies || []) {
          const clean = tech.trim();
          const key = clean.toLowerCase();
          if (!clean || seen.has(key)) continue;
          seen.add(key);
          counts.set(clean, (counts.get(clean) || 0) + 1);
        }
      }
      const sorted = Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 12);
      return {
        lines: [
          `Technology Frequency across ${published.length} published project(s):`,
          ...(sorted.length > 0
            ? sorted.map(([name, count]) => `  • ${name}: ${count} project${count === 1 ? '' : 's'}`)
            : ['  No published project technologies recorded yet.']),
        ],
        effect: { type: 'none' },
      };
    }

    case 'search':
    case 'find': {
      if (!argLower) {
        return {
          lines: ['Usage: search <keyword>  (example: search react)'],
          effect: { type: 'none' },
        };
      }
      const projHits = context.projects
        .filter((p) => p.status === 'published')
        .filter(
          (p) =>
            p.title.toLowerCase().includes(argLower) ||
            p.tagline.toLowerCase().includes(argLower) ||
            p.technologies.some((t) => t.toLowerCase().includes(argLower))
        )
        .map((p) => `  [Project] ${p.title} — ${p.category}`);
      const skillHits = context.skillCategories
        .flatMap((cat) =>
          cat.skills
            .filter(
              (s) =>
                s.name.toLowerCase().includes(argLower) ||
                s.description.toLowerCase().includes(argLower)
            )
            .map((s) => `  [Skill] ${s.name} (${cat.title})`)
        );
      const certHits = context.certifications
        .filter(
          (c) =>
            c.title.toLowerCase().includes(argLower) ||
            c.issuer.toLowerCase().includes(argLower)
        )
        .map((c) => `  [Cert] ${c.title} — ${c.issuer}`);
      const expHits = context.experiences
        .filter(
          (e) =>
            e.role.toLowerCase().includes(argLower) ||
            e.organization.toLowerCase().includes(argLower) ||
            e.technologies.some((t) => t.toLowerCase().includes(argLower))
        )
        .map((e) => `  [Role] ${e.role} @ ${e.organization}`);
      const allHits = [...projHits, ...skillHits, ...certHits, ...expHits];
      return {
        lines:
          allHits.length > 0
            ? [`Matches for "${arg}" (${allHits.length}):`, ...allHits.slice(0, 14)]
            : [`No verified portfolio items matched "${arg}".`],
        effect: { type: 'none' },
      };
    }

    case 'links':
    case 'repo':
      return {
        lines: [
          'Verified Profile Links:',
          `  GitHub        : ${context.profile.github}`,
          `  LinkedIn      : ${context.profile.linkedin}`,
          `  Google Skills : ${context.profile.googleSkills}`,
          `  Email         : ${context.profile.email}`,
        ],
        effect: { type: 'none' },
      };

    case 'status': {
      const publishedCount = context.projects.filter((p) => p.status === 'published').length;
      const skillCount = context.skillCategories.reduce((sum, c) => sum + c.skills.length, 0);
      return {
        lines: [
          `Portfolio Content Summary (${context.profile.name}):`,
          `  Published Projects  : ${publishedCount}`,
          `  Skill Entries       : ${skillCount} across ${context.skillCategories.length} categories`,
          `  Internships & Roles : ${context.experiences.length}`,
          `  Certifications      : ${context.certifications.length}`,
          `  Academic Records    : ${context.education.length}`,
          '  Shell Safety        : Read-only portfolio inspection (no OS shell execution)',
        ],
        effect: { type: 'none' },
      };
    }

    default:
      return {
        lines: [
          `Command not recognized: "${trimmed}".`,
          'Type `help` to see all available portfolio inspection commands.',
        ],
        effect: { type: 'none' },
      };
  }
}
