import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Sparkles,
  Send,
  Bot,
  User,
  ShieldCheck,
  Search,
  ExternalLink,
  RotateCcw,
  Cpu,
  Zap,
  Layers,
  CheckCircle2,
  AlertCircle,
  Globe,
  ArrowUpRight,
  Briefcase,
  Code2,
  Copy,
  Check,
  BookmarkCheck
} from 'lucide-react';
import { AnalyticsEvents } from '../utils/firebaseAnalytics';
import { doc, setDoc } from 'firebase/firestore';
import { db as firestore } from '../lib/firebase';
import { useCmsPortfolio } from '../context/CmsContext';
import { sanitizeHttpUrl } from '../utils/urlSanitizer';
import { useSavedProjects, resolveSavedProjects } from '../utils/savedProjects';

interface GroundingSource {
  title: string;
  url: string;
}

export interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  content: string;
  timestamp: string;
  groundingSources?: GroundingSource[];
  searchQueries?: string[];
  modelUsed?: string;
}

export type AssistantRole =
  | 'portfolio_guide'
  | 'recruiter_assistant'
  | 'technical_architect'
  | 'project_specialist'
  | 'fast_qa';
export type GeminiModel = 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite';

interface AIAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProject?: (projectId: string) => void;
  initialPrompt?: string | null;
  onClearInitialPrompt?: () => void;
}

const DEFAULT_WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome-0',
  role: 'assistant',
  content: `Hello! I am Shubham Bansal's AI Assistant powered by Google Gemini. I am grounded in his verified portfolio data, all 8 featured projects (SkillSync AI, AETHERGRID, NEXORA V3, TraceNest, QuizVerse Nexus, Agile Kanban PM Tool, Simple E-commerce Store, and HRMS), verified internships (CodSoft, CodeAlpha, Thiranex), and credentials.

You can ask me about any project's stack, case study, or 4-tier architecture, or switch roles for recruiter briefs or rapid Q&A. How can I assist you today?`,
  timestamp: 'Just now',
  modelUsed: 'gemini-3.5-flash-lite',
};

const PROMPT_SUGGESTIONS: Record<AssistantRole, string[]> = {
  portfolio_guide: [
    'Who is Shubham Bansal?',
    'Overview of all 8 featured projects',
    'Tell me about AETHERGRID & NEXORA V3',
    'What internships has he completed?',
    'How do I contact him?'
  ],
  recruiter_assistant: [
    'Summarize his software engineering readiness',
    'Highlight his strongest full-stack & AI builds',
    'What do TraceNest and QuizVerse Nexus show?',
    'Which verified internships has he done?'
  ],
  technical_architect: [
    'Explain the 4-tier architecture of SkillSync AI',
    'How does AETHERGRID combine 3D & AI risk views?',
    'Break down NEXORA V3 orchestration & TraceNest',
    'Compare MongoDB vs SQLite across his builds'
  ],
  project_specialist: [
    'Compare SkillSync AI, NEXORA V3, and AETHERGRID',
    'Walk through QuizVerse Nexus & TraceNest features',
    'Compare Kanban PM Tool, E-commerce Store, and HRMS',
    'List GitHub repos and stacks for all 8 projects'
  ],
  fast_qa: [
    'Is Shubham open to internships right now?',
    'What is his email address?',
    'List all 8 projects in one line',
    'Which college is he attending?'
  ],
};

const STORAGE_KEY = 'sb_gemini_chat_history_v2';
const SESSION_ID_KEY = 'sb_gemini_chat_session_id';

