import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Network,
  Search,
  ArrowUpRight,
  Compass,
  Code2,
  Briefcase,
  Award,
  Layers,
  Bookmark,
  BookmarkCheck,
} from 'lucide-react';
import { useCmsPortfolio } from '../context/CmsContext';
import {
  buildPortfolioKnowledgeMap,
  filterPortfolioKnowledgeMap,
  type KnowledgeMapCategory,
  type KnowledgeMapNode,
} from '../utils/portfolioUniverse';
import { useSavedProjects } from '../utils/savedProjects';

interface PortfolioMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProject: (projectId: string) => void;
}

const CATEGORY_META: Record<
  KnowledgeMapCategory,
  { label: string; fill: string; stroke: string; badgeClass: string; icon: React.ElementType }
> = {
  section: {
    label: 'Section',
    fill: '#6366f1',
    stroke: '#a5b4fc',
    badgeClass: 'text-indigo-300 border-indigo-500/40 bg-indigo-950/60',
    icon: Compass,
  },
  project: {
    label: 'Project',
    fill: '#06b6d4',
    stroke: '#67e8f9',
    badgeClass: 'text-cyan-300 border-cyan-500/40 bg-cyan-950/60',
    icon: Layers,
  },
  technology: {
    label: 'Technology',
    fill: '#a855f7',
    stroke: '#d8b4fe',
    badgeClass: 'text-purple-300 border-purple-500/40 bg-purple-950/60',
    icon: Code2,
  },
  experience: {
    label: 'Experience',
    fill: '#10b981',
    stroke: '#6ee7b7',
    badgeClass: 'text-emerald-300 border-emerald-500/40 bg-emerald-950/60',
    icon: Briefcase,
  },
  certification: {
    label: 'Credential',
    fill: '#f59e0b',
    stroke: '#fcd34d',
    badgeClass: 'text-amber-300 border-amber-500/40 bg-amber-950/60',
    icon: Award,
  },
};

