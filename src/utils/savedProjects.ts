import { useCallback, useEffect, useState } from 'react';
import type { Project } from '../types/portfolio';

export const SAVED_PROJECTS_STORAGE_KEY = 'sb_portfolio_saved_projects_v1';
export const SAVED_PROJECTS_CHANGED_EVENT = 'nexus:saved-projects-changed';

export function parseSavedProjectIds(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const result: string[] = [];
    for (const item of parsed) {
      if (typeof item === 'string' && item.trim() && !seen.has(item)) {
        seen.add(item);
        result.push(item);
      }
    }
    return result;
  } catch {
    return [];
  }
}

export function toggleSavedProjectId(current: string[], projectId: string): {
  next: string[];
  saved: boolean;
} {
  if (current.includes(projectId)) {
    return {
      next: current.filter((id) => id !== projectId),
      saved: false,
    };
  }
  return {
    next: [...current, projectId],
    saved: true,
  };
}

export function resolveSavedProjects(projects: Project[], savedIds: string[]): Project[] {
  const idSet = new Set(savedIds);
  return projects.filter((p) => idSet.has(p.id));
}

export function buildShortlistMarkdown(projects: Project[], origin = ''): string {
  if (projects.length === 0) return '';
  const base = origin.replace(/\/$/, '');
  const lines = [
    `## Shortlisted Projects (${projects.length})`,
    ...projects.map((p) => {
      const links = [
        `[GitHub](${p.githubUrl})`,
        ...(p.liveUrl ? [`[Live Demo](${p.liveUrl})`] : []),
        ...(base ? [`[Portfolio Card](${base}/#project-card-${p.id})`] : []),
      ];
      return `- **${p.title}** — ${p.tagline} (${p.technologies.slice(0, 4).join(', ')}) · ${links.join(' · ')}`;
    }),
  ];
  return lines.join('\n');
}

const REFERENCED_PROJECTS_HEADER = 'Referenced Projects:';

export function appendProjectsToMessage(existingMessage: string, projects: Project[]): string {
  if (projects.length === 0) return existingMessage;
  const blockLines = [
    REFERENCED_PROJECTS_HEADER,
    ...projects.map((p) => `- ${p.title} (${p.liveUrl || p.githubUrl})`),
  ];
  const block = blockLines.join('\n');

  const trimmed = existingMessage.trimEnd();
  if (!trimmed) return block;

  // Replace an existing Referenced Projects block cleanly instead of duplicating it
  const markerIdx = trimmed.indexOf(`\n\n${REFERENCED_PROJECTS_HEADER}`);
  if (markerIdx !== -1) {
    return `${trimmed.slice(0, markerIdx)}\n\n${block}`;
  }
  if (trimmed.startsWith(REFERENCED_PROJECTS_HEADER)) {
    return block;
  }
  return `${trimmed}\n\n${block}`;
}

export function removeProjectsFromMessage(existingMessage: string): string {
  const trimmed = existingMessage.trimEnd();
  const markerIdx = trimmed.indexOf(`\n\n${REFERENCED_PROJECTS_HEADER}`);
  if (markerIdx !== -1) {
    return trimmed.slice(0, markerIdx);
  }
  if (trimmed.startsWith(REFERENCED_PROJECTS_HEADER)) {
    return '';
  }
  return existingMessage;
}

export function parseSavedIdsFromSearch(
  search: string,
  validProjectIds?: string[]
): string[] {
  if (!search) return [];
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const raw = params.get('saved');
  if (!raw) return [];
  const validSet = validProjectIds ? new Set(validProjectIds) : null;
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(',')) {
    const id = part.trim();
    if (!id || seen.has(id)) continue;
    if (validSet && !validSet.has(id)) continue;
    seen.add(id);
    result.push(id);
  }
  return result;
}

export function buildShortlistShareUrl(origin: string, ids: string[]): string {
  const uniqueIds: string[] = [];
  const seen = new Set<string>();
  for (const rawId of ids) {
    const id = rawId.trim();
    if (id && !seen.has(id)) {
      seen.add(id);
      uniqueIds.push(id);
    }
  }
  if (uniqueIds.length === 0) return '';
  const base = origin.replace(/\/$/, '');
  const encoded = uniqueIds.map((id) => encodeURIComponent(id)).join(',');
  return `${base}/?saved=${encoded}#projects`;
}

export function parseCompareIdsFromSearch(
  search: string,
  validProjectIds?: string[],
  maxItems = 3
): string[] {
  if (!search) return [];
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const raw = params.get('compare');
  if (!raw) return [];
  const validSet = validProjectIds ? new Set(validProjectIds) : null;
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(',')) {
    const id = part.trim();
    if (!id || seen.has(id)) continue;
    if (validSet && !validSet.has(id)) continue;
    seen.add(id);
    result.push(id);
    if (result.length >= maxItems) break;
  }
  return result;
}

