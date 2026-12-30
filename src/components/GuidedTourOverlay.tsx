import React, { useState, useEffect, useMemo } from 'react';
import {
  Compass,
  ChevronLeft,
  ChevronRight,
  X,
  Briefcase,
  Layers,
  Code2,
  MapPin,
} from 'lucide-react';
import { useCmsPortfolio } from '../context/CmsContext';
import type { SectionVisibilityConfig } from '../types/cms';

export type TourId = 'recruiter' | 'architecture' | 'projects' | 'journey';

interface TourStep {
  id: string;
  sectionId: string;
  visibilityKey?: keyof SectionVisibilityConfig;
  title: string;
  summary: string;
  highlight: string;
}

interface TourDefinition {
  id: TourId;
  label: string;
  icon: React.ElementType;
  steps: TourStep[];
}

const TOURS: TourDefinition[] = [
  {
    id: 'recruiter',
    label: 'Recruiter Tour',
    icon: Briefcase,
    steps: [
      {
        id: 'rec-hero',
        sectionId: 'home',
        title: 'Executive Introduction',
        summary: 'Role overview, core engineering focus, and instant entry points to resume and dossier.',
        highlight: 'Full Stack Developer & AI Enthusiast · AKTU B.Tech CSE',
      },
      {
        id: 'rec-exp',
        sectionId: 'experience',
        visibilityKey: 'experience',
        title: 'Verified Internships & Leadership',
        summary: 'Hands-on software delivery across Codec Technologies India, CodSoft, and InternNova, plus Google Student Ambassador 2026 and MyGov India leadership.',
        highlight: 'Verified internship deliverables & technology stacks',
      },
      {
        id: 'rec-proj',
        sectionId: 'projects',
        visibilityKey: 'projects',
        title: 'Production Portfolio Builds',
        summary: 'Browse all 8 featured projects including SkillSync AI 4.0, NEXORA V3, AETHERGRID, TRACENEST, QUANTUM CORE X, QuizVerse Nexus, INKWAVE Nexus, and Developer Portfolio.',
        highlight: 'Bookmark shortlists, share direct links, and compare side by side',
      },
      {
        id: 'rec-cert',
        sectionId: 'certificates',
        visibilityKey: 'certifications',
        title: 'Verified Technical Credentials',
        summary: 'IBM SkillsBuild AI, Google Skills badges, and competitive engineering milestones.',
        highlight: 'Direct external verification URLs available',
      },
      {
        id: 'rec-contact',
        sectionId: 'contact',
        visibilityKey: 'contact',
        title: 'Direct Hiring & Collaboration Pipeline',
        summary: 'Send internship inquiries, project feedback, or direct messages saved securely.',
        highlight: 'Instant message dispatch + verified email coordinates',
      },
    ],
  },
  {
    id: 'architecture',
    label: 'Architecture Tour',
    icon: Layers,
    steps: [
      {
        id: 'arch-skills',
        sectionId: 'skills',
        visibilityKey: 'skills',
        title: 'Interactive Tech Constellation',
        summary: 'Explore how frontend, backend, database, and AI technologies map to live engineering builds.',
        highlight: 'Multi-domain skill taxonomy & interactive graph',
      },
      {
        id: 'arch-proj',
        sectionId: 'projects',
        visibilityKey: 'projects',
        title: '4-Tier System Blueprints',
        summary: 'Open Architecture Explorer on any featured project to trace Client -> API -> Logic -> Storage.',
        highlight: 'Switch projects or launch Architecture Explorer from cards',
      },
      {
        id: 'arch-github',
        sectionId: 'github',
        visibilityKey: 'github',
        title: 'Live GitHub Repository Telemetry',
        summary: 'Real-time synchronized repository metrics, language distribution, and commit freshness.',
        highlight: 'Server-cached GitHub API sync with fallback resilience',
      },
    ],
  },
  {
    id: 'projects',
    label: 'Projects Tour',
    icon: Code2,
    steps: [
      {
        id: 'proj-showcase',
        sectionId: 'projects',
        visibilityKey: 'projects',
        title: 'Featured Software Showcase',
        summary: 'Filter by category or Saved shortlist, search semantically, launch Galaxy View, or compare up to 3 builds via shareable links.',
        highlight: 'Direct ?project= & ?arch= links · Shortlist Pack READMEs · Live Previews',
      },
      {
        id: 'proj-activity',
        sectionId: 'activity',
        visibilityKey: 'activity',
        title: 'Unified Engineering Feed',
        summary: 'Chronological stream of project releases, LinkedIn posts, and synced GitHub milestones.',
        highlight: 'Continuous shipping & public learning log',
      },
    ],
  },
  {
    id: 'journey',
    label: 'Journey Tour',
    icon: MapPin,
    steps: [
      {
        id: 'jrn-about',
        sectionId: 'about',
        visibilityKey: 'about',
        title: 'Engineering Background & Focus',
        summary: 'Problem-solving philosophy balancing practical user experience with clean modular backend code.',
        highlight: 'Core principles & builder mindset',
      },
      {
        id: 'jrn-timeline',
        sectionId: 'journey',
        visibilityKey: 'journey',
        title: 'Developer Evolution Timeline',
        summary: 'Progression from foundational CS coursework to AI-augmented full-stack products.',
        highlight: 'Milestones across academic & practical sprints',
      },
      {
        id: 'jrn-edu',
        sectionId: 'education',
        visibilityKey: 'education',
        title: 'Academic Foundation',
        summary: 'B.Tech in Computer Science Engineering at IMS Engineering College (AKTU), 2025–2029.',
        highlight: 'Coursework, labs, and campus technical leadership',
      },
    ],
  },
];

