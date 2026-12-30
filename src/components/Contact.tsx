import React, { useEffect, useRef, useState } from 'react';
import {
  Mail,
  Linkedin,
  Github,
  MapPin,
  Send,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  BookmarkCheck,
  X,
  ExternalLink,
} from 'lucide-react';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useCmsPortfolio } from '../context/CmsContext';
import { ContactFormValues, FormErrors } from '../types/portfolio';
import { validateContactForm } from '../utils/validation';
import { AnalyticsEvents } from '../utils/firebaseAnalytics';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  useSavedProjects,
  resolveSavedProjects,
  appendProjectsToMessage,
  removeProjectsFromMessage,
} from '../utils/savedProjects';
import { TiltGlowCard } from './ui/TiltGlowCard';

const SUBMIT_COOLDOWN_MS = 30_000;
const SUBMIT_COOLDOWN_KEY = 'sb_portfolio_contact_last_submit';

function getRemainingCooldownSeconds(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.sessionStorage.getItem(SUBMIT_COOLDOWN_KEY);
    if (!raw) return 0;
    const elapsed = Date.now() - Number(raw);
    if (!Number.isFinite(elapsed) || elapsed >= SUBMIT_COOLDOWN_MS) return 0;
    return Math.ceil((SUBMIT_COOLDOWN_MS - elapsed) / 1000);
  } catch {
    return 0;
  }
}

