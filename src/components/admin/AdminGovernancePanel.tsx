import React, { useState, useMemo } from 'react';
import {
  Trash2,
  RotateCcw,
  History,
  FileJson,
  FileSpreadsheet,
  Upload,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
} from 'lucide-react';
import type { CmsAuditLogEntry, CmsRecycleBinItem } from '../../types/cms';
import {
  applyValidatedCmsImport,
  emptyRecycleBin,
  permanentlyDeleteRecycleBinItem,
  purgePermanentlyRemovedRecords,
  restoreFromRecycleBin,
  PERMANENTLY_REMOVED_PROJECT_IDS,
  PERMANENTLY_REMOVED_ACHIEVEMENT_IDS,
  findPurgeableRecycleBinItems,
  type AdminCmsDataset,
} from '../../services/portfolioCms';
import {
  buildPortfolioCsvExport,
  buildPortfolioJsonExport,
  validateAndPreviewCmsImport,
  type ImportPreviewResult,
} from '../../utils/cmsImportExport';
import { AdminConfirmModal } from './AdminConfirmModal';

interface AdminGovernancePanelProps {
  mode: 'recycle_bin' | 'audit_logs' | 'data_management';
  dataset: AdminCmsDataset;
  onReload: () => Promise<void>;
  onNotify: (kind: 'success' | 'error', text: string) => void;
}

