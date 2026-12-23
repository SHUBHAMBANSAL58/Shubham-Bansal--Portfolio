import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ExternalLink,
  GitCompare,
  Github,
  Layers,
  MonitorPlay,
  Orbit,
  Bookmark,
  BookmarkCheck,
} from 'lucide-react';
import type { CmsProject } from '../types/cms';
import { buildProjectGalaxyGraph } from '../utils/projectGalaxy';
import { useSavedProjects } from '../utils/savedProjects';

interface ProjectGalaxyViewProps {
  projects: CmsProject[];
  compareIds: string[];
  onToggleCompare: (projectId: string) => void;
  onInspectProject: (project: CmsProject) => void;
  onOpenLivePreview: (project: CmsProject) => void;
  onOpenArchitecture: (projectId: string) => void;
}

export const ProjectGalaxyView: React.FC<ProjectGalaxyViewProps> = ({
  projects,
  compareIds,
  onToggleCompare,
  onInspectProject,
  onOpenLivePreview,
  onOpenArchitecture,
}) => {
  const graph = useMemo(() => buildProjectGalaxyGraph(projects), [projects]);
  const { savedIds, toggleSaved } = useSavedProjects();
  const [selectedId, setSelectedId] = useState<string>(() => projects[0]?.id || '');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [activeTech, setActiveTech] = useState<string | null>(null);

  const topTechnologies = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of projects) {
      for (const tech of p.technologies || []) {
        const clean = tech.trim();
        if (!clean) continue;
        counts.set(clean, (counts.get(clean) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 7)
      .map(([name]) => name);
  }, [projects]);

  const techMatchedIds = useMemo(() => {
    if (!activeTech) return null;
    const lower = activeTech.toLowerCase();
    return new Set(
      projects
        .filter((p) => (p.technologies || []).some((t) => t.toLowerCase() === lower))
        .map((p) => p.id)
    );
  }, [projects, activeTech]);

  const activeId = useMemo(() => {
    if (hoveredId && projects.some((p) => p.id === hoveredId)) return hoveredId;
    if (selectedId && projects.some((p) => p.id === selectedId)) return selectedId;
    return projects[0]?.id || '';
  }, [hoveredId, selectedId, projects]);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === activeId) || projects[0] || null,
    [projects, activeId]
  );

  const nodeById = useMemo(
    () => new Map(graph.nodes.map((node) => [node.id, node])),
    [graph.nodes]
  );

  const connectedEdges = useMemo(
    () =>
      selectedProject
        ? graph.edges.filter(
            (e) => e.sourceId === selectedProject.id || e.targetId === selectedProject.id
          )
        : [],
    [graph.edges, selectedProject]
  );

  if (projects.length === 0) {
    return null;
  }

  return (
    <div
      data-testid="project-galaxy-view"
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
    >
      {/* Orbital SVG Constellation Map */}
      <div className="lg:col-span-8 theme-card-surface rounded-2xl overflow-hidden flex flex-col">
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-semibold">
            <Orbit className="w-4 h-4 theme-text-secondary-accent" aria-hidden="true" />
            <span>Interactive Project Galaxy</span>
          </div>
          <span className="text-[11px] text-slate-600 dark:text-slate-400">
            {graph.nodes.length} projects · {graph.edges.length} shared-stack links · {graph.uniqueTechCount} technologies
          </span>
        </div>

        <div className="relative flex-1 bg-slate-950/[0.025] dark:bg-slate-950/55 p-3 sm:p-5 flex items-center justify-center min-h-[340px] sm:min-h-[440px]">
          <svg
            viewBox="0 0 720 500"
            className="w-full h-auto max-h-[440px] select-none"
            role="img"
            aria-label="Orbital map of software projects linked by shared technologies"
          >
            {/* Subtle orbital tracks */}
            {graph.orbits.map((r, idx) => (
              <ellipse
                key={r}
                cx={graph.centerX}
                cy={graph.centerY}
                rx={r * 1.18}
                ry={r * 0.9}
                fill="none"
                stroke="var(--grid-line-color)"
                strokeWidth={idx === 0 ? 1.2 : 1}
                strokeDasharray={idx === 0 ? '4 6' : '2 8'}
                opacity={0.7}
              />
            ))}

            {/* Central Portfolio Hub */}
            <g>
              <circle
                cx={graph.centerX}
                cy={graph.centerY}
                r={36}
                fill="var(--accent-soft-bg)"
                stroke="var(--border-accent)"
                strokeWidth={1.5}
              />
              <text
                x={graph.centerX}
                y={graph.centerY - 3}
                textAnchor="middle"
                fill="var(--text-primary)"
                fontSize="11"
                fontFamily="monospace"
                fontWeight="700"
              >
                SB
              </text>
              <text
                x={graph.centerX}
                y={graph.centerY + 11}
                textAnchor="middle"
                fill="var(--text-muted)"
                fontSize="9"
                fontFamily="monospace"
              >
                CORE
              </text>
            </g>

            {/* Radial tether lines */}
            {graph.nodes.map((node) => {
              const isActive = node.id === activeId;
              return (
                <line
                  key={`tether-${node.id}`}
                  x1={graph.centerX}
                  y1={graph.centerY}
                  x2={node.x}
                  y2={node.y}
                  stroke={isActive ? 'var(--text-cyan-accent)' : 'var(--grid-line-color)'}
                  strokeWidth={isActive ? 1.6 : 0.9}
                  strokeOpacity={isActive ? 0.85 : 0.35}
                />
              );
            })}

            {/* Shared-technology edges between projects */}
            {graph.edges.map((edge) => {
              const src = nodeById.get(edge.sourceId);
              const tgt = nodeById.get(edge.targetId);
              if (!src || !tgt) return null;
              const matchesTech = activeTech
                ? edge.sharedTechs.some((t) => t.toLowerCase() === activeTech.toLowerCase())
                : false;
              const isHot =
                matchesTech ||
                edge.sourceId === activeId ||
                edge.targetId === activeId;
              const pathId = `galaxy-edge-${edge.id}`;
              return (
                <g key={edge.id}>
                  <path
                    id={pathId}
                    d={`M ${src.x} ${src.y} L ${tgt.x} ${tgt.y}`}
                    fill="none"
                    stroke={isHot ? 'var(--text-accent)' : 'var(--border-medium)'}
                    strokeWidth={isHot ? Math.min(3.2, 1.4 + edge.weight * 0.5) : 1}
                    strokeOpacity={isHot ? 0.92 : 0.24}
                    strokeDasharray={isHot ? undefined : '5 5'}
                  />
                  {isHot && (
                    <circle
                      cx={(src.x + tgt.x) / 2}
                      cy={(src.y + tgt.y) / 2}
                      r="3"
                      fill="var(--text-cyan-accent)"
                      opacity="0.88"
                    />
                  )}
                </g>
              );
            })}

            {/* Interactive Project Nodes */}
            {graph.nodes.map((node) => {
              const isSelected = node.id === activeId;
              const isTechMatched = techMatchedIds ? techMatchedIds.has(node.id) : false;
              const isDimmed = techMatchedIds ? !techMatchedIds.has(node.id) : false;
              const isNeighbor = connectedEdges.some(
                (e) => e.sourceId === node.id || e.targetId === node.id
              );
              const shortLabel =
                node.title.length > 20 ? `${node.title.slice(0, 19)}…` : node.title;
              return (
                <g
                  key={node.id}
                  role="button"
                  tabIndex={0}
                  data-testid={`galaxy-node-${node.id}`}
                  aria-label={`Inspect ${node.title}`}
                  onClick={() => setSelectedId(node.id)}
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(node.id);
                    }
                  }}
                  style={{ opacity: isDimmed ? 0.35 : 1, transition: 'opacity 180ms ease' }}
                  className="cursor-pointer focus:outline-none"
                >
                  {(isSelected || isTechMatched) && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={node.nodeRadius + 7}
                      fill="none"
                      stroke="var(--text-cyan-accent)"
                      strokeWidth={isSelected ? 2 : 1.5}
                      strokeOpacity={isSelected ? 0.85 : 0.6}
                    />
                  )}
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={node.nodeRadius}
                    fill={isSelected ? 'var(--accent-solid-bg)' : 'var(--bg-card-elevated)'}
                    stroke={
                      isSelected
                        ? 'var(--text-cyan-accent)'
                        : isNeighbor
                          ? 'var(--border-accent)'
                          : 'var(--border-strong)'
                    }
                    strokeWidth={isSelected ? 2.5 : 1.5}
                  />
                  <text
                    x={node.x}
                    y={node.y + 4}
                    textAnchor="middle"
                    fill={isSelected ? 'var(--accent-solid-text)' : 'var(--text-primary)'}
                    fontSize="11"
                    fontFamily="monospace"
                    fontWeight="700"
                  >
                    {node.title.slice(0, 2).toUpperCase()}
                  </text>
                  <text
                    x={node.x}
                    y={node.y + node.nodeRadius + 16}
                    textAnchor="middle"
                    fill="var(--text-primary)"
                    fontSize="11.5"
                    fontWeight={isSelected ? '700' : '600'}
                    stroke="var(--bg-canvas)"
                    strokeWidth="4"
                    strokeLinejoin="round"
                    style={{ paintOrder: 'stroke' }}
                  >
                    {shortLabel}
                  </text>
                  <text
                    x={node.x}
                    y={node.y + node.nodeRadius + 29}
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize="9.5"
                    fontFamily="monospace"
                  >
                    {node.category}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Accessible quick switcher strip + technology highlight controls */}
        <div className="px-4 py-3 border-t border-[var(--border-subtle)] space-y-2.5">
          {topTechnologies.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] mr-1">
                Highlight stack:
              </span>
              {topTechnologies.map((tech) => {
                const isTechActive = activeTech === tech;
                return (
                  <button
                    key={tech}
                    type="button"
                    aria-pressed={isTechActive}
                    onClick={() => setActiveTech((prev) => (prev === tech ? null : tech))}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-mono border cursor-pointer transition-colors ${
                      isTechActive
                        ? 'theme-accent-active font-semibold'
                        : 'bg-[var(--bg-surface)] text-[var(--text-body)] border-[var(--border-subtle)] hover:border-[var(--border-accent)]'
                    }`}
                  >
                    {tech}
                  </button>
                );
              })}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1.5">
            {projects.map((project) => {
              const active = project.id === activeId;
              const isSaved = savedIds.includes(project.id);
              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => setSelectedId(project.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono border cursor-pointer transition-colors ${
                    active
                      ? 'theme-accent-active font-semibold'
                      : 'bg-[var(--bg-card-elevated)] text-[var(--text-body)] border-[var(--border-subtle)] hover:border-[var(--border-accent)]'
                  }`}
                >
                  {isSaved && (
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.75)] shrink-0"
                    />
                  )}
                  <span>{project.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Synchronized Inspector Panel */}
      <div className="lg:col-span-4 theme-card-surface rounded-2xl p-5 flex flex-col justify-between gap-5">
        {selectedProject && (
          <>
            <div className="space-y-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="theme-text-secondary-accent font-semibold uppercase tracking-wider">
                    {selectedProject.category}
                  </span>
                  {selectedProject.dateCompleted && (
                    <span className="text-slate-500 dark:text-slate-400">
                      {selectedProject.dateCompleted}
                    </span>
                  )}
                </div>
                <h3
                  data-testid="galaxy-selected-title"
                  className="text-xl font-bold text-slate-900 dark:text-white tracking-tight"
                >
                  {selectedProject.title}
                </h3>
                <p className="text-xs font-medium theme-text-accent">
                  {selectedProject.tagline}
                </p>
              </div>

              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {selectedProject.description}
              </p>

              <div className="pt-3 border-t border-[var(--border-subtle)] space-y-1.5">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-600 dark:text-slate-400 font-semibold">
                  Verified Tech Stack
                </div>
                <p className="text-xs font-mono text-slate-700 dark:text-slate-300 leading-relaxed">
                  {selectedProject.technologies.join(' · ')}
                </p>
              </div>

              <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-600 dark:text-slate-400 font-semibold">
                  Shared-Stack Neighbors ({connectedEdges.length})
                </div>
                {connectedEdges.length === 0 ? (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Standalone architecture — no overlapping stack dependencies with currently visible projects.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {connectedEdges.map((edge) => {
                      const otherId =
                        edge.sourceId === selectedProject.id
                          ? edge.targetId
                          : edge.sourceId;
                      const other = projects.find((p) => p.id === otherId);
                      if (!other) return null;
                      return (
                        <button
                          key={edge.id}
                          type="button"
                          onClick={() => setSelectedId(other.id)}
                          className="w-full text-left px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-slate-50/70 dark:bg-slate-900/60 hover:border-[var(--border-accent)] transition-colors cursor-pointer"
                        >
                          <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center justify-between gap-2">
                            <span>{other.title}</span>
                            <span className="text-[10px] font-mono theme-text-secondary-accent">
                              {edge.weight} shared
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-slate-600 dark:text-slate-400 mt-0.5 truncate">
                            {edge.sharedTechs.join(', ')}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onOpenLivePreview(selectedProject)}
                className="theme-btn-primary px-3 py-2 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
              >
                <MonitorPlay className="w-3.5 h-3.5" />
                <span>Live Preview</span>
              </button>
              <button
                type="button"
                onClick={() => onInspectProject(selectedProject)}
                className="theme-btn-secondary px-3 py-2 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
              >
                <span>Case Study</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onOpenArchitecture(selectedProject.id)}
                className="theme-btn-cyan px-3 py-2 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Architecture</span>
              </button>
              <button
                type="button"
                data-testid="galaxy-bookmark-btn"
                aria-pressed={savedIds.includes(selectedProject.id)}
                onClick={() => toggleSaved(selectedProject.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
                  savedIds.includes(selectedProject.id)
                    ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/50 text-amber-800 dark:text-amber-300'
                    : 'theme-btn-ghost'
                }`}
              >
                {savedIds.includes(selectedProject.id) ? (
                  <BookmarkCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                ) : (
                  <Bookmark className="w-3.5 h-3.5" />
                )}
                <span>{savedIds.includes(selectedProject.id) ? 'Saved' : 'Save'}</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleCompare(selectedProject.id)}
                disabled={!compareIds.includes(selectedProject.id) && compareIds.length >= 3}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border cursor-pointer disabled:opacity-45 transition-colors ${
                  compareIds.includes(selectedProject.id)
                    ? 'theme-accent-active'
                    : 'theme-btn-ghost'
                }`}
              >
                {compareIds.includes(selectedProject.id) ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <GitCompare className="w-3.5 h-3.5" />
                )}
                <span>{compareIds.includes(selectedProject.id) ? 'In Compare' : 'Compare'}</span>
              </button>
              <a
                href={selectedProject.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="theme-btn-ghost px-3 py-2 text-xs font-semibold rounded-lg gap-1.5"
              >
                <Github className="w-3.5 h-3.5" />
                <span>Source</span>
              </a>
              {selectedProject.liveUrl && (
                <a
                  href={selectedProject.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="theme-btn-ghost px-3 py-2 text-xs font-semibold rounded-lg gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Live</span>
                </a>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
