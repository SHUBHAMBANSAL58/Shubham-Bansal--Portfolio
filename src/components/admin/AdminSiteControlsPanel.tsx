import React, { useState, useEffect } from 'react';
import {
  Home,
  Share2,
  FileText,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Upload,
  FileDown,
  Check,
  AlertTriangle,
  Github,
  Megaphone,
} from 'lucide-react';
import type {
  HeroCtaButton,
  PortfolioSiteConfig,
  ResumeVersionItem,
  SocialLinkItem,
  SocialPlatform,
} from '../../types/cms';
import { auth } from '../../lib/firebase';
import { saveCmsSiteConfig } from '../../services/portfolioCms';

interface AdminSiteControlsPanelProps {
  mode: 'homepage' | 'footer_social' | 'resume';
  siteConfig: PortfolioSiteConfig;
  onReload: () => Promise<void>;
  onNotify: (kind: 'success' | 'error', text: string) => void;
  onDirtyChange: (dirty: boolean) => void;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const str = typeof reader.result === 'string' ? reader.result : '';
      const idx = str.indexOf(',');
      resolve(idx >= 0 ? str.slice(idx + 1) : str);
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

export const AdminSiteControlsPanel: React.FC<AdminSiteControlsPanelProps> = ({
  mode,
  siteConfig,
  onReload,
  onNotify,
  onDirtyChange,
}) => {
  const [form, setForm] = useState<PortfolioSiteConfig>(siteConfig);
  const [aboutTextLines, setAboutTextLines] = useState('');
  const [highlightsLines, setHighlightsLines] = useState('');
  const [focusStackCsv, setFocusStackCsv] = useState('');
  const [statsLines, setStatsLines] = useState('');
  const [saving, setSaving] = useState(false);

  // New external resume URL form
  const [newResumeLabel, setNewResumeLabel] = useState('');
  const [newResumeUrl, setNewResumeUrl] = useState('');
  const [githubCommitSupported, setGithubCommitSupported] = useState(false);

  useEffect(() => {
    setForm(siteConfig);
    setAboutTextLines((siteConfig.aboutDetailed || []).join('\n\n'));
    setHighlightsLines((siteConfig.aboutHighlights || []).join('\n'));
    setFocusStackCsv((siteConfig.heroFocusStack || []).join(', '));
    setStatsLines((siteConfig.stats || []).map((s) => `${s.label} | ${s.value}`).join('\n'));
    onDirtyChange(false);
  }, [siteConfig, onDirtyChange]);

  useEffect(() => {
    if (mode !== 'resume') return;
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setGithubCommitSupported(Boolean(d.githubAssetUploadSupported));
      })
      .catch(() => {});
  }, [mode]);

  const patchForm = (partial: Partial<PortfolioSiteConfig>) => {
    setForm((prev) => ({ ...prev, ...partial }));
    onDirtyChange(true);
  };

  const handleSaveHomepage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const nextStats = statsLines
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [label = '', value = ''] = line.split('|').map((p) => p.trim());
          return { label, value };
        })
        .filter((s) => s.label && s.value);

      const nextCfg: PortfolioSiteConfig = {
        ...form,
        aboutDetailed: aboutTextLines.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean),
        aboutHighlights: highlightsLines.split('\n').map((s) => s.trim()).filter(Boolean),
        heroFocusStack: focusStackCsv.split(',').map((s) => s.trim()).filter(Boolean),
        stats: nextStats.length > 0 ? nextStats : form.stats,
      };
      await saveCmsSiteConfig(nextCfg);
      onDirtyChange(false);
      await onReload();
      onNotify('success', 'Saved Homepage, Hero, Announcement Banner & About settings.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveFooterSocial = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanSocials = (form.socialLinks || []).map((item, idx) => ({
        ...item,
        displayOrder: idx + 1,
      }));
      await saveCmsSiteConfig({ ...form, socialLinks: cleanSocials });
      onDirtyChange(false);
      await onReload();
      onNotify('success', 'Saved Footer, Contact & Social Links settings.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save Footer & Social config.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadResume = async (file: File, target: 'local' | 'github') => {
    if (file.size > 2 * 1024 * 1024) {
      onNotify('error', 'Resume PDF must be 2 MB or smaller.');
      return;
    }
    const user = auth.currentUser;
    if (!user) return;
    setSaving(true);
    try {
      const base64 = await readFileAsBase64(file);
      const token = await user.getIdToken();
      const endpoint = target === 'github' ? '/api/admin/github/commit-asset' : '/api/admin/resume/upload';
      const bodyPayload =
        target === 'github'
          ? { filename: file.name, contentBase64: base64, folder: 'resumes' }
          : { filename: file.name, contentBase64: base64 };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(bodyPayload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Resume upload failed.');

      const newUrl = target === 'github' ? json.url : json.resumeUrl;
      const newVer: ResumeVersionItem = {
        id: `res_${Date.now()}`,
        label: target === 'github' ? `${file.name} (GitHub Repo)` : `${file.name} (Container Disk)`,
        url: newUrl,
        filename: json.filename || file.name,
        updatedAt: new Date().toISOString().slice(0, 10),
        sizeBytes: json.sizeBytes || file.size,
        storageType: target === 'github' ? 'github_repo' : 'local_ephemeral',
        isActive: true,
        visible: true,
      };
      const prevVersions = (form.resumeVersions || []).map((v) => ({ ...v, isActive: false }));
      const nextCfg: PortfolioSiteConfig = {
        ...form,
        resumeUrl: newVer.url,
        resumeFilename: newVer.filename,
        resumeSizeBytes: newVer.sizeBytes,
        resumeUpdatedAt: new Date().toISOString(),
        resumeVersions: [newVer, ...prevVersions],
      };
      await saveCmsSiteConfig(nextCfg);
      onDirtyChange(false);
      await onReload();
      onNotify('success', `Uploaded & activated new resume version (${newVer.filename}).`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Resume upload error.');
    } finally {
      setSaving(false);
    }
  };

  // ==================== 1. HOMEPAGE, HERO & ABOUT EDITOR ====================
  if (mode === 'homepage') {
    const ctas = form.heroCtas || [];
    const banner = form.announcementBanner || { enabled: false, text: '', linkText: '', linkUrl: '' };

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Home className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <span>Homepage, Hero, CTAs &amp; About Editor</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Control Hero headlines, Announcement Banner, CTA buttons, Engineering Focus card, Three.js background, About paragraphs, and Verified Stats.
          </p>
        </div>

        <form onSubmit={handleSaveHomepage} className="space-y-6 text-xs">
          {/* Announcement Banner */}
          <div className="theme-card-surface rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span>Top Announcement / Notice Banner</span>
              </h3>
              <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={banner.enabled}
                  onChange={(e) =>
                    patchForm({
                      announcementBanner: { ...banner, enabled: e.target.checked },
                    })
                  }
                />
                <span>Show Banner Live</span>
              </label>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Banner Message"
                value={banner.text}
                onChange={(e) =>
                  patchForm({ announcementBanner: { ...banner, text: e.target.value } })
                }
                className="md:col-span-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              />
              <input
                type="text"
                placeholder="Link Label (optional)"
                value={banner.linkText || ''}
                onChange={(e) =>
                  patchForm({ announcementBanner: { ...banner, linkText: e.target.value } })
                }
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              />
              <input
                type="text"
                placeholder="Link URL or #section (optional)"
                value={banner.linkUrl || ''}
                onChange={(e) =>
                  patchForm({ announcementBanner: { ...banner, linkUrl: e.target.value } })
                }
                className="md:col-span-3 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
              />
            </div>
          </div>

          {/* Hero Identity & Visuals */}
          <div className="theme-card-surface rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-bold">Hero Content &amp; Focus Card</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-semibold block">Headline Greeting Prefix</label>
                <input
                  type="text"
                  value={form.heroHeadlinePrefix || "Hi, I'm"}
                  onChange={(e) => patchForm({ heroHeadlinePrefix: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">Full Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => patchForm({ name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">Hero Subtitle / Tagline</label>
                <input
                  type="text"
                  value={form.tagline}
                  onChange={(e) => patchForm({ tagline: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">Primary Role</label>
                <input
                  type="text"
                  value={form.role}
                  onChange={(e) => patchForm({ role: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="font-semibold block">Hero Summary / Intro Bio</label>
                <textarea
                  rows={2}
                  value={form.bio}
                  onChange={(e) => patchForm({ bio: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">Hero Visual Image Path / URL</label>
                <input
                  type="text"
                  value={form.heroImage}
                  onChange={(e) => patchForm({ heroImage: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    checked={form.heroShowThreeBg !== false}
                    onChange={(e) => patchForm({ heroShowThreeBg: e.target.checked })}
                  />
                  <span>Render Interactive 3D Particle Network in Hero</span>
                </label>
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">Focus Card Label</label>
                <input
                  type="text"
                  value={form.heroFocusLabel || 'Engineering Focus'}
                  onChange={(e) => patchForm({ heroFocusLabel: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">Focus Card Badge</label>
                <input
                  type="text"
                  value={form.heroFocusBadge || 'Full Stack & AI'}
                  onChange={(e) => patchForm({ heroFocusBadge: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="font-semibold block">Hero Stack Highlights (comma separated)</label>
                <input
                  type="text"
                  value={focusStackCsv}
                  onChange={(e) => {
                    setFocusStackCsv(e.target.value);
                    onDirtyChange(true);
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Hero CTAs Manager */}
          <div className="theme-card-surface rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Hero CTA Buttons ({ctas.length})</h3>
              <button
                type="button"
                onClick={() =>
                  patchForm({
                    heroCtas: [
                      ...ctas,
                      {
                        id: `cta_${Date.now()}`,
                        label: 'New Action',
                        href: '#projects',
                        actionType: 'scroll',
                        variant: 'secondary',
                        visible: true,
                      },
                    ],
                  })
                }
                className="theme-btn-cyan px-3 py-1.5 rounded-lg font-semibold gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add CTA</span>
              </button>
            </div>
            <div className="space-y-2.5">
              {ctas.map((cta, idx) => (
                <div key={cta.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={cta.label}
                    onChange={(e) => {
                      const copy = [...ctas];
                      copy[idx] = { ...cta, label: e.target.value };
                      patchForm({ heroCtas: copy });
                    }}
                    className="md:col-span-3 px-2.5 py-1.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-semibold"
                  />
                  <select
                    value={cta.actionType}
                    onChange={(e) => {
                      const copy = [...ctas];
                      copy[idx] = { ...cta, actionType: e.target.value as HeroCtaButton['actionType'] };
                      patchForm({ heroCtas: copy });
                    }}
                    className="md:col-span-2 px-2 py-1.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                  >
                    <option value="scroll">Scroll (#)</option>
                    <option value="external">External URL</option>
                    <option value="resume">Open Resume</option>
                    <option value="recruiter">Recruiter View</option>
                    <option value="command">Command Center</option>
                  </select>
                  <input
                    type="text"
                    value={cta.href}
                    onChange={(e) => {
                      const copy = [...ctas];
                      copy[idx] = { ...cta, href: e.target.value };
                      patchForm({ heroCtas: copy });
                    }}
                    className="md:col-span-3 px-2.5 py-1.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono"
                  />
                  <select
                    value={cta.variant}
                    onChange={(e) => {
                      const copy = [...ctas];
                      copy[idx] = { ...cta, variant: e.target.value as HeroCtaButton['variant'] };
                      patchForm({ heroCtas: copy });
                    }}
                    className="md:col-span-2 px-2 py-1.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                  >
                    <option value="primary">Primary</option>
                    <option value="secondary">Secondary</option>
                    <option value="ghost">Ghost</option>
                    <option value="cyan">Cyan Accent</option>
                  </select>
                  <div className="md:col-span-2 flex items-center justify-end gap-2">
                    <label className="inline-flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cta.visible}
                        onChange={(e) => {
                          const copy = [...ctas];
                          copy[idx] = { ...cta, visible: e.target.checked };
                          patchForm({ heroCtas: copy });
                        }}
                      />
                      <span>Show</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => patchForm({ heroCtas: ctas.filter((_, i) => i !== idx) })}
                      className="p-1 text-rose-600 cursor-pointer"
                      aria-label={`Remove CTA ${cta.label}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* About & Stats */}
          <div className="theme-card-surface rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-bold">About Story, Highlights &amp; Verified Metrics</h3>
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="font-semibold block">About Narrative Paragraphs (separate with blank line)</label>
                <textarea
                  rows={4}
                  value={aboutTextLines}
                  onChange={(e) => {
                    setAboutTextLines(e.target.value);
                    onDirtyChange(true);
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">About Focus Highlights (one bullet per line)</label>
                <textarea
                  rows={3}
                  value={highlightsLines}
                  onChange={(e) => {
                    setHighlightsLines(e.target.value);
                    onDirtyChange(true);
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">About Verified Stats (<code className="font-mono">Label | Value</code> per line)</label>
                <textarea
                  rows={3}
                  value={statsLines}
                  onChange={(e) => {
                    setStatsLines(e.target.value);
                    onDirtyChange(true);
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={saving} className="theme-btn-primary px-5 py-2.5 rounded-lg font-semibold gap-1.5 cursor-pointer">
                <Check className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save Homepage & About'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    );
  }

  // ==================== 2. FOOTER, CONTACT & SOCIAL LINKS ====================
  if (mode === 'footer_social') {
    const socials = form.socialLinks || [];
    const moveSocial = (idx: number, dir: -1 | 1) => {
      const target = idx + dir;
      if (target < 0 || target >= socials.length) return;
      const copy = [...socials];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      patchForm({ socialLinks: copy.map((s, i) => ({ ...s, displayOrder: i + 1 })) });
    };

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Share2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <span>Footer, Contact Info &amp; Social Links</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Manage public contact details, availability messaging, copyright text, and customizable Social Links across Hero, Contact, and Footer.
          </p>
        </div>

        <form onSubmit={handleSaveFooterSocial} className="space-y-6 text-xs">
          <div className="theme-card-surface rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-bold">Contact Details &amp; Footer Copy</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-semibold block">Contact Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => patchForm({ email: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">Location</label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => patchForm({ location: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="font-semibold block">Contact Section Intro</label>
                <textarea
                  rows={2}
                  value={form.contactIntro || ''}
                  onChange={(e) => patchForm({ contactIntro: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="font-semibold block">Availability / Status Notice</label>
                <input
                  type="text"
                  value={form.contactAvailabilityNote || ''}
                  onChange={(e) => patchForm({ contactAvailabilityNote: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">Footer Subtitle / Tagline</label>
                <input
                  type="text"
                  value={form.footerDescription || ''}
                  onChange={(e) => patchForm({ footerDescription: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">Footer Copyright Text</label>
                <input
                  type="text"
                  value={form.footerCopyright || ''}
                  onChange={(e) => patchForm({ footerCopyright: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-4 pt-2">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.footerVisible !== false}
                  onChange={(e) => patchForm({ footerVisible: e.target.checked })}
                />
                <span>Show Footer Section</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.footerShowSocials !== false}
                  onChange={(e) => patchForm({ footerShowSocials: e.target.checked })}
                />
                <span>Show Social Icons in Footer</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.footerShowBackToTop !== false}
                  onChange={(e) => patchForm({ footerShowBackToTop: e.target.checked })}
                />
                <span>Show Back-to-Top Link</span>
              </label>
            </div>
          </div>

          <div className="theme-card-surface rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Social Links ({socials.length})</h3>
              <button
                type="button"
                onClick={() =>
                  patchForm({
                    socialLinks: [
                      ...socials,
                      {
                        id: `soc_${Date.now()}`,
                        label: 'Website',
                        platform: 'website',
                        url: 'https://',
                        visible: true,
                        displayOrder: socials.length + 1,
                      },
                    ],
                  })
                }
                className="theme-btn-cyan px-3 py-1.5 rounded-lg font-semibold gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Social Link</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {socials.map((soc, idx) => (
                <div key={soc.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                  <select
                    value={soc.platform}
                    onChange={(e) => {
                      const copy = [...socials];
                      copy[idx] = { ...soc, platform: e.target.value as SocialPlatform };
                      patchForm({ socialLinks: copy });
                    }}
                    className="md:col-span-2 px-2 py-1.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                  >
                    <option value="github">GitHub</option>
                    <option value="linkedin">LinkedIn</option>
                    <option value="google_skills">Google Skills</option>
                    <option value="email">Email</option>
                    <option value="website">Website</option>
                    <option value="twitter">X / Twitter</option>
                    <option value="youtube">YouTube</option>
                    <option value="other">Other</option>
                  </select>
                  <input
                    type="text"
                    value={soc.label}
                    onChange={(e) => {
                      const copy = [...socials];
                      copy[idx] = { ...soc, label: e.target.value };
                      patchForm({ socialLinks: copy });
                    }}
                    className="md:col-span-3 px-2.5 py-1.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-semibold"
                  />
                  <input
                    type="text"
                    value={soc.url}
                    onChange={(e) => {
                      const copy = [...socials];
                      copy[idx] = { ...soc, url: e.target.value };
                      patchForm({ socialLinks: copy });
                    }}
                    className="md:col-span-4 px-2.5 py-1.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono"
                  />
                  <div className="md:col-span-3 flex items-center justify-end gap-1.5">
                    <button type="button" disabled={idx === 0} onClick={() => moveSocial(idx, -1)} className="p-1.5 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40 cursor-pointer">
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button type="button" disabled={idx === socials.length - 1} onClick={() => moveSocial(idx, 1)} className="p-1.5 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40 cursor-pointer">
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <label className="inline-flex items-center gap-1 cursor-pointer px-1">
                      <input
                        type="checkbox"
                        checked={soc.visible}
                        onChange={(e) => {
                          const copy = [...socials];
                          copy[idx] = { ...soc, visible: e.target.checked };
                          patchForm({ socialLinks: copy });
                        }}
                      />
                      <span>Show</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => patchForm({ socialLinks: socials.filter((_, i) => i !== idx) })}
                      className="p-1 text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button type="submit" disabled={saving} className="theme-btn-primary px-5 py-2.5 rounded-lg font-semibold gap-1.5 cursor-pointer">
                <Check className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save Footer & Social Settings'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    );
  }

  // ==================== 3. MULTI-VERSION RESUME MANAGER ====================
  const versions = form.resumeVersions || [];

  const handleActivateVersion = async (ver: ResumeVersionItem) => {
    setSaving(true);
    try {
      const nextVersions = versions.map((v) => ({ ...v, isActive: v.id === ver.id }));
      await saveCmsSiteConfig({
        ...form,
        resumeUrl: ver.url,
        resumeFilename: ver.filename,
        resumeSizeBytes: ver.sizeBytes,
        resumeUpdatedAt: ver.updatedAt,
        resumeVersions: nextVersions,
      });
      await onReload();
      onNotify('success', `Activated resume version "${ver.label}".`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Activation failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <span>Resume &amp; Version History Manager</span>
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Upload, link, preview, version, or hide your active Resume PDF. Active file updates Resume buttons across Hero, Navbar, and Recruiter View.
          </p>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer p-2.5 rounded-xl theme-card-surface">
          <input
            type="checkbox"
            checked={form.resumeVisible}
            onChange={async (e) => {
              const nextVis = e.target.checked;
              patchForm({ resumeVisible: nextVis });
              await saveCmsSiteConfig({ ...form, resumeVisible: nextVis });
              await onReload();
              onNotify('success', nextVis ? 'Resume buttons shown publicly.' : 'Resume buttons hidden publicly.');
            }}
          />
          <span>Show Resume Download Publicly</span>
        </label>
      </div>

      {/* Zero-Cost Hosting Persistence Notice */}
      <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <strong>Zero-Cost Hosting Persistence Notice:</strong>
          <p>
            Local server uploads store PDFs in temporary container disk storage that may reset on Cloud Run redeploys. For 100% permanent URLs on ₹0/month hosting, paste a hosted PDF link (Google Drive / GitHub Releases) OR use &quot;Commit PDF to GitHub Repo&quot; when <code className="font-mono">GITHUB_TOKEN</code> is configured.
          </p>
        </div>
      </div>

      {/* Active Resume + Upload Actions */}
      <div className="theme-card-surface p-6 rounded-2xl space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-bold">Active Public Resume</div>
            <div className="font-mono text-slate-600 dark:text-slate-400 mt-1">
              {form.resumeFilename} · <a href={form.resumeUrl} target="_blank" rel="noreferrer" className="underline text-indigo-600 dark:text-indigo-400">{form.resumeUrl}</a>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {githubCommitSupported && (
              <label className="theme-btn-cyan px-3.5 py-2 font-semibold rounded-lg gap-1.5 cursor-pointer">
                <Github className="w-3.5 h-3.5" />
                <span>Commit PDF to GitHub Repo</span>
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleUploadResume(f, 'github');
                  }}
                />
              </label>
            )}
            <label className="theme-btn-primary px-3.5 py-2 font-semibold rounded-lg gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Local PDF (≤ 2 MB)</span>
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleUploadResume(f, 'local');
                }}
              />
            </label>
            <a href={form.resumeUrl} target="_blank" rel="noreferrer" className="theme-btn-secondary px-3 py-2 font-semibold rounded-lg gap-1.5">
              <FileDown className="w-3.5 h-3.5" />
              <span>Open PDF</span>
            </a>
          </div>
        </div>

        {/* Add Persistent External PDF URL */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
          <div className="md:col-span-4 space-y-1">
            <label className="font-semibold block">Version Label</label>
            <input
              type="text"
              placeholder="e.g. Full Stack v2 (2026)"
              value={newResumeLabel}
              onChange={(e) => setNewResumeLabel(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            />
          </div>
          <div className="md:col-span-6 space-y-1">
            <label className="font-semibold block">Persistent External PDF URL</label>
            <input
              type="url"
              placeholder="https://drive.google.com/... or https://raw.githubusercontent.com/..."
              value={newResumeUrl}
              onChange={(e) => setNewResumeUrl(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
            />
          </div>
          <button
            type="button"
            disabled={!newResumeLabel.trim() || !newResumeUrl.trim() || saving}
            onClick={async () => {
              const ver: ResumeVersionItem = {
                id: `res_${Date.now()}`,
                label: newResumeLabel.trim(),
                url: newResumeUrl.trim(),
                filename: `${newResumeLabel.trim().replace(/\s+/g, '_')}.pdf`,
                updatedAt: new Date().toISOString().slice(0, 10),
                sizeBytes: 0,
                storageType: 'external_url',
                isActive: true,
                visible: true,
              };
              const nextVersions = [ver, ...versions.map((v) => ({ ...v, isActive: false }))];
              await saveCmsSiteConfig({
                ...form,
                resumeUrl: ver.url,
                resumeFilename: ver.filename,
                resumeUpdatedAt: ver.updatedAt,
                resumeVersions: nextVersions,
              });
              setNewResumeLabel('');
              setNewResumeUrl('');
              await onReload();
              onNotify('success', `Saved & activated "${ver.label}".`);
            }}
            className="md:col-span-2 theme-btn-secondary py-2 px-3 rounded-lg font-semibold cursor-pointer disabled:opacity-40"
          >
            Add &amp; Activate
          </button>
        </div>
      </div>

      {/* Resume Versions List */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-bold">Saved Resume Versions ({versions.length})</h3>
        {versions.map((ver) => (
          <div key={ver.id} className="theme-card-surface p-4 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 font-mono">
                <span className="font-sans font-bold text-sm text-slate-900 dark:text-white">{ver.label}</span>
                {ver.isActive && (
                  <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                    ACTIVE
                  </span>
                )}
                <span className="text-slate-500">{ver.storageType}</span>
                <span className="text-slate-500">· {ver.updatedAt.slice(0, 10)}</span>
              </div>
              <div className="font-mono text-slate-500 truncate">{ver.url}</div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!ver.isActive && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleActivateVersion(ver)}
                  className="theme-btn-cyan px-3 py-1.5 rounded-lg font-semibold cursor-pointer"
                >
                  Set Active
                </button>
              )}
              {ver.id !== 'res_default' && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={async () => {
                    const remaining = versions.filter((v) => v.id !== ver.id);
                    await saveCmsSiteConfig({ ...form, resumeVersions: remaining });
                    await onReload();
                    onNotify('success', `Removed version "${ver.label}".`);
                  }}
                  className="p-1.5 text-rose-600 rounded-lg cursor-pointer"
                  aria-label={`Delete ${ver.label}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
