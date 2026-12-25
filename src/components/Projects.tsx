import React, { useState, useEffect, useRef, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useCmsPortfolio } from '../context/CmsContext';
import { Project } from '../types/portfolio';
import { CmsProject } from '../types/cms';
import { ProjectStackMetrics } from './ProjectStackMetrics';
import { ProjectPreviewCarousel } from './ProjectPreviewCarousel';
import { ScrollLinkedProjectCard } from './ScrollLinkedProjectCard';
import { lazyWithRetry } from '../utils/lazyWithRetry';

const ProjectGalaxyView = lazyWithRetry(
  () => import('./ProjectGalaxyView').then((m) => ({ default: m.ProjectGalaxyView })),
  'ProjectGalaxyView'
);

const ProjectModal = lazyWithRetry(
  () => import('./ProjectModal').then((m) => ({ default: m.ProjectModal })),
  'ProjectModal'
);
const LivePreviewModal = lazyWithRetry(
  () => import('./LivePreviewModal').then((m) => ({ default: m.LivePreviewModal })),
  'LivePreviewModal'
);
const ArchitectureExplorerModal = lazyWithRetry(
  () =>
    import('./ArchitectureExplorerModal').then((m) => ({
      default: m.ArchitectureExplorerModal,
    })),
  'ArchitectureExplorerModal'
);
const ProjectComparisonModal = lazyWithRetry(
  () => import('./ProjectComparisonModal').then((m) => ({ default: m.ProjectComparisonModal })),
  'ProjectComparisonModal'
);
import {
  Github,
  ArrowUpRight,
  Sparkles,
  CheckCircle2,
  Layers,
  Server,
  Database,
  Code2,
  Terminal,
  Filter,
  X,
  RotateCcw,
  Target,
  Lightbulb,
  Globe,
  Wrench,
  Calendar,
  Volume2,
  VolumeX,
  Eye,
  Tag,
  FileText,
  Clock,
  MonitorPlay,
  Search,
  ArrowUpDown,
  GitCompare,
  Check,
  Share2,
  ClipboardCopy,
  Link2,
  Bookmark,
  BookmarkCheck,
  Trash2,
  Send,
  LayoutGrid,
  Orbit
} from 'lucide-react';
import {
  useSavedProjects,
  resolveSavedProjects,
  buildShortlistMarkdown,
  parseSavedIdsFromSearch,
  buildShortlistShareUrl,
  parseCompareIdsFromSearch,
  parseArchIdFromSearch,
  parseProjectIdFromSearch,
  parseProjectFiltersFromSearch,
  buildProjectFilterShareUrl,
  writeSavedProjectIds,
} from '../utils/savedProjects';
import { filterProjects } from '../utils/validation';
import { sortAndFilterProjects, type ProjectSortOption } from '../utils/portfolioIntelligence';
import { semanticRankProjects } from '../utils/semanticSearch';
import { calculateProjectReadingTime } from '../utils/readingTime';
import { getPrimaryTechBadge } from '../utils/projectBadges';
import {
  AUDIO_PREF_CHANGED_EVENT,
  playProjectCardHoverSound,
  playProjectCardClickSound,
  isSoundEnabled,
  setSoundEnabled
} from '../utils/soundEffects';
import {
  incrementProjectView,
  subscribeToProjectViews,
  INITIAL_PROJECT_VIEWS
} from '../utils/projectViewCounter';
import { AnalyticsEvents } from '../utils/firebaseAnalytics';

interface ProjectsProps {
  externalSelectedProjectId?: string | null;
  onClearExternalSelectedProject?: () => void;
  externalOpenArchitecture?: boolean;
  onClearExternalOpenArchitecture?: () => void;
  externalOpenCompare?: boolean;
  onClearExternalOpenCompare?: () => void;
  onOpenReadmeGenerator?: (projectId?: string) => void;
}