export const PortfolioMapModal: React.FC<PortfolioMapModalProps> = ({
  isOpen,
  onClose,
  onSelectProject,
}) => {
  const { portfolio } = useCmsPortfolio();
  const { savedIds, toggleSaved } = useSavedProjects();
  const fullMap = useMemo(() => buildPortfolioKnowledgeMap(portfolio), [portfolio]);
  const [categoryFilter, setCategoryFilter] = useState<KnowledgeMapCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const filteredMap = useMemo(
    () => filterPortfolioKnowledgeMap(fullMap, { category: categoryFilter, query }),
    [fullMap, categoryFilter, query]
  );

  useEffect(() => {
    if (isOpen) {
      setCategoryFilter('all');
      setQuery('');
      setSelectedNodeId(fullMap.nodes.find((n) => n.category === 'project')?.id || fullMap.nodes[0]?.id || null);
    }
  }, [isOpen, fullMap.nodes]);

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'auto';
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const nodeMap = new Map<string, KnowledgeMapNode>(filteredMap.nodes.map((n) => [n.id, n]));
  const fullNodeMap = new Map<string, KnowledgeMapNode>(fullMap.nodes.map((n) => [n.id, n]));
  const selectedNode =
    (selectedNodeId ? fullNodeMap.get(selectedNodeId) : null) || filteredMap.nodes[0] || null;

  const relatedLinks = selectedNode
    ? fullMap.edges
        .filter((e) => e.source === selectedNode.id || e.target === selectedNode.id)
        .map((e) => {
          const otherId = e.source === selectedNode.id ? e.target : e.source;
          const otherNode = fullNodeMap.get(otherId);
          return otherNode ? { edge: e, node: otherNode } : null;
        })
        .filter((item): item is { edge: (typeof fullMap.edges)[number]; node: KnowledgeMapNode } => Boolean(item))
    : [];

  const handleNavigateNode = (node: KnowledgeMapNode) => {
    onClose();
    if (node.projectId && node.category === 'project') {
      onSelectProject(node.projectId);
      return;
    }
    const targetId = node.targetHref.replace(/^#/, '');
    setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  };

  return createPortal(
    <div
      data-testid="portfolio-map-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="portfolio-map-title"
      style={{ zIndex: 80 }}
      onClick={onClose}
      className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl max-h-[92vh] flex flex-col rounded-2xl bg-[var(--bg-card-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[var(--bg-canvas-subtle)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl theme-accent-soft border flex items-center justify-center">
              <Network className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider theme-text-secondary-accent font-semibold">
                Portfolio Universe Atlas · {filteredMap.nodes.length} Nodes · {filteredMap.edges.length} Connections
              </div>
              <h2 id="portfolio-map-title" className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                Interactive Knowledge &amp; Systems Map
              </h2>
            </div>
          </div>

          <button
            type="button"
            data-testid="portfolio-map-close"
            onClick={onClose}
            aria-label="Close Portfolio Knowledge Map"
            className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="px-5 py-3 bg-[var(--bg-canvas)] border-b border-[var(--border-subtle)] flex flex-col lg:flex-row lg:items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All Nodes' },
                { id: 'section', label: 'Sections' },
                { id: 'project', label: 'Projects' },
                { id: 'technology', label: 'Technologies' },
                { id: 'experience', label: 'Experience' },
                { id: 'certification', label: 'Credentials' },
              ] as const
            ).map((tab) => {
              const active = categoryFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`map-filter-${tab.id}`}
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'theme-accent-active font-semibold'
                      : 'bg-[var(--bg-surface)] text-[var(--text-body)] border-[var(--border-subtle)] hover:border-[var(--border-accent)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              data-testid="portfolio-map-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search nodes (React, SkillSync, IBM)..."
              aria-label="Search knowledge map nodes"
              className="w-full pl-8 pr-8 py-1.5 text-xs rounded-lg bg-[var(--bg-card-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring-color)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Map Canvas + Inspector Sidebar */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 min-h-0">
          {/* Interactive SVG Canvas */}
          <div className="lg:col-span-8 p-4 sm:p-5 bg-[var(--bg-canvas)] flex items-center justify-center border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)]">
            {filteredMap.nodes.length === 0 ? (
              <div className="py-16 text-center text-xs text-[var(--text-muted)]">
                No portfolio nodes matched your filter. Try clearing the search query.
              </div>
            ) : (
              <svg
                viewBox="0 0 1000 600"
                className="w-full h-auto max-h-[540px] select-none"
                role="img"
                aria-label="Portfolio relationship map"
              >
                {/* Row Guide Labels */}
                <text x="16" y="42" fill="#64748b" fontSize="11" fontFamily="monospace">
                  PORTFOLIO SECTIONS
                </text>
                <text x="16" y="180" fill="#64748b" fontSize="11" fontFamily="monospace">
                  PUBLISHED PROJECTS
                </text>
                <text x="16" y="330" fill="#64748b" fontSize="11" fontFamily="monospace">
                  CORE TECHNOLOGIES
                </text>
                <text x="16" y="478" fill="#64748b" fontSize="11" fontFamily="monospace">
                  EXPERIENCE &amp; CREDENTIALS
                </text>

                {/* Connection Edges */}
                {filteredMap.edges.map((edge) => {
                  const src = nodeMap.get(edge.source);
                  const tgt = nodeMap.get(edge.target);
                  if (!src || !tgt) return null;
                  const isHighlighted =
                    selectedNode &&
                    (edge.source === selectedNode.id || edge.target === selectedNode.id);
                  return (
                    <line
                      key={edge.id}
                      x1={src.x}
                      y1={src.y}
                      x2={tgt.x}
                      y2={tgt.y}
                      stroke={isHighlighted ? 'var(--text-cyan-accent)' : 'var(--border-medium)'}
                      strokeWidth={isHighlighted ? 2.2 : 1.1}
                      strokeOpacity={isHighlighted ? 0.9 : 0.45}
                    />
                  );
                })}

                {/* Interactive Nodes */}
                {filteredMap.nodes.map((node) => {
                  const meta = CATEGORY_META[node.category];
                  const isSelected = selectedNode?.id === node.id;
                  const isNodeSaved =
                    node.category === 'project' &&
                    Boolean(node.projectId && savedIds.includes(node.projectId));
                  const radius = 12 + node.weight * 3;
                  const shortLabel =
                    node.label.length > 15 ? `${node.label.slice(0, 14)}…` : node.label;
                  return (
                    <g
                      key={node.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`${node.label} (${meta.label}${isNodeSaved ? ', Saved' : ''})`}
                      onClick={() => setSelectedNodeId(node.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedNodeId(node.id);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      {isNodeSaved && (
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={radius + 9}
                          fill="none"
                          stroke="#fbbf24"
                          strokeWidth="2"
                          strokeOpacity="0.88"
                          strokeDasharray={isSelected ? undefined : '4 3'}
                        />
                      )}
                      {isSelected && (
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={radius + 5}
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="1.8"
                          strokeOpacity="0.85"
                        />
                      )}
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={radius}
                        fill={meta.fill}
                        fillOpacity={isSelected ? 0.95 : 0.78}
                        stroke={isNodeSaved ? '#fcd34d' : meta.stroke}
                        strokeWidth={isSelected || isNodeSaved ? 2.5 : 1.5}
                      />
                      {isNodeSaved && (
                        <circle
                          cx={node.x + radius - 2}
                          cy={node.y - radius + 2}
                          r={4.5}
                          fill="#f59e0b"
                          stroke="#0f172a"
                          strokeWidth="1.5"
                        />
                      )}
                      <text
                        x={node.x}
                        y={node.y + radius + 16}
                        textAnchor="middle"
                        fill="var(--text-primary)"
                        fontSize="11"
                        fontWeight={isSelected ? '700' : '500'}
                        stroke="var(--bg-canvas)"
                        strokeWidth="4.5"
                        strokeLinejoin="round"
                        style={{ paintOrder: 'stroke' }}
                      >
                        {shortLabel}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}
          </div>

          {/* Node Inspector Sidebar */}
          <div className="lg:col-span-4 p-5 bg-[var(--bg-canvas-subtle)] flex flex-col justify-between gap-5 overflow-y-auto">
            {selectedNode ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-mono border theme-accent-soft`}
                  >
                    {React.createElement(CATEGORY_META[selectedNode.category].icon, {
                      className: 'w-3 h-3',
                    })}
                    <span>{CATEGORY_META[selectedNode.category].label}</span>
                  </span>
                  <h3 className="text-lg font-bold text-[var(--text-primary)]">{selectedNode.label}</h3>
                  <p className="text-xs text-[var(--text-muted)]">{selectedNode.subtitle}</p>
                </div>

                <div className="space-y-2 pt-3 border-t border-[var(--border-subtle)]">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] font-semibold">
                    Connected Nodes ({relatedLinks.length})
                  </div>
                  {relatedLinks.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">No direct connections indexed.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                      {relatedLinks.map(({ edge, node }) => (
                        <button
                          key={edge.id}
                          type="button"
                          onClick={() => setSelectedNodeId(node.id)}
                          className="w-full text-left px-3 py-2 rounded-lg bg-[var(--bg-card-elevated)] hover:border-[var(--border-accent)] border border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs cursor-pointer transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-[var(--text-primary)] truncate">
                              {node.label}
                            </div>
                            <div className="text-[10px] font-mono text-[var(--text-muted)]">
                              {CATEGORY_META[node.category].label} · {node.subtitle}
                            </div>
                          </div>
                          <ArrowUpRight className="w-3.5 h-3.5 theme-text-secondary-accent shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-xs text-[var(--text-muted)]">
                Select any node in the map to inspect its connections.
              </div>
            )}

            {selectedNode && (
              <div className="space-y-2">
                {selectedNode.category === 'project' && selectedNode.projectId && (() => {
                  const isSaved = savedIds.includes(selectedNode.projectId);
                  return (
                    <button
                      type="button"
                      data-testid="map-bookmark-btn"
                      aria-pressed={isSaved}
                      onClick={() => toggleSaved(selectedNode.projectId!)}
                      className={`w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        isSaved
                          ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/50 text-amber-800 dark:text-amber-300'
                          : 'bg-[var(--bg-card-elevated)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-amber-400/60 hover:text-amber-700 dark:hover:text-amber-300'
                      }`}
                    >
                      {isSaved ? (
                        <BookmarkCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      ) : (
                        <Bookmark className="w-3.5 h-3.5" />
                      )}
                      <span>{isSaved ? 'Saved to Shortlist' : 'Save Project to Shortlist'}</span>
                    </button>
                  );
                })()}
                <button
                  type="button"
                  onClick={() => handleNavigateNode(selectedNode)}
                  className="w-full theme-btn-primary gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  <span>
                    {selectedNode.category === 'project'
                      ? 'Open Project Case Study'
                      : `Jump to ${CATEGORY_META[selectedNode.category].label}`}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