export const AIAssistantModal: React.FC<AIAssistantModalProps> = ({
  isOpen,
  onClose,
  onSelectProject,
  initialPrompt,
  onClearInitialPrompt,
}) => {
  const { portfolio } = useCmsPortfolio();
  const projects = portfolio.projects;
  const { savedIds } = useSavedProjects();
  const savedProjects = resolveSavedProjects(projects, savedIds);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            const valid = parsed.filter(
              (m): m is ChatMessage =>
                Boolean(m) &&
                typeof m.id === 'string' &&
                (m.role === 'assistant' || m.role === 'user') &&
                typeof m.content === 'string' &&
                typeof m.timestamp === 'string'
            );
            if (valid.length > 0) return valid;
          }
        }
      } catch {
        // Fallback to default
      }
    }
    return [DEFAULT_WELCOME_MESSAGE];
  });

  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [role, setRole] = useState<AssistantRole>('portfolio_guide');
  const [model, setModel] = useState<GeminiModel>('gemini-3.5-flash-lite');
  const [enableSearchGrounding, setEnableSearchGrounding] = useState(true);
  const [sessionId, setSessionId] = useState<string>('');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Initialize or restore high-entropy session ID
  useEffect(() => {
    if (typeof window !== 'undefined') {
      let currentSessionId = localStorage.getItem(SESSION_ID_KEY);
      if (!currentSessionId || !/^[a-zA-Z0-9_-]{8,128}$/.test(currentSessionId)) {
        const randomSuffix =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
        currentSessionId = `session_${randomSuffix}`;
        localStorage.setItem(SESSION_ID_KEY, currentSessionId);
      }
      setSessionId(currentSessionId);
    }
  }, []);

  // Save messages to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined' && messages.length > 0) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
      } catch {
        // Ignore quota errors
      }
    }
  }, [messages]);

  // Sync scroll on open and message changes, plus cleanup overflow & Escape handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
      setTimeout(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        inputRef.current?.focus();
      }, 100);
    } else {
      document.body.style.overflow = 'auto';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'auto';
    };
  }, [isOpen, onClose, messages, isTyping]);

  // Keep fast gemini-3.5-flash-lite default when switching roles unless user manually overrides
  const handleRoleChange = (newRole: AssistantRole) => {
    setRole(newRole);
    if (newRole === 'fast_qa') {
      setModel('gemini-3.5-flash-lite');
    }
  };

  const handleClearChat = () => {
    setMessages([DEFAULT_WELCOME_MESSAGE]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    setErrorBanner(null);
  };

  const handleCopyMessage = async (msgId: string, text: string) => {
    let copied = false;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      // Fallback below
    }
    if (!copied) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setCopiedMsgId(msgId);
      setTimeout(() => setCopiedMsgId((prev) => (prev === msgId ? null : prev)), 2000);
    }
  };

  const lastDispatchedPromptRef = useRef<string | null>(null);

  const handleSend = async (textToSend?: string) => {
    const queryText = (textToSend || input).trim();
    if (!queryText || isTyping) return;

    setErrorBanner(null);

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: queryText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    // Update messages array with user's question
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput('');
    setIsTyping(true);

    try {
      // Build server request payload with conversation history
      const historyPayload = updatedMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const liveSummary = [
        `Role: ${portfolio.profile.role} (${portfolio.profile.location})`,
        `Published Projects: ${projects.map((p) => `${p.title} [${p.technologies.slice(0, 5).join(', ')}]`).join(' | ')}`,
        portfolio.achievements.length > 0
          ? `Achievements: ${portfolio.achievements.map((a) => `${a.title} (${a.issuerOrEvent})`).join(' | ')}`
          : '',
        portfolio.linkedinUpdates.length > 0
          ? `Recent LinkedIn Updates: ${portfolio.linkedinUpdates.slice(0, 4).map((l) => `${l.title} (${l.publishedDate})`).join(' | ')}`
          : '',
      ]
        .filter(Boolean)
        .join('\n');

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: historyPayload,
          role,
          model,
          enableSearch: enableSearchGrounding,
          portfolioSummary: liveSummary,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || errorData.details || `HTTP error ${res.status}`);
      }

      const data = await res.json();

      const assistantMessage: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: data.reply || 'No response returned from model.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        groundingSources: data.groundingSources || [],
        searchQueries: data.searchQueries || [],
        modelUsed: data.modelUsed || model,
      };

      setMessages((prev) => [...prev, assistantMessage]);

      // Telemetry & Firestore session tracking
      AnalyticsEvents.trackAskAIAssistantClicked();

      if (sessionId) {
        try {
          const sessionRef = doc(firestore, 'chatSessions', sessionId);
          setDoc(
            sessionRef,
            {
              sessionId,
              role,
              model: data.modelUsed || model,
              messagesCount: updatedMessages.length + 1,
              lastMessageSnippet: queryText.slice(0, 150),
              updatedAt: new Date().toISOString(),
            },
            { merge: true }
          ).catch((e) => console.debug('Firestore session update note:', e));
        } catch {
          // Non-blocking
        }
      }
    } catch (err: unknown) {
      console.error('Chat error:', err);
      const errMsg = err instanceof Error ? err.message : 'Connection interrupted.';
      setErrorBanner(errMsg);

      // Graceful offline assistant fallback grounded in core portfolio facts
      const fallbackReply = `I encountered a network issue communicating with the live Gemini endpoint (${errMsg}).

Here is Shubham's verified information:
• Role: Aspiring Full Stack Developer & AI Enthusiast (2nd Year B.Tech CSE, IMS Engineering College, AKTU).
• Core Stack: React.js, Node.js, Express.js, MongoDB, SQLite, Python, Tailwind CSS.
• Internships: CodSoft, CodeAlpha, Thiranex, and MyGov India.
• Contact: bansalshubham182@gmail.com | LinkedIn: linkedin.com/in/shubham-bansal-600099424.`;

      const fallbackMsg: ChatMessage = {
        id: `fallback-${Date.now()}`,
        role: 'assistant',
        content: fallbackReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: 'offline-grounded-fallback',
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      lastDispatchedPromptRef.current = null;
      return;
    }
    const trimmed = initialPrompt?.trim();
    if (!trimmed || isTyping || lastDispatchedPromptRef.current === trimmed) return;
    lastDispatchedPromptRef.current = trimmed;
    onClearInitialPrompt?.();
    void handleSend(trimmed);
  }, [isOpen, initialPrompt, isTyping]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gemini-chat-title"
      className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl h-[680px] max-h-[92vh] flex flex-col rounded-xl bg-[var(--bg-card-elevated)] border border-[var(--border-medium)] overflow-hidden transition-colors duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="p-4 sm:px-6 bg-[var(--bg-canvas-subtle)] border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl theme-brand-mark flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="gemini-chat-title" className="text-sm sm:text-base font-bold text-[var(--text-primary)]" style={{ fontFamily: 'var(--font-heading)' }}>
                  Gemini Portfolio Chatbot
                </h2>
                <span className="text-[10px] font-mono font-medium theme-accent-soft px-2 py-0.5 rounded-xl border">
                  Multi-Turn
                </span>
              </div>
              <p className="text-[11px] font-mono text-[var(--text-muted)]">
                Grounded in Shubham Bansal's verified resume, repositories & web data
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleClearChat}
              title="Clear conversation history"
              className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
              aria-label="Clear chat"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
              aria-label="Close Gemini chat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Persona Role & Model Controls Strip */}
        <div className="px-4 py-2.5 bg-[var(--bg-canvas-subtle)] border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2.5 text-xs">
          {/* Persona Roles */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
            <span className="text-[11px] font-mono text-[var(--text-muted)] shrink-0 font-medium mr-1">
              Role:
            </span>
            <button
              type="button"
              onClick={() => handleRoleChange('portfolio_guide')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border transition-all cursor-pointer shrink-0 ${
                role === 'portfolio_guide'
                  ? 'theme-accent-active font-semibold shadow-xs'
                  : 'bg-[var(--bg-card-elevated)] text-[var(--text-body)] border-[var(--border-subtle)] hover:border-[var(--border-accent)]'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Portfolio Guide</span>
            </button>

            <button
              type="button"
              onClick={() => handleRoleChange('recruiter_assistant')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border transition-all cursor-pointer shrink-0 ${
                role === 'recruiter_assistant'
                  ? 'theme-accent-active font-semibold shadow-xs'
                  : 'bg-[var(--bg-card-elevated)] text-[var(--text-body)] border-[var(--border-subtle)] hover:border-[var(--border-accent)]'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>Recruiter</span>
            </button>

            <button
              type="button"
              onClick={() => handleRoleChange('technical_architect')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border transition-all cursor-pointer shrink-0 ${
                role === 'technical_architect'
                  ? 'theme-accent-active font-semibold shadow-xs'
                  : 'bg-[var(--bg-card-elevated)] text-[var(--text-body)] border-[var(--border-subtle)] hover:border-[var(--border-accent)]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Architect</span>
            </button>

            <button
              type="button"
              onClick={() => handleRoleChange('project_specialist')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border transition-all cursor-pointer shrink-0 ${
                role === 'project_specialist'
                  ? 'theme-accent-active font-semibold shadow-xs'
                  : 'bg-[var(--bg-card-elevated)] text-[var(--text-body)] border-[var(--border-subtle)] hover:border-[var(--border-accent)]'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Project Specialist</span>
            </button>

            <button
              type="button"
              onClick={() => handleRoleChange('fast_qa')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border transition-all cursor-pointer shrink-0 ${
                role === 'fast_qa'
                  ? 'theme-accent-active font-semibold shadow-xs'
                  : 'bg-[var(--bg-card-elevated)] text-[var(--text-body)] border-[var(--border-subtle)] hover:border-[var(--border-accent)]'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Fast Q&A</span>
            </button>
          </div>

          {/* Model Selector & Google Search Grounding Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Model Badge / Dropdown */}
            <div className="flex items-center gap-1 bg-[var(--bg-card-elevated)] border border-[var(--border-subtle)] rounded-md px-2 py-0.5">
              <Cpu className="w-3 h-3 theme-text-accent" />
              <select
                value={model}
                onChange={(e) => setModel(e.target.value as GeminiModel)}
                className="bg-transparent text-[11px] font-mono text-[var(--text-body)] focus:outline-none cursor-pointer"
                aria-label="Select Gemini model"
              >
                <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Fast Default)</option>
                <option value="gemini-4-hydrogen">gemini-4-hydrogen (General + Search)</option>
              </select>
            </div>

            {/* Google Search Grounding Toggle */}
            <button
              type="button"
              onClick={() => setEnableSearchGrounding(!enableSearchGrounding)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono font-medium transition-colors border cursor-pointer ${
                enableSearchGrounding
                  ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-300 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-300'
                  : 'bg-[var(--bg-card-elevated)] border-[var(--border-subtle)] text-[var(--text-muted)]'
              }`}
              title={enableSearchGrounding ? 'Google Search Grounding active' : 'Click to enable Google Search Grounding'}
            >
              <Globe className="w-3 h-3 text-emerald-500" />
              <span>Search Grounding: {enableSearchGrounding ? 'On' : 'Off'}</span>
            </button>
          </div>
        </div>

        {/* Error Banner if applicable */}
        {errorBanner && (
          <div className="px-4 py-2 bg-rose-50 dark:bg-rose-950/60 border-b border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-500" />
              <span>{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="text-[11px] font-medium underline hover:text-rose-900 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Chat History Thread */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs sm:text-sm">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-7 h-7 rounded-xl theme-accent-soft border flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`p-3.5 sm:p-4 rounded-xl max-w-[85%] leading-relaxed ${
                  msg.role === 'user'
                    ? 'theme-accent-active border'
                    : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] whitespace-pre-wrap'
                }`}
              >
                {/* Content */}
                <div className="space-y-2">{msg.content}</div>

                {/* Grounding Sources (Search Grounding Results) */}
                {msg.groundingSources && msg.groundingSources.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-800/80">
                    <div className="flex items-center gap-1 text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold mb-1.5">
                      <Search className="w-3 h-3" />
                      <span>Google Search Grounding Sources:</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.groundingSources.slice(0, 4).map((source, sIdx) => {
                        const safeHref = sanitizeHttpUrl(source.url);
                        if (!safeHref) return null;
                        return (
                          <a
                            key={sIdx}
                            href={safeHref}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-[var(--bg-card-elevated)] border border-[var(--border-subtle)] text-[var(--text-body)] hover:text-[var(--text-accent)] hover:border-[var(--border-accent)] transition-colors shadow-2xs"
                          >
                            <span className="truncate max-w-[180px]">{source.title}</span>
                            <ExternalLink className="w-2.5 h-2.5 shrink-0 opacity-70" />
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Project Dossier Quick Jump when assistant message references featured projects */}
                {msg.role === 'assistant' && onSelectProject && (() => {
                  const lowerContent = msg.content.toLowerCase();
                  const mentionedProjects = projects.filter((p) => {
                    const lowerTitle = p.title.toLowerCase();
                    if (lowerContent.includes(lowerTitle)) return true;
                    if (p.id === 'hrms-system' && lowerContent.includes('hrms')) return true;
                    if (p.id === 'project-management-tool' && lowerContent.includes('kanban')) return true;
                    if (p.id === 'simple-ecommerce-store' && lowerContent.includes('e-commerce')) return true;
                    return false;
                  });
                  if (mentionedProjects.length === 0 || msg.id === 'welcome-0') return null;
                  return (
                    <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-800/80 flex flex-wrap gap-1.5">
                      {mentionedProjects.map((proj) => (
                        <button
                          key={proj.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectProject(proj.id);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-mono font-medium theme-accent-soft border hover:opacity-90 transition-opacity cursor-pointer"
                        >
                          <span>Inspect {proj.title}</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      ))}
                    </div>
                  );
                })()}

                {/* Footer Timestamp, Copy Action, and Model Used */}
                <div className="flex items-center justify-between gap-2 mt-2 pt-1 text-[10px] opacity-75 font-mono">
                  <div className="flex items-center gap-2.5">
                    <span>{msg.timestamp}</span>
                    {msg.role === 'assistant' && (
                      <button
                        type="button"
                        data-testid="ai-copy-response"
                        onClick={() => handleCopyMessage(msg.id, msg.content)}
                        aria-label={copiedMsgId === msg.id ? 'Response copied' : 'Copy assistant response'}
                        className="inline-flex items-center gap-1 hover:text-[var(--text-accent)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus-ring-color)] rounded px-0.5"
                      >
                        {copiedMsgId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                            <span className="text-emerald-700 dark:text-emerald-400">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" aria-hidden="true" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  {msg.modelUsed && (
                    <span className="px-1 py-0.2 rounded bg-black/10 dark:bg-white/10">
                      {msg.modelUsed}
                    </span>
                  )}
                </div>
              </div>

              {msg.role === 'user' && (
                <div className="w-7 h-7 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)] shrink-0 mt-0.5">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {isTyping && (
            <div className="flex items-center gap-2 text-xs theme-text-accent font-mono pl-10 animate-pulse">
              <span className="w-2 h-2 rounded-full bg-[var(--text-accent)] animate-bounce" />
              <span className="w-2 h-2 rounded-full bg-[var(--text-accent)] animate-bounce [animation-delay:0.2s]" />
              <span className="w-2 h-2 rounded-full bg-[var(--text-accent)] animate-bounce [animation-delay:0.4s]" />
              <span>
                Gemini {model} {enableSearchGrounding && model === 'gemini-4-hydrogen' ? 'grounding with Google Search...' : 'generating portfolio response...'}
              </span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Dynamic Prompt Suggestions */}
        <div className="px-4 py-2 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas-subtle)] flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0">
          <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-wider shrink-0 mr-1">
            Suggested:
          </span>
          {savedProjects.length > 0 && (
            <button
              type="button"
              data-testid="ai-ask-shortlist-chip"
              onClick={() => {
                const names = savedProjects.map((p) => p.title).join(', ');
                handleSend(
                  `Summarize and compare my shortlisted projects (${names}), highlighting their tech stacks and key engineering strengths.`
                );
              }}
              disabled={isTyping}
              className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold whitespace-nowrap px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 dark:hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/50 shrink-0 transition-colors cursor-pointer disabled:opacity-50"
            >
              <BookmarkCheck className="w-3 h-3 text-amber-600 dark:text-amber-400" />
              <span>Ask About Shortlist ({savedProjects.length})</span>
            </button>
          )}
          {PROMPT_SUGGESTIONS[role].map((suggestion, sIdx) => (
            <button
              key={sIdx}
              type="button"
              onClick={() => handleSend(suggestion)}
              disabled={isTyping}
              className="text-[11px] font-mono whitespace-nowrap px-2.5 py-1 rounded-md bg-[var(--bg-card-elevated)] hover:bg-[var(--bg-surface)] text-[var(--text-body)] hover:text-[var(--text-accent)] border border-[var(--border-subtle)] hover:border-[var(--border-accent)] shrink-0 transition-colors cursor-pointer disabled:opacity-50"
            >
              {suggestion}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="p-3 sm:p-4 bg-[var(--bg-canvas-subtle)] border-t border-[var(--border-subtle)] shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                role === 'technical_architect'
                  ? 'Ask for architecture breakdown, data flow, or system comparisons...'
                  : role === 'recruiter_assistant'
                  ? 'Ask about internship readiness, degree timeline, or candidate fit...'
                  : role === 'project_specialist'
                  ? 'Compare projects, case study challenges, or repositories...'
                  : role === 'fast_qa'
                  ? 'Ask a quick question about Shubham...'
                  : 'Ask about Shubham\'s skills, projects, or live web info...'
              }
              className="flex-1 px-4 py-2 text-xs sm:text-sm bg-[var(--bg-card-elevated)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring-color)] transition-colors"
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              className="theme-btn-primary px-4 py-2 text-xs sm:text-sm font-mono uppercase tracking-[0.08em] font-semibold disabled:opacity-40 rounded-xl gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>

          {/* Strict Disclosure */}
          <div className="flex flex-wrap items-center justify-between gap-2 mt-2 font-mono text-[10px] text-[var(--text-muted)]">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-500" />
              <span>Multi-turn Gemini AI Chatbot · Grounded in verified portfolio & Google Search data</span>
            </span>
            <span>Active Model: {model}</span>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
