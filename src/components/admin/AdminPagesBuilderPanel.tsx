import React, { useState, useMemo } from 'react';
import {
  Layers,
  Plus,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  Eye,
  Check,
  ExternalLink,
  FileText,
  X,
} from 'lucide-react';
import type {
  CmsPage,
  CmsSectionBlock,
  CmsSectionBlockItem,
  CmsSectionBlockType,
  ContentStatus,
} from '../../types/cms';
import { SAFE_SECTION_BLOCK_TYPES } from '../../types/cms';
import {
  duplicateCmsRecord,
  moveArrayItemOrder,
  normalizePageSlug,
} from '../../utils/cmsOwnerHelpers';
import {
  recordAuditLog,
  saveSectionOrderBatch,
  softDeleteToRecycleBin,
  upsertCmsDoc,
  type AdminCmsDataset,
} from '../../services/portfolioCms';
import { AdminConfirmModal } from './AdminConfirmModal';

interface AdminPagesBuilderPanelProps {
  dataset: AdminCmsDataset;
  onReload: () => Promise<void>;
  onNotify: (kind: 'success' | 'error', text: string) => void;
  onDirtyChange: (dirty: boolean) => void;
}

const BLOCK_TYPE_LABELS: Record<CmsSectionBlockType, string> = {
  hero: 'Hero Banner (Core)',
  about: 'About & Pillars (Core)',
  skills_grid: 'Skills Matrix (Core)',
  experience_timeline: 'Experience Timeline (Core)',
  projects_showcase: 'Projects Showcase (Core)',
  developer_journey: 'Developer Journey (Core)',
  achievements: 'Achievements (Core)',
  certifications_grid: 'Certifications Grid (Core)',
  education_timeline: 'Education Timeline (Core)',
  activity_feed: 'Activity & LinkedIn Feed (Core)',
  github_activity: 'GitHub Activity Explorer (Core)',
  contact: 'Contact Pipeline (Core)',
  text_description: 'Custom Rich Text Block',
  image_content: 'Image + Text Feature Block',
  image_gallery: 'Responsive Image Gallery',
  verified_stats: 'Stats & Metrics Grid',
  cta: 'Call-to-Action Banner',
  custom_links: 'Resource & Highlight Links',
  announcement_banner: 'Notice / Announcement Card',
};

const CUSTOM_ONLY_TYPES: CmsSectionBlockType[] = [
  'text_description',
  'image_content',
  'image_gallery',
  'verified_stats',
  'cta',
  'custom_links',
  'announcement_banner',
];

const STATUS_OPTIONS: ContentStatus[] = ['published', 'draft', 'hidden', 'archived'];