export const Projects: React.FC<ProjectsProps> = ({
  externalSelectedProjectId,
  onClearExternalSelectedProject,
  externalOpenArchitecture,
  onClearExternalOpenArchitecture,
  externalOpenCompare,
  onClearExternalOpenCompare,
  onOpenReadmeGenerator
}) => {
  const { portfolio } = useCmsPortfolio();
  const projects = portfolio.projects;
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedTech, setSelectedTech] = useState<string>('All');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<ProjectSortOption>('featured');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState<boolean>(false);
  const [projectViews, setProjectViews] = useState<Record<string, number>>(INITIAL_PROJECT_VIEWS);
  const [activeModalProject, setActiveModalProject] = useState<Project | null>(null);
  const [livePreviewProject, setLivePreviewProject] = useState<Project | null>(null);
  const [isArchitectureModalOpen, setIsArchitectureModalOpen] = useState<boolean>(false);
  const [selectedArchitectureProjectId, setSelectedArchitectureProjectId] = useState<string | null>(null);
  const [soundActive, setSoundActive] = useState<boolean>(() => isSoundEnabled());
  const [brokenLogos, setBrokenLogos] = useState<Record<string, boolean>>({});
  const [copiedProjectId, setCopiedProjectId] = useState<string | null>(null);
  const [quickFeedback, setQuickFeedback] = useState<{
    projectId: string;
    action: 'bookmark' | 'snippet' | 'summary' | 'link' | 'share';
    label: string;
  } | null>(null);
  const {
    savedIds: savedProjectIds,
    toggleSaved: toggleSavedProjectId,
    removeSaved: removeSavedProjectId,
    clearSaved: clearSavedProjects,
  } = useSavedProjects();
  const [showSavedOnly, setShowSavedOnly] = useState<boolean>(false);
  const [isShortlistOpen, setIsShortlistOpen] = useState<boolean>(false);
  const [shortlistCopied, setShortlistCopied] = useState<boolean>(false);
  const [shortlistLinkCopied, setShortlistLinkCopied] = useState<boolean>(false);
  const [filterLinkCopied, setFilterLinkCopied] = useState<boolean>(false);
  const hydratedSavedUrlRef = useRef<boolean>(false);
  const quickFeedbackTimerRef = useRef<number | null>(null);
  const [viewMode, setViewMode] = useState<'cards' | 'galaxy'>('cards');
  const [showExtraFilters, setShowExtraFilters] = useState<boolean>(false);
  const extraFilterCount = (selectedTech !== 'All' ? 1 : 0) + selectedTags.length;

  // Real-time Firestore subscription to live project view counters
  useEffect(() => {
    const unsubscribe = subscribeToProjectViews((updatedViews) => {
      setProjectViews((prev) => ({ ...prev, ...updatedViews }));
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const syncSound = () => setSoundActive(isSoundEnabled());
    window.addEventListener(AUDIO_PREF_CHANGED_EVENT, syncSound);
    return () => window.removeEventListener(AUDIO_PREF_CHANGED_EVENT, syncSound);
  }, []);

  useEffect(() => {
    const onFilterByTech = (ev: Event) => {
      const detail = (ev as CustomEvent<{ query?: string }>).detail;
      const q = detail?.query?.trim();
      if (!q) return;
      setSelectedCategory('All');
      setSelectedTech('All');
      setSelectedTags([]);
      setSearchQuery(q);
    };
    window.addEventListener('nexus:filter-projects-tech', onFilterByTech);
    return () => window.removeEventListener('nexus:filter-projects-tech', onFilterByTech);
  }, []);

  useEffect(() => {
    const onOpenShortlist = () => {
      setIsShortlistOpen(true);
      document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
    };
    window.addEventListener('nexus:open-shortlist', onOpenShortlist);
    return () => window.removeEventListener('nexus:open-shortlist', onOpenShortlist);
  }, []);

  useEffect(() => {
    const onOpenCompare = () => {
      setCompareIds((prev) => {
        if (prev.length >= 2) return prev;
        if (savedProjectIds.length >= 2) return savedProjectIds.slice(0, 3);
        return projects.slice(0, 2).map((p) => p.id);
      });
      setIsCompareModalOpen(true);
      document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
    };
    window.addEventListener('nexus:open-compare', onOpenCompare);
    return () => window.removeEventListener('nexus:open-compare', onOpenCompare);
  }, [projects, savedProjectIds]);

  useEffect(() => {
    if (hydratedSavedUrlRef.current || projects.length === 0 || typeof window === 'undefined') {
      return;
    }
    const validIds = projects.map((p) => p.id);
    const urlIds = parseSavedIdsFromSearch(window.location.search, validIds);
    const compareUrlIds = parseCompareIdsFromSearch(window.location.search, validIds);
    const archUrlId = parseArchIdFromSearch(window.location.search, validIds);
    const projectUrlId = parseProjectIdFromSearch(window.location.search, validIds);
    const filterUrlState = parseProjectFiltersFromSearch(window.location.search);
    hydratedSavedUrlRef.current = true;
    const hasFilterUrl =
      Boolean(filterUrlState.category) ||
      Boolean(filterUrlState.tech) ||
      Boolean(filterUrlState.tags?.length) ||
      Boolean(filterUrlState.q) ||
      Boolean(filterUrlState.sort) ||
      Boolean(filterUrlState.view);
    if (filterUrlState.category) setSelectedCategory(filterUrlState.category);
    if (filterUrlState.tech) setSelectedTech(filterUrlState.tech);
    if (filterUrlState.tags) {
      setSelectedTags(filterUrlState.tags);
      setShowExtraFilters(true);
    }
    if (filterUrlState.tech && filterUrlState.tech !== 'All') {
      setShowExtraFilters(true);
    }
    if (filterUrlState.q) setSearchQuery(filterUrlState.q);
    if (filterUrlState.sort) setSortBy(filterUrlState.sort);
    if (filterUrlState.view) setViewMode(filterUrlState.view);
    if (urlIds.length > 0) {
      writeSavedProjectIds(urlIds);
      setSelectedCategory('All');
      setSelectedTech('All');
      setSelectedTags([]);
      setSearchQuery('');
      setShowSavedOnly(true);
    }
    if (compareUrlIds.length >= 2) {
      setCompareIds(compareUrlIds);
      setIsCompareModalOpen(true);
    }
    if (archUrlId) {
      setSelectedArchitectureProjectId(archUrlId);
      setIsArchitectureModalOpen(true);
    } else if (projectUrlId) {
      const targetProj = projects.find((p) => p.id === projectUrlId);
      if (targetProj) {
        setActiveModalProject(targetProj);
        incrementProjectView(targetProj.id);
      }
    }
    if (urlIds.length > 0 || compareUrlIds.length >= 2 || archUrlId || projectUrlId || hasFilterUrl) {
      window.setTimeout(() => {
        document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    }
  }, [projects]);

  // Keep shareable deep-link query params in sync with active project filters and modals
  useEffect(() => {
    if (!hydratedSavedUrlRef.current || typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    const params = url.searchParams;

    if (selectedCategory && selectedCategory !== 'All') {
      params.set('category', selectedCategory);
    } else {
      params.delete('category');
    }

    if (selectedTech && selectedTech !== 'All') {
      params.set('tech', selectedTech);
    } else {
      params.delete('tech');
    }

    if (selectedTags.length > 0) {
      params.set('tags', selectedTags.slice(0, 6).join(','));
    } else {
      params.delete('tags');
    }

    const cleanQ = searchQuery.trim().slice(0, 80);
    if (cleanQ) {
      params.set('q', cleanQ);
    } else {
      params.delete('q');
    }

    if (sortBy !== 'featured') {
      params.set('sort', sortBy);
    } else {
      params.delete('sort');
    }

    if (viewMode === 'galaxy') {
      params.set('view', 'galaxy');
    } else {
      params.delete('view');
    }

    if (activeModalProject?.id) {
      params.set('project', activeModalProject.id);
    } else {
      params.delete('project');
    }

    if (isArchitectureModalOpen && selectedArchitectureProjectId) {
      params.set('arch', selectedArchitectureProjectId);
    } else {
      params.delete('arch');
    }

    if (isCompareModalOpen && compareIds.length >= 2) {
      params.set('compare', compareIds.slice(0, 3).join(','));
    } else {
      params.delete('compare');
    }

    const nextQuery = params.toString();
    const nextUrl = `${url.pathname}${nextQuery ? `?${nextQuery}` : ''}${url.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState({}, '', nextUrl);
    }
  }, [
    selectedCategory,
    selectedTech,
    selectedTags,
    searchQuery,
    sortBy,
    viewMode,
    activeModalProject,
    isArchitectureModalOpen,
    selectedArchitectureProjectId,
    isCompareModalOpen,
    compareIds,
  ]);

  const toggleAudioFx = () => {
    const next = !soundActive;
    setSoundActive(next);
    setSoundEnabled(next);
    if (next) {
      playProjectCardClickSound();
    }
  };

  useEffect(() => {
    return () => {
      if (quickFeedbackTimerRef.current !== null) {
        window.clearTimeout(quickFeedbackTimerRef.current);
      }
    };
  }, []);

  const copyTextWithFallback = async (text: string): Promise<boolean> => {
    let copied = false;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      // Fallback below
    }
    if (!copied) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }
    return copied;
  };

  const showQuickActionFeedback = (
    projectId: string,
    action: 'bookmark' | 'snippet' | 'summary' | 'link' | 'share',
    label: string
  ) => {
    playProjectCardClickSound();
    if (quickFeedbackTimerRef.current !== null) {
      window.clearTimeout(quickFeedbackTimerRef.current);
    }
    setQuickFeedback({ projectId, action, label });
    quickFeedbackTimerRef.current = window.setTimeout(() => {
      setQuickFeedback((prev) =>
        prev && prev.projectId === projectId && prev.action === action ? null : prev
      );
    }, 2000);
  };

  const getProjectShareUrl = (projectId: string) =>
    typeof window !== 'undefined'
      ? `${window.location.origin}/#project-card-${projectId}`
      : `/#project-card-${projectId}`;

  const getProjectCodeSnippet = (project: Project): string => {
    const codeItem = project.previewSnippets?.find(
      (item) => item.type === 'code_snippet' && item.codeSnippet
    );
    if (codeItem?.codeSnippet) {
      return `// ${project.title} — ${codeItem.title}\n${codeItem.codeSnippet}`;
    }
    return `// ${project.title}\nexport const project = {\n  title: ${JSON.stringify(project.title)},\n  category: ${JSON.stringify(project.category)},\n  stack: ${JSON.stringify(project.technologies.slice(0, 6))},\n  repo: ${JSON.stringify(project.githubUrl)}\n};`;
  };

  const buildProjectSummarySnippet = (project: Project): string => {
    const shareUrl = getProjectShareUrl(project.id);
    const lines = [
      `### ${project.title} — ${project.tagline}`,
      project.description,
      `Stack: ${project.technologies.join(' · ')}`,
      `GitHub: ${project.githubUrl}`,
      ...(project.liveUrl ? [`Live Demo: ${project.liveUrl}`] : []),
      `Portfolio Card: ${shareUrl}`,
    ];
    return lines.join('\n');
  };

  const handleCopyProjectLink = async (projectId: string) => {
    const shareUrl = getProjectShareUrl(projectId);
    const copied = await copyTextWithFallback(shareUrl);
    if (copied) {
      showQuickActionFeedback(projectId, 'link', 'Link copied');
      setCopiedProjectId(projectId);
      setTimeout(() => setCopiedProjectId((prev) => (prev === projectId ? null : prev)), 2000);
    }
  };

  const handleCopyProjectSnippet = async (project: Project) => {
    const snippet = getProjectCodeSnippet(project);
    const copied = await copyTextWithFallback(snippet);
    if (copied) {
      showQuickActionFeedback(project.id, 'snippet', 'Snippet copied');
    }
  };

  const handleCopyProjectSummary = async (project: Project) => {
    const summary = buildProjectSummarySnippet(project);
    const copied = await copyTextWithFallback(summary);
    if (copied) {
      showQuickActionFeedback(project.id, 'summary', 'Summary copied');
    }
  };

  const handleShareProjectCard = async (project: Project) => {
    const shareUrl = getProjectShareUrl(project.id);
    const shareText = `${project.title} — ${project.tagline}`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: project.title,
          text: shareText,
          url: shareUrl,
        });
        showQuickActionFeedback(project.id, 'share', 'Shared');
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }
    const copied = await copyTextWithFallback(`${shareText}\n${shareUrl}`);
    if (copied) {
      showQuickActionFeedback(project.id, 'share', 'Share text copied');
    }
  };

  const handleToggleSaveProject = (project: Project) => {
    const nowSaved = toggleSavedProjectId(project.id);
    showQuickActionFeedback(
      project.id,
      'bookmark',
      nowSaved ? 'Saved' : 'Removed'
    );
  };

  const handleCopyShortlist = async () => {
    const savedList = resolveSavedProjects(projects, savedProjectIds);
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const markdown = buildShortlistMarkdown(savedList, origin);
    if (!markdown) return;
    const copied = await copyTextWithFallback(markdown);
    if (copied) {
      playProjectCardClickSound();
      setShortlistCopied(true);
      window.setTimeout(() => setShortlistCopied(false), 2000);
    }
  };

  const handleCopyShortlistLink = async () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const shareUrl = buildShortlistShareUrl(origin, savedProjectIds);
    if (!shareUrl) return;
    const copied = await copyTextWithFallback(shareUrl);
    if (copied) {
      playProjectCardClickSound();
      setShortlistLinkCopied(true);
      window.setTimeout(() => setShortlistLinkCopied(false), 2000);
    }
  };

  const handleCopyFilterLink = async () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const shareUrl = buildProjectFilterShareUrl(origin, {
      category: selectedCategory,
      tech: selectedTech,
      tags: selectedTags,
      q: searchQuery,
      sort: sortBy,
      view: viewMode,
    });
    if (!shareUrl) return;
    const copied = await copyTextWithFallback(shareUrl);
    if (copied) {
      playProjectCardClickSound();
      setFilterLinkCopied(true);
      window.setTimeout(() => setFilterLinkCopied(false), 2000);
    }
  };

  const handleAttachShortlistToInquiry = () => {
    setIsShortlistOpen(false);
    window.dispatchEvent(new CustomEvent('nexus:attach-saved-projects'));
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (!isShortlistOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsShortlistOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isShortlistOpen]);

  useEffect(() => {
    if (externalSelectedProjectId) {
      const match = projects.find((p) => p.id === externalSelectedProjectId);
      if (match) {
        setActiveModalProject(match);
        incrementProjectView(match.id, match.title);
      }
    }
  }, [externalSelectedProjectId, projects]);

  useEffect(() => {
    if (externalOpenArchitecture) {
      setIsArchitectureModalOpen(true);
      onClearExternalOpenArchitecture?.();
    }
  }, [externalOpenArchitecture, onClearExternalOpenArchitecture]);

  useEffect(() => {
    if (externalOpenCompare) {
      setCompareIds((prev) => {
        if (prev.length >= 2) return prev;
        return projects.slice(0, 2).map((p) => p.id);
      });
      setIsCompareModalOpen(true);
      onClearExternalOpenCompare?.();
    }
  }, [externalOpenCompare, onClearExternalOpenCompare, projects]);

  const handleCloseModal = () => {
    setActiveModalProject(null);
    onClearExternalSelectedProject?.();
  };

  const handleOpenArchitecture = (projectId?: string) => {
    if (projectId) {
      setSelectedArchitectureProjectId(projectId);
      const match = projects.find((p) => p.id === projectId);
      incrementProjectView(projectId, match?.title);
    }
    setIsArchitectureModalOpen(true);
  };

  const handleInspectProject = (project: Project) => {
    playProjectCardClickSound();
    setActiveModalProject(project);
    incrementProjectView(project.id, project.title);
  };

  const handleOpenLivePreview = (project: Project) => {
    playProjectCardClickSound();
    setLivePreviewProject(project);
    AnalyticsEvents.trackProjectLivePreviewOpened(project.id, project.title);
    incrementProjectView(project.id, project.title);
  };

  const handleToggleTech = (techKey: string) => {
    if (selectedTech.toLowerCase() === techKey.toLowerCase()) {
      setSelectedTech('All');
    } else {
      setSelectedTech(techKey);
    }
  };

  const handleToggleTag = (tag: string) => {
    setSelectedTags((prev) => {
      const exists = prev.includes(tag);
      const next = exists ? prev.filter((t) => t !== tag) : [...prev, tag];
      AnalyticsEvents.trackTagFilterToggled(tag, !exists);
      return next;
    });
  };

  const handleResetFilters = () => {
    setSelectedCategory('All');
    setSelectedTech('All');
    setSelectedTags([]);
    setSearchQuery('');
    setSortBy('featured');
    setShowSavedOnly(false);
  };

  const handleToggleCompare = (projectId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(projectId)) {
        return prev.filter((id) => id !== projectId);
      }
      if (prev.length >= 3) {
        return prev;
      }
      return [...prev, projectId];
    });
  };

  const availableTags = [
    'React',
    'Firebase',
    'AI',
    'Node.js',
    'MongoDB',
    'SQLite',
    'Express.js',
    'Tailwind CSS'
  ];

  // Primary Category Type Filters (Web, AI/ML, Tools)
  const categoryFilters = [
    { id: 'All', label: 'All Projects', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'Web', label: 'Web', icon: <Globe className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" /> },
    { id: 'AI/ML', label: 'AI/ML', icon: <Sparkles className="w-3.5 h-3.5 theme-text-accent" /> },
    { id: 'Tools', label: 'Tools', icon: <Wrench className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> }
  ];

  // Quick primary tech options for user filtration
  const primaryTechOptions = [
    { label: 'All Stacks', key: 'All', icon: <Layers className="w-3 h-3" /> },
    { label: 'React', key: 'React', icon: <Code2 className="w-3 h-3 text-cyan-600 dark:text-cyan-400" /> },
    { label: 'Node.js', key: 'Node', icon: <Server className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> },
    { label: 'AI / ML', key: 'AI', icon: <Sparkles className="w-3 h-3 theme-text-accent" /> },
    { label: 'MongoDB', key: 'MongoDB', icon: <Database className="w-3 h-3 text-teal-600 dark:text-teal-400" /> },
    { label: 'SQLite', key: 'SQLite', icon: <Database className="w-3 h-3 text-amber-600 dark:text-amber-400" /> },
    { label: 'JavaScript', key: 'JavaScript', icon: <Terminal className="w-3 h-3 text-yellow-600 dark:text-yellow-400" /> }
  ];

  const baseFiltered = filterProjects(projects, selectedCategory, selectedTech, selectedTags) as CmsProject[];
  const savedFiltered = showSavedOnly
    ? baseFiltered.filter((p) => savedProjectIds.includes(p.id))
    : baseFiltered;
  const trimmedSearch = searchQuery.trim();
  const filtered =
    trimmedSearch.length > 0 && sortBy === 'featured'
      ? semanticRankProjects(savedFiltered, trimmedSearch).map((m) => m.project)
      : sortAndFilterProjects(savedFiltered, {
          category: 'All',
          query: searchQuery,
          sortBy,
        });
  const selectedCompareProjects = projects.filter((p) => compareIds.includes(p.id));
  const savedProjects = resolveSavedProjects(projects, savedProjectIds);

  return (
    <section id="projects" className="py-20 sm:py-24 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] relative">
      <div className="max-w-7xl mx-auto px-5 sm:px-6">
        {/* Section Header */}
        <div className="mb-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <span className="text-xs font-mono uppercase tracking-widest theme-text-accent font-semibold block">
                Featured Projects
              </span>
              <h2
                className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                Selected Work
              </h2>
              <p className="text-[16px] sm:text-[17px] leading-[1.6] text-[var(--text-body)]">
                Shipped full-stack applications, AI-powered workflows, and real-time engineering tools.
              </p>
            </div>

            {/* Action buttons: View Toggle, Architecture Explorer & Audio FX Toggle */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div
                role="group"
                aria-label="Project layout view mode"
                className="inline-flex items-center p-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-mono"
              >
                <button
                  type="button"
                  data-testid="projects-view-cards"
                  aria-pressed={viewMode === 'cards'}
                  onClick={() => setViewMode('cards')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    viewMode === 'cards'
                      ? 'theme-accent-active font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cards</span>
                </button>
                <button
                  type="button"
                  data-testid="projects-view-galaxy"
                  aria-pressed={viewMode === 'galaxy'}
                  onClick={() => setViewMode('galaxy')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    viewMode === 'galaxy'
                      ? 'theme-accent-active font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Orbit className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Project Galaxy</span>
                </button>
              </div>

              <button
                type="button"
                onClick={toggleAudioFx}
                title={soundActive ? 'Mute interactive card hover sound effects' : 'Enable interactive card hover sound effects'}
                aria-label={soundActive ? 'Mute card hover sound effects' : 'Enable card hover sound effects'}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono rounded-lg transition-colors border cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)] ${
                  soundActive
                    ? 'theme-accent-soft'
                    : 'text-[var(--text-muted)] bg-[var(--bg-card)] hover:text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--border-medium)]'
                }`}
              >
                {soundActive ? (
                  <>
                    <Volume2 className="w-3.5 h-3.5 theme-text-accent shrink-0" />
                    <span className="hidden sm:inline text-[11px] font-medium">Sound: On</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline text-[11px] font-medium">Sound: Off</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleOpenArchitecture()}
                className="theme-btn-cyan inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)] cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 theme-text-secondary-accent" />
                <span>Architecture Explorer</span>
              </button>
            </div>
          </div>

          {/* Category Filter by Type (Web, AI/ML, Tools) Above Project List */}
          <div className="theme-card-surface p-4 rounded-2xl space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono uppercase tracking-wider text-slate-700 dark:text-slate-400 font-semibold flex items-center gap-1.5 mr-1">
                  <Filter className="w-3.5 h-3.5 theme-text-accent" />
                  <span>Category Filter:</span>
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {categoryFilters.map((cat) => {
                    const isActive = selectedCategory === cat.id;
                    const count = filterProjects(projects, cat.id, 'All').length;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setSelectedCategory(cat.id);
                          setShowSavedOnly(false);
                        }}
                        className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-mono font-medium rounded-xl transition-all border cursor-pointer ${
                          isActive && !showSavedOnly
                            ? 'theme-accent-active shadow-sm font-semibold'
                            : 'bg-slate-50 dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 border-[var(--border-subtle)]'
                        }`}
                      >
                        {cat.icon}
                        <span>{cat.label}</span>
                        <span
                          className={`px-1.5 py-0.2 text-[10px] rounded-md font-mono ${
                            isActive && !showSavedOnly
                              ? 'bg-black/15 text-current'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    data-testid="projects-filter-saved"
                    aria-pressed={showSavedOnly}
                    onClick={() => setShowSavedOnly((prev) => !prev)}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-mono font-medium rounded-xl transition-all border cursor-pointer ${
                      showSavedOnly
                        ? 'bg-amber-500/20 border-amber-500/50 text-amber-800 dark:text-amber-200 shadow-sm font-semibold'
                        : 'bg-slate-50 dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 border-[var(--border-subtle)]'
                    }`}
                  >
                    {savedProjects.length > 0 ? (
                      <BookmarkCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    ) : (
                      <Bookmark className="w-3.5 h-3.5 text-amber-600/80 dark:text-amber-400/80" aria-hidden="true" />
                    )}
                    <span>Saved</span>
                    <span
                      className={`px-1.5 py-0.2 text-[10px] rounded-md font-mono ${
                        showSavedOnly
                          ? 'bg-amber-500/25 text-amber-900 dark:text-amber-100'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {savedProjects.length}
                    </span>
                  </button>
                </div>
              </div>

              {/* Active Filter Share, Clear & Count */}
              {(selectedCategory !== 'All' || selectedTech !== 'All' || selectedTags.length > 0 || searchQuery.trim() !== '' || sortBy !== 'featured' || viewMode === 'galaxy') && (
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                  <span className="text-[11px] font-mono theme-text-accent">
                    Showing {filtered.length} of {projects.length}
                  </span>
                  <button
                    type="button"
                    data-testid="projects-copy-filter-link"
                    onClick={handleCopyFilterLink}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg transition-colors cursor-pointer"
                    title="Copy shareable link for this view"
                  >
                    {filterLinkCopied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-500" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="w-3 h-3 theme-text-accent" />
                        <span>Copy link</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg transition-colors cursor-pointer"
                    title="Reset all filters"
                  >
                    <RotateCcw className="w-3 h-3 theme-text-accent" />
                    <span>Reset</span>
                  </button>
                </div>
              )}
            </div>

            {/* Keyword Search & Sort Controls */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search projects by keyword, feature, or technology..."
                  aria-label="Search projects"
                  className="w-full pl-8 pr-8 py-1.5 text-xs rounded-xl bg-[var(--bg-card-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring-color)]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear project search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-testid="projects-open-shortlist"
                  onClick={() => setIsShortlistOpen(true)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold rounded-xl border transition-colors cursor-pointer ${
                    savedProjects.length > 0
                      ? 'bg-amber-500/12 border-amber-500/40 text-amber-800 dark:text-amber-300 hover:bg-amber-500/20'
                      : 'bg-[var(--bg-card-elevated)] border-[var(--border-subtle)] text-[var(--text-body)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {savedProjects.length > 0 ? (
                    <BookmarkCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  ) : (
                    <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>Shortlist</span>
                  <span className="px-1.5 py-0.2 rounded-md text-[10px] font-mono bg-black/10 dark:bg-white/15">
                    {savedProjects.length}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="projects-more-filters-toggle"
                  aria-expanded={showExtraFilters}
                  onClick={() => setShowExtraFilters((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono rounded-xl border transition-colors cursor-pointer ${
                    showExtraFilters || extraFilterCount > 0
                      ? 'theme-accent-soft font-semibold'
                      : 'bg-[var(--bg-card-elevated)] border-[var(--border-subtle)] text-[var(--text-body)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Filter className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{showExtraFilters ? 'Hide Filters' : 'More Filters'}</span>
                  {extraFilterCount > 0 && (
                    <span className="px-1.5 py-0.2 text-[10px] rounded-md bg-black/15 dark:bg-white/15">
                      {extraFilterCount}
                    </span>
                  )}
                </button>

                <label
                  htmlFor="project-sort-select"
                  className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-600 dark:text-slate-400 font-semibold"
                >
                  <ArrowUpDown className="w-3.5 h-3.5 theme-text-accent" />
                  <span>Sort:</span>
                </label>
                <select
                  id="project-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as ProjectSortOption)}
                  className="px-3 py-1.5 text-xs font-mono rounded-xl bg-[var(--bg-card-elevated)] border border-[var(--border-subtle)] text-[var(--text-body)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring-color)] cursor-pointer"
                >
                  <option value="featured">Featured First</option>
                  <option value="title">Title (A–Z)</option>
                  <option value="stack_depth">Stack Breadth</option>
                </select>
              </div>
            </div>

            {showExtraFilters && (
              <>
                {/* Sub-filter by Primary Tech Stack */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800/70 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono text-slate-600 dark:text-slate-400 uppercase tracking-wider font-semibold mr-1">
                    Tech Stack:
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {primaryTechOptions.map((opt) => {
                      const isSelected =
                        opt.key === 'All'
                          ? selectedTech === 'All'
                          : selectedTech.toLowerCase() === opt.key.toLowerCase();
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setSelectedTech(opt.key)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono rounded-lg transition-all border cursor-pointer ${
                            isSelected
                              ? 'theme-accent-soft shadow-xs font-semibold'
                              : 'bg-[var(--bg-card-elevated)] text-[var(--text-body)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] border-[var(--border-subtle)]'
                          }`}
                        >
                          {opt.icon}
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Tag-Based Filter System (e.g., 'React', 'Firebase', 'AI') */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800/70 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1.5 mr-1">
                      <Tag className="w-3.5 h-3.5 theme-text-secondary-accent" />
                      <span>Filter by Tags:</span>
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {availableTags.map((tag) => {
                        const isSelected = selectedTags.includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => handleToggleTag(tag)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono rounded-lg transition-all border cursor-pointer ${
                              isSelected
                                ? 'theme-accent-soft shadow-xs font-semibold'
                                : 'bg-[var(--bg-card-elevated)] text-[var(--text-body)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] border-[var(--border-subtle)]'
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-[var(--text-cyan-accent)]' : 'bg-slate-400 dark:bg-slate-600'}`} />
                            <span>{tag}</span>
                            {isSelected && <X className="w-3 h-3 theme-text-secondary-accent ml-0.5" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {selectedTags.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedTags([])}
                      className="text-[11px] font-mono theme-text-secondary-accent hover:underline transition-colors cursor-pointer"
                    >
                      Clear tags ({selectedTags.length})
                    </button>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Multi-Select Project Comparison Bar */}
          {compareIds.length > 0 && (
            <div className="theme-card-surface px-4 py-3 rounded-2xl flex flex-wrap items-center justify-between gap-3 border-[var(--border-accent)]">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <GitCompare className="w-4 h-4 theme-text-secondary-accent shrink-0" />
                <span className="font-mono font-semibold text-slate-900 dark:text-white">
                  Compare Selected ({compareIds.length}/3):
                </span>
                <span className="text-slate-600 dark:text-slate-400 font-mono">
                  {selectedCompareProjects.map((p) => p.title).join(' · ')}
                </span>
                {compareIds.length < 2 && (
                  <span className="text-[11px] font-mono text-amber-700 dark:text-amber-300">
                    (Select 1 more project to compare)
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCompareIds([])}
                  className="theme-btn-secondary px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="button"
                  disabled={compareIds.length < 2}
                  onClick={() => setIsCompareModalOpen(true)}
                  className="theme-btn-primary px-4 py-1.5 text-xs font-semibold rounded-lg disabled:opacity-45 cursor-pointer"
                >
                  Compare Now ({compareIds.length})
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Empty State when filters yield no results */}
        {filtered.length === 0 && (
          <div className="text-center py-16 px-6 rounded-2xl bg-white dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 space-y-4 shadow-sm">
            {showSavedOnly && savedProjects.length === 0 ? (
              <Bookmark className="w-8 h-8 mx-auto text-amber-600 dark:text-amber-400 opacity-85" />
            ) : (
              <Filter className="w-8 h-8 mx-auto theme-text-accent opacity-70" />
            )}
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {showSavedOnly && savedProjects.length === 0
                  ? 'Your shortlist is empty'
                  : 'No projects found'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {showSavedOnly && savedProjects.length === 0
                  ? 'Hover any project card and click Save in its floating quick-actions toolbar to bookmark it here.'
                  : `No projects match the selected category "${selectedCategory}" and tech filter "${selectedTech}".`}
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetFilters}
              className="theme-btn-primary gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg shadow-sm cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{showSavedOnly && savedProjects.length === 0 ? 'Show All Projects' : 'Reset Filters'}</span>
            </button>
          </div>
        )}

        {/* Project Galaxy Interactive View (lazy-loaded on demand) */}
        {filtered.length > 0 && viewMode === 'galaxy' && (
          <Suspense
            fallback={
              <div className="theme-card-surface p-12 text-center text-xs font-mono text-slate-600 dark:text-slate-400">
                Loading interactive Galaxy view...
              </div>
            }
          >
            <ProjectGalaxyView
              projects={filtered}
              compareIds={compareIds}
              onToggleCompare={handleToggleCompare}
              onInspectProject={handleInspectProject}
              onOpenLivePreview={handleOpenLivePreview}
              onOpenArchitecture={handleOpenArchitecture}
            />
          </Suspense>
        )}

        {/* Projects List with Alternating High-Fidelity Cards */}
        <div className={viewMode === 'cards' ? 'space-y-16' : 'hidden'}>
          {filtered.map((project, index) => {
            const isReversed = index % 2 === 1;

            // Get primary tech configurations & estimated reading time
            const primaryList = project.primaryTechnologies || project.technologies.slice(0, 3);
            const primaryBadges = primaryList.map(getPrimaryTechBadge);
            const readingTime = calculateProjectReadingTime(project);

            const activeFeedback =
              quickFeedback?.projectId === project.id ? quickFeedback : null;
            const isSaved = savedProjectIds.includes(project.id);
            const hasLiveDemo = Boolean(project.liveUrl);

            return (
              <ScrollLinkedProjectCard
                key={project.id}
                index={index}
                className="scroll-mt-28"
                floatingToolbar={
                  <div
                    role="toolbar"
                    aria-label={`Quick actions for ${project.title}`}
                    data-testid={`project-quick-toolbar-${project.id}`}
                    className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded-xl bg-[var(--bg-card-elevated)]/95 border border-[var(--border-accent)]/60 shadow-lg dark:shadow-black/50"
                  >
                    <button
                      type="button"
                      data-testid={`project-bookmark-${project.id}`}
                      aria-pressed={isSaved}
                      onClick={() => handleToggleSaveProject(project)}
                      title={
                        isSaved
                          ? `Remove ${project.title} from saved cards`
                          : `Save ${project.title} for later`
                      }
                      aria-label={
                        isSaved
                          ? `Remove ${project.title} from saved cards`
                          : `Bookmark ${project.title}`
                      }
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
                        isSaved
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/35'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800/80 hover:text-[var(--text-accent)] border border-transparent'
                      }`}
                    >
                      {isSaved ? (
                        <BookmarkCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                      ) : (
                        <Bookmark className="w-3.5 h-3.5 text-amber-600/80 dark:text-amber-400/80" aria-hidden="true" />
                      )}
                      <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span>
                    </button>

                    <span aria-hidden="true" className="h-3.5 w-px bg-[var(--border-subtle)] mx-0.5" />

                    <button
                      type="button"
                      data-testid={`project-copy-snippet-${project.id}`}
                      onClick={() => handleCopyProjectSnippet(project)}
                      title={`Copy code snippet for ${project.title}`}
                      aria-label={`Copy code snippet for ${project.title}`}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-mono font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800/80 hover:text-[var(--text-accent)] transition-colors cursor-pointer"
                    >
                      {activeFeedback?.action === 'snippet' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      ) : (
                        <Code2 className="w-3.5 h-3.5 theme-text-accent" aria-hidden="true" />
                      )}
                      <span className="hidden sm:inline">Snippet</span>
                    </button>

                    <button
                      type="button"
                      data-testid={`project-copy-summary-${project.id}`}
                      onClick={() => handleCopyProjectSummary(project)}
                      title={`Copy markdown summary for ${project.title}`}
                      aria-label={`Copy markdown summary for ${project.title}`}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-mono font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800/80 hover:text-[var(--text-accent)] transition-colors cursor-pointer"
                    >
                      {activeFeedback?.action === 'summary' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      ) : (
                        <ClipboardCopy className="w-3.5 h-3.5 theme-text-secondary-accent" aria-hidden="true" />
                      )}
                      <span className="hidden sm:inline">Summary</span>
                    </button>

                    <span aria-hidden="true" className="h-3.5 w-px bg-[var(--border-subtle)] mx-0.5" />

                    <button
                      type="button"
                      data-testid={`project-quick-link-${project.id}`}
                      onClick={() => handleCopyProjectLink(project.id)}
                      title={`Copy direct link to ${project.title}`}
                      aria-label={`Copy direct link to ${project.title}`}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-mono font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800/80 hover:text-[var(--text-accent)] transition-colors cursor-pointer"
                    >
                      {activeFeedback?.action === 'link' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      ) : (
                        <Link2 className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" aria-hidden="true" />
                      )}
                      <span className="hidden md:inline">Link</span>
                    </button>

                    <button
                      type="button"
                      data-testid={`project-share-card-${project.id}`}
                      onClick={() => handleShareProjectCard(project)}
                      title={`Share ${project.title}`}
                      aria-label={`Share ${project.title}`}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-mono font-semibold theme-btn-primary cursor-pointer"
                    >
                      {activeFeedback?.action === 'share' ? (
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span className="hidden sm:inline">Share</span>
                    </button>

                    <AnimatePresence mode="wait">
                      {activeFeedback && (
                        <motion.span
                          key={activeFeedback.action}
                          initial={{ opacity: 0, width: 0 }}
                          animate={{ opacity: 1, width: 'auto' }}
                          exit={{ opacity: 0, width: 0 }}
                          transition={{ duration: 0.18 }}
                          role="status"
                          aria-live="polite"
                          className="overflow-hidden whitespace-nowrap pl-1.5 pr-1 text-[10px] font-mono font-semibold text-emerald-700 dark:text-emerald-400"
                        >
                          {activeFeedback.label}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>
                }
              >
                <div
                  id={`project-card-${project.id}`}
                  onMouseEnter={() => playProjectCardHoverSound()}
                  className="theme-card-surface group/card relative rounded-2xl hover:border-[var(--border-accent)] transition-colors duration-300 ease-out overflow-hidden"
                >
                {/* Specular top-edge theme-synced radiant light beam */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-0 group-hover/card:opacity-100 transition-opacity duration-500"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent, var(--brand-grad-from), var(--brand-grad-to), transparent)',
                  }}
                />
                {/* Subtle specular bottom-edge rim light */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-px opacity-0 group-hover/card:opacity-100 transition-opacity duration-500"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent, var(--border-accent), transparent)',
                  }}
                />

                {/* Top-right Glowing Live Status Badge & Saved indicator */}
                <div className="absolute top-3.5 right-4 sm:top-4 sm:right-6 z-20 flex items-center gap-2">
                  {isSaved && (
                    <span
                      data-testid={`project-saved-badge-${project.id}`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-amber-500/12 border border-amber-500/35 text-amber-700 dark:text-amber-300"
                    >
                      <BookmarkCheck className="w-3 h-3 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                      <span>Saved</span>
                    </span>
                  )}
                  <a
                    href={hasLiveDemo ? project.liveUrl : project.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    data-testid={`project-status-badge-${project.id}`}
                    aria-label={
                      hasLiveDemo
                        ? `${project.title} live deployment`
                        : `${project.title} public GitHub repository`
                    }
                    title={
                      hasLiveDemo
                        ? 'Live deployment available — click to open'
                        : 'Public GitHub repository — click to inspect'
                    }
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border transition-transform hover:scale-105 ${
                      hasLiveDemo
                        ? 'bg-emerald-500/12 border-emerald-500/45 text-emerald-700 dark:text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.28)]'
                        : 'bg-cyan-500/12 border-cyan-500/40 text-cyan-700 dark:text-cyan-300 shadow-[0_0_14px_rgba(6,182,212,0.22)]'
                    }`}
                  >
                    <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                      <span
                        className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping motion-reduce:animate-none ${
                          hasLiveDemo ? 'bg-emerald-400' : 'bg-cyan-400'
                        }`}
                      />
                      <span
                        className={`relative inline-flex rounded-full h-2 w-2 ${
                          hasLiveDemo
                            ? 'bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                            : 'bg-cyan-500 dark:bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.85)]'
                        }`}
                      />
                    </span>
                    <span>{hasLiveDemo ? 'Live' : 'Repo'}</span>
                  </a>
                </div>

                <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start px-6 pb-6 pt-12 sm:px-8 sm:pb-8 sm:pt-14">
                  {/* Visual Preview Side with Interactive Carousel (col-span-7) */}
                  <div className={`lg:col-span-7 ${isReversed ? 'lg:order-2' : 'lg:order-1'}`}>
                    <ProjectPreviewCarousel
                      project={project}
                      onInspect={() => handleInspectProject(project)}
                      primaryBadges={primaryBadges}
                      selectedTech={selectedTech}
                      onToggleTech={handleToggleTech}
                    />
                  </div>

                  {/* Informational Side (col-span-5) */}
                  <div className={`lg:col-span-5 space-y-5 ${isReversed ? 'lg:order-1' : 'lg:order-2'}`}>
                    {/* Header row with category, date completed/timeline, live Firestore view counter, and View Repository */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                        <span className="theme-text-secondary-accent font-semibold">{project.category}</span>
                        <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>
                        <span
                          className="inline-flex items-center gap-1.5 text-[11px] font-mono font-medium theme-text-secondary-accent"
                          title="Real-time verified project views recorded in Firestore"
                        >
                          <Eye className="w-3 h-3 theme-text-secondary-accent shrink-0" />
                          <span>{projectViews[project.id] ?? (INITIAL_PROJECT_VIEWS[project.id] || 100)} views</span>
                        </span>
                        {(project.dateCompleted || project.timeline) && (
                          <>
                            <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>
                            <span
                              className="inline-flex items-center gap-1.5 text-[11px] font-mono font-medium text-slate-700 dark:text-slate-300"
                              title={project.timeline ? `Timeline: ${project.timeline}` : `Date Completed: ${project.dateCompleted}`}
                            >
                              <Calendar className="w-3 h-3 theme-text-accent shrink-0" />
                              <span>{project.dateCompleted || project.timeline}</span>
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleCompare(project.id)}
                          aria-pressed={compareIds.includes(project.id)}
                          disabled={!compareIds.includes(project.id) && compareIds.length >= 3}
                          title={
                            compareIds.includes(project.id)
                              ? `Remove ${project.title} from comparison`
                              : compareIds.length >= 3
                                ? 'Maximum 3 projects can be compared at once'
                                : `Compare ${project.title}`
                          }
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono font-semibold rounded-lg border transition-colors cursor-pointer disabled:opacity-45 ${
                            compareIds.includes(project.id)
                              ? 'theme-accent-active'
                              : 'bg-slate-100 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-[var(--border-subtle)] hover:bg-slate-200 dark:hover:bg-slate-800'
                          }`}
                        >
                          {compareIds.includes(project.id) ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <GitCompare className="w-3 h-3 theme-text-accent" />
                          )}
                          <span>{compareIds.includes(project.id) ? 'Selected' : 'Compare'}</span>
                        </button>

                        {/* View Repository Icon Button */}
                        <a
                          href={project.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          title={`View Repository: ${project.title}`}
                          aria-label={`View Repository for ${project.title}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white bg-slate-100 dark:bg-slate-800/60 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg border border-[var(--border-subtle)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)]"
                        >
                          <Github className="w-3.5 h-3.5 theme-text-accent" />
                          <span className="text-[11px] font-semibold hidden sm:inline">View Repository</span>
                        </a>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center gap-3">
                        {project.logoUrl && !brokenLogos[project.id] && (
                          <img
                            src={project.logoUrl}
                            alt={`${project.title} logo`}
                            width={32}
                            height={32}
                            loading="lazy"
                            decoding="async"
                            onError={() =>
                              setBrokenLogos((prev) => ({ ...prev, [project.id]: true }))
                            }
                            className="w-8 h-8 rounded-lg object-cover border border-[var(--border-subtle)] shrink-0 bg-white dark:bg-slate-900"
                          />
                        )}
                        <h3 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                          {project.title}
                        </h3>
                      </div>
                      <p className="text-sm font-medium theme-text-accent">
                        {project.tagline}
                      </p>
                    </div>

                    {/* Primary Technology Visual Badges (Clickable quick filter) */}
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <span className="text-[11px] font-mono uppercase tracking-wider text-slate-600 dark:text-slate-400 font-semibold">
                        Primary Stack:
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {primaryBadges.map((tech) => {
                          const isSelected = selectedTech.toLowerCase() === tech.filterKey.toLowerCase();
                          return (
                            <button
                              key={tech.id}
                              type="button"
                              onClick={() => handleToggleTech(tech.filterKey)}
                              title={`Click to filter by ${tech.label}`}
                              aria-label={`Filter projects by ${tech.label}`}
                              className={`group/badge inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-medium rounded-lg border transition-all duration-200 cursor-pointer ${
                                isSelected ? tech.activeStyle : tech.badgeStyle
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${tech.dotColor}`}
                              />
                              {tech.icon}
                              <span>{tech.label}</span>
                              {isSelected && (
                                <X className="w-3 h-3 ml-0.5 text-slate-400 group-hover/badge:text-white" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Estimated Reading Time (Unboxed metadata with Clock icon) */}
                    <div
                      className="flex items-center gap-2 text-xs font-mono text-slate-700 dark:text-slate-300"
                      title={`Estimated reading time for ${project.title}: ${readingTime.wordCount} words at 200 WPM`}
                      aria-label={`Estimated reading time: ${readingTime.formatted}`}
                    >
                      <Clock className="w-3.5 h-3.5 theme-text-accent shrink-0" />
                      <span className="font-semibold text-slate-900 dark:text-white">{readingTime.formatted}</span>
                      <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>
                      <span className="text-slate-600 dark:text-slate-400">~{readingTime.wordCount} words</span>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {project.description}
                    </p>

                    {/* Key Highlights */}
                    <div className="space-y-2">
                      <span className="text-xs font-mono uppercase tracking-wider text-slate-600 dark:text-slate-400 font-semibold">
                        Core Capabilities
                      </span>
                      <ul className="space-y-1.5">
                        {project.features.slice(0, 3).map((feat, fIdx) => (
                          <li key={fIdx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                            <CheckCircle2 className="w-3.5 h-3.5 theme-text-accent shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Expandable Engineering Insights Drawer (Revealed on Card Hover) */}
                    <div className="space-y-1.5 pt-1">
                      {/* Interactive Reveal Header / Status Bar */}
                      <div className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] group-hover/card:border-[var(--border-accent)] transition-colors">
                        <div className="flex items-center gap-1.5 text-xs font-mono font-medium theme-text-accent">
                          <Target className="w-3.5 h-3.5 theme-text-accent shrink-0" />
                          <span>Problem Solved & Key Challenge</span>
                        </div>
                        <span className="text-[10px] font-mono transition-colors">
                          <span className="text-slate-600 dark:text-slate-400 group-hover/card:hidden">Hover to expand ▾</span>
                          <span className="hidden group-hover/card:inline theme-text-secondary-accent font-semibold">Architecture Insight ▴</span>
                        </span>
                      </div>

                      {/* Expandable Content Container with Smooth Height Transition */}
                      <div className="grid grid-rows-[0fr] group-hover/card:grid-rows-[1fr] transition-all duration-500 ease-out">
                        <div className="overflow-hidden">
                          <div className="pt-1">
                            <div className="p-3.5 rounded-xl bg-[var(--bg-card-elevated)] border border-[var(--border-accent)] space-y-3 shadow-md dark:shadow-xl dark:shadow-black/50">
                              {/* Problem Solved Block */}
                              <div className="space-y-1">
                                <div className="flex items-center gap-1.5 text-[11px] font-mono text-amber-800 dark:text-amber-300 font-semibold">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400" />
                                  <span className="uppercase tracking-wider">Problem Solved</span>
                                </div>
                                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                                  {project.caseStudy.problem}
                                </p>
                              </div>

                              {/* Key Challenge & Resolution Block */}
                              {project.caseStudy.challenges?.[0] && (
                                <div className="space-y-1 pt-2 border-t border-[var(--border-subtle)]">
                                  <div className="flex items-center gap-1.5 text-[11px] font-mono theme-text-secondary-accent font-semibold">
                                    <Lightbulb className="w-3 h-3 theme-text-secondary-accent shrink-0" />
                                    <span className="uppercase tracking-wider">Key Engineering Challenge</span>
                                  </div>
                                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                                    <span className="text-slate-900 dark:text-white font-medium">{project.caseStudy.challenges[0].challenge}</span>
                                    <span className="block mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                                      <strong className="theme-text-accent">Solution: </strong>
                                      {project.caseStudy.challenges[0].solution}
                                    </span>
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Technologies (Unboxed text with separators per Zero-Pill rule) */}
                    <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
                      <span className="text-[11px] font-mono text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                        Full Tech Stack:
                      </span>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-slate-700 dark:text-slate-300">
                        {project.technologies.map((tech, tIdx) => (
                          <React.Fragment key={tech}>
                            {tIdx > 0 && <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>}
                            <span className="hover:text-[var(--text-accent)] transition-colors">{tech}</span>
                          </React.Fragment>
                        ))}
                      </div>
                    </div>

                    {/* Technical Metrics & Stack Weight Profile */}
                    <ProjectStackMetrics metrics={project.stackMetrics} projectTitle={project.title} />

                    {/* Action Links */}
                    <div className="pt-2 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleOpenLivePreview(project)}
                        aria-label={`Launch Live Preview for ${project.title}`}
                        className="theme-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)] cursor-pointer"
                      >
                        <MonitorPlay className="w-3.5 h-3.5" />
                        <span>Live Preview</span>
                      </button>

                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          title={`Open Live App: ${project.title}`}
                          aria-label={`Open Live App for ${project.title}`}
                          className="theme-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)] shadow-xs"
                        >
                          <Globe className="w-3.5 h-3.5 theme-text-secondary-accent" />
                          <span>Live Demo</span>
                        </a>
                      )}

                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        title={`View Repository: ${project.title}`}
                        aria-label={`View Repository for ${project.title}`}
                        className="theme-btn-secondary inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)] shadow-xs"
                      >
                        <Github className="w-3.5 h-3.5 theme-text-accent" />
                        <span>View Repository</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => {
                          playProjectCardClickSound();
                          handleOpenArchitecture(project.id);
                        }}
                        className="theme-btn-cyan inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)] cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5 theme-text-secondary-accent" />
                        <span>Tech Architecture</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleInspectProject(project)}
                        className="theme-btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)] cursor-pointer shadow-2xs"
                      >
                        <span>Full Case Study</span>
                        <ArrowUpRight className="w-3.5 h-3.5 theme-text-accent" />
                      </button>

                      <a
                        href={`/work/${project.id}`}
                        className="theme-btn-ghost inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)] shadow-2xs"
                        aria-label={`Open dedicated case study page for ${project.title}`}
                        title={`Dedicated page: /work/${project.id}`}
                      >
                        <span>Page</span>
                      </a>

                      <button
                        type="button"
                        data-testid={`project-ask-ai-${project.id}`}
                        onClick={() => {
                          playProjectCardClickSound();
                          window.dispatchEvent(
                            new CustomEvent('nexus:ask-ai-project', {
                              detail: {
                                projectId: project.id,
                                title: project.title,
                                prompt: `Walk me through ${project.title} (${project.category}): what problem does it solve, how is it architected, and which technologies power it?`,
                              },
                            })
                          );
                        }}
                        className="theme-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)] cursor-pointer shadow-2xs"
                        title={`Ask Gemini AI about ${project.title}`}
                        aria-label={`Ask AI about ${project.title}`}
                      >
                        <Sparkles className="w-3.5 h-3.5 theme-text-accent" />
                        <span>Ask AI</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          playProjectCardClickSound();
                          onOpenReadmeGenerator?.(project.id);
                        }}
                        className="theme-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)] cursor-pointer shadow-2xs"
                        title={`Generate README.md for ${project.title}`}
                      >
                        <FileText className="w-3.5 h-3.5 theme-text-accent" />
                        <span>README.md</span>
                      </button>

                      <button
                        type="button"
                        data-testid={`project-copy-link-${project.id}`}
                        onClick={() => handleCopyProjectLink(project.id)}
                        aria-label={
                          copiedProjectId === project.id
                            ? `Link copied for ${project.title}`
                            : `Copy direct link to ${project.title}`
                        }
                        title={`Copy shareable link to ${project.title}`}
                        className="theme-btn-ghost inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)] cursor-pointer shadow-2xs"
                      >
                        {copiedProjectId === project.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                            <span className="text-emerald-700 dark:text-emerald-400">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" aria-hidden="true" />
                            <span>Copy Link</span>
                          </>
                        )}
                      </button>
                    </div>

                  </div>
                </div>
              </div>
            </ScrollLinkedProjectCard>
          );
        })}
        </div>
      </div>

      <Suspense fallback={null}>
        {/* Lightbox / Case Study Modal */}
        {activeModalProject && (
          <ProjectModal
            project={activeModalProject}
            allProjects={projects}
            onSelectProject={(proj) => handleInspectProject(proj)}
            onClose={handleCloseModal}
            onOpenArchitectureExplorer={(projId) => {
              handleCloseModal();
              handleOpenArchitecture(projId);
            }}
            onOpenLivePreview={(proj) => {
              handleCloseModal();
              handleOpenLivePreview(proj);
            }}
          />
        )}

        {/* Simulated Responsive Live Preview Overlay */}
        {livePreviewProject && (
          <LivePreviewModal
            project={livePreviewProject}
            onClose={() => setLivePreviewProject(null)}
            onOpenCaseStudy={(proj) => {
              setLivePreviewProject(null);
              handleInspectProject(proj);
            }}
          />
        )}

        {/* Architecture Explorer Modal */}
        {isArchitectureModalOpen && (
          <ArchitectureExplorerModal
            isOpen={isArchitectureModalOpen}
            onClose={() => {
              setIsArchitectureModalOpen(false);
              setSelectedArchitectureProjectId(null);
            }}
            initialProjectId={selectedArchitectureProjectId}
          />
        )}

        {/* Side-by-Side Project Comparison Modal */}
        {isCompareModalOpen && selectedCompareProjects.length >= 2 && (
          <ProjectComparisonModal
            isOpen={isCompareModalOpen}
            projects={selectedCompareProjects}
            onClose={() => setIsCompareModalOpen(false)}
            onInspectProject={(proj) => handleInspectProject(proj)}
            onOpenArchitecture={(projId) => handleOpenArchitecture(projId)}
          />
        )}
      </Suspense>

      {/* Saved Shortlist Slide-Over Drawer */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isShortlistOpen && (
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="shortlist-drawer-title"
                data-testid="saved-shortlist-drawer"
                className="fixed inset-0 z-[75] flex justify-end bg-slate-950/60 backdrop-blur-xs"
                onClick={() => setIsShortlistOpen(false)}
              >
                <motion.aside
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-full max-w-md h-full bg-[var(--bg-card-elevated)] border-l border-[var(--border-subtle)] shadow-2xl flex flex-col"
                >
                  <div className="p-5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/35 flex items-center justify-center">
                        <BookmarkCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 id="shortlist-drawer-title" className="text-sm font-bold text-slate-900 dark:text-white">
                          Saved Shortlist ({savedProjects.length})
                        </h3>
                        <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          Stored locally in your browser
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsShortlistOpen(false)}
                      aria-label="Close saved shortlist drawer"
                      className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-5 space-y-3">
                    {savedProjects.length === 0 ? (
                      <div className="p-6 rounded-2xl border border-dashed border-[var(--border-subtle)] text-center space-y-2">
                        <Bookmark className="w-6 h-6 text-slate-400 mx-auto" aria-hidden="true" />
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          No saved projects yet
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          Click <strong>Save</strong> in any project card's floating toolbar to build a shortlist you can copy, compare, or attach to an inquiry.
                        </p>
                      </div>
                    ) : (
                      savedProjects.map((proj) => (
                        <div
                          key={proj.id}
                          className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-[var(--border-subtle)] space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setIsShortlistOpen(false);
                                document
                                  .getElementById(`project-card-${proj.id}`)
                                  ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                              }}
                              className="text-left group cursor-pointer"
                            >
                              <div className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-[var(--text-accent)] transition-colors">
                                {proj.title}
                              </div>
                              <div className="text-[11px] font-mono theme-text-secondary-accent">
                                {proj.category}
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => removeSavedProjectId(proj.id)}
                              aria-label={`Remove ${proj.title} from shortlist`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                            {proj.tagline}
                          </p>
                          <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                            <span className="text-slate-500 dark:text-slate-400 truncate">
                              {proj.technologies.slice(0, 3).join(' · ')}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setIsShortlistOpen(false);
                                handleInspectProject(proj);
                              }}
                              className="theme-text-accent hover:underline font-semibold shrink-0 cursor-pointer"
                            >
                              Case Study
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {savedProjects.length > 0 && (
                    <div className="p-5 border-t border-[var(--border-subtle)] space-y-2.5 bg-slate-50/70 dark:bg-slate-950/40">
                      <button
                        type="button"
                        data-testid="shortlist-attach-inquiry"
                        onClick={handleAttachShortlistToInquiry}
                        className="theme-btn-primary w-full gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Attach to Contact Inquiry</span>
                      </button>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          data-testid="shortlist-copy-share-link"
                          onClick={handleCopyShortlistLink}
                          className="theme-btn-cyan gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg cursor-pointer"
                        >
                          {shortlistLinkCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>Link Copied!</span>
                            </>
                          ) : (
                            <>
                              <Link2 className="w-3.5 h-3.5" />
                              <span>Copy Share Link</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          data-testid="shortlist-copy-markdown"
                          onClick={handleCopyShortlist}
                          className="theme-btn-secondary gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg cursor-pointer"
                        >
                          {shortlistCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>Copied!</span>
                            </>
                          ) : (
                            <>
                              <ClipboardCopy className="w-3.5 h-3.5" />
                              <span>Copy List</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <div className="flex items-center gap-3">
                          {savedProjects.length >= 2 && (
                            <button
                              type="button"
                              onClick={() => {
                                setCompareIds(savedProjects.slice(0, 3).map((p) => p.id));
                                setIsShortlistOpen(false);
                                setIsCompareModalOpen(true);
                              }}
                              className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-cyan-700 dark:text-cyan-400 hover:underline cursor-pointer"
                            >
                              <GitCompare className="w-3.5 h-3.5" />
                              <span>Compare</span>
                            </button>
                          )}
                          {onOpenReadmeGenerator && (
                            <button
                              type="button"
                              data-testid="shortlist-open-readme"
                              onClick={() => {
                                setIsShortlistOpen(false);
                                onOpenReadmeGenerator('__shortlist__');
                              }}
                              className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>README Pack</span>
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => clearSavedProjects()}
                          className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Clear shortlist</span>
                        </button>
                      </div>
                    </div>
                  )}
                </motion.aside>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
};
