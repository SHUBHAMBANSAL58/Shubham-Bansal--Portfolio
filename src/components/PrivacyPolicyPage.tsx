import React from 'react';
import {
  ArrowLeft,
  Shield,
  Mail,
  Database,
  Cookie,
  Bot,
  Linkedin,
  ExternalLink,
  Trash2,
  FileText,
  Sun,
  Moon,
  Printer,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { BackgroundGlow } from './BackgroundGlow';
import { Footer } from './Footer';
import { CustomCursor } from './CustomCursor';
import { useCmsPortfolio } from '../context/CmsContext';
import { useTheme } from '../context/ThemeContext';

interface PrivacyPolicyPageProps {
  onNavigate: (path: string) => void;
  onOpenAdmin: () => void;
}

interface PolicySectionLink {
  id: string;
  label: string;
}

const SECTION_LINKS: PolicySectionLink[] = [
  { id: 'overview', label: '1. Overview & Public Access' },
  { id: 'information-collected', label: '2. Information Collected' },
  { id: 'contact-form', label: '3. Contact Form Submissions' },
  { id: 'storage-and-cookies', label: '4. Storage & Cookies' },
  { id: 'analytics-and-ai', label: '5. Analytics & AI Assistant' },
  { id: 'linkedin-oauth', label: '6. LinkedIn OAuth Handling' },
  { id: 'third-party-services', label: '7. Third-Party Services' },
  { id: 'retention-and-deletion', label: '8. Retention & Deletion' },
  { id: 'choices-and-contact', label: '9. Your Choices & Contact' },
];

interface BrowserStorageRow {
  keyName: string;
  storageType: 'localStorage' | 'sessionStorage';
  purpose: string;
}

const BROWSER_STORAGE_ROWS: BrowserStorageRow[] = [
  {
    keyName: 'sb_portfolio_theme',
    storageType: 'localStorage',
    purpose: 'Remembers your light or dark mode preference.',
  },
  {
    keyName: 'sb_portfolio_theme_variant',
    storageType: 'localStorage',
    purpose: 'Remembers the selected visual theme variant.',
  },
  {
    keyName: 'sb_portfolio_last_dark_variant',
    storageType: 'localStorage',
    purpose: 'Restores your previous dark theme when toggling back from light mode.',
  },
  {
    keyName: 'sb_visitor_appearance_v1',
    storageType: 'localStorage',
    purpose: 'Stores your optional appearance, density, and motion preferences.',
  },
  {
    keyName: 'sb_portfolio_saved_projects_v1',
    storageType: 'localStorage',
    purpose: 'Saves the project IDs in your personal shortlist on this device.',
  },
  {
    keyName: 'sb_portfolio_audio_enabled',
    storageType: 'localStorage',
    purpose: 'Remembers whether optional UI sound effects are enabled.',
  },
  {
    keyName: 'sb_portfolio_companion_enabled',
    storageType: 'localStorage',
    purpose: 'Remembers whether the optional Nexus Companion widget is shown.',
  },
  {
    keyName: 'sb_gemini_chat_history_v2',
    storageType: 'localStorage',
    purpose: 'Keeps your AI Portfolio Assistant conversation history on your device.',
  },
  {
    keyName: 'sb_gemini_chat_session_id',
    storageType: 'localStorage',
    purpose: 'Randomly generated session ID used when calling the optional AI Assistant.',
  },
  {
    keyName: 'sb_portfolio_cms_public_cache_v3',
    storageType: 'sessionStorage',
    purpose: 'Temporarily caches published public portfolio content for faster tab loads.',
  },
  {
    keyName: 'sb_lazy_reload_v1_*',
    storageType: 'sessionStorage',
    purpose: 'Guards against repeated page reloads if a lazy-loaded app chunk fails to load.',
  },
];

const LAST_UPDATED = 'December 23, 2026';

export const PrivacyPolicyPage: React.FC<PrivacyPolicyPageProps> = ({
  onNavigate,
  onOpenAdmin,
}) => {
  const { portfolio } = useCmsPortfolio();
  const { isDark, setTheme } = useTheme();
  const profile = portfolio.profile;
  const ownerName = profile.name || 'Shubham Bansal';
  const contactEmail = profile.email || 'bansalshubham182@gmail.com';
  const githubHandle = 'SHUBHAMBANSAL58';
  const [scrollPct, setScrollPct] = React.useState(0);

  React.useEffect(() => {
    const updateScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      if (max <= 0) {
        setScrollPct(0);
        return;
      }
      setScrollPct(Math.min(100, Math.max(0, (window.scrollY / max) * 100)));
    };
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, []);

  const handleAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] relative selection:bg-[var(--accent-soft-bg)] selection:text-[var(--accent-soft-text)] transition-colors duration-200 flex flex-col">
      <CustomCursor />
      <div
        role="progressbar"
        aria-label="Privacy policy reading progress"
        aria-valuenow={Math.round(scrollPct)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="no-print fixed top-0 left-0 right-0 h-[2px] z-50 pointer-events-none bg-transparent"
      >
        <div
          className="h-full transition-[width] duration-150 ease-out"
          style={{
            width: `${scrollPct}%`,
            background:
              'linear-gradient(90deg, var(--brand-grad-from, #6366f1), var(--brand-grad-via, #06b6d4), var(--brand-grad-to, #38bdf8))',
          }}
        />
      </div>
      <BackgroundGlow />

      {/* Streamlined sticky header matching existing portfolio chrome */}
      <header className="no-print sticky top-0 z-40 border-b border-slate-200/80 dark:border-[var(--border-subtle)] bg-white/85 dark:bg-[var(--bg-canvas)]/85 backdrop-blur-md transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              data-testid="privacy-back-home-link"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-[var(--text-accent)] transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span className="truncate">{ownerName}</span>
            </a>
            <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-700">
              /
            </span>
            <span className="hidden sm:inline text-xs font-mono text-slate-600 dark:text-slate-400">
              privacy-policy
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <a
              href="/#contact"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/#contact');
              }}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[var(--text-accent)] transition-colors px-2.5 py-1.5"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Contact</span>
            </a>

            <button
              type="button"
              onClick={() => window.print()}
              className="theme-btn-secondary inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-lg cursor-pointer"
              aria-label="Print or save Privacy Policy as PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Print</span>
            </button>

            <div
              role="group"
              aria-label="Theme mode"
              data-testid="privacy-theme-group"
              className="inline-flex items-center p-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xs"
            >
              <button
                type="button"
                data-testid="privacy-theme-light"
                onClick={() => setTheme('light')}
                aria-label="Light mode"
                aria-pressed={!isDark}
                title="Switch to Light Mode"
                className={`w-8 h-8 rounded-md inline-flex items-center justify-center transition-all cursor-pointer ${
                  !isDark
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                }`}
              >
                <Sun className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid="privacy-theme-dark"
                onClick={() => setTheme('dark')}
                aria-label="Dark mode"
                aria-pressed={isDark}
                title="Switch to Dark Mode"
                className={`w-8 h-8 rounded-md inline-flex items-center justify-center transition-all cursor-pointer ${
                  isDark
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                }`}
              >
                <Moon className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 py-10 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          {/* Page Header */}
          <section className="max-w-4xl space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest theme-text-accent font-semibold">
              <Shield className="w-4 h-4" />
              <span>Privacy &amp; Data Handling</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
              Privacy Policy
            </h1>

            <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed max-w-3xl">
              This Privacy Policy explains accurately what information {ownerName}&rsquo;s developer portfolio collects, how contact messages and optional tools work, which browser storage and cookies exist, and how you can manage or request deletion of your data. No login is required to read this page or browse the portfolio.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-mono text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800/70">
              <span>Last updated: {LAST_UPDATED}</span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">·</span>
              <span>Public access: No login required</span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">·</span>
              <a
                href={`mailto:${contactEmail}`}
                className="theme-text-accent hover:underline underline-offset-4 break-all"
              >
                {contactEmail}
              </a>
            </div>
          </section>

          {/* Content Grid: Sticky TOC + Policy Sections */}
          <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-8 items-start">
            {/* Table of Contents */}
            <aside
              aria-label="Privacy policy table of contents"
              className="no-print lg:sticky lg:top-24 theme-card-surface p-4 sm:p-5 space-y-3"
            >
              <p className="text-[11px] font-mono uppercase tracking-widest text-slate-600 dark:text-slate-400 font-semibold">
                On this page
              </p>
              <nav className="flex flex-col gap-1">
                {SECTION_LINKS.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => handleAnchorClick(e, item.id)}
                    className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-accent)] py-1 px-2 -mx-2 rounded-xl hover:bg-[var(--bg-surface)] transition-colors"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            </aside>

            {/* Policy Sections */}
            <div className="space-y-6 min-w-0">
              {/* 1. Overview */}
              <section
                id="overview"
                className="scroll-mt-24 theme-card-surface p-6 sm:p-8 space-y-4"
              >
                <div className="flex items-center gap-2.5">
                  <FileText className="w-5 h-5 theme-text-accent shrink-0" />
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    1. Overview &amp; Public Access
                  </h2>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  This website is the personal developer portfolio of <strong className="font-semibold text-slate-900 dark:text-white">{ownerName}</strong>. It showcases engineering projects, technical skills, education, verified credentials, and public GitHub activity.
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  You can browse the entire public portfolio, view case studies, and read this Privacy Policy without creating an account or signing in. Authentication exists solely for the site owner&rsquo;s private content management area (<code className="font-mono text-xs bg-slate-100 dark:bg-slate-800/80 px-1.5 py-0.5 rounded">/admin</code>).
                </p>
              </section>

              {/* 2. Information Collected */}
              <section
                id="information-collected"
                className="scroll-mt-24 theme-card-surface p-6 sm:p-8 space-y-4"
              >
                <div className="flex items-center gap-2.5">
                  <Database className="w-5 h-5 theme-text-accent shrink-0" />
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    2. Information This Website Collects
                  </h2>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  Only the information required for features you actively use is collected or stored:
                </p>
                <ul className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 theme-text-accent shrink-0 mt-1" />
                    <span>
                      <strong className="font-semibold text-slate-900 dark:text-white">Contact form submissions:</strong> Name, email address, subject, and message that you choose to submit through the contact form.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 theme-text-accent shrink-0 mt-1" />
                    <span>
                      <strong className="font-semibold text-slate-900 dark:text-white">Optional AI Assistant messages:</strong> Prompts you send to the AI Portfolio Assistant are forwarded to our server-side Google Gemini proxy to generate a response. Session metadata (described in Section 5) is also logged.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 theme-text-accent shrink-0 mt-1" />
                    <span>
                      <strong className="font-semibold text-slate-900 dark:text-white">Aggregate project view counts:</strong> Opening a project&rsquo;s details increments a numeric counter per project ID. No visitor name, email, or IP address is attached to that count.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 theme-text-accent shrink-0 mt-1" />
                    <span>
                      <strong className="font-semibold text-slate-900 dark:text-white">Browser-local preferences:</strong> Theme choice, motion/appearance settings, saved project shortlist IDs, audio/companion toggles, and your AI chat history stay solely inside your browser&rsquo;s storage.
                    </span>
                  </li>
                </ul>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed flex items-start gap-2.5">
                  <Info className="w-4 h-4 theme-text-accent shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-semibold text-slate-900 dark:text-white">What is not collected:</strong> This website does not run advertisements, sell visitor data, collect payment information, build cross-site tracking profiles, or require public visitors to sign in with Google or LinkedIn.
                  </span>
                </div>
              </section>

              {/* 3. Contact Form */}
              <section
                id="contact-form"
                className="scroll-mt-24 theme-card-surface p-6 sm:p-8 space-y-4"
              >
                <div className="flex items-center gap-2.5">
                  <Mail className="w-5 h-5 theme-text-accent shrink-0" />
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    3. How Contact Form Submissions Are Handled
                  </h2>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  When you submit the Contact section form, the application accepts only the fields you enter along with basic metadata:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                  <li><strong className="font-semibold text-slate-900 dark:text-white">Name</strong> (up to 100 characters)</li>
                  <li><strong className="font-semibold text-slate-900 dark:text-white">Email address</strong> (up to 255 characters)</li>
                  <li><strong className="font-semibold text-slate-900 dark:text-white">Subject</strong> (up to 200 characters)</li>
                  <li><strong className="font-semibold text-slate-900 dark:text-white">Message</strong> (up to 3,000 characters)</li>
                  <li>
                    <strong className="font-semibold text-slate-900 dark:text-white">Submission metadata:</strong> Initial read status (<code className="font-mono text-xs bg-slate-100 dark:bg-slate-800/80 px-1 py-0.5 rounded">unread</code>), a server-generated timestamp (<code className="font-mono text-xs bg-slate-100 dark:bg-slate-800/80 px-1 py-0.5 rounded">createdAt</code>), and an optional <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800/80 px-1 py-0.5 rounded">senderId</code> only if you happen to be signed in via Firebase Authentication.
                  </li>
                </ul>
                <div className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  <p>
                    <strong className="font-semibold text-slate-900 dark:text-white">Primary storage &amp; access control:</strong> Messages are saved to the Firebase Cloud Firestore collection <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800/80 px-1.5 py-0.5 rounded">contactMessages</code>. Security rules allow anyone to create a validated unread inquiry, restrict reading/listing strictly to the verified site owner (<code className="font-mono text-xs break-all">{contactEmail}</code>) or a signed-in sender matching their own <code className="font-mono text-xs">senderId</code>, and restrict updating or deleting messages exclusively to the site owner.
                  </p>
                  <p>
                    <strong className="font-semibold text-slate-900 dark:text-white">Optional Cloud SQL endpoint:</strong> The server includes a <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800/80 px-1.5 py-0.5 rounded">POST /api/contact</code> endpoint capable of storing messages in PostgreSQL / Cloud SQL (and linking an authenticated user profile if present) <em>only when</em> the <code className="font-mono text-xs">SQL_HOST</code> environment variable is configured. Otherwise, Cloud SQL is not used and Firestore handles storage.
                  </p>
                  <p>
                    <strong className="font-semibold text-slate-900 dark:text-white">Direct email fallback:</strong> The contact form also offers a pre-filled <code className="font-mono text-xs">mailto:</code> link so you can send your inquiry straight from your own email client instead of storing it in the website database.
                  </p>
                </div>
              </section>

              {/* 4. Local Storage, Session Storage & Cookies */}
              <section
                id="storage-and-cookies"
                className="scroll-mt-24 theme-card-surface p-6 sm:p-8 space-y-5"
              >
                <div className="flex items-center gap-2.5">
                  <Cookie className="w-5 h-5 theme-text-accent shrink-0" />
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    4. Local Storage, Session Storage &amp; Cookies
                  </h2>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  For public visitors, this website does <strong className="font-semibold text-slate-900 dark:text-white">not</strong> set advertising cookies, marketing trackers, or cross-site analytics cookies. Instead, it uses browser <code className="font-mono text-xs">localStorage</code> and <code className="font-mono text-xs">sessionStorage</code> strictly for local preferences, shortlists, and performance:
                </p>

                <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-[var(--bg-surface)] border-b border-[var(--border-subtle)]">
                        <th className="py-2.5 px-3.5 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                          Key
                        </th>
                        <th className="py-2.5 px-3.5 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                          Type
                        </th>
                        <th className="py-2.5 px-3.5 font-semibold text-slate-900 dark:text-white">
                          Purpose
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
                      {BROWSER_STORAGE_ROWS.map((row) => (
                        <tr key={row.keyName} className="bg-white/60 dark:bg-transparent">
                          <td className="py-2.5 px-3.5 font-mono text-[11px] sm:text-xs text-slate-900 dark:text-slate-100 align-top whitespace-nowrap">
                            {row.keyName}
                          </td>
                          <td className="py-2.5 px-3.5 font-mono text-[11px] text-slate-600 dark:text-slate-400 align-top whitespace-nowrap">
                            {row.storageType}
                          </td>
                          <td className="py-2.5 px-3.5 text-slate-700 dark:text-slate-300 align-top leading-relaxed">
                            {row.purpose}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  <strong className="font-semibold text-slate-900 dark:text-white">HTTP Cookies (Owner-Only):</strong> The server sets two <code className="font-mono text-xs">HttpOnly</code>, <code className="font-mono text-xs">Secure</code>, <code className="font-mono text-xs">SameSite=None</code> cookies (<code className="font-mono text-xs">li_oauth_state_nonce</code> and <code className="font-mono text-xs">li_oauth_session</code>) <em>exclusively</em> during the site owner&rsquo;s LinkedIn OAuth connection inside <code className="font-mono text-xs">/admin</code>. These cookies are never issued to regular visitors. See Section 6 for details.
                </p>
              </section>

              {/* 5. Analytics & AI Assistant */}
              <section
                id="analytics-and-ai"
                className="scroll-mt-24 theme-card-surface p-6 sm:p-8 space-y-4"
              >
                <div className="flex items-center gap-2.5">
                  <Bot className="w-5 h-5 theme-text-accent shrink-0" />
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    5. Analytics, View Counters &amp; AI Assistant
                  </h2>
                </div>
                <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
                      Firebase Analytics (Currently Inactive)
                    </h3>
                    <p>
                      The codebase contains optional Firebase Analytics event helpers (for actions such as opening project details, live previews, architecture diagrams, theme toggles, README generation, AI Assistant clicks, and contact submissions). However, the active Firebase configuration currently has an <strong className="font-semibold text-slate-900 dark:text-white">empty Measurement ID</strong>, so Firebase / Google Analytics is <strong className="font-semibold text-slate-900 dark:text-white">not initialized</strong> and does <strong className="font-semibold text-slate-900 dark:text-white">not</strong> collect or send telemetry events unless a valid Measurement ID is configured later.
                    </p>
                  </div>

                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
                      Aggregate Project View Counts
                    </h3>
                    <p>
                      When you open a project&rsquo;s details modal, the app attempts to increment an aggregate numeric counter in Firestore (<code className="font-mono text-xs bg-slate-100 dark:bg-slate-800/80 px-1 py-0.5 rounded">projectViews/&#123;projectId&#125;</code>) storing only <code className="font-mono text-xs">projectId</code>, numeric <code className="font-mono text-xs">views</code>, and <code className="font-mono text-xs">lastViewedAt</code>.
                    </p>
                  </div>

                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
                      AI Portfolio Assistant (Optional)
                    </h3>
                    <p>
                      The AI Assistant is optional and only runs when you send a prompt. Your prompt and conversation history are sent through this app&rsquo;s server-side proxy to Google Gemini models (<code className="font-mono text-xs">gemini-3.5-flash-lite</code> by default, with optional <code className="font-mono text-xs">gemini-4-hydrogen</code> selection and automatic failover to <code className="font-mono text-xs">gemini-helium</code> or <code className="font-mono text-xs">gemini-3.5-flash-lite</code> when needed), with optional Google Search grounding when enabled in the modal. Your messages are saved locally in <code className="font-mono text-xs">localStorage</code>, and session metadata is written to Firestore (<code className="font-mono text-xs bg-slate-100 dark:bg-slate-800/80 px-1 py-0.5 rounded">chatSessions/&#123;sessionId&#125;</code>) containing: the random <code className="font-mono text-xs">sessionId</code>, selected assistant <code className="font-mono text-xs">role</code>, <code className="font-mono text-xs">model</code>, <code className="font-mono text-xs">messagesCount</code>, <code className="font-mono text-xs">lastMessageSnippet</code> (up to 150 characters of your latest prompt), and <code className="font-mono text-xs">updatedAt</code>. Please avoid entering passwords or sensitive personal information into the assistant.
                    </p>
                  </div>
                </div>
              </section>

              {/* 6. LinkedIn OAuth */}
              <section
                id="linkedin-oauth"
                className="scroll-mt-24 theme-card-surface p-6 sm:p-8 space-y-4"
              >
                <div className="flex items-center gap-2.5">
                  <Linkedin className="w-5 h-5 theme-text-accent shrink-0" />
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    6. LinkedIn OAuth &amp; Profile-Data Handling
                  </h2>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-sm text-[var(--text-primary)] leading-relaxed">
                  <strong>Important distinction:</strong> LinkedIn OAuth is implemented <strong>strictly for the site owner</strong> inside the protected <code className="font-mono text-xs">/admin</code> dashboard. Public visitors do <strong>not</strong> log in with LinkedIn, and this site never accesses or collects visitors&rsquo; LinkedIn accounts or profile data.
                </div>
                <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed list-disc pl-5">
                  <li>
                    <strong className="font-semibold text-slate-900 dark:text-white">Scopes &amp; no scraping:</strong> The owner&rsquo;s OAuth flow uses LinkedIn&rsquo;s official OpenID Connect endpoints requesting standard scopes (<code className="font-mono text-xs">openid profile email</code>) only when LinkedIn credentials are configured on the server. Automated scraping of LinkedIn is explicitly disabled.
                  </li>
                  <li>
                    <strong className="font-semibold text-slate-900 dark:text-white">Cookies &amp; in-memory storage:</strong> During the owner&rsquo;s login, <code className="font-mono text-xs">li_oauth_state_nonce</code> (10-minute expiration, scoped to <code className="font-mono text-xs">/auth/linkedin/callback</code>) prevents CSRF attacks and is cleared immediately after callback. On success, <code className="font-mono text-xs">li_oauth_session</code> (up to 7 days or token expiry) references an <strong>in-memory server session</strong> holding the owner&rsquo;s access token, granted scopes, and optional basic identity (<code className="font-mono text-xs">sub</code>, <code className="font-mono text-xs">name</code>, <code className="font-mono text-xs">email</code>, <code className="font-mono text-xs">picture</code>).
                  </li>
                  <li>
                    <strong className="font-semibold text-slate-900 dark:text-white">Disconnect &amp; clearing:</strong> Disconnecting inside <code className="font-mono text-xs">/admin/integrations</code> deletes the in-memory session and clears the session cookie immediately. Server restarts also wipe in-memory sessions.
                  </li>
                  <li>
                    <strong className="font-semibold text-slate-900 dark:text-white">Public display:</strong> The public portfolio displays only owner-curated experience, certifications (including items imported manually or from the owner&rsquo;s own official LinkedIn CSV/JSON export), external profile links, and optional owner-enabled official LinkedIn embeds pointing to <code className="font-mono text-xs">linkedin.com</code>.
                  </li>
                </ul>
              </section>

              {/* 7. Third-Party Services */}
              <section
                id="third-party-services"
                className="scroll-mt-24 theme-card-surface p-6 sm:p-8 space-y-4"
              >
                <div className="flex items-center gap-2.5">
                  <ExternalLink className="w-5 h-5 theme-text-accent shrink-0" />
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    7. Third-Party Services &amp; External Links
                  </h2>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  Only the following services are referenced by the application:
                </p>
                <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed list-disc pl-5">
                  <li>
                    <strong className="font-semibold text-slate-900 dark:text-white">Firebase / Google Cloud:</strong> Cloud Firestore hosts public portfolio content, <code className="font-mono text-xs">contactMessages</code>, <code className="font-mono text-xs">projectViews</code>, and <code className="font-mono text-xs">chatSessions</code>. Firebase Authentication secures owner-only access to <code className="font-mono text-xs">/admin</code> via Google Sign-In restricted to the verified owner email.
                  </li>
                  <li>
                    <strong className="font-semibold text-slate-900 dark:text-white">Google Gemini API:</strong> Invoked server-side only when a visitor submits a question in the optional AI Portfolio Assistant (with optional Google Search grounding).
                  </li>
                  <li>
                    <strong className="font-semibold text-slate-900 dark:text-white">PostgreSQL / Cloud SQL (optional):</strong> Referenced in <code className="font-mono text-xs">POST /api/contact</code> and used only when <code className="font-mono text-xs">SQL_HOST</code> is provisioned on the server.
                  </li>
                  <li>
                    <strong className="font-semibold text-slate-900 dark:text-white">GitHub:</strong> Used to display and sync public repository data for the owner&rsquo;s public GitHub profile (<code className="font-mono text-xs">{githubHandle}</code>).
                  </li>
                  <li>
                    <strong className="font-semibold text-slate-900 dark:text-white">LinkedIn:</strong> Used strictly for the owner-only OAuth flow described in Section 6, plus outbound links and optional owner-enabled official embeds.
                  </li>
                </ul>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  External links (such as GitHub repositories, live project deployments, LinkedIn, or Google Skills credentials) lead to third-party sites governed by their own privacy policies.
                </p>
              </section>

              {/* 8. Retention & Deletion */}
              <section
                id="retention-and-deletion"
                className="scroll-mt-24 theme-card-surface p-6 sm:p-8 space-y-4"
              >
                <div className="flex items-center gap-2.5">
                  <Trash2 className="w-5 h-5 theme-text-accent shrink-0" />
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    8. Data Storage, Retention &amp; Deletion
                  </h2>
                </div>
                <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed list-disc pl-5">
                  <li>
                    <strong className="font-semibold text-slate-900 dark:text-white">Contact inquiries:</strong> Stored in Firestore (<code className="font-mono text-xs">contactMessages</code>, and Cloud SQL only if enabled) until reviewed and manually deleted by the site owner. Automated expiration or auto-deletion schedules are not currently configured.
                  </li>
                  <li>
                    <strong className="font-semibold text-slate-900 dark:text-white">AI Assistant metadata &amp; local history:</strong> Server-side metadata in <code className="font-mono text-xs">chatSessions</code> remains in Firestore until deleted by the site owner. Your local conversation transcript (<code className="font-mono text-xs">sb_gemini_chat_history_v2</code>) stays only in your browser and can be reset directly inside the AI Assistant modal or by clearing site data in your browser settings.
                  </li>
                  <li>
                    <strong className="font-semibold text-slate-900 dark:text-white">Aggregate project view counts:</strong> Retained as non-personal numeric totals in Firestore (<code className="font-mono text-xs">projectViews</code>).
                  </li>
                  <li>
                    <strong className="font-semibold text-slate-900 dark:text-white">Owner LinkedIn session:</strong> Held only in server memory (maximum 7 days or until token expiry) and immediately cleared on disconnect or server restart.
                  </li>
                  <li>
                    <strong className="font-semibold text-slate-900 dark:text-white">How to request deletion:</strong> To request access to, correction of, or deletion of a contact message or inquiry associated with your email address, email{' '}
                    <a
                      href={`mailto:${contactEmail}?subject=Privacy%20%2F%20Data%20Deletion%20Request`}
                      className="theme-text-accent hover:underline underline-offset-4 font-medium"
                    >
                      {contactEmail}
                    </a>{' '}
                    with the subject <em>&ldquo;Privacy / Data Deletion Request&rdquo;</em>.
                  </li>
                </ul>
              </section>

              {/* 9. Choices & Contact */}
              <section
                id="choices-and-contact"
                className="scroll-mt-24 theme-card-surface p-6 sm:p-8 space-y-4"
              >
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  9. Your Choices, Updates &amp; Contact
                </h2>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  You can browse this site without using the AI Assistant or contact form, clear your saved shortlist and preferences anytime via your browser&rsquo;s site-data settings, or reach out directly via email instead of submitting the web form.
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  If the portfolio&rsquo;s data handling changes in the future (for example, if a Google Analytics Measurement ID or hosted SQL database is enabled), this page will be updated with the revised practices and a new &ldquo;Last updated&rdquo; date above.
                </p>

                <div className="pt-3 flex flex-wrap items-center gap-3">
                  <a
                    href={`mailto:${contactEmail}?subject=Privacy%20Policy%20Question`}
                    className="theme-btn-primary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Email {contactEmail}</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => onNavigate('/')}
                    className="theme-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to Portfolio</span>
                  </button>
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>

      <Footer onOpenAdmin={onOpenAdmin} onNavigate={onNavigate} />
    </div>
  );
};
