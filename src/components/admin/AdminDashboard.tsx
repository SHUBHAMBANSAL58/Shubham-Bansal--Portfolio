import React, { useState, useEffect, useCallback } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import {
  ShieldAlert,
  LogOut,
  ArrowLeft,
  LayoutDashboard,
  Home,
  Layers,
  Code2,
  Github,
  Linkedin,
  Activity,
  Trophy,
  Award,
  Briefcase,
  GraduationCap,
  FileText,
  Navigation,
  Share2,
  Palette,
  Mail,
  Trash2,
  History,
  FileJson,
  Settings,
  Sun,
  Moon,
  Database,
  Download,
  RefreshCw,
  Check,
  Archive,
  Menu,
  X,
  ExternalLink,
  Sparkles,
  Search,
} from 'lucide-react';
import { auth, googleAuthProvider } from '../../lib/firebase';
import { OWNER_ADMIN_EMAIL } from '../../lib/adminConfig';
import { useCmsPortfolio } from '../../context/CmsContext';
import { useTheme } from '../../context/ThemeContext';
import {
  fetchAllAdminCms,
  saveCmsSiteConfig,
  seedFullBaselineToFirestore,
  updateContactMessageAdmin,
  deleteContactMessageAdmin,
  createAdminBackupSnapshot,
  type AdminCmsDataset,
} from '../../services/portfolioCms';
import type { ContactInquiryStatus, PortfolioSiteConfig, SectionVisibilityConfig } from '../../types/cms';
import { AdminContentPanels, type ContentAdminTab } from './AdminContentPanels';
import { AdminDesignPanel } from './AdminDesignPanel';
import { AdminPagesBuilderPanel } from './AdminPagesBuilderPanel';
import { AdminNavigationPanel } from './AdminNavigationPanel';
import { AdminSiteControlsPanel } from './AdminSiteControlsPanel';
import { AdminGovernancePanel } from './AdminGovernancePanel';
import { AdminAiCopilotPanel, type AuditTargetTab } from './AdminAiCopilotPanel';
import { AdminConfirmModal } from './AdminConfirmModal';
import { AdminIntegrationsPage } from './AdminIntegrationsPage';
import { formatAdminSyncError } from '../../utils/syncEngine';

type AdminTab =
  | 'overview'
  | 'integrations'
  | 'ai_copilot'
  | 'homepage'
  | 'pages_builder'
  | ContentAdminTab
  | 'resume'
  | 'navigation'
  | 'footer_social'
  | 'design'
  | 'inbox'
  | 'recycle_bin'
  | 'audit_logs'
  | 'data_management'
  | 'settings';

