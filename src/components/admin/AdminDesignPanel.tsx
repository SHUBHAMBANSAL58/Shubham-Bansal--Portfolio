import React, { useState, useEffect, useMemo } from 'react';
import {
  Palette,
  RotateCcw,
  Check,
  Eye,
  Sparkles,
  Wand2,
  History,
  BookmarkPlus,
  Trash2,
  Play,
} from 'lucide-react';
import type {
  AnimationIntensity,
  BackgroundMode,
  CmsDesignSettings,
  CmsSnapshot,
  ThreeScenePreset,
} from '../../types/cms';
import { auth } from '../../lib/firebase';
import {
  BACKGROUND_MODE_OPTIONS,
  DEFAULT_DESIGN_SETTINGS,
  DESIGN_FONT_OPTIONS,
  DESIGN_HEADING_OPTIONS,
  DESIGN_PRESETS,
  THREE_SCENE_PRESET_OPTIONS,
  applyDesignSettingsToDocument,
  clampDesignPercentage,
  computeDesignCssVariables,
  resetIndividualDesignField,
  resolveDesignAnimationIntensity,
  resolveDesignBackgroundMode,
  resolveThreeScenePreset,
  sanitizeHexColor,
} from '../../utils/designTokens';
import {
  extractDesignRevisions,
  sanitizeAiDesignPatch,
  type DesignRevisionEntry,
} from '../../utils/portfolioIntelligence';
import {
  deleteDesignRevisionSnapshot,
  saveCmsDesignSettings,
  saveDesignRevisionSnapshot,
} from '../../services/portfolioCms';
import { AdminConfirmModal } from './AdminConfirmModal';

interface AdminDesignPanelProps {
  initialSettings: CmsDesignSettings;
  snapshots?: CmsSnapshot[];
  onReload: () => Promise<void>;
  onNotify: (kind: 'success' | 'error', text: string) => void;
  onDirtyChange: (dirty: boolean) => void;
}

const ANIMATION_INTENSITY_OPTIONS: {
  value: AnimationIntensity;
  label: string;
  desc: string;
}[] = [
  { value: 'full', label: 'Full', desc: 'All 3D motion & card tilt' },
  { value: 'balanced', label: 'Balanced', desc: 'Smooth motion & capped FPS' },
  { value: 'minimal', label: 'Minimal', desc: 'Essential feedback only' },
  { value: 'off', label: 'Off', desc: 'Static editorial canvas' },
];