export const AdminGovernancePanel: React.FC<AdminGovernancePanelProps> = ({
  mode,
  dataset,
  onReload,
  onNotify,
}) => {
  const [busy, setBusy] = useState(false);
  const [confirmItem, setConfirmItem] = useState<CmsRecycleBinItem | null>(null);
  const [confirmEmptyAll, setConfirmEmptyAll] = useState(false);
  const [confirmPurgeOpen, setConfirmPurgeOpen] = useState(false);

  // Audit Log filters
  const [actionFilter, setActionFilter] = useState<string>('all');
  const [logSearch, setLogSearch] = useState('');

  // Import state
  const [rawImportText, setRawImportText] = useState('');
  const [skipDuplicates, setSkipDuplicates] = useState(false);
  const [preview, setPreview] = useState<ImportPreviewResult | null>(null);
  const [confirmImportOpen, setConfirmImportOpen] = useState(false);

  const downloadBlob = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const json = buildPortfolioJsonExport({
      siteConfig: dataset.siteConfig,
      designSettings: dataset.designSettings,
      navigation: dataset.navigation,
      pages: dataset.pages,
      sections: dataset.sections,
      projects: dataset.projects,
      skills: dataset.skills,
      experiences: dataset.experiences,
      education: dataset.education,
      certifications: dataset.certifications,
      achievements: dataset.achievements,
      linkedinUpdates: dataset.linkedinUpdates,
      activityFeed: dataset.activityFeed,
    });
    downloadBlob(json, `portfolio-cms-export-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
    onNotify('success', 'Downloaded complete structured CMS JSON export.');
  };

  const handleExportCsv = () => {
    const csv = buildPortfolioCsvExport({
      projects: dataset.projects,
      skills: dataset.skills,
      experiences: dataset.experiences,
      education: dataset.education,
      certifications: dataset.certifications,
      achievements: dataset.achievements,
      linkedinUpdates: dataset.linkedinUpdates,
      pages: dataset.pages,
      sections: dataset.sections,
    });
    downloadBlob(csv, `portfolio-cms-records-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8');
    onNotify('success', 'Downloaded structured CSV export of all CMS records.');
  };

  const handlePreviewImport = (text = rawImportText, skipDup = skipDuplicates) => {
    const res = validateAndPreviewCmsImport(
      text,
      {
        projects: dataset.projects,
        skills: dataset.skills,
        experiences: dataset.experiences,
        education: dataset.education,
        certifications: dataset.certifications,
        achievements: dataset.achievements,
        linkedinUpdates: dataset.linkedinUpdates,
        pages: dataset.pages,
        sections: dataset.sections,
      },
      { skipExistingDuplicates: skipDup }
    );
    setPreview(res);
  };

  const handleApplyImport = async () => {
    if (!preview || !preview.ok) return;
    setBusy(true);
    try {
      const count = await applyValidatedCmsImport(preview, dataset.siteConfig);
      setPreview(null);
      setRawImportText('');
      await onReload();
      onNotify('success', `Imported ${count} validated CMS records safely into Firestore.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to apply CMS import.');
    } finally {
      setBusy(false);
    }
  };

  const filteredLogs = useMemo(() => {
    return dataset.auditLogs.filter((log: CmsAuditLogEntry) => {
      if (actionFilter !== 'all' && log.actionType !== actionFilter) return false;
      if (logSearch.trim()) {
        const q = logSearch.toLowerCase();
        return (
          log.targetLabel.toLowerCase().includes(q) ||
          log.targetCollection.toLowerCase().includes(q) ||
          log.summary.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [dataset.auditLogs, actionFilter, logSearch]);

  // ==================== 1. RECYCLE BIN ====================
  if (mode === 'recycle_bin') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span>Recycle Bin ({dataset.recycleBin.length})</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Soft-deleted portfolio items are retained here so you can restore them cleanly or permanently erase them.
            </p>
          </div>
          {dataset.recycleBin.length > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmEmptyAll(true)}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
            >
              Empty Recycle Bin
            </button>
          )}
        </div>

        <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
          <strong>Safety Note:</strong> Permanently deleting or emptying items only removes CMS portfolio records stored in Firestore. It never deletes external GitHub repositories or LinkedIn posts.
        </div>

        <div className="space-y-3">
          {dataset.recycleBin.map((item) => (
            <div
              key={item.id}
              className="theme-card-surface p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                  <span className="font-bold text-slate-900 dark:text-white font-sans text-sm">
                    {item.title}
                  </span>
                  <span className="text-slate-400">·</span>
                  <span className="text-indigo-700 dark:text-indigo-400">{item.originalCollection}</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-500">Deleted {item.deletedAt.slice(0, 16).replace('T', ' ')}</span>
                </div>
                {item.summary && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 truncate">{item.summary}</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await restoreFromRecycleBin(item, dataset.siteConfig);
                      await onReload();
                      onNotify('success', `Restored "${item.title}" to ${item.originalCollection}.`);
                    } catch (err) {
                      onNotify('error', err instanceof Error ? err.message : 'Restore failed.');
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="theme-btn-cyan px-3 py-1.5 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmItem(item)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                >
                  Delete Forever
                </button>
              </div>
            </div>
          ))}

          {dataset.recycleBin.length === 0 && (
            <div className="theme-card-surface p-8 rounded-xl text-center text-xs text-slate-600 dark:text-slate-400">
              Recycle Bin is empty. Deleted items from Projects, Pages, Sections, Experience, Education, Certifications, Skills, and Achievements appear here automatically.
            </div>
          )}
        </div>

        <AdminConfirmModal
          isOpen={Boolean(confirmItem)}
          danger
          title="Permanently Delete Item?"
          message={`"${confirmItem?.title}" will be permanently removed from Firestore Recycle Bin and cannot be restored.`}
          confirmLabel="Delete Forever"
          onConfirm={async () => {
            if (!confirmItem) return;
            const target = confirmItem;
            setConfirmItem(null);
            setBusy(true);
            try {
              await permanentlyDeleteRecycleBinItem(target);
              await onReload();
              onNotify('success', `Permanently deleted "${target.title}".`);
            } catch (err) {
              onNotify('error', err instanceof Error ? err.message : 'Delete failed.');
            } finally {
              setBusy(false);
            }
          }}
          onCancel={() => setConfirmItem(null)}
        />

        <AdminConfirmModal
          isOpen={confirmEmptyAll}
          danger
          title="Empty Entire Recycle Bin?"
          message={`This will permanently erase all ${dataset.recycleBin.length} items from the Recycle Bin. We strongly recommend exporting a JSON backup before emptying.`}
          extraActionLabel="Export JSON Backup First"
          onExtraAction={handleExportJson}
          confirmLabel="Empty All Permanently"
          onConfirm={async () => {
            setConfirmEmptyAll(false);
            setBusy(true);
            try {
              await emptyRecycleBin(dataset.recycleBin);
              await onReload();
              onNotify('success', 'Emptied Recycle Bin permanently.');
            } catch (err) {
              onNotify('error', err instanceof Error ? err.message : 'Failed to empty bin.');
            } finally {
              setBusy(false);
            }
          }}
          onCancel={() => setConfirmEmptyAll(false)}
        />
      </div>
    );
  }

  // ==================== 2. AUDIT HISTORY ====================
  if (mode === 'audit_logs') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <History className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span>Owner Activity &amp; Audit History ({filteredLogs.length})</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Immutable audit log recording CMS publishes, soft deletes, restorations, imports, and design updates.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              placeholder="Search action or label..."
              className="px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            />
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-mono rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            >
              <option value="all">All Actions</option>
              <option value="create">create</option>
              <option value="update">update</option>
              <option value="publish">publish</option>
              <option value="hide">hide</option>
              <option value="soft_delete">soft_delete</option>
              <option value="restore">restore</option>
              <option value="permanent_delete">permanent_delete</option>
              <option value="design_update">design_update</option>
              <option value="design_reset">design_reset</option>
              <option value="import">import</option>
              <option value="seed">seed</option>
            </select>
          </div>
        </div>

        <div className="theme-card-surface rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-mono">
              <tr>
                <th className="p-3.5">Timestamp</th>
                <th className="p-3.5">Action</th>
                <th className="p-3.5">Collection</th>
                <th className="p-3.5">Target &amp; Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
              {filteredLogs.slice(0, 80).map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/50">
                  <td className="p-3.5 font-mono whitespace-nowrap text-slate-500">
                    {log.createdAt.slice(0, 19).replace('T', ' ')}
                  </td>
                  <td className="p-3.5 font-mono font-semibold text-indigo-700 dark:text-indigo-400">
                    {log.actionType}
                  </td>
                  <td className="p-3.5 font-mono text-slate-600 dark:text-slate-300">
                    {log.targetCollection}
                  </td>
                  <td className="p-3.5">
                    <div className="font-semibold text-slate-900 dark:text-white">{log.targetLabel}</div>
                    <div className="text-slate-600 dark:text-slate-400">{log.summary}</div>
                  </td>
                </tr>
              ))}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-slate-500">
                    No audit log entries match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ==================== 3. DATA MANAGEMENT (IMPORT / EXPORT) ====================
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <FileJson className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          <span>Data Export &amp; Validated Import</span>
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
          Download full structured JSON backups, export spreadsheet-ready CSV summaries, or dry-run &amp; import verified CMS JSON bundles.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="theme-card-surface p-5 rounded-2xl space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <FileJson className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>Full JSON Portfolio Bundle</span>
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Includes Site Config, Design Tokens, Navigation, Custom Pages, Sections, Projects, Skills, Experience, Education, Certifications, Achievements, and LinkedIn posts.
          </p>
          <button type="button" onClick={handleExportJson} className="theme-btn-primary px-4 py-2 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer">
            <FileJson className="w-4 h-4" />
            <span>Download Full JSON Export</span>
          </button>
        </div>

        <div className="theme-card-surface p-5 rounded-2xl space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <span>Structured CSV Records Export</span>
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Downloads a normalized CSV spreadsheet across all primary CMS collections for offline auditing or reporting.
          </p>
          <button type="button" onClick={handleExportCsv} className="theme-btn-cyan px-4 py-2 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer">
            <FileSpreadsheet className="w-4 h-4" />
            <span>Download CSV Export</span>
          </button>
        </div>
      </div>

      {/* Permanent Cleanup of Removed Legacy Records */}
      <div className="theme-card-surface p-5 rounded-2xl border border-rose-200 dark:border-rose-900/60 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <span>Purge Permanently Removed Records</span>
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Deletes any lingering remote Firestore copies of{' '}
              <span className="font-mono text-[11px]">
                {[...PERMANENTLY_REMOVED_PROJECT_IDS, ...PERMANENTLY_REMOVED_ACHIEVEMENT_IDS].join(', ')}
              </span>
              , clears matching Recycle Bin entries ({findPurgeableRecycleBinItems(dataset.recycleBin).length}), and syncs{' '}
              <span className="font-mono text-[11px]">cmsSiteConfig/main</span> (<span className="font-mono text-[11px]">suppressedIds</span> &amp; Featured Case Studies stat).
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirmPurgeOpen(true)}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white cursor-pointer disabled:opacity-40 shrink-0"
          >
            {busy ? 'Purging...' : 'Purge Removed Records'}
          </button>
        </div>
      </div>

      {/* Schema-Validated JSON Import */}
      <div className="theme-card-surface p-6 rounded-2xl space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold">Schema-Validated JSON Import (Dry-Run First)</h3>
            <p className="text-slate-600 dark:text-slate-400 mt-0.5">
              Validates schemas, sanitizes URLs, checks duplicate IDs, and previews exact counts before writing a single record.
            </p>
          </div>
          <label className="theme-btn-secondary px-3.5 py-2 rounded-lg font-semibold gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>Load .json File</span>
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                f.text().then((txt) => {
                  setRawImportText(txt);
                  handlePreviewImport(txt, skipDuplicates);
                });
              }}
            />
          </label>
        </div>

        <textarea
          rows={6}
          value={rawImportText}
          onChange={(e) => {
            setRawImportText(e.target.value);
            setPreview(null);
          }}
          placeholder='Paste exported portfolio JSON bundle here, or click "Load .json File" above...'
          className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono text-[11px]"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={skipDuplicates}
              onChange={(e) => {
                const next = e.target.checked;
                setSkipDuplicates(next);
                if (rawImportText.trim()) handlePreviewImport(rawImportText, next);
              }}
            />
            <span>Non-destructive mode: skip existing record IDs instead of updating</span>
          </label>

          <button
            type="button"
            disabled={!rawImportText.trim()}
            onClick={() => handlePreviewImport()}
            className="theme-btn-secondary px-4 py-2 rounded-lg font-semibold cursor-pointer disabled:opacity-40"
          >
            Run Schema Validation &amp; Dry-Run Preview
          </button>
        </div>

        {preview && (
          <div className="p-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 space-y-3">
            {preview.fatalError ? (
              <div className="flex items-start gap-2 text-rose-700 dark:text-rose-400 font-semibold">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{preview.fatalError}</span>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 font-bold text-sm">
                    {preview.ok ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    )}
                    <span>Dry-Run Validation Summary</span>
                  </div>
                  <div className="flex flex-wrap gap-3 font-mono">
                    <span className="text-emerald-700 dark:text-emerald-400">New: {preview.summary.newRecords}</span>
                    <span className="text-indigo-700 dark:text-indigo-400">Updates: {preview.summary.updatedRecords}</span>
                    <span className="text-slate-500">Skipped: {preview.summary.duplicateSkipped}</span>
                    <span className={preview.summary.invalidCount > 0 ? 'text-rose-600 font-bold' : 'text-slate-500'}>
                      Invalid: {preview.summary.invalidCount}
                    </span>
                  </div>
                </div>

                {preview.invalidRecords.length > 0 && (
                  <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 space-y-1 max-h-36 overflow-y-auto">
                    <div className="font-semibold text-rose-700 dark:text-rose-300">Rejected Invalid Records:</div>
                    {preview.invalidRecords.map((inv, idx) => (
                      <div key={idx} className="font-mono text-[11px] text-rose-700 dark:text-rose-300">
                        [{inv.collection} #{inv.index}{inv.id ? ` (${inv.id})` : ''}] {inv.reason}
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    disabled={!preview.ok || busy}
                    onClick={() => setConfirmImportOpen(true)}
                    className="theme-btn-primary px-5 py-2 rounded-lg font-semibold cursor-pointer disabled:opacity-40"
                  >
                    {busy ? 'Importing...' : `Apply Import (${preview.summary.totalValidRecords} records)`}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <AdminConfirmModal
        isOpen={confirmImportOpen && Boolean(preview?.ok)}
        title="Confirm CMS JSON Import"
        message={
          preview
            ? `This will write ${preview.summary.newRecords} new and ${preview.summary.updatedRecords} updated records into Firestore (${preview.summary.duplicateSkipped} skipped). We recommend exporting a JSON backup first.`
            : ''
        }
        extraActionLabel="Export Backup First"
        onExtraAction={handleExportJson}
        confirmLabel="Confirm & Import"
        onConfirm={() => {
          setConfirmImportOpen(false);
          void handleApplyImport();
        }}
        onCancel={() => setConfirmImportOpen(false)}
      />

      <AdminConfirmModal
        isOpen={confirmPurgeOpen}
        danger
        title="Purge Permanently Removed Firestore Records?"
        message={`This will permanently delete cmsProjects/${PERMANENTLY_REMOVED_PROJECT_IDS.join(', cmsProjects/')}, cmsAchievements/${PERMANENTLY_REMOVED_ACHIEVEMENT_IDS.join(', cmsAchievements/')}, matching Recycle Bin items, and sync cmsSiteConfig/main to the active project count.`}
        confirmLabel="Purge & Sync Now"
        onConfirm={async () => {
          setConfirmPurgeOpen(false);
          setBusy(true);
          try {
            const res = await purgePermanentlyRemovedRecords(dataset.siteConfig, dataset.recycleBin);
            await onReload();
            onNotify(
              'success',
              `Purged ${res.deletedProjectIds.length} project IDs, ${res.deletedAchievementIds.length} achievement ID, and ${res.deletedRecycleBinCount} Recycle Bin item(s). Featured Case Studies synced to ${res.activeProjectsCount}.`
            );
          } catch (err) {
            onNotify('error', err instanceof Error ? err.message : 'Failed to purge removed records.');
          } finally {
            setBusy(false);
          }
        }}
        onCancel={() => setConfirmPurgeOpen(false)}
      />
    </div>
  );
};