interface GuidedTourOverlayProps {
  activeTourId: TourId | null;
  onChangeTour: (tourId: TourId) => void;
  onClose: () => void;
  onOpenRecruiterView?: () => void;
  onOpenArchitectureExplorer?: () => void;
}

export const GuidedTourOverlay: React.FC<GuidedTourOverlayProps> = ({
  activeTourId,
  onChangeTour,
  onClose,
  onOpenRecruiterView,
  onOpenArchitectureExplorer,
}) => {
  const { portfolio } = useCmsPortfolio();
  const visibleSections = portfolio.profile.visibleSections;
  const [stepIndex, setStepIndex] = useState(0);

  const activeTour = useMemo(
    () => TOURS.find((t) => t.id === activeTourId) || TOURS[0],
    [activeTourId]
  );

  const availableSteps = useMemo(() => {
    const filtered = activeTour.steps.filter((step) => {
      if (step.visibilityKey && !visibleSections[step.visibilityKey]) {
        return false;
      }
      if (typeof document !== 'undefined') {
        return Boolean(document.getElementById(step.sectionId));
      }
      return true;
    });
    return filtered.length > 0 ? filtered : activeTour.steps;
  }, [activeTour, visibleSections]);

  useEffect(() => {
    setStepIndex(0);
  }, [activeTourId]);

  const safeStepIdx = Math.min(stepIndex, Math.max(0, availableSteps.length - 1));
  const currentStep = availableSteps[safeStepIdx];

  useEffect(() => {
    if (!activeTourId || !currentStep) return;
    const el = document.getElementById(currentStep.sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [activeTourId, currentStep]);

  useEffect(() => {
    if (!activeTourId) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeTourId, onClose]);

  if (!activeTourId || !currentStep) return null;

  const isFirst = safeStepIdx === 0;
  const isLast = safeStepIdx >= availableSteps.length - 1;

  return (
    <aside
      role="region"
      aria-label="Guided Portfolio Tour"
      className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-50 w-[calc(100vw-2rem)] sm:w-[400px] rounded-2xl bg-white/95 dark:bg-[#090d1c]/95 backdrop-blur-xl border border-indigo-300/70 dark:border-indigo-500/40 shadow-2xl p-4 space-y-3.5 text-xs animate-in fade-in slide-in-from-bottom-4 duration-200"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-indigo-700 dark:text-cyan-300 font-mono font-semibold">
          <Compass className="w-4 h-4 shrink-0" />
          <span>Guided Tour · Step {safeStepIdx + 1}/{availableSteps.length}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Exit Guided Tour"
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <span>Exit Tour</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Tour Track Switcher */}
      <div className="grid grid-cols-4 gap-1 bg-slate-100 dark:bg-slate-900/90 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
        {TOURS.map((tour) => {
          const selected = tour.id === activeTour.id;
          return (
            <button
              key={tour.id}
              type="button"
              onClick={() => onChangeTour(tour.id)}
              className={`px-1.5 py-1.5 rounded-lg text-[10px] font-mono font-semibold transition-colors cursor-pointer truncate ${
                selected
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
              title={tour.label}
            >
              {tour.label.replace(' Tour', '')}
            </button>
          );
        })}
      </div>

      {/* Active Step Narrative */}
      <div className="space-y-1.5">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          {currentStep.title}
        </h3>
        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          {currentStep.summary}
        </p>
        <p className="text-[11px] font-mono text-indigo-700 dark:text-indigo-300">
          {currentStep.highlight}
        </p>
      </div>

      {/* Progress Track */}
      <div className="flex items-center gap-1.5" aria-hidden="true">
        {availableSteps.map((s, idx) => (
          <div
            key={s.id}
            className={`h-1 flex-1 rounded-full transition-colors ${
              idx <= safeStepIdx
                ? 'bg-indigo-600 dark:bg-cyan-400'
                : 'bg-slate-200 dark:bg-slate-800'
            }`}
          />
        ))}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            className="theme-btn-secondary px-3 py-1.5 text-xs font-semibold rounded-lg gap-1 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Prev Step</span>
          </button>

          {!isLast ? (
            <button
              type="button"
              onClick={() => setStepIndex((i) => Math.min(availableSteps.length - 1, i + 1))}
              className="theme-btn-primary px-3 py-1.5 text-xs font-semibold rounded-lg gap-1 cursor-pointer"
            >
              <span>Next Step</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="theme-btn-primary px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer"
            >
              Finish Tour
            </button>
          )}
        </div>

        {activeTour.id === 'recruiter' && onOpenRecruiterView && (
          <button
            type="button"
            onClick={onOpenRecruiterView}
            className="text-[11px] font-mono text-indigo-700 dark:text-cyan-300 hover:underline cursor-pointer"
          >
            Quick View →
          </button>
        )}
        {activeTour.id === 'architecture' && onOpenArchitectureExplorer && (
          <button
            type="button"
            onClick={onOpenArchitectureExplorer}
            className="text-[11px] font-mono text-indigo-700 dark:text-cyan-300 hover:underline cursor-pointer"
          >
            Explorer →
          </button>
        )}
      </div>
    </aside>
  );
};
