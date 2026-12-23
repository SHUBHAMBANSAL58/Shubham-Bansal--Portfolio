import React, { useState, useEffect } from 'react';
import {
  Navigation,
  Plus,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Trash2,
  Check,
  ShieldCheck,
  ExternalLink,
  GripVertical,
} from 'lucide-react';
import type { CmsNavigationConfig, CmsPage, NavLinkItem } from '../../types/cms';
import { moveArrayItemOrder, sanitizeNavigationConfig } from '../../utils/cmsOwnerHelpers';
import { saveCmsNavigation } from '../../services/portfolioCms';

interface AdminNavigationPanelProps {
  initialNav: CmsNavigationConfig;
  pages: CmsPage[];
  onReload: () => Promise<void>;
  onNotify: (kind: 'success' | 'error', text: string) => void;
  onDirtyChange: (dirty: boolean) => void;
}

export const AdminNavigationPanel: React.FC<AdminNavigationPanelProps> = ({
  initialNav,
  pages,
  onReload,
  onNotify,
  onDirtyChange,
}) => {
  const [nav, setNav] = useState<CmsNavigationConfig>(initialNav);
  const [saving, setSaving] = useState(false);
  const [newLocation, setNewLocation] = useState<'header' | 'footer'>('header');
  const [newLabel, setNewLabel] = useState('');
  const [newHref, setNewHref] = useState('#about');
  const [newType, setNewType] = useState<NavLinkItem['linkType']>('anchor');
  const [newParentId, setNewParentId] = useState('');
  const [dragState, setDragState] = useState<{ loc: 'header' | 'footer'; index: number } | null>(null);

  useEffect(() => {
    setNav(initialNav);
    onDirtyChange(false);
  }, [initialNav, onDirtyChange]);

  const updateList = (loc: 'header' | 'footer', next: NavLinkItem[]) => {
    setNav((prev) => ({
      ...prev,
      [loc === 'header' ? 'headerLinks' : 'footerLinks']: next,
    }));
    onDirtyChange(true);
  };

  const handleMove = (loc: 'header' | 'footer', idx: number, dir: -1 | 1) => {
    const list = loc === 'header' ? nav.headerLinks : nav.footerLinks;
    const moved = moveArrayItemOrder(list, idx, idx + dir);
    updateList(loc, moved);
  };

  const handleDropReorder = (loc: 'header' | 'footer', targetIdx: number) => {
    if (!dragState || dragState.loc !== loc || dragState.index === targetIdx) {
      setDragState(null);
      return;
    }
    const list = loc === 'header' ? nav.headerLinks : nav.footerLinks;
    const moved = moveArrayItemOrder(list, dragState.index, targetIdx);
    updateList(loc, moved);
    setDragState(null);
  };

  const handleAddLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim() || !newHref.trim()) return;
    const list = newLocation === 'header' ? nav.headerLinks : nav.footerLinks;
    const item: NavLinkItem = {
      id: `${newLocation}_${Date.now()}`,
      label: newLabel.trim(),
      href: newHref.trim(),
      location: newLocation,
      linkType: newType,
      visible: true,
      displayOrder: list.length + 1,
      ...(newParentId.trim() ? { parentId: newParentId.trim() } : {}),
    };
    updateList(newLocation, [...list, item]);
    setNewLabel('');
    setNewParentId('');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const cleaned = sanitizeNavigationConfig(nav);
      await saveCmsNavigation(cleaned);
      onDirtyChange(false);
      await onReload();
      onNotify('success', 'Published Header & Footer navigation menus.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save navigation.');
    } finally {
      setSaving(false);
    }
  };

  const renderSection = (loc: 'header' | 'footer', title: string, items: NavLinkItem[]) => (
    <div className="theme-card-surface rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          {title} ({items.length})
        </h3>
        <span className="text-[11px] font-mono text-slate-500">
          {items.filter((i) => i.visible).length} visible
        </span>
      </div>

      <div className="space-y-2.5">
        {items.map((item, idx) => (
          <div
            key={item.id}
            draggable
            onDragStart={() => setDragState({ loc, index: idx })}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => handleDropReorder(loc, idx)}
            onDragEnd={() => setDragState(null)}
            className={`p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center text-xs transition-colors ${
              dragState?.loc === loc && dragState.index === idx
                ? 'border-indigo-500 opacity-75'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <div className="md:col-span-3 flex items-center gap-1.5">
              <span
                className="text-slate-400 cursor-grab active:cursor-grabbing shrink-0"
                title="Drag to reorder"
              >
                <GripVertical className="w-4 h-4" />
              </span>
              <input
                type="text"
                aria-label={`Label for ${item.label}`}
                value={item.label}
                onChange={(e) => {
                  const copy = [...items];
                  copy[idx] = { ...item, label: e.target.value };
                  updateList(loc, copy);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-semibold"
              />
            </div>
            <select
              value={item.linkType}
              onChange={(e) => {
                const copy = [...items];
                copy[idx] = { ...item, linkType: e.target.value as NavLinkItem['linkType'] };
                updateList(loc, copy);
              }}
              className="md:col-span-2 px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono"
            >
              <option value="anchor">Anchor (#)</option>
              <option value="internal_page">Page (/p/...)</option>
              <option value="external">External URL</option>
            </select>
            <input
              type="text"
              aria-label={`Href for ${item.label}`}
              value={item.href}
              onChange={(e) => {
                const copy = [...items];
                copy[idx] = { ...item, href: e.target.value };
                updateList(loc, copy);
              }}
              className="md:col-span-4 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono"
            />
            <div className="md:col-span-3 flex items-center justify-end gap-1">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => handleMove(loc, idx, -1)}
                aria-label={`Move ${item.label} up`}
                className="p-1.5 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={idx === items.length - 1}
                onClick={() => handleMove(loc, idx, 1)}
                aria-label={`Move ${item.label} down`}
                className="p-1.5 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const copy = [...items];
                  copy[idx] = { ...item, visible: !item.visible };
                  updateList(loc, copy);
                }}
                aria-label={item.visible ? `Hide ${item.label}` : `Show ${item.label}`}
                className={`p-1.5 rounded border cursor-pointer ${
                  item.visible
                    ? 'border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400'
                    : 'border-slate-300 dark:border-slate-700 text-slate-400'
                }`}
              >
                {item.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  const filtered = items
                    .filter((_, i) => i !== idx)
                    .map((x, n) => ({ ...x, displayOrder: n + 1 }));
                  updateList(loc, filtered);
                }}
                aria-label={`Remove ${item.label}`}
                className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const customPages = pages.filter((p) => !p.isHome);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Navigation className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <span>Header &amp; Footer Navigation Manager</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Add, rename, reorder, hide, or link custom CMS pages across the main Navbar and Footer.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="theme-btn-primary px-5 py-2 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
        >
          <Check className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save & Publish Menus'}</span>
        </button>
      </div>

      <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          <strong>Owner Safeguard:</strong> Direct access to <code className="font-mono">/admin</code> is always preserved independently of public navigation links so you can never lock yourself out.
        </span>
      </div>

      {/* Quick Add Navigation Link */}
      <form onSubmit={handleAddLink} className="theme-card-surface rounded-2xl p-5 space-y-3 text-xs">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Add Navigation Link</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <select
            value={newLocation}
            onChange={(e) => setNewLocation(e.target.value as 'header' | 'footer')}
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
          >
            <option value="header">Header Navbar</option>
            <option value="footer">Footer Links</option>
          </select>
          <input
            type="text"
            required
            placeholder="Menu Label *"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
          />
          <select
            value={newType}
            onChange={(e) => {
              const t = e.target.value as NavLinkItem['linkType'];
              setNewType(t);
              if (t === 'internal_page' && customPages[0]) {
                setNewHref(`/p/${customPages[0].slug}`);
              }
            }}
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
          >
            <option value="anchor">Homepage Anchor (#)</option>
            <option value="internal_page">Custom CMS Page (/p/...)</option>
            <option value="external">External Link (https://)</option>
          </select>
          <input
            type="text"
            required
            placeholder={newType === 'anchor' ? '#projects' : newType === 'internal_page' ? '/p/speaking' : 'https://...'}
            value={newHref}
            onChange={(e) => setNewHref(e.target.value)}
            className="lg:col-span-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
          />
          <button type="submit" className="theme-btn-cyan px-4 py-2 rounded-lg font-semibold gap-1.5 cursor-pointer">
            <Plus className="w-4 h-4" />
            <span>Add Item</span>
          </button>
        </div>
        {customPages.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-slate-500">
            <span>Quick-fill custom pages:</span>
            {customPages.map((pg) => (
              <button
                key={pg.id}
                type="button"
                onClick={() => {
                  setNewType('internal_page');
                  setNewHref(`/p/${pg.slug}`);
                  if (!newLabel) setNewLabel(pg.title);
                }}
                className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-indigo-500 cursor-pointer inline-flex items-center gap-1"
              >
                <span>/p/{pg.slug}</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </button>
            ))}
          </div>
        )}
      </form>

      {renderSection('header', 'Primary Header Navbar Links', nav.headerLinks)}
      {renderSection('footer', 'Footer Navigation Links', nav.footerLinks)}
    </div>
  );
};