export function buildCompareShareUrl(origin: string, ids: string[]): string {
  const uniqueIds: string[] = [];
  const seen = new Set<string>();
  for (const rawId of ids) {
    const id = rawId.trim();
    if (id && !seen.has(id)) {
      seen.add(id);
      uniqueIds.push(id);
      if (uniqueIds.length >= 3) break;
    }
  }
  if (uniqueIds.length < 2) return '';
  const base = origin.replace(/\/$/, '');
  const encoded = uniqueIds.map((id) => encodeURIComponent(id)).join(',');
  return `${base}/?compare=${encoded}#projects`;
}

function escapeMarkdownCell(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, ' ')
    .trim();
}

export function buildComparisonMarkdown(
  projects: Project[],
  rows: Array<{ label: string; values: string[] }>,
  origin = ''
): string {
  if (projects.length < 2) return '';
  const header = ['Dimension', ...projects.map((p) => escapeMarkdownCell(p.title))];
  const divider = header.map(() => '---');
  const body = rows.map((row) => [
    `**${escapeMarkdownCell(row.label)}**`,
    ...projects.map((_, idx) => escapeMarkdownCell(row.values[idx] || '—')),
  ]);
  const lines = [
    `## Project Comparison (${projects.length})`,
    '',
    `| ${header.join(' | ')} |`,
    `| ${divider.join(' | ')} |`,
    ...body.map((cells) => `| ${cells.join(' | ')} |`),
  ];
  const shareUrl = origin
    ? buildCompareShareUrl(origin, projects.map((p) => p.id))
    : '';
  if (shareUrl) {
    lines.push('', `Share link: ${shareUrl}`);
  }
  return lines.join('\n');
}

export function parseArchIdFromSearch(
  search: string,
  validProjectIds?: string[]
): string | null {
  if (!search) return null;
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const raw = params.get('arch')?.trim();
  if (!raw) return null;
  if (validProjectIds && !validProjectIds.includes(raw)) return null;
  return raw;
}

export function buildArchitectureShareUrl(origin: string, projectId: string): string {
  const cleanId = projectId.trim();
  if (!cleanId) return '';
  const base = origin.replace(/\/$/, '');
  return `${base}/?arch=${encodeURIComponent(cleanId)}#projects`;
}

export function parseProjectIdFromSearch(
  search: string,
  validProjectIds?: string[]
): string | null {
  if (!search) return null;
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const raw = params.get('project')?.trim();
  if (!raw) return null;
  if (validProjectIds && !validProjectIds.includes(raw)) return null;
  return raw;
}

export function buildProjectShareUrl(origin: string, projectId: string): string {
  const cleanId = projectId.trim();
  if (!cleanId) return '';
  const base = origin.replace(/\/$/, '');
  return `${base}/?project=${encodeURIComponent(cleanId)}#projects`;
}

export function readSavedProjectIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    return parseSavedProjectIds(window.localStorage.getItem(SAVED_PROJECTS_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function writeSavedProjectIds(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVED_PROJECTS_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
  window.dispatchEvent(
    new CustomEvent<string[]>(SAVED_PROJECTS_CHANGED_EVENT, { detail: ids })
  );
}

export function useSavedProjects() {
  const [savedIds, setSavedIds] = useState<string[]>(() => readSavedProjectIds());

  useEffect(() => {
    const onCustomChange = (ev: Event) => {
      const detail = (ev as CustomEvent<string[]>).detail;
      if (Array.isArray(detail)) {
        setSavedIds(detail);
      } else {
        setSavedIds(readSavedProjectIds());
      }
    };
    const onStorageChange = (ev: StorageEvent) => {
      if (ev.key === SAVED_PROJECTS_STORAGE_KEY) {
        setSavedIds(parseSavedProjectIds(ev.newValue));
      }
    };
    window.addEventListener(SAVED_PROJECTS_CHANGED_EVENT, onCustomChange);
    window.addEventListener('storage', onStorageChange);
    return () => {
      window.removeEventListener(SAVED_PROJECTS_CHANGED_EVENT, onCustomChange);
      window.removeEventListener('storage', onStorageChange);
    };
  }, []);

  const toggleSaved = useCallback((projectId: string): boolean => {
    const current = readSavedProjectIds();
    const { next, saved } = toggleSavedProjectId(current, projectId);
    writeSavedProjectIds(next);
    setSavedIds(next);
    return saved;
  }, []);

  const removeSaved = useCallback((projectId: string) => {
    const next = readSavedProjectIds().filter((id) => id !== projectId);
    writeSavedProjectIds(next);
    setSavedIds(next);
  }, []);

  const clearSaved = useCallback(() => {
    writeSavedProjectIds([]);
    setSavedIds([]);
  }, []);

  return { savedIds, toggleSaved, removeSaved, clearSaved };
}
