import React, { useState, Suspense } from 'react';
import { useCmsPortfolio } from '../context/CmsContext';
import {
  Search,
  Layers,
  Code,
  Database,
  Wrench,
  Shield,
  Sparkles,
  LayoutGrid,
  Orbit,
  ArrowUpRight,
} from 'lucide-react';
import { searchSkills } from '../utils/validation';
import { findProjectsUsingTechnology } from '../utils/techProjectLinks';
import { lazyWithRetry } from '../utils/lazyWithRetry';
import { TiltGlowCard } from './ui/TiltGlowCard';

const TechnologyConstellation = lazyWithRetry(
  () =>
    import('./TechnologyConstellation').then((m) => ({
      default: m.TechnologyConstellation,
    })),
  'TechnologyConstellation'
);

export const Skills: React.FC = () => {
  const { portfolio } = useCmsPortfolio();
  const skillCategories = portfolio.skillCategories;
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'list' | 'constellation'>('list');

  const categories = ['All', ...skillCategories.map((c) => c.title)];

  const filteredCategories = skillCategories.filter((cat) => {
    if (selectedCategory !== 'All' && cat.title !== selectedCategory) {
      return false;
    }
    return true;
  });

  const searched = searchSkills(filteredCategories, searchQuery);

  const getCategoryIcon = (title: string) => {
    switch (title) {
      case 'Frontend Development':
        return Code;
      case 'Backend Development':
        return Layers;
      case 'Databases':
        return Database;
      case 'Programming & Foundations':
        return Sparkles;
      case 'Developer Tools':
        return Wrench;
      default:
        return Shield;
    }
  };

  return (
    <section id="skills" className="py-24 border-t border-slate-200 dark:border-slate-800/60 relative">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-xl space-y-3">
            <span className="text-xs font-mono uppercase tracking-widest theme-text-accent font-semibold">
              Technical Capabilities
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
              Skills &amp; Engineering Toolkit
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-300">
              Practical technologies, developer workflows, and foundational knowledge applied across modern web applications.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* List vs 3D Constellation Toggle */}
            <div
              data-testid="skills-view-toggle"
              className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-900/90 border border-slate-300 dark:border-slate-700/80"
              role="group"
              aria-label="Skills visualization mode"
            >
              <button
                type="button"
                aria-pressed={viewMode === 'list'}
                onClick={() => setViewMode('list')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  viewMode === 'list'
                    ? 'theme-accent-active shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>List View</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'constellation'}
                onClick={() => setViewMode('constellation')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  viewMode === 'constellation'
                    ? 'theme-accent-active shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Orbit className="w-3.5 h-3.5" />
                <span>3D Constellation</span>
              </button>
            </div>

            {viewMode === 'list' && (
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-600 dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search technologies..."
                  aria-label="Search technical skills"
                  className="w-full pl-9 pr-4 py-2 text-xs bg-white dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700/80 rounded-lg text-slate-900 dark:text-slate-100 placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring-color)] transition-all shadow-xs"
                />
              </div>
            )}
          </div>
        </div>

        {viewMode === 'constellation' ? (
          <Suspense
            fallback={
              <div className="h-[420px] rounded-2xl theme-card-surface flex items-center justify-center text-xs font-mono text-slate-600 dark:text-slate-400">
                Initializing 3D Technology Constellation...
              </div>
            }
          >
            <TechnologyConstellation
              skillCategories={skillCategories}
              projects={portfolio.projects}
            />
          </Suspense>
        ) : (
          <>
            {/* Interactive Category Segmented Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-4 mb-8 scrollbar-none">
              {categories.map((category) => {
                const isActive = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setSelectedCategory(category)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                      isActive
                        ? 'theme-accent-active shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            {/* Categories Grid */}
            <div className="space-y-8">
              {searched.length === 0 ? (
                <div className="p-8 text-center rounded-xl bg-white dark:bg-slate-900/30 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 text-sm">
                  No matching technologies found for "{searchQuery}". Try a different keyword or reset filters.
                </div>
              ) : (
                searched.map((category) => {
                  const Icon = getCategoryIcon(category.title);
                  return (
                    <div key={category.title} className="space-y-4">
                      <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                        <Icon className="w-4 h-4 theme-text-accent" />
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-200">
                          {category.title}
                        </h3>
                        <span className="text-xs text-slate-600 dark:text-slate-400 font-mono">
                          ({category.skills.length})
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {category.skills.map((skill) => {
                          const linked = findProjectsUsingTechnology(skill.name, portfolio.projects);
                          const glowColor =
                            skill.level === 'Currently learning'
                              ? 'amber'
                              : skill.level === 'Demonstrated in verified work'
                              ? 'emerald'
                              : 'accent';
                          return (
                            <TiltGlowCard
                              key={skill.name}
                              maxTilt={3.5}
                              glowColor={glowColor}
                              className="p-4 rounded-xl theme-card-surface group flex flex-col justify-between gap-2.5"
                            >
                              <div>
                                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                                  <h4 className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-[var(--text-accent)] transition-colors">
                                    {skill.name}
                                  </h4>
                                  {skill.level && (
                                    <span
                                      data-testid={`skill-level-${skill.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                                      className={`inline-flex items-center gap-1.5 text-[10px] font-mono ${
                                        skill.level === 'Currently learning'
                                          ? 'text-amber-700 dark:text-amber-400'
                                          : skill.level === 'Demonstrated in verified work'
                                          ? 'text-emerald-700 dark:text-emerald-400'
                                          : 'text-slate-600 dark:text-slate-400'
                                      }`}
                                    >
                                      {(skill.level === 'Demonstrated in verified work' ||
                                        skill.level === 'Currently learning') && (
                                        <span
                                          aria-hidden="true"
                                          className={`w-1.5 h-1.5 rounded-full ${
                                            skill.level === 'Currently learning'
                                              ? 'bg-amber-500 dark:bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.8)]'
                                              : 'bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.85)]'
                                          }`}
                                        />
                                      )}
                                      <span>{skill.level}</span>
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-700 dark:text-slate-300 mt-1.5 leading-relaxed">
                                  {skill.description}
                                </p>
                              </div>
                              {linked.count > 0 && (
                                <button
                                  type="button"
                                  data-testid={`skill-projects-link-${skill.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                                  onClick={() => {
                                    window.dispatchEvent(
                                      new CustomEvent('nexus:filter-projects-tech', {
                                        detail: { query: linked.queryToken },
                                      })
                                    );
                                    document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
                                  }}
                                  className="self-start inline-flex items-center gap-1 text-[11px] font-mono theme-text-secondary-accent hover:underline cursor-pointer pt-1"
                                >
                                  <span>
                                    Used in {linked.count} {linked.count === 1 ? 'project' : 'projects'}
                                  </span>
                                  <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                                </button>
                              )}
                            </TiltGlowCard>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
};