export const Contact: React.FC = () => {
  const { portfolio } = useCmsPortfolio();
  const profile = portfolio.profile;
  const [formData, setFormData] = useState<ContactFormValues>({
    name: '',
    email: '',
    subject: '',
    message: ''
  });

  const [websiteTrap, setWebsiteTrap] = useState('');
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(() => getRemainingCooldownSeconds());
  const formStartedAtRef = useRef<number>(Date.now());
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [lastSentMailto, setLastSentMailto] = useState<string>('');
  const [emailCopied, setEmailCopied] = useState(false);
  const [activeInquiryPreset, setActiveInquiryPreset] = useState<string | null>(null);
  const [shortlistAttached, setShortlistAttached] = useState<boolean>(false);
  const { savedIds } = useSavedProjects();
  const savedProjects = resolveSavedProjects(portfolio.projects, savedIds);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  useEffect(() => {
    const onAttachEvent = () => {
      if (savedProjects.length === 0) return;
      setFormData((prev) => ({
        ...prev,
        message: appendProjectsToMessage(prev.message, savedProjects),
      }));
      setShortlistAttached(true);
      setErrors((prev) => ({ ...prev, message: undefined }));
    };
    window.addEventListener('nexus:attach-saved-projects', onAttachEvent);
    return () => window.removeEventListener('nexus:attach-saved-projects', onAttachEvent);
  }, [savedProjects]);

  const handleToggleAttachShortlist = () => {
    if (savedProjects.length === 0) return;
    if (shortlistAttached) {
      setFormData((prev) => ({
        ...prev,
        message: removeProjectsFromMessage(prev.message),
      }));
      setShortlistAttached(false);
    } else {
      setFormData((prev) => ({
        ...prev,
        message: appendProjectsToMessage(prev.message, savedProjects),
      }));
      setShortlistAttached(true);
      setErrors((prev) => ({ ...prev, message: undefined }));
    }
  };

  const INQUIRY_PRESETS = [
    {
      id: 'internship',
      label: 'Internship',
      subject: 'Software Engineering Internship Inquiry',
      message: 'Hi Shubham, I came across your portfolio and would love to discuss an engineering internship opportunity with our team. Role details / timeline: ',
    },
    {
      id: 'fulltime',
      label: 'Full-Time Role',
      subject: 'Software Developer Role Inquiry',
      message: 'Hi Shubham, we are hiring for a developer role and would love to share more details after reviewing your projects. Team / stack focus: ',
    },
    {
      id: 'freelance',
      label: 'Freelance',
      subject: 'Freelance Project Inquiry',
      message: 'Hi Shubham, I have a web or AI project I would like to discuss. Scope, timeline, and budget range: ',
    },
    {
      id: 'collab',
      label: 'Collaboration',
      subject: 'Open-Source / Project Collaboration',
      message: 'Hi Shubham, I liked your recent GitHub projects and would love to collaborate on an idea. Here is what I am building: ',
    },
  ];

  const handleApplyPreset = (preset: (typeof INQUIRY_PRESETS)[number]) => {
    setActiveInquiryPreset(preset.id);
    setFormData((prev) => ({
      ...prev,
      subject: preset.subject,
      message: preset.message,
    }));
    setErrors((prev) => ({ ...prev, subject: undefined, message: undefined }));
    if (submitError) setSubmitError(null);
  };

  const handleCopyEmail = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(profile.email);
      } else {
        const ta = document.createElement('textarea');
        ta.value = profile.email;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setEmailCopied(true);
      setTimeout(() => setEmailCopied(false), 2200);
    } catch {
      // Fallback safely without throwing
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    if (submitError) setSubmitError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Hidden honeypot trap — silently drop automated bot submissions
    if (websiteTrap.trim().length > 0) {
      setSubmitSuccess(true);
      setWebsiteTrap('');
      setFormData({ name: '', email: '', subject: '', message: '' });
      return;
    }

    // Client-side rate limit / cooldown between submissions
    const activeCooldown = getRemainingCooldownSeconds();
    if (activeCooldown > 0) {
      setCooldownSeconds(activeCooldown);
      setSubmitError(`Please wait ${activeCooldown}s before sending another message.`);
      return;
    }

    const validationErrors = validateContactForm(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(false);

    const mailto = `mailto:${profile.email}?subject=${encodeURIComponent(
      formData.subject.trim()
    )}&body=${encodeURIComponent(
      `From: ${formData.name.trim()} (${formData.email.trim()})\n\nMessage:\n${formData.message.trim()}`
    )}`;
    setLastSentMailto(mailto);

    let firestoreSaved = false;
    let cloudSqlSaved = false;

    // 1. Primary persistence via Firestore contactMessages collection
    const messageId = `msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const path = `contactMessages/${messageId}`;
    try {
      const payload: Record<string, unknown> = {
        name: formData.name.trim().slice(0, 100),
        email: formData.email.trim().slice(0, 255),
        subject: formData.subject.trim().slice(0, 200),
        message: formData.message.trim().slice(0, 3000),
        status: 'unread',
        createdAt: serverTimestamp(),
      };
      if (auth.currentUser?.uid) {
        payload.senderId = auth.currentUser.uid;
      }
      await setDoc(doc(db, 'contactMessages', messageId), payload);
      firestoreSaved = true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes('permission')) {
        try {
          handleFirestoreError(err, OperationType.CREATE, path);
        } catch {
          // Recorded structured Firestore diagnostic
        }
      }
    }

    // 2. Secondary API submission (stores in Cloud SQL if configured)
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          website: websiteTrap,
          startedAt: formStartedAtRef.current,
        }),
      });
      if (response.ok) {
        const result = await response.json().catch(() => ({}));
        cloudSqlSaved = Boolean(result.persistedToCloudSql);
      }
    } catch (err) {
      console.warn('API contact request failed:', err);
    }

    setIsSubmitting(false);

    if (!firestoreSaved && !cloudSqlSaved) {
      setSubmitError(
        `Unable to reach the database right now. You can still send your message directly using your mail client (${profile.email}).`
      );
      return;
    }

    try {
      window.sessionStorage.setItem(SUBMIT_COOLDOWN_KEY, String(Date.now()));
    } catch {
      // Ignore storage failures in private browsing
    }
    setCooldownSeconds(Math.ceil(SUBMIT_COOLDOWN_MS / 1000));
    formStartedAtRef.current = Date.now();

    AnalyticsEvents.trackContactFormSubmitted(true);
    setSubmitSuccess(true);

    // Reset form only after verified persistence
    setFormData({
      name: '',
      email: '',
      subject: '',
      message: ''
    });
    setShortlistAttached(false);
  };

  return (
    <section id="contact" className="pt-24 pb-28 sm:pb-24 border-t border-slate-200 dark:border-slate-800/60 relative">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section Header */}
        <div className="max-w-2xl mb-16 space-y-3">
          <span className="text-xs font-mono uppercase tracking-widest theme-text-accent font-semibold">
            Get In Touch
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
            Let's Build Something Great Together.
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed text-pretty">
            {profile.contactIntro ||
              "Have an opportunity, project idea, or collaboration in mind? I'd love to connect and discuss how we can create something meaningful."}
          </p>
        </div>

        {/* 2-Column Contact Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Column: Direct Contact Info (col-span-5) */}
          <div className="lg:col-span-5 space-y-8">
            <TiltGlowCard
              maxTilt={2.2}
              glowColor="accent"
              className="theme-card-surface p-6 rounded-2xl space-y-6"
            >
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Contact Information
              </h3>

              <div className="space-y-4">
                {/* Email (Clickable mailto) */}
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-lg border theme-accent-soft flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-mono text-slate-600 dark:text-slate-400 block">Direct Email</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`mailto:${profile.email}`}
                        className="text-sm font-semibold text-slate-900 dark:text-white hover:text-[var(--text-accent)] transition-colors break-all"
                      >
                        {profile.email}
                      </a>
                      <button
                        type="button"
                        data-testid="contact-copy-email-btn"
                        onClick={() => void handleCopyEmail()}
                        aria-label={emailCopied ? 'Email copied to clipboard' : 'Copy email address'}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 hover:border-[var(--border-accent)] transition-colors cursor-pointer shrink-0"
                      >
                        {emailCopied ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            <span className="text-emerald-700 dark:text-emerald-400">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Location */}
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-lg border theme-accent-soft flex items-center justify-center theme-text-secondary-accent shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-mono text-slate-600 dark:text-slate-400 block">Location</span>
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {profile.location}
                    </span>
                  </div>
                </div>

                {/* LinkedIn */}
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-lg border theme-accent-soft flex items-center justify-center shrink-0">
                    <Linkedin className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-mono text-slate-600 dark:text-slate-400 block">LinkedIn Profile</span>
                    <a
                      href={profile.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm font-semibold text-slate-900 dark:text-white hover:text-[var(--text-accent)] transition-colors"
                    >
                      linkedin.com/in/shubham-bansal-600099424
                    </a>
                  </div>
                </div>

                {/* GitHub */}
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700/80 flex items-center justify-center text-slate-700 dark:text-slate-300 shrink-0">
                    <Github className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-mono text-slate-600 dark:text-slate-400 block">GitHub Profile</span>
                    <a
                      href={profile.github}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm font-semibold text-slate-900 dark:text-white hover:text-[var(--text-accent)] transition-colors"
                    >
                      github.com/SHUBHAMBANSAL58
                    </a>
                  </div>
                </div>

                {/* Resume / CV Actions */}
                {profile.resumeVisible !== false && (
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center gap-2.5">
                    <a
                      href={profile.resumeUrl || '/Shubham_Bansal_Resume.pdf'}
                      download={profile.resumeFilename || 'Shubham_Bansal_Resume.pdf'}
                      data-testid="contact-download-cv"
                      aria-label="Download CV as PDF"
                      className="theme-btn-primary px-3.5 py-2 text-xs font-semibold rounded-lg gap-1.5"
                    >
                      <span>Download CV</span>
                    </a>
                    <a
                      href={profile.resumeUrl || '/Shubham_Bansal_Resume.pdf'}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="contact-view-cv"
                      aria-label="View CV PDF in a new tab"
                      className="theme-btn-secondary px-3.5 py-2 text-xs font-semibold rounded-lg gap-1.5"
                    >
                      <span>View CV</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </div>
            </TiltGlowCard>

            {/* Note on opportunities */}
            <div className="p-4 rounded-xl bg-slate-100/70 dark:bg-slate-900/30 border border-slate-200 dark:border-slate-800/80 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              <span className="inline-flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-200 mb-1">
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)] shrink-0"
                />
                <span>Open to Opportunities</span>
              </span>
              <p>
                {profile.contactAvailabilityNote ||
                  'Currently seeking Software Engineering Internships, Full Stack Development roles, and collaborative open-source projects.'}
              </p>
            </div>
          </div>

          {/* Right Column: Functional Contact Form (col-span-7) */}
          <div className="theme-card-surface lg:col-span-7 p-6 sm:p-8 rounded-2xl">
            {submitError && (
              <div role="alert" className="mb-6 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 text-sm flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div className="space-y-2 flex-1">
                  <p className="text-xs font-medium">{submitError}</p>
                  {lastSentMailto && (
                    <a
                      href={lastSentMailto}
                      className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono font-medium rounded-lg bg-rose-700 hover:bg-rose-600 text-white transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Open Mail Client</span>
                    </a>
                  )}
                </div>
              </div>
            )}

            {submitSuccess && (
              <div role="status" aria-live="polite" className="mb-6 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 text-sm flex items-start gap-3 animate-in fade-in duration-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-2 flex-1">
                  <div>
                    <p className="font-semibold">Inquiry recorded!</p>
                    <p className="text-xs text-emerald-700 dark:text-emerald-400/90 mt-0.5">
                      Thank you for reaching out. Your message was saved to the portfolio database and a pre-filled email draft is ready for {profile.email}.
                    </p>
                  </div>
                  {lastSentMailto && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <a
                        href={lastSentMailto}
                        className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono font-medium rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white transition-colors border border-emerald-600/60 shadow-xs"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Launch Mail Client</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => setSubmitSuccess(false)}
                        className="text-xs text-emerald-700 dark:text-emerald-300/80 hover:text-emerald-900 dark:hover:text-white px-2 py-1 transition-colors cursor-pointer"
                      >
                        Send another note
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {/* Hidden honeypot field to filter automated spam bots */}
              <div
                aria-hidden="true"
                className="sr-only absolute -left-[9999px] w-px h-px overflow-hidden pointer-events-none"
              >
                <label htmlFor="contact-website">Leave this field empty</label>
                <input
                  id="contact-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={websiteTrap}
                  onChange={(e) => setWebsiteTrap(e.target.value)}
                />
              </div>

              {/* Role Inquiry Presets */}
              <div className="space-y-2 pb-1">
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-600 dark:text-slate-400 font-semibold block">
                  Quick Inquiry Type
                </span>
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Quick inquiry presets">
                  {INQUIRY_PRESETS.map((preset) => {
                    const isSelected = activeInquiryPreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        data-testid={`contact-preset-${preset.id}`}
                        aria-pressed={isSelected}
                        onClick={() => handleApplyPreset(preset)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          isSelected
                            ? 'theme-accent-active font-semibold shadow-xs'
                            : 'bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-[var(--border-accent)]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* One-click attach saved project shortlist */}
              {savedProjects.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-500/8 dark:bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                  <div className="flex items-start gap-2 min-w-0">
                    <BookmarkCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-900 dark:text-white block">
                        Saved Shortlist ({savedProjects.length})
                      </span>
                      <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300 truncate block">
                        {savedProjects.map((p) => p.title).join(' · ')}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="contact-attach-saved-btn"
                    aria-pressed={shortlistAttached}
                    onClick={handleToggleAttachShortlist}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-mono font-semibold border transition-colors cursor-pointer shrink-0 ${
                      shortlistAttached
                        ? 'bg-amber-500/20 border-amber-500/45 text-amber-900 dark:text-amber-200'
                        : 'bg-white dark:bg-slate-900/80 border-amber-500/35 text-amber-800 dark:text-amber-300 hover:bg-amber-500/15'
                    }`}
                  >
                    {shortlistAttached ? (
                      <>
                        <X className="w-3 h-3" aria-hidden="true" />
                        <span>Remove Attached</span>
                      </>
                    ) : (
                      <>
                        <BookmarkCheck className="w-3 h-3" aria-hidden="true" />
                        <span>Attach to Message</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Name */}
                <div className="space-y-1.5">
                  <label htmlFor="contact-name" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Your Name <span className="text-[var(--text-accent)]">*</span>
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleChange}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'contact-name-error' : undefined}
                    placeholder="e.g. Alex Johnson"
                    className={`w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-950/80 border rounded-lg text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 transition-all ${
                      errors.name ? 'border-rose-500/80 focus:ring-rose-500' : 'border-slate-300 dark:border-slate-800 focus:ring-[var(--focus-ring-color)]'
                    }`}
                  />
                  {errors.name && (
                    <p id="contact-name-error" role="alert" className="text-[11px] text-rose-700 dark:text-rose-400 flex items-center gap-1 font-medium">
                      <AlertCircle className="w-3 h-3" aria-hidden="true" />
                      {errors.name}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div className="space-y-1.5">
                  <label htmlFor="contact-email" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Your Email <span className="text-[var(--text-accent)]">*</span>
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'contact-email-error' : undefined}
                    placeholder="e.g. alex@company.com"
                    className={`w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-950/80 border rounded-lg text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 transition-all ${
                      errors.email ? 'border-rose-500/80 focus:ring-rose-500' : 'border-slate-300 dark:border-slate-800 focus:ring-[var(--focus-ring-color)]'
                    }`}
                  />
                  {errors.email && (
                    <p id="contact-email-error" role="alert" className="text-[11px] text-rose-700 dark:text-rose-400 flex items-center gap-1 font-medium">
                      <AlertCircle className="w-3 h-3" aria-hidden="true" />
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>

              {/* Subject */}
              <div className="space-y-1.5">
                <label htmlFor="contact-subject" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Subject <span className="text-[var(--text-accent)]">*</span>
                </label>
                <input
                  id="contact-subject"
                  name="subject"
                  type="text"
                  value={formData.subject}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.subject)}
                  aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
                  placeholder="e.g. Internship Inquiry / Project Collaboration"
                  className={`w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-950/80 border rounded-lg text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 transition-all ${
                    errors.subject ? 'border-rose-500/80 focus:ring-rose-500' : 'border-slate-300 dark:border-slate-800 focus:ring-[var(--focus-ring-color)]'
                  }`}
                />
                {errors.subject && (
                  <p id="contact-subject-error" role="alert" className="text-[11px] text-rose-700 dark:text-rose-400 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3 h-3" aria-hidden="true" />
                    {errors.subject}
                  </p>
                )}
              </div>

              {/* Message */}
              <div className="space-y-1.5">
                <label htmlFor="contact-message" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Message <span className="text-[var(--text-accent)]">*</span>
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={5}
                  value={formData.message}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? 'contact-message-error' : undefined}
                  placeholder="Describe your project, internship opportunity, or question..."
                  className={`w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-950/80 border rounded-lg text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 transition-all resize-y ${
                    errors.message ? 'border-rose-500/80 focus:ring-rose-500' : 'border-slate-300 dark:border-slate-800 focus:ring-[var(--focus-ring-color)]'
                  }`}
                />
                {errors.message && (
                  <p id="contact-message-error" role="alert" className="text-[11px] text-rose-700 dark:text-rose-400 flex items-center gap-1 font-medium">
                    <AlertCircle className="w-3 h-3" aria-hidden="true" />
                    {errors.message}
                  </p>
                )}
              </div>

              {/* Submit Button & Privacy Notice */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                <button
                  type="submit"
                  disabled={isSubmitting || cooldownSeconds > 0}
                  data-testid="contact-submit-btn"
                  className="theme-btn-primary w-full sm:w-auto gap-2 px-6 py-3 text-xs sm:text-sm font-semibold rounded-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0"
                >
                  {isSubmitting ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Transmitting...</span>
                    </>
                  ) : cooldownSeconds > 0 ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Wait {cooldownSeconds}s to Resend</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Send Message</span>
                    </>
                  )}
                </button>

                <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                  Submitted details are stored solely to respond to your inquiry.{' '}
                  <a
                    href="/privacy-policy"
                    data-testid="contact-privacy-link"
                    onClick={(e) => {
                      e.preventDefault();
                      window.history.pushState({}, '', '/privacy-policy');
                      window.dispatchEvent(new PopStateEvent('popstate'));
                      window.scrollTo({ top: 0, behavior: 'auto' });
                    }}
                    className="theme-text-accent font-medium underline underline-offset-2 hover:opacity-85 transition-opacity"
                  >
                    Read Privacy Policy
                  </a>
                </p>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};