export const AdminPagesBuilderPanel: React.FC<AdminPagesBuilderPanelProps> = ({
  dataset,
  onReload,
  onNotify,
  onDirtyChange,
}) => {
  const [selectedSlug, setSelectedSlug] = useState<string>('home');
  const [editingPage, setEditingPage] = useState<CmsPage | null>(null);
  const [editingSection, setEditingSection] = useState<CmsSectionBlock | null>(null);
  const [galleryUrlsText, setGalleryUrlsText] = useState('');
  const [itemsJsonLines, setItemsJsonLines] = useState('');
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: 'page'; item: CmsPage }
    | { kind: 'section'; item: CmsSectionBlock }
    | null
  >(null);

  const selectedPage = useMemo(
    () => dataset.pages.find((p) => p.slug === selectedSlug) || dataset.pages[0],
    [dataset.pages, selectedSlug]
  );

  const pageSections = useMemo(
    () =>
      dataset.sections
        .filter((s) => s.pageSlug === (selectedPage?.slug || 'home'))
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [dataset.sections, selectedPage]
  );

  const openSectionEditor = (sec: CmsSectionBlock) => {
    setEditingSection({ ...sec });
    setGalleryUrlsText((sec.galleryUrls || []).join('\n'));
    setItemsJsonLines(
      (sec.items || [])
        .map((it) => `${it.label} | ${it.value || ''} | ${it.url || ''} | ${it.description || ''}`)
        .join('\n')
    );
    onDirtyChange(true);
  };

  const handleSavePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPage) return;
    setBusy(true);
    try {
      const cleanSlug = editingPage.isHome ? 'home' : normalizePageSlug(editingPage.slug || editingPage.title);
      const isNew = !dataset.pages.some((p) => p.id === editingPage.id);
      const payload: CmsPage = {
        ...editingPage,
        slug: cleanSlug,
      };
      await upsertCmsDoc(
        'cmsPages',
        payload.id,
        payload as unknown as Record<string, unknown>,
        'pages',
        dataset.siteConfig
      );
      void recordAuditLog({
        actionType: isNew ? 'create' : 'update',
        targetCollection: 'cmsPages',
        targetId: payload.id,
        targetLabel: payload.title,
        summary: `${isNew ? 'Created' : 'Updated'} page "/p/${payload.slug}" (${payload.status}).`,
      });
      setEditingPage(null);
      onDirtyChange(false);
      setSelectedSlug(payload.slug);
      await onReload();
      onNotify('success', `Saved page "${payload.title}" (/p/${payload.slug}).`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save page.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSection) return;
    setBusy(true);
    try {
      const parsedGallery = galleryUrlsText
        .split('\n')
        .map((u) => u.trim())
        .filter(Boolean);
      const parsedItems: CmsSectionBlockItem[] = itemsJsonLines
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [label = '', value = '', url = '', description = ''] = line.split('|').map((s) => s.trim());
          return { label, ...(value ? { value } : {}), ...(url ? { url } : {}), ...(description ? { description } : {}) };
        });

      const isNew = !dataset.sections.some((s) => s.id === editingSection.id);
      const nextSec: CmsSectionBlock = {
        ...editingSection,
        galleryUrls: parsedGallery,
        items: parsedItems,
      };
      await upsertCmsDoc(
        'cmsSections',
        nextSec.id,
        nextSec as unknown as Record<string, unknown>,
        'sections',
        dataset.siteConfig
      );
      void recordAuditLog({
        actionType: isNew ? 'create' : 'update',
        targetCollection: 'cmsSections',
        targetId: nextSec.id,
        targetLabel: nextSec.title,
        summary: `${isNew ? 'Created' : 'Updated'} "${nextSec.blockType}" block on "${nextSec.pageSlug}".`,
      });
      setEditingSection(null);
      onDirtyChange(false);
      await onReload();
      onNotify('success', `Saved section block "${nextSec.title}".`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save section.');
    } finally {
      setBusy(false);
    }
  };

  const handleReorderSections = async (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    const reordered = moveArrayItemOrder(pageSections, fromIdx, toIdx);
    setBusy(true);
    try {
      await saveSectionOrderBatch(reordered, dataset.siteConfig);
      await onReload();
      onNotify('success', 'Updated section layout order.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to reorder sections.');
    } finally {
      setBusy(false);
    }
  };

  const handleDuplicateSection = async (sec: CmsSectionBlock) => {
    setBusy(true);
    try {
      const copy = duplicateCmsRecord(sec, 'sec');
      copy.isCoreSection = false;
      if (!CUSTOM_ONLY_TYPES.includes(copy.blockType)) {
        copy.blockType = 'text_description';
      }
      await upsertCmsDoc(
        'cmsSections',
        copy.id,
        copy as unknown as Record<string, unknown>,
        'sections',
        dataset.siteConfig
      );
      void recordAuditLog({
        actionType: 'create',
        targetCollection: 'cmsSections',
        targetId: copy.id,
        targetLabel: copy.title,
        summary: `Duplicated section "${sec.title}" as draft.`,
      });
      await onReload();
      onNotify('success', `Duplicated section "${sec.title}" as a draft.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Duplicate failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmSoftDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    setBusy(true);
    try {
      if (target.kind === 'page') {
        await softDeleteToRecycleBin({
          colName: 'cmsPages',
          docId: target.item.id,
          collectionKey: 'pages',
          title: target.item.title,
          summary: `Page /p/${target.item.slug}`,
          payload: target.item as unknown as Record<string, unknown>,
          currentConfig: dataset.siteConfig,
        });
        setSelectedSlug('home');
      } else {
        await softDeleteToRecycleBin({
          colName: 'cmsSections',
          docId: target.item.id,
          collectionKey: 'sections',
          title: target.item.title,
          summary: `${target.item.blockType} on "${target.item.pageSlug}"`,
          payload: target.item as unknown as Record<string, unknown>,
          currentConfig: dataset.siteConfig,
        });
      }
      await onReload();
      onNotify('success', `Moved "${target.item.title}" to Recycle Bin.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Soft delete failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <span>Visual Page &amp; Section Builder</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Create custom routes (<code className="font-mono">/p/:slug</code>), reorder homepage sections via drag-and-drop or arrows, and compose safe structured blocks.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="theme-btn-secondary px-3.5 py-2 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview Page Layout</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingPage({
                id: `page_${Date.now()}`,
                slug: '',
                title: '',
                description: '',
                status: 'draft',
                displayOrder: dataset.pages.length + 1,
              });
              onDirtyChange(true);
            }}
            className="theme-btn-cyan px-3.5 py-2 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Custom Page</span>
          </button>
        </div>
      </div>

      {/* Pages Selector Strip */}
      <div className="theme-card-surface rounded-2xl p-4 space-y-3">
        <div className="text-xs font-bold text-slate-900 dark:text-white">
          Site Pages ({dataset.pages.length}) — Select a page to manage its sections:
        </div>
        <div className="flex flex-wrap gap-2.5">
          {dataset.pages.map((pg) => {
            const active = pg.slug === selectedSlug;
            return (
              <div
                key={pg.id}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-500'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-300 dark:border-slate-700'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedSlug(pg.slug)}
                  className="font-semibold text-left cursor-pointer"
                >
                  {pg.title}
                  <span className="ml-1.5 font-mono text-[10px] opacity-80">
                    {pg.isHome ? '/' : `/p/${pg.slug}`} · {pg.status}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingPage({ ...pg });
                    onDirtyChange(true);
                  }}
                  className="underline text-[11px] opacity-90 cursor-pointer"
                >
                  Edit
                </button>
                {!pg.isHome && (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ kind: 'page', item: pg })}
                    aria-label={`Delete page ${pg.title}`}
                    className="opacity-80 hover:opacity-100 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Page Editor Form */}
      {editingPage && (
        <form onSubmit={handleSavePage} className="theme-card-surface rounded-2xl p-6 space-y-4 text-xs border-indigo-400/50">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>{editingPage.isHome ? 'Edit Home Page Metadata' : 'Create / Edit Custom Page'}</span>
            </h3>
            <button
              type="button"
              onClick={() => {
                setEditingPage(null);
                onDirtyChange(false);
              }}
              className="underline cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="font-semibold block">Page Title *</label>
              <input
                type="text"
                required
                value={editingPage.title}
                onChange={(e) => setEditingPage({ ...editingPage, title: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold block">URL Slug (/p/slug)</label>
              <input
                type="text"
                disabled={Boolean(editingPage.isHome)}
                value={editingPage.isHome ? 'home' : editingPage.slug}
                onChange={(e) => setEditingPage({ ...editingPage, slug: e.target.value })}
                placeholder="speaking-events"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono disabled:opacity-60"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold block">Status</label>
              <select
                value={editingPage.status}
                onChange={(e) => setEditingPage({ ...editingPage, status: e.target.value as ContentStatus })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1 md:col-span-3">
              <label className="font-semibold block">Page Intro / Meta Description</label>
              <textarea
                rows={2}
                value={editingPage.description}
                onChange={(e) => setEditingPage({ ...editingPage, description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="submit" disabled={busy} className="theme-btn-primary px-5 py-2 rounded-lg font-semibold gap-1.5 cursor-pointer">
              <Check className="w-4 h-4" />
              <span>Save Page</span>
            </button>
          </div>
        </form>
      )}

      {/* Section Editor Form */}
      {editingSection && (
        <form onSubmit={handleSaveSection} className="theme-card-surface rounded-2xl p-6 space-y-4 text-xs border-cyan-400/50">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">
              {dataset.sections.some((s) => s.id === editingSection.id)
                ? `Edit Section: ${editingSection.title}`
                : 'Add New Safe Section Block'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setEditingSection(null);
                onDirtyChange(false);
              }}
              className="underline cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="font-semibold block">Block Type</label>
              <select
                disabled={Boolean(editingSection.isCoreSection)}
                value={editingSection.blockType}
                onChange={(e) =>
                  setEditingSection({ ...editingSection, blockType: e.target.value as CmsSectionBlockType })
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 disabled:opacity-60"
              >
                {SAFE_SECTION_BLOCK_TYPES.map((bt) => (
                  <option key={bt} value={bt}>{BLOCK_TYPE_LABELS[bt]}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="font-semibold block">Section Heading *</label>
              <input
                type="text"
                required
                value={editingSection.title}
                onChange={(e) => setEditingSection({ ...editingSection, title: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              />
            </div>
            <div className="space-y-1">
              <label className="font-semibold block">Publishing Status</label>
              <select
                value={editingSection.status}
                onChange={(e) => setEditingSection({ ...editingSection, status: e.target.value as ContentStatus })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            {!editingSection.isCoreSection && (
              <>
                <div className="space-y-1 md:col-span-3">
                  <label className="font-semibold block">Subtitle / Eyebrow</label>
                  <input
                    type="text"
                    value={editingSection.subtitle || ''}
                    onChange={(e) => setEditingSection({ ...editingSection, subtitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                  />
                </div>
                <div className="space-y-1 md:col-span-3">
                  <label className="font-semibold block">Body Description (Safe Structured Text)</label>
                  <textarea
                    rows={3}
                    value={editingSection.description || ''}
                    onChange={(e) => setEditingSection({ ...editingSection, description: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold block">Feature Image URL</label>
                  <input
                    type="text"
                    value={editingSection.imageUrl || ''}
                    onChange={(e) => setEditingSection({ ...editingSection, imageUrl: e.target.value })}
                    placeholder="https://... or /assets/..."
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold block">Primary CTA Label</label>
                  <input
                    type="text"
                    value={editingSection.ctaLabel || ''}
                    onChange={(e) => setEditingSection({ ...editingSection, ctaLabel: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold block">Primary CTA URL</label>
                  <input
                    type="text"
                    value={editingSection.ctaUrl || ''}
                    onChange={(e) => setEditingSection({ ...editingSection, ctaUrl: e.target.value })}
                    placeholder="#contact or https://..."
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                  />
                </div>
                <div className="space-y-1 md:col-span-3">
                  <label className="font-semibold block">Gallery Image URLs (one URL per line, for Image Gallery)</label>
                  <textarea
                    rows={2}
                    value={galleryUrlsText}
                    onChange={(e) => setGalleryUrlsText(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
                  />
                </div>
                <div className="space-y-1 md:col-span-3">
                  <label className="font-semibold block">
                    Structured Items (one per line: <code className="font-mono">Label | Value | URL | Description</code>)
                  </label>
                  <textarea
                    rows={3}
                    value={itemsJsonLines}
                    onChange={(e) => setItemsJsonLines(e.target.value)}
                    placeholder="Open Source Contributions | 15+ PRs | https://github.com/SHUBHAMBANSAL58 | Active contributor"
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button type="submit" disabled={busy} className="theme-btn-primary px-5 py-2 rounded-lg font-semibold gap-1.5 cursor-pointer">
              <Check className="w-4 h-4" />
              <span>Save Section Block</span>
            </button>
          </div>
        </form>
      )}

      {/* Active Page Sections List (Drag & Drop + Reorder + Actions) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Sections on &quot;{selectedPage?.title}&quot; ({pageSections.length})
          </h3>
          <div className="flex items-center gap-2">
            {selectedPage && !selectedPage.isHome && (
              <a
                href={`/p/${selectedPage.slug}`}
                target="_blank"
                rel="noreferrer"
                className="theme-btn-secondary px-3 py-1.5 text-xs rounded-lg gap-1"
              >
                <span>Open /p/{selectedPage.slug}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            <button
              type="button"
              onClick={() =>
                openSectionEditor({
                  id: `sec_${Date.now()}`,
                  pageSlug: selectedPage?.slug || 'home',
                  blockType: 'text_description',
                  title: '',
                  subtitle: '',
                  description: '',
                  status: 'draft',
                  displayOrder: pageSections.length + 1,
                  isCoreSection: false,
                })
              }
              className="theme-btn-primary px-3.5 py-2 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Rich Section Block</span>
            </button>
          </div>
        </div>

        {pageSections.map((sec, idx) => (
          <div
            key={sec.id}
            draggable
            onDragStart={() => setDraggedIdx(idx)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (draggedIdx !== null && draggedIdx !== idx) {
                void handleReorderSections(draggedIdx, idx);
              }
              setDraggedIdx(null);
            }}
            className={`theme-card-surface p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all ${
              draggedIdx === idx ? 'opacity-60 border-indigo-500' : ''
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="cursor-grab text-slate-400 hover:text-slate-600" title="Drag to reorder">
                <GripVertical className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                  <span className="font-bold text-slate-900 dark:text-white font-sans text-sm">
                    {sec.title}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="text-indigo-700 dark:text-indigo-400">{BLOCK_TYPE_LABELS[sec.blockType]}</span>
                  <span className="text-slate-400">·</span>
                  <span
                    className={
                      sec.status === 'published'
                        ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                        : 'text-amber-700 dark:text-amber-400 font-semibold'
                    }
                  >
                    {sec.status}
                  </span>
                </div>
                {sec.subtitle && <p className="text-xs text-slate-500 truncate">{sec.subtitle}</p>}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={idx === 0 || busy}
                onClick={() => handleReorderSections(idx, idx - 1)}
                aria-label={`Move ${sec.title} up`}
                className="p-1.5 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={idx === pageSections.length - 1 || busy}
                onClick={() => handleReorderSections(idx, idx + 1)}
                aria-label={`Move ${sec.title} down`}
                className="p-1.5 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <select
                aria-label={`Status for ${sec.title}`}
                value={sec.status}
                onChange={async (e) => {
                  const nextStatus = e.target.value as ContentStatus;
                  await upsertCmsDoc(
                    'cmsSections',
                    sec.id,
                    { ...sec, status: nextStatus },
                    'sections',
                    dataset.siteConfig
                  );
                  await onReload();
                  onNotify('success', `Updated "${sec.title}" status to "${nextStatus}".`);
                }}
                className="px-2 py-1 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => handleDuplicateSection(sec)}
                aria-label={`Duplicate ${sec.title}`}
                title="Duplicate Section"
                className="p-1.5 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => openSectionEditor(sec)}
                className="theme-btn-secondary px-3 py-1 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget({ kind: 'section', item: sec })}
                aria-label={`Soft delete ${sec.title}`}
                className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Live Layout Preview Modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-3xl w-full max-h-[85vh] overflow-y-auto theme-card-surface rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold">Page Wireframe Preview: {selectedPage?.title}</h3>
                <p className="text-xs font-mono text-slate-500">
                  Route: {selectedPage?.isHome ? '/' : `/p/${selectedPage?.slug}`} · Showing published blocks in active order
                </p>
              </div>
              <button type="button" onClick={() => setPreviewOpen(false)} className="p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              {pageSections
                .filter((s) => s.status === 'published')
                .map((s, idx) => (
                  <div key={s.id} className="p-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 space-y-1">
                    <div className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400">
                      #{idx + 1} · {BLOCK_TYPE_LABELS[s.blockType]}
                    </div>
                    <div className="text-sm font-bold">{s.title}</div>
                    {s.subtitle && <div className="text-xs text-slate-600 dark:text-slate-400">{s.subtitle}</div>}
                    {s.description && <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">{s.description}</p>}
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      <AdminConfirmModal
        isOpen={Boolean(deleteTarget)}
        danger
        title="Move to Recycle Bin?"
        message={`"${deleteTarget?.item.title}" will be moved to the Recycle Bin so you can restore or permanently delete it later.`}
        confirmLabel="Move to Recycle Bin"
        onConfirm={handleConfirmSoftDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