export const AdminDesignPanel: React.FC<AdminDesignPanelProps> = ({
  initialSettings,
  snapshots = [],
  onReload,
  onNotify,
  onDirtyChange,
}) => {
  const [form, setForm] = useState<CmsDesignSettings>(initialSettings);
  const [previewDark, setPreviewDark] = useState(initialSettings.defaultTheme === 'dark');
  const [livePagePreview, setLivePagePreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingRevision, setSavingRevision] = useState(false);
  const [revisionLabel, setRevisionLabel] = useState('');
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [pendingRestoreRevision, setPendingRestoreRevision] = useState<DesignRevisionEntry | null>(null);

  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<{
    patch: Partial<CmsDesignSettings>;
    rationale: string;
    usedGemini: boolean;
  } | null>(null);

  const designRevisions = useMemo(
    () => extractDesignRevisions(snapshots, DEFAULT_DESIGN_SETTINGS),
    [snapshots]
  );

  useEffect(() => {
    setForm(initialSettings);
    onDirtyChange(false);
  }, [initialSettings, onDirtyChange]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const isDocDark = document.documentElement.classList.contains('dark');
    if (livePagePreview) {
      applyDesignSettingsToDocument(form, isDocDark);
      return () => {
        applyDesignSettingsToDocument(initialSettings, document.documentElement.classList.contains('dark'));
      };
    }
    applyDesignSettingsToDocument(initialSettings, isDocDark);
    return undefined;
  }, [livePagePreview, form, initialSettings]);

  const updateField = <K extends keyof CmsDesignSettings>(key: K, val: CmsDesignSettings[K]) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    onDirtyChange(true);
  };

  const applyPreset = (
    presetPatch: Partial<CmsDesignSettings>,
    presetName: string,
    enableLivePreview = false
  ) => {
    setForm((prev) => ({
      ...prev,
      ...presetPatch,
    }));
    onDirtyChange(true);
    if (enableLivePreview) {
      setLivePagePreview(true);
      onNotify(
        'success',
        `Previewing "${presetName}" live across the page. Save & Publish to persist for visitors.`
      );
    } else {
      onNotify('success', `Loaded "${presetName}" preset into editor draft. Save to publish.`);
    }
  };

  const handleIntensityChange = (nextIntensity: AnimationIntensity) => {
    setForm((prev) => ({
      ...prev,
      animationIntensity: nextIntensity,
      disableHeavyAnimations: nextIntensity === 'minimal' || nextIntensity === 'off',
      enableThreeBackground: nextIntensity === 'off' ? false : prev.enableThreeBackground,
    }));
    onDirtyChange(true);
  };

  const handleResetField = <K extends keyof CmsDesignSettings>(key: K) => {
    setForm((prev) => resetIndividualDesignField(prev, key));
    onDirtyChange(true);
  };

  const handleSuggestDesignTokens = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('Owner authentication required.');
      const token = await user.getIdToken();
      const res = await fetch('/api/admin/ai/design-suggest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          prompt: aiPrompt.trim(),
          currentDesign: form,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to generate design suggestion.');
      const safePatch = sanitizeAiDesignPatch(json.patch as Record<string, unknown>, form);
      setAiSuggestion({
        patch: safePatch,
        rationale: String(json.rationale || 'Suggested safe design token adjustments.'),
        usedGemini: Boolean(json.usedGemini),
      });
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Design assistant failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleApplyAiSuggestion = () => {
    if (!aiSuggestion) return;
    setForm((prev) => ({ ...prev, ...aiSuggestion.patch }));
    onDirtyChange(true);
    setAiSuggestion(null);
    onNotify('success', 'Applied AI token suggestion to draft. Review live preview and save.');
  };

  const previewVars = useMemo(() => computeDesignCssVariables(form, previewDark), [form, previewDark]);
  const activeIntensity = resolveDesignAnimationIntensity(form);
  const activeBackgroundMode = resolveDesignBackgroundMode(form);
  const activeThreePreset = resolveThreeScenePreset(form);
  const hasDraftChanges = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(initialSettings),
    [form, initialSettings]
  );

  const buildNormalizedSettings = (source: CmsDesignSettings): CmsDesignSettings => {
    const intensity = resolveDesignAnimationIntensity(source);
    const backgroundMode = resolveDesignBackgroundMode(source);
    const threeScenePreset = resolveThreeScenePreset(source);
    return {
      ...source,
      primaryColor: sanitizeHexColor(source.primaryColor, DEFAULT_DESIGN_SETTINGS.primaryColor),
      secondaryColor: sanitizeHexColor(source.secondaryColor, DEFAULT_DESIGN_SETTINGS.secondaryColor),
      accentColor: sanitizeHexColor(source.accentColor, DEFAULT_DESIGN_SETTINGS.accentColor),
      animationIntensity: intensity,
      backgroundMode,
      threeScenePreset,
      auroraIntensity: clampDesignPercentage(source.auroraIntensity, 75),
      particleIntensity: clampDesignPercentage(source.particleIntensity, 75),
      showBackgroundGrid: source.showBackgroundGrid !== false,
      enableCursorLighting: source.enableCursorLighting !== false,
      enableCardTilt: source.enableCardTilt !== false,
      enableScrollEffects: source.enableScrollEffects !== false,
      disableHeavyAnimations: intensity === 'minimal' || intensity === 'off',
      enableThreeBackground: intensity === 'off' ? false : source.enableThreeBackground,
    };
  };

  const handleRevertDraft = () => {
    setForm(initialSettings);
    setLivePagePreview(false);
    onDirtyChange(false);
    onNotify('success', 'Reverted unsaved design draft back to published settings.');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const normalized = buildNormalizedSettings(form);
      await saveCmsDesignSettings(normalized, false);
      try {
        await saveDesignRevisionSnapshot(
          normalized,
          revisionLabel.trim() || `Published · ${normalized.presetId || normalized.backgroundMode}`
        );
        setRevisionLabel('');
      } catch {
        // Non-blocking revision snapshot so publish still completes cleanly
      }
      setLivePagePreview(false);
      onDirtyChange(false);
      await onReload();
      onNotify('success', 'Published global Design Control Center tokens & recorded revision checkpoint.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save design settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRevisionCheckpoint = async () => {
    setSavingRevision(true);
    try {
      const normalized = buildNormalizedSettings(form);
      const customLabel =
        revisionLabel.trim() ||
        `Draft · ${normalized.presetId || `${normalized.backgroundMode} (${normalized.threeScenePreset})`}`;
      await saveDesignRevisionSnapshot(normalized, customLabel);
      setRevisionLabel('');
      await onReload();
      onNotify('success', `Saved design revision checkpoint "${customLabel}".`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save revision checkpoint.');
    } finally {
      setSavingRevision(false);
    }
  };

  const handleLoadRevisionToDraft = (rev: DesignRevisionEntry) => {
    setForm(rev.settings);
    onDirtyChange(true);
    onNotify('success', `Loaded revision "${rev.label}" into draft. Toggle Live Preview or Publish.`);
  };

  const handleConfirmRestoreRevision = async () => {
    if (!pendingRestoreRevision) return;
    const target = pendingRestoreRevision;
    setPendingRestoreRevision(null);
    setSaving(true);
    try {
      const normalized = buildNormalizedSettings(target.settings);
      await saveCmsDesignSettings(normalized, false);
      setForm(normalized);
      setLivePagePreview(false);
      onDirtyChange(false);
      await onReload();
      onNotify('success', `Restored and published revision "${target.label}".`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to restore design revision.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRevision = async (rev: DesignRevisionEntry) => {
    try {
      await deleteDesignRevisionSnapshot(rev.id);
      await onReload();
      onNotify('success', `Deleted revision checkpoint "${rev.label}".`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete revision checkpoint.');
    }
  };

  const handleRestoreDefaults = async () => {
    setConfirmResetAll(false);
    setSaving(true);
    try {
      await saveCmsDesignSettings({ ...DEFAULT_DESIGN_SETTINGS }, true);
      setForm({ ...DEFAULT_DESIGN_SETTINGS });
      setLivePagePreview(false);
      onDirtyChange(false);
      await onReload();
      onNotify('success', 'Restored default portfolio theme and published to Firestore.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to reset theme.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Palette className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <span>Design Control Center</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Apply curated presets, preview draft tokens live across the workspace, and roll back via revision checkpoints.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-testid="design-live-preview-toggle"
            onClick={() => setLivePagePreview((prev) => !prev)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg gap-1.5 inline-flex items-center border transition-colors cursor-pointer ${
              livePagePreview
                ? 'bg-cyan-600 text-white border-cyan-500 shadow-sm'
                : 'theme-btn-secondary'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{livePagePreview ? 'Live Page Preview: ON' : 'Preview Draft Live'}</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmResetAll(true)}
            className="theme-btn-secondary px-3.5 py-2 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restore Default Theme</span>
          </button>
        </div>
      </div>

      {/* Curated One-Click Presets */}
      <div className="theme-card-surface rounded-2xl p-5 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Curated Theme Presets ({DESIGN_PRESETS.length})
            </h3>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Inspect color tokens, 3D geometry preset, background atmosphere, and apply or preview live before publishing.
            </p>
          </div>
          <span className="font-mono text-[11px] text-slate-500">
            Active: {form.presetId || 'custom'}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {DESIGN_PRESETS.map((preset) => {
            const selected = form.presetId === preset.id;
            const pPrimary = preset.patch.primaryColor || '#4f46e5';
            const pSecondary = preset.patch.secondaryColor || '#06b6d4';
            const pAccent = preset.patch.accentColor || '#818cf8';
            const isLightPreset = preset.patch.defaultTheme === 'light';
            return (
              <div
                key={preset.id}
                className={`p-3.5 rounded-xl border text-left transition-all space-y-2.5 flex flex-col justify-between ${
                  selected
                    ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 ring-1 ring-indigo-500/40'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-indigo-400'
                }`}
              >
                <div className="space-y-2.5">
                  {/* Visual Mini-Swatch Banner */}
                  <div
                    style={{
                      background: isLightPreset
                        ? `linear-gradient(135deg, #f8fafc 0%, #e2e8f0 60%, ${pPrimary}22 100%)`
                        : `linear-gradient(135deg, #050816 0%, #0f172a 65%, ${pPrimary}44 100%)`,
                    }}
                    className="h-12 rounded-lg border border-slate-300/60 dark:border-slate-700/60 p-2 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        style={{ backgroundColor: pPrimary }}
                        className="w-4 h-4 rounded-sm border border-white/25"
                      />
                      <span
                        style={{ backgroundColor: pSecondary }}
                        className="w-4 h-4 rounded-sm border border-white/25"
                      />
                      <span
                        style={{ backgroundColor: pAccent }}
                        className="w-4 h-4 rounded-sm border border-white/25"
                      />
                    </div>
                    <span
                      className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                        isLightPreset
                          ? 'bg-white/90 text-slate-800 border border-slate-300'
                          : 'bg-slate-900/90 text-cyan-300 border border-slate-700'
                      }`}
                    >
                      {preset.badgeLabel}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">{preset.name}</span>
                    {selected && <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-cyan-400 shrink-0" />}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                    {preset.subtitle}
                  </p>
                  <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                    BG: {preset.patch.backgroundMode || 'cosmic'} · 3D: {preset.patch.threeScenePreset || 'orbital_core'} ·{' '}
                    {preset.patch.cardStyle || 'glass'}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => applyPreset(preset.patch, preset.name, false)}
                    className="flex-1 theme-btn-secondary py-1.5 px-2.5 text-[11px] font-semibold rounded-lg cursor-pointer"
                  >
                    Apply to Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset(preset.patch, preset.name, true)}
                    className="theme-btn-cyan py-1.5 px-2.5 text-[11px] font-semibold rounded-lg gap-1 inline-flex items-center cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    <span>Preview Live</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* AI Design Token Assistant */}
      <div className="theme-card-surface rounded-2xl p-5 space-y-3 text-xs">
        <div className="flex items-center gap-2">
          <Wand2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            AI Design Token Assistant
          </h3>
        </div>
        <form onSubmit={handleSuggestDesignTokens} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder='Describe a vibe, e.g. "cyber telemetry with sharp edges and balanced motion" or "clean light editorial studio"'
            className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
          />
          <button
            type="submit"
            disabled={aiLoading || !aiPrompt.trim()}
            className="theme-btn-cyan px-4 py-2 font-semibold rounded-xl gap-1.5 cursor-pointer shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{aiLoading ? 'Synthesizing...' : 'Suggest Tokens'}</span>
          </button>
        </form>

        {aiSuggestion && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-indigo-300 dark:border-indigo-700/70 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-slate-900 dark:text-white">
                {aiSuggestion.rationale}
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                {aiSuggestion.usedGemini ? 'Gemini AI' : 'Local Rule Engine'}
              </span>
            </div>
            <div className="flex flex-wrap gap-2 font-mono text-[11px]">
              {Object.entries(aiSuggestion.patch).map(([k, v]) => (
                <span
                  key={k}
                  className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                >
                  {k}: {String(v)}
                </span>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAiSuggestion(null)}
                className="theme-btn-secondary px-3 py-1.5 rounded-lg cursor-pointer"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={handleApplyAiSuggestion}
                className="theme-btn-primary px-4 py-1.5 font-semibold rounded-lg cursor-pointer"
              >
                Apply Suggestion
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSave} className="xl:col-span-7 theme-card-surface rounded-2xl p-6 space-y-5 text-xs">
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Brand Color Tokens</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {([
                ['primaryColor', 'Primary Color'],
                ['secondaryColor', 'Secondary Accent'],
                ['accentColor', 'Highlight Accent'],
              ] as const).map(([key, label]) => (
                <div key={key} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold">{label}</label>
                    <button
                      type="button"
                      onClick={() => handleResetField(key)}
                      className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label={label}
                      value={sanitizeHexColor(form[key], DEFAULT_DESIGN_SETTINGS[key])}
                      onChange={(e) => updateField(key, e.target.value)}
                      className="w-9 h-8 rounded cursor-pointer border-0 bg-transparent"
                    />
                    <input
                      type="text"
                      value={form[key]}
                      onChange={(e) => updateField(key, e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-semibold">Body Font Family</label>
                <button type="button" onClick={() => handleResetField('fontFamily')} className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
                  Reset
                </button>
              </div>
              <select
                value={form.fontFamily}
                onChange={(e) => updateField('fontFamily', e.target.value as CmsDesignSettings['fontFamily'])}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              >
                {DESIGN_FONT_OPTIONS.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-semibold">Heading Font Family</label>
                <button type="button" onClick={() => handleResetField('headingFont')} className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
                  Reset
                </button>
              </div>
              <select
                value={form.headingFont}
                onChange={(e) => updateField('headingFont', e.target.value as CmsDesignSettings['headingFont'])}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              >
                {DESIGN_HEADING_OPTIONS.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-semibold">Font Scale</label>
                <button type="button" onClick={() => handleResetField('fontScale')} className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
                  Reset
                </button>
              </div>
              <select
                value={form.fontScale}
                onChange={(e) => updateField('fontScale', e.target.value as CmsDesignSettings['fontScale'])}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              >
                <option value="compact">Compact (15px base)</option>
                <option value="standard">Standard (16px base)</option>
                <option value="comfortable">Comfortable (17.1px base)</option>
              </select>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-semibold">Spacing Density</label>
                <button type="button" onClick={() => handleResetField('spacingDensity')} className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
                  Reset
                </button>
              </div>
              <select
                value={form.spacingDensity}
                onChange={(e) => updateField('spacingDensity', e.target.value as CmsDesignSettings['spacingDensity'])}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              >
                <option value="compact">Compact</option>
                <option value="normal">Normal</option>
                <option value="spacious">Spacious</option>
              </select>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-semibold">Card Style</label>
                <button type="button" onClick={() => handleResetField('cardStyle')} className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
                  Reset
                </button>
              </div>
              <select
                value={form.cardStyle}
                onChange={(e) => updateField('cardStyle', e.target.value as CmsDesignSettings['cardStyle'])}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              >
                <option value="glass">Translucent Glass</option>
                <option value="solid">Solid Elevated</option>
                <option value="bordered">Sharp Bordered</option>
              </select>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-semibold">Card Corner Radius</label>
                <button type="button" onClick={() => handleResetField('cardRadius')} className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
                  Reset
                </button>
              </div>
              <select
                value={form.cardRadius}
                onChange={(e) => updateField('cardRadius', e.target.value as CmsDesignSettings['cardRadius'])}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              >
                <option value="sharp">Sharp (4px)</option>
                <option value="medium">Medium (10px)</option>
                <option value="rounded">Rounded (16px)</option>
              </select>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-semibold">Button Corner Style</label>
                <button type="button" onClick={() => handleResetField('buttonStyle')} className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
                  Reset
                </button>
              </div>
              <select
                value={form.buttonStyle}
                onChange={(e) => updateField('buttonStyle', e.target.value as CmsDesignSettings['buttonStyle'])}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              >
                <option value="rounded">Rounded</option>
                <option value="square">Square</option>
                <option value="pill">Pill</option>
              </select>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-semibold">Default Theme Mode</label>
                <button type="button" onClick={() => handleResetField('defaultTheme')} className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
                  Reset
                </button>
              </div>
              <select
                value={form.defaultTheme}
                onChange={(e) => updateField('defaultTheme', e.target.value as CmsDesignSettings['defaultTheme'])}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              >
                <option value="dark">Dark Mode</option>
                <option value="light">Light Mode</option>
              </select>
            </div>
          </div>

          {/* Background Atmosphere Mode */}
          <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="font-semibold">Global Background Atmosphere</label>
              <button
                type="button"
                onClick={() => handleResetField('backgroundMode')}
                className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Reset
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {BACKGROUND_MODE_OPTIONS.map((opt) => {
                const selected = activeBackgroundMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateField('backgroundMode', opt.id as BackgroundMode)}
                    className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950'
                    }`}
                  >
                    <div className="font-bold text-slate-900 dark:text-white">{opt.label}</div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                      {opt.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="font-semibold">Animation &amp; 3D Motion Intensity</label>
              <button
                type="button"
                onClick={() => handleIntensityChange('full')}
                className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Reset
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ANIMATION_INTENSITY_OPTIONS.map((opt) => {
                const selected = activeIntensity === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleIntensityChange(opt.value)}
                    className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950'
                    }`}
                  >
                    <div className="font-bold text-slate-900 dark:text-white">{opt.label}</div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>

            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.enableThreeBackground}
                onChange={(e) => {
                  const enabled = e.target.checked;
                  setForm((prev) => ({
                    ...prev,
                    enableThreeBackground: enabled,
                    animationIntensity:
                      enabled && prev.animationIntensity === 'off' ? 'minimal' : prev.animationIntensity,
                  }));
                  onDirtyChange(true);
                }}
              />
              <span className="font-semibold">Enable Three.js Hero Orbital Canvas</span>
            </label>
          </div>

          {/* 3D Scene Geometry & Micro-Interaction Controls */}
          <div className="space-y-4 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <label className="font-semibold">3D Hero Sculpture &amp; Atmosphere Studio</label>
              <button
                type="button"
                onClick={() => {
                  setForm((prev) => ({
                    ...prev,
                    threeScenePreset: DEFAULT_DESIGN_SETTINGS.threeScenePreset,
                    auroraIntensity: DEFAULT_DESIGN_SETTINGS.auroraIntensity,
                    particleIntensity: DEFAULT_DESIGN_SETTINGS.particleIntensity,
                    showBackgroundGrid: DEFAULT_DESIGN_SETTINGS.showBackgroundGrid,
                    enableCursorLighting: DEFAULT_DESIGN_SETTINGS.enableCursorLighting,
                    enableCardTilt: DEFAULT_DESIGN_SETTINGS.enableCardTilt,
                    enableScrollEffects: DEFAULT_DESIGN_SETTINGS.enableScrollEffects,
                  }));
                  onDirtyChange(true);
                }}
                className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Reset Studio Defaults
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {THREE_SCENE_PRESET_OPTIONS.map((opt) => {
                const selected = activeThreePreset === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateField('threeScenePreset', opt.id as ThreeScenePreset)}
                    className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950'
                    }`}
                  >
                    <div className="font-bold text-slate-900 dark:text-white">{opt.label}</div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                      {opt.description}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5 block">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">Aurora &amp; Diffraction Intensity</span>
                  <span className="font-mono text-indigo-600 dark:text-cyan-400 font-semibold">
                    {clampDesignPercentage(form.auroraIntensity, 75)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={clampDesignPercentage(form.auroraIntensity, 75)}
                  onChange={(e) => updateField('auroraIntensity', Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </label>

              <label className="space-y-1.5 block">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">Particle Field Density</span>
                  <span className="font-mono text-indigo-600 dark:text-cyan-400 font-semibold">
                    {clampDesignPercentage(form.particleIntensity, 75)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={clampDesignPercentage(form.particleIntensity, 75)}
                  onChange={(e) => updateField('particleIntensity', Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showBackgroundGrid !== false}
                  onChange={(e) => updateField('showBackgroundGrid', e.target.checked)}
                />
                <span className="font-medium">Show Perspective Grid</span>
              </label>

              <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.enableCursorLighting !== false}
                  onChange={(e) => updateField('enableCursorLighting', e.target.checked)}
                />
                <span className="font-medium">Cursor Spotlight Lighting</span>
              </label>

              <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.enableCardTilt !== false}
                  onChange={(e) => updateField('enableCardTilt', e.target.checked)}
                />
                <span className="font-medium">Interactive Card Tilt</span>
              </label>

              <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.enableScrollEffects !== false}
                  onChange={(e) => updateField('enableScrollEffects', e.target.checked)}
                />
                <span className="font-medium">Scroll-Linked Reveals</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
            {hasDraftChanges && (
              <button
                type="button"
                disabled={saving}
                onClick={handleRevertDraft}
                className="theme-btn-secondary px-4 py-2.5 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Revert Unsaved Draft</span>
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="theme-btn-primary px-5 py-2.5 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{saving ? 'Publishing...' : 'Save & Publish Design Settings'}</span>
            </button>
          </div>
        </form>

        {/* Live Design Preview Panel */}
        <div className="xl:col-span-5 space-y-3 sticky top-20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
              <Eye className="w-4 h-4" />
              <span>Live Token Preview</span>
            </span>
            <div className="flex items-center gap-1.5 text-[11px] font-mono">
              <button
                type="button"
                onClick={() => setPreviewDark(true)}
                className={`px-2.5 py-1 rounded border cursor-pointer ${
                  previewDark ? 'bg-indigo-600 text-white border-indigo-500' : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                Dark
              </button>
              <button
                type="button"
                onClick={() => setPreviewDark(false)}
                className={`px-2.5 py-1 rounded border cursor-pointer ${
                  !previewDark ? 'bg-indigo-600 text-white border-indigo-500' : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                Light
              </button>
            </div>
          </div>

          <div
            style={{
              ...previewVars,
              fontFamily: previewVars['--font-sans'],
              backgroundColor: previewDark ? '#030712' : '#f8fafc',
              color: previewDark ? '#f8fafc' : '#0f172a',
            } as React.CSSProperties}
            className="rounded-2xl p-6 border border-slate-300 dark:border-slate-800 space-y-4 transition-colors"
          >
            <div className="flex items-center gap-2 text-xs font-mono" style={{ color: previewVars['--text-cyan-accent'] }}>
              <Sparkles className="w-3.5 h-3.5" />
              <span>{form.headingFont} · {form.fontFamily}</span>
            </div>

            <div
              style={{
                borderRadius: previewVars['--cms-card-radius'],
                backgroundColor:
                  form.cardStyle === 'solid'
                    ? previewDark
                      ? '#0b1224'
                      : '#ffffff'
                    : previewDark
                      ? 'rgba(15, 23, 42, 0.85)'
                      : '#ffffff',
                border: `1px solid ${
                  form.cardStyle === 'bordered'
                    ? previewVars['--text-accent']
                    : previewDark
                      ? 'rgba(51, 65, 85, 0.7)'
                      : '#cbd5e1'
                }`,
              }}
              className="p-5 space-y-3 shadow-md"
            >
              <h4
                style={{ fontFamily: previewVars['--font-heading'] }}
                className="text-lg font-bold tracking-tight"
              >
                SkillSync AI Platform
              </h4>
              <p className="text-xs opacity-80 leading-relaxed">
                Previewing card corner radius ({form.cardRadius}), typography scale ({form.fontScale}), and surface style ({form.cardStyle}).
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <span
                  style={{
                    backgroundColor: previewVars['--btn-primary-bg'],
                    color: '#ffffff',
                    borderRadius: previewVars['--cms-btn-radius'],
                  }}
                  className="px-4 py-2 text-xs font-semibold inline-flex items-center"
                >
                  Primary CTA
                </span>
                <span
                  style={{
                    borderRadius: previewVars['--cms-btn-radius'],
                    border: `1px solid ${previewVars['--text-cyan-accent']}`,
                    color: previewVars['--text-cyan-accent'],
                  }}
                  className="px-3.5 py-2 text-xs font-semibold inline-flex items-center"
                >
                  Secondary Action
                </span>
              </div>
            </div>

            <div className="text-[11px] font-mono opacity-75">
              BG: {activeBackgroundMode} · 3D: {form.enableThreeBackground ? activeThreePreset : 'Off'} · Motion:{' '}
              {activeIntensity} · Density: {form.spacingDensity}
            </div>
          </div>
        </div>
      </div>

      {/* Design Revision History & Rollback */}
      <div className="theme-card-surface rounded-2xl p-5 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <History className="w-4 h-4 text-indigo-600 dark:text-cyan-400" />
              <span>Design Revision History &amp; Rollback ({designRevisions.length})</span>
            </h3>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
              Bookmark named design snapshots before experimenting or restore any prior published theme checkpoint.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={revisionLabel}
            onChange={(e) => setRevisionLabel(e.target.value)}
            placeholder="Optional revision label (e.g. 'Obsidian Aurora v2 · Crisp Grid')..."
            className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
          />
          <button
            type="button"
            disabled={savingRevision || saving}
            onClick={handleSaveRevisionCheckpoint}
            data-testid="design-save-revision"
            className="theme-btn-cyan px-4 py-2 font-semibold rounded-xl gap-1.5 inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>{savingRevision ? 'Saving...' : 'Save Named Revision'}</span>
          </button>
        </div>

        {designRevisions.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-800 text-slate-600 dark:text-slate-400 text-[11px]">
            No design revision checkpoints saved yet. Click <span className="font-semibold">Save Named Revision</span> or publish a design update to record your first checkpoint.
          </div>
        ) : (
          <div className="space-y-2.5">
            {designRevisions.map((rev) => {
              const revBg = resolveDesignBackgroundMode(rev.settings);
              const revThree = resolveThreeScenePreset(rev.settings);
              const formattedDate = rev.createdAt
                ? new Date(rev.createdAt).toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : 'Recent';
              return (
                <div
                  key={rev.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        style={{ backgroundColor: rev.settings.primaryColor }}
                        className="w-3.5 h-3.5 rounded-sm border border-white/25"
                      />
                      <span
                        style={{ backgroundColor: rev.settings.secondaryColor }}
                        className="w-3.5 h-3.5 rounded-sm border border-white/25"
                      />
                      <span
                        style={{ backgroundColor: rev.settings.accentColor }}
                        className="w-3.5 h-3.5 rounded-sm border border-white/25"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-white truncate">
                        {rev.label}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                        {formattedDate} · BG: {revBg} · 3D: {revThree} · {rev.settings.headingFont}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleLoadRevisionToDraft(rev)}
                      className="theme-btn-secondary px-3 py-1.5 text-[11px] font-semibold rounded-lg cursor-pointer"
                    >
                      Load to Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingRestoreRevision(rev)}
                      className="theme-btn-primary px-3 py-1.5 text-[11px] font-semibold rounded-lg cursor-pointer"
                    >
                      Restore &amp; Publish
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRevision(rev)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-rose-500 hover:border-rose-400/50 transition-colors cursor-pointer"
                      aria-label={`Delete revision ${rev.label}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <AdminConfirmModal
        isOpen={confirmResetAll}
        title="Restore Default Portfolio Theme?"
        message="This will revert all color tokens, fonts, card radii, button styles, spacing density, and animation settings back to their verified portfolio defaults."
        confirmLabel="Restore Defaults"
        onConfirm={handleRestoreDefaults}
        onCancel={() => setConfirmResetAll(false)}
      />

      <AdminConfirmModal
        isOpen={Boolean(pendingRestoreRevision)}
        title="Restore & Publish Design Revision?"
        message={
          pendingRestoreRevision
            ? `This will immediately publish "${pendingRestoreRevision.label}" (${pendingRestoreRevision.settings.primaryColor}, BG: ${resolveDesignBackgroundMode(pendingRestoreRevision.settings)}) as the live portfolio design.`
            : ''
        }
        confirmLabel="Restore & Publish"
        onConfirm={handleConfirmRestoreRevision}
        onCancel={() => setPendingRestoreRevision(null)}
      />
    </div>
  );
};