interface AdminDashboardProps {
  onNavigatePublic: () => void;
  initialTab?: 'overview' | 'integrations';
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onNavigatePublic,
  initialTab = 'overview',
}) => {
  const { authReady, currentUser, isOwnerAdmin, refreshPublicPortfolio } = useCmsPortfolio();
  const { isDark, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  useEffect(() => {
    if (initialTab === 'integrations') {
      setActiveTab('integrations');
    }
  }, [initialTab]);
  const [pendingTab, setPendingTab] = useState<AdminTab | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dataset, setDataset] = useState<AdminCmsDataset | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [notification, setNotification] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Settings SEO & Visibility form state
  const [profileForm, setProfileForm] = useState<PortfolioSiteConfig | null>(null);

  // Contact Inbox Filter
  const [inboxFilter, setInboxFilter] = useState<'all' | ContactInquiryStatus>('all');
  const [inboxSearch, setInboxSearch] = useState('');

  // Admin Command Palette (Alt+K)
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');

  const notify = useCallback((kind: 'success' | 'error', text: string) => {
    setNotification({
      kind,
      text: kind === 'error' ? formatAdminSyncError(text, 'Operation failed.') : text,
    });
  }, []);

  useEffect(() => {
    if (!isOwnerAdmin) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === 'Escape' && cmdOpen) {
        setCmdOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOwnerAdmin, cmdOpen]);

  // Warn on browser tab close if there are unsaved CMS edits
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const loadDataset = useCallback(async () => {
    if (!isOwnerAdmin) return;
    setLoadingData(true);
    try {
      const data = await fetchAllAdminCms();
      setDataset(data);
      setProfileForm(data.siteConfig);
      await refreshPublicPortfolio(true);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to load Admin CMS data.');
    } finally {
      setLoadingData(false);
    }
  }, [isOwnerAdmin, notify, refreshPublicPortfolio]);

  useEffect(() => {
    if (isOwnerAdmin) {
      void loadDataset();
    }
  }, [isOwnerAdmin, loadDataset]);

  const requestTabChange = (nextTab: AdminTab) => {
    if (nextTab === activeTab) {
      setSidebarOpen(false);
      return;
    }
    if (isDirty) {
      setPendingTab(nextTab);
    } else {
      setActiveTab(nextTab);
      setSidebarOpen(false);
      if (typeof window !== 'undefined') {
        const targetPath = nextTab === 'integrations' ? '/admin/integrations' : '/admin';
        if (window.location.pathname !== targetPath) {
          window.history.pushState({}, '', targetPath);
        }
      }
    }
  };

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      setAuthError(formatAdminSyncError(err, 'Google Sign-In failed.'));
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setDataset(null);
    setIsDirty(false);
  };

  const handleSeedBaseline = async () => {
    setLoadingData(true);
    try {
      await seedFullBaselineToFirestore();
      await loadDataset();
      notify('success', 'Initialized Firestore CMS collections with verified baseline portfolio records.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to initialize Firestore.');
    } finally {
      setLoadingData(false);
    }
  };

  const handleExportJsonBackup = async () => {
    if (!dataset) return;
    try {
      await createAdminBackupSnapshot(
        `Manual Export (${new Date().toISOString().slice(0, 10)})`,
        dataset,
        currentUser?.email || OWNER_ADMIN_EMAIL
      );
      const blob = new Blob([JSON.stringify(dataset, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `shubham-portfolio-cms-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      await loadDataset();
      notify('success', 'Saved snapshot in Firestore and downloaded JSON backup.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Backup export failed.');
    }
  };

  // ==================== AUTH GATE ====================
  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#030712] flex items-center justify-center p-6 text-sm font-mono text-slate-600 dark:text-slate-400">
        Verifying Owner Admin session...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#030712] flex items-center justify-center p-6">
        <div className="max-w-md w-full theme-card-surface rounded-2xl p-8 space-y-6 text-center">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800 mx-auto flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Owner Portfolio CMS</h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Private administrative workspace restricted strictly to verified portfolio owner credentials.
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {authError}
            </div>
          )}

          <div className="space-y-3">
            <button type="button" onClick={handleSignIn} className="theme-btn-primary w-full py-2.5 text-sm font-semibold rounded-xl cursor-pointer">
              Sign in with Google
            </button>
            <button type="button" onClick={onNavigatePublic} className="theme-btn-secondary w-full py-2 text-xs font-medium rounded-xl gap-1.5 cursor-pointer">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Public Portfolio</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isOwnerAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#030712] flex items-center justify-center p-6">
        <div className="max-w-md w-full theme-card-surface rounded-2xl p-8 space-y-5 text-center border-rose-400/50">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800 mx-auto flex items-center justify-center text-rose-600 dark:text-rose-400">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Access Denied</h1>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              Signed in as <span className="font-mono font-semibold">{currentUser.email || 'Unknown Account'}</span>.
              Only the verified portfolio owner ({OWNER_ADMIN_EMAIL}) is authorized to manage this CMS.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button type="button" onClick={handleSignOut} className="theme-btn-secondary flex-1 py-2 text-xs font-semibold rounded-xl gap-1.5 cursor-pointer">
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
            <button type="button" onClick={onNavigatePublic} className="theme-btn-primary flex-1 py-2 text-xs font-semibold rounded-xl gap-1.5 cursor-pointer">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Portfolio</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== AUTHORIZED OWNER ADMIN SHELL ====================
  const NAV_ITEMS: { id: AdminTab; label: string; icon: React.ElementType }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'integrations', label: 'Integrations & Sync', icon: RefreshCw },
    { id: 'ai_copilot', label: 'AI Copilot & Audit', icon: Sparkles },
    { id: 'homepage', label: 'Homepage & Hero', icon: Home },
    { id: 'pages_builder', label: 'Pages & Sections', icon: Layers },
    { id: 'projects', label: 'Projects', icon: Code2 },
    { id: 'skills', label: 'Skills', icon: Code2 },
    { id: 'experience', label: 'Experience', icon: Briefcase },
    { id: 'education', label: 'Education', icon: GraduationCap },
    { id: 'certifications', label: 'Certifications', icon: Award },
    { id: 'achievements', label: 'Achievements', icon: Trophy },
    { id: 'linkedin', label: 'LinkedIn Posts', icon: Linkedin },
    { id: 'github', label: 'GitHub Sync', icon: Github },
    { id: 'activity', label: 'Activity Feed', icon: Activity },
    { id: 'resume', label: 'Resume Manager', icon: FileText },
    { id: 'navigation', label: 'Navigation', icon: Navigation },
    { id: 'footer_social', label: 'Footer & Social', icon: Share2 },
    { id: 'design', label: 'Design Settings', icon: Palette },
    { id: 'inbox', label: 'Contact Inbox', icon: Mail },
    { id: 'recycle_bin', label: 'Recycle Bin', icon: Trash2 },
    { id: 'audit_logs', label: 'Audit History', icon: History },
    { id: 'data_management', label: 'Data Export/Import', icon: FileJson },
    { id: 'settings', label: 'Visibility & SEO', icon: Settings },
  ];

  const handleAuditNavigate = (targetTab: AuditTargetTab) => {
    if (targetTab === 'profile') {
      requestTabChange('settings');
      return;
    }
    requestTabChange(targetTab);
  };

  const unreadMessagesCount = dataset?.contactMessages.filter((m) => m.status === 'unread').length ?? 0;
  const recycleCount = dataset?.recycleBin.length ?? 0;

  const allStatusItems = dataset
    ? [
        ...dataset.projects,
        ...dataset.skills,
        ...dataset.experiences,
        ...dataset.education,
        ...dataset.certifications,
        ...dataset.achievements,
        ...dataset.linkedinUpdates,
        ...dataset.pages,
        ...dataset.sections,
      ]
    : [];
  const publishedCount = allStatusItems.filter((i) => i.status === 'published').length;
  const draftOrHiddenCount = allStatusItems.filter((i) => i.status === 'draft' || i.status === 'hidden').length;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#030712] text-slate-900 dark:text-slate-100 flex">
      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white dark:bg-[#070b18] border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 space-y-5 overflow-y-auto">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-700 to-cyan-700 text-white font-mono font-bold text-sm flex items-center justify-center">
                SB
              </span>
              <div>
                <span className="text-sm font-bold block">Owner CMS</span>
                <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400">
                  Admin Verified
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 text-slate-500"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => requestTabChange(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-xs font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'inbox' && unreadMessagesCount > 0 && (
                    <span className="text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded bg-cyan-600 text-white">
                      {unreadMessagesCount}
                    </span>
                  )}
                  {item.id === 'recycle_bin' && recycleCount > 0 && (
                    <span className="text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded bg-rose-600 text-white">
                      {recycleCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs">
          <button type="button" onClick={onNavigatePublic} className="theme-btn-secondary w-full py-2 rounded-lg gap-1.5 font-medium cursor-pointer">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>View Public Site</span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full py-2 rounded-lg border border-slate-200 dark:border-slate-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center justify-center gap-1.5 font-medium cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white/90 dark:bg-[#070b18]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-800"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono text-slate-600 dark:text-slate-400">
              Owner Control Center /{' '}
              <span className="text-slate-900 dark:text-white font-semibold capitalize">
                {activeTab.replace('_', ' ')}
              </span>
            </span>
            {isDirty && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                Unsaved edits
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCmdQuery('');
                setCmdOpen(true);
              }}
              className="theme-btn-secondary px-3 py-1.5 text-xs rounded-lg gap-1.5 cursor-pointer"
              title="Jump to CMS Tab or Action (Alt+K)"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Jump</span>
              <kbd className="hidden sm:inline text-[10px] font-mono px-1 rounded bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700">
                Alt+K
              </kbd>
            </button>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="theme-btn-secondary px-3 py-1.5 text-xs rounded-lg gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Live Site</span>
            </a>
            <button
              type="button"
              onClick={loadDataset}
              disabled={loadingData}
              className="theme-btn-secondary px-3 py-1.5 text-xs rounded-lg gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleExportJsonBackup}
              className="theme-btn-secondary px-3 py-1.5 text-xs rounded-lg gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Backup</span>
            </button>
            <button type="button" onClick={toggleTheme} aria-label="Toggle theme" className="theme-btn-secondary p-2 rounded-lg cursor-pointer">
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-700" />}
            </button>
          </div>
        </header>

        <main className="p-6 max-w-6xl w-full mx-auto space-y-6">
          {notification && (
            <div
              role={notification.kind === 'error' ? 'alert' : 'status'}
              className={`p-3.5 rounded-xl border text-xs font-medium flex items-start justify-between gap-3 ${
                notification.kind === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              }`}
            >
              <span className="min-w-0 break-words leading-relaxed">{notification.text}</span>
              <button type="button" onClick={() => setNotification(null)} className="underline shrink-0 cursor-pointer">
                Dismiss
              </button>
            </div>
          )}

          {!dataset ? (
            <div className="theme-card-surface p-8 rounded-2xl text-center text-sm font-mono text-slate-600 dark:text-slate-400">
              Loading portfolio CMS collections from Firestore...
            </div>
          ) : activeTab === 'overview' ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Owner Control Center Overview
                  </h1>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                    Signed in as {currentUser.email}. Every page, section, theme token, link, and record persists live in Firestore.
                  </p>
                </div>
                <button type="button" onClick={handleSeedBaseline} className="theme-btn-cyan px-4 py-2 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer">
                  <Database className="w-4 h-4" />
                  <span>Initialize / Sync Baseline to Firestore</span>
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="theme-card-surface p-5 rounded-xl">
                  <span className="text-xs font-mono text-slate-500">Published / Total Items</span>
                  <div className="text-2xl font-bold font-mono tabular-nums mt-1">
                    {publishedCount} <span className="text-xs font-normal text-slate-500">/ {allStatusItems.length}</span>
                  </div>
                  <div className="text-[11px] font-mono text-amber-600 dark:text-amber-400 mt-1">
                    {draftOrHiddenCount} draft / hidden
                  </div>
                </div>
                <div className="theme-card-surface p-5 rounded-xl">
                  <span className="text-xs font-mono text-slate-500">Projects · Certs · Exp</span>
                  <div className="text-2xl font-bold font-mono tabular-nums mt-1">
                    {dataset.projects.length} · {dataset.certifications.length} · {dataset.experiences.length}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 mt-1">
                    {dataset.education.length} education · {dataset.skills.length} skills
                  </div>
                </div>
                <div className="theme-card-surface p-5 rounded-xl">
                  <span className="text-xs font-mono text-slate-500">Synced GitHub Repos</span>
                  <div className="text-2xl font-bold font-mono tabular-nums mt-1">{dataset.githubRepos.length}</div>
                  <div className="text-[11px] font-mono text-slate-500 mt-1 truncate">
                    {dataset.githubSyncLogs[0]?.syncedAt
                      ? `Last: ${dataset.githubSyncLogs[0].syncedAt.slice(0, 10)}`
                      : 'Click GitHub Sync to fetch'}
                  </div>
                </div>
                <div className="theme-card-surface p-5 rounded-xl">
                  <span className="text-xs font-mono text-slate-500">Unread Inbox / Bin</span>
                  <div className="text-2xl font-bold font-mono tabular-nums mt-1 text-indigo-600 dark:text-indigo-400">
                    {unreadMessagesCount} <span className="text-xs font-normal text-slate-500">/ {recycleCount} bin</span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 mt-1">
                    {dataset.pages.length} pages · {dataset.sections.length} blocks
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="theme-card-surface p-5 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold">Recent Audit Changes</h2>
                    <button type="button" onClick={() => requestTabChange('audit_logs')} className="text-xs text-indigo-600 dark:text-indigo-400 underline cursor-pointer">
                      View All
                    </button>
                  </div>
                  <div className="space-y-1.5 text-xs font-mono text-slate-600 dark:text-slate-400">
                    {dataset.auditLogs.slice(0, 4).map((l) => (
                      <div key={l.id} className="truncate">
                        [{l.actionType}] {l.targetLabel} · {l.createdAt.slice(0, 16).replace('T', ' ')}
                      </div>
                    ))}
                    {dataset.auditLogs.length === 0 && <span>No audit actions recorded yet.</span>}
                  </div>
                </div>
                <div className="theme-card-surface p-5 rounded-xl space-y-2">
                  <h2 className="text-sm font-bold">Seeded CMS Collections &amp; Snapshots</h2>
                  <p className="text-xs font-mono text-slate-600 dark:text-slate-400">
                    {dataset.siteConfig.seededCollections.length > 0
                      ? dataset.siteConfig.seededCollections.join(', ')
                      : 'Running overlay mode — click "Initialize / Sync Baseline" once to write baseline records to Firestore.'}
                  </p>
                  <div className="text-xs font-mono text-slate-500 pt-1">
                    Saved snapshots: {dataset.snapshots.length}
                  </div>
                </div>
              </div>
            </div>
          ) : activeTab === 'integrations' ? (
            <AdminIntegrationsPage
              dataset={dataset}
              onReload={loadDataset}
              onNotify={notify}
              onOpenSectionTab={(t) => requestTabChange(t)}
            />
          ) : activeTab === 'ai_copilot' ? (
            <AdminAiCopilotPanel
              dataset={dataset}
              onNavigateTab={handleAuditNavigate}
              onNotify={notify}
            />
          ) : activeTab === 'homepage' ? (
            <AdminSiteControlsPanel
              mode="homepage"
              siteConfig={dataset.siteConfig}
              onReload={loadDataset}
              onNotify={notify}
              onDirtyChange={setIsDirty}
            />
          ) : activeTab === 'footer_social' ? (
            <AdminSiteControlsPanel
              mode="footer_social"
              siteConfig={dataset.siteConfig}
              onReload={loadDataset}
              onNotify={notify}
              onDirtyChange={setIsDirty}
            />
          ) : activeTab === 'resume' ? (
            <AdminSiteControlsPanel
              mode="resume"
              siteConfig={dataset.siteConfig}
              onReload={loadDataset}
              onNotify={notify}
              onDirtyChange={setIsDirty}
            />
          ) : activeTab === 'pages_builder' ? (
            <AdminPagesBuilderPanel
              dataset={dataset}
              onReload={loadDataset}
              onNotify={notify}
              onDirtyChange={setIsDirty}
            />
          ) : activeTab === 'navigation' ? (
            <AdminNavigationPanel
              initialNav={dataset.navigation}
              pages={dataset.pages}
              onReload={loadDataset}
              onNotify={notify}
              onDirtyChange={setIsDirty}
            />
          ) : activeTab === 'design' ? (
            <AdminDesignPanel
              initialSettings={dataset.designSettings}
              snapshots={dataset.snapshots}
              onReload={loadDataset}
              onNotify={notify}
              onDirtyChange={setIsDirty}
            />
          ) : activeTab === 'recycle_bin' || activeTab === 'audit_logs' || activeTab === 'data_management' ? (
            <AdminGovernancePanel
              mode={activeTab}
              dataset={dataset}
              onReload={loadDataset}
              onNotify={notify}
            />
          ) : activeTab === 'inbox' ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Mail className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  <span>Contact Inquiries ({dataset.contactMessages.length})</span>
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="search"
                    value={inboxSearch}
                    onChange={(e) => setInboxSearch(e.target.value)}
                    placeholder="Search sender or subject..."
                    className="px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                  />
                  {(['all', 'unread', 'read', 'replied', 'archived'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setInboxFilter(st)}
                      className={`px-2.5 py-1.5 text-xs font-mono rounded-lg border cursor-pointer ${
                        inboxFilter === st
                          ? 'bg-indigo-600 text-white border-indigo-500'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {dataset.contactMessages
                  .filter((m) => (inboxFilter === 'all' ? true : m.status === inboxFilter))
                  .filter((m) => {
                    if (!inboxSearch.trim()) return true;
                    const q = inboxSearch.toLowerCase();
                    return (
                      m.name.toLowerCase().includes(q) ||
                      m.email.toLowerCase().includes(q) ||
                      m.subject.toLowerCase().includes(q) ||
                      m.message.toLowerCase().includes(q)
                    );
                  })
                  .map((msg) => (
                    <div key={msg.id} className="theme-card-surface p-5 rounded-xl space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 text-xs font-mono">
                            <span className="font-bold text-slate-900 dark:text-white font-sans text-sm">{msg.subject}</span>
                            <span className="text-slate-400">·</span>
                            <span className="text-indigo-700 dark:text-indigo-300 font-semibold">{msg.status}</span>
                          </div>
                          <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                            From {msg.name} ({msg.email}) · {msg.createdAt ? msg.createdAt.slice(0, 16).replace('T', ' ') : 'Recent'}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <a href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}`} className="theme-btn-primary px-3 py-1.5 text-xs font-semibold rounded-lg">
                            Reply
                          </a>
                          <button type="button" onClick={async () => { await updateContactMessageAdmin(msg.id, 'read', msg.adminNote || ''); await loadDataset(); }} className="theme-btn-secondary px-2.5 py-1.5 text-xs rounded-lg cursor-pointer">
                            Mark Read
                          </button>
                          <button type="button" onClick={async () => { await updateContactMessageAdmin(msg.id, 'replied', msg.adminNote || ''); await loadDataset(); }} className="theme-btn-secondary px-2.5 py-1.5 text-xs rounded-lg cursor-pointer">
                            Replied
                          </button>
                          <button type="button" onClick={async () => { await updateContactMessageAdmin(msg.id, 'archived', msg.adminNote || ''); await loadDataset(); }} aria-label="Archive inquiry" className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer">
                            <Archive className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={async () => { await deleteContactMessageAdmin(msg.id); await loadDataset(); notify('success', 'Deleted contact inquiry.'); }} aria-label="Delete inquiry" className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap bg-slate-50 dark:bg-slate-950/70 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                        {msg.message}
                      </p>
                    </div>
                  ))}
                {dataset.contactMessages.length === 0 && (
                  <div className="theme-card-surface p-8 rounded-xl text-center text-xs text-slate-600 dark:text-slate-400">
                    No contact messages received yet.
                  </div>
                )}
              </div>
            </div>
          ) : activeTab === 'settings' && profileForm ? (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <span>Portfolio Section Visibility &amp; SEO Settings</span>
              </h2>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await saveCmsSiteConfig(profileForm);
                  setIsDirty(false);
                  await loadDataset();
                  notify('success', 'Saved visibility toggles & SEO metadata.');
                }}
                className="theme-card-surface p-6 rounded-2xl space-y-6 text-xs"
              >
                <div className="space-y-3">
                  <h3 className="text-sm font-bold">Public Portfolio Sections</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {(Object.keys(profileForm.visibleSections) as (keyof SectionVisibilityConfig)[]).map((secKey) => (
                      <label key={secKey} className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={profileForm.visibleSections[secKey]}
                          onChange={(e) => {
                            setProfileForm({
                              ...profileForm,
                              visibleSections: { ...profileForm.visibleSections, [secKey]: e.target.checked },
                            });
                            setIsDirty(true);
                          }}
                        />
                        <span className="capitalize font-medium">{secKey}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                  <div className="space-y-1">
                    <label className="font-semibold block">SEO Document Title</label>
                    <input
                      type="text"
                      value={profileForm.seoTitle}
                      onChange={(e) => {
                        setProfileForm({ ...profileForm, seoTitle: e.target.value });
                        setIsDirty(true);
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold block">SEO Meta Description</label>
                    <textarea
                      rows={2}
                      value={profileForm.seoDescription}
                      onChange={(e) => {
                        setProfileForm({ ...profileForm, seoDescription: e.target.value });
                        setIsDirty(true);
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button type="submit" className="theme-btn-primary px-5 py-2 rounded-lg font-semibold gap-1.5 cursor-pointer">
                    <Check className="w-4 h-4" />
                    <span>Save Visibility &amp; SEO</span>
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <AdminContentPanels
              activeTab={activeTab as ContentAdminTab}
              dataset={dataset}
              onReload={loadDataset}
              onNotify={notify}
              onDirtyChange={setIsDirty}
            />
          )}
        </main>
      </div>

      <AdminConfirmModal
        isOpen={Boolean(pendingTab)}
        title="Discard Unsaved Edits?"
        message="You have unsaved changes in the current CMS editor. Switching tabs now will discard your draft edits."
        confirmLabel="Discard & Switch"
        onConfirm={() => {
          if (pendingTab) {
            setActiveTab(pendingTab);
            setSidebarOpen(false);
          }
          setPendingTab(null);
          setIsDirty(false);
        }}
        onCancel={() => setPendingTab(null)}
      />

      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-start justify-center pt-20 px-4"
          onClick={() => setCmdOpen(false)}
        >
          <div
            role="dialog"
            aria-label="Admin Quick Command Palette"
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#090e1c] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-500" />
              <input
                type="text"
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to CMS workspace or quick action..."
                className="flex-1 bg-transparent outline-none text-sm text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 font-mono text-[10px] cursor-pointer"
              >
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {NAV_ITEMS.filter((it) =>
                it.label.toLowerCase().includes(cmdQuery.trim().toLowerCase())
              ).map((it) => {
                const Icon = it.icon;
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => {
                      setCmdOpen(false);
                      requestTabChange(it.id);
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-left cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 font-medium text-slate-800 dark:text-slate-200">
                      <Icon className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      <span>{it.label}</span>
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">Tab</span>
                  </button>
                );
              })}
              <div className="pt-2 mt-1 border-t border-slate-200 dark:border-slate-800 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setCmdOpen(false);
                    void loadDataset();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900 text-left cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4 text-cyan-700 dark:text-cyan-400" />
                  <span>Action: Refresh CMS Collections</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCmdOpen(false);
                    void handleExportJsonBackup();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900 text-left cursor-pointer"
                >
                  <Download className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span>Action: Save Snapshot &amp; Export JSON Backup</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
