import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Terminal as TerminalIcon, X, CornerDownLeft, Sparkles } from 'lucide-react';
import { useCmsPortfolio } from '../context/CmsContext';
import { useTheme } from '../context/ThemeContext';
import {
  evaluateTerminalCommand,
  TERMINAL_COMMANDS_LIST,
} from '../utils/developerTerminal';
import { useSavedProjects } from '../utils/savedProjects';

interface TerminalEntry {
  id: string;
  command: string;
  lines: string[];
}

interface DeveloperTerminalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenResume: () => void;
  onSelectProject: (projectId: string) => void;
  onStartTour: (tourId?: string) => void;
  onOpenPresentation?: () => void;
  onOpenPortfolioMap?: () => void;
  onOpenCompare?: () => void;
}

const QUICK_COMMANDS = ['help', 'projects', 'shortlist', 'compare', 'stack', 'skills', 'status', 'presentation', 'map', 'tour', 'theme', 'clear'] as const;

export const DeveloperTerminalModal: React.FC<DeveloperTerminalModalProps> = ({
  isOpen,
  onClose,
  onOpenResume,
  onSelectProject,
  onStartTour,
  onOpenPresentation,
  onOpenPortfolioMap,
  onOpenCompare,
}) => {
  const { portfolio } = useCmsPortfolio();
  const { toggleTheme, setTheme, setThemeVariant } = useTheme();
  const { savedIds } = useSavedProjects();

  const [input, setInput] = useState('');
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [entries, setEntries] = useState<TerminalEntry[]>([
    {
      id: 'init-0',
      command: 'help',
      lines: [
        'Portfolio Interactive Developer Shell',
        'Type any safe command (`help`, `projects`, `skills`, `experience`, `tour`, `theme`, `clear`) or click a shortcut below.',
      ],
    },
  ]);

  const inputRef = useRef<HTMLInputElement>(null);
  const outputEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 60);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'auto';
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      outputEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [entries, isOpen]);

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;

    const result = evaluateTerminalCommand(trimmed, {
      profile: portfolio.profile,
      projects: portfolio.projects,
      skillCategories: portfolio.skillCategories,
      experiences: portfolio.experiences,
      education: portfolio.education,
      certifications: portfolio.certifications,
      savedProjectIds: savedIds,
    });

    setCommandHistory((prev) => [trimmed, ...prev.slice(0, 39)]);
    setHistoryIndex(-1);
    setInput('');

    if (result.effect.type === 'clear') {
      setEntries([]);
      return;
    }

    setEntries((prev) => [
      ...prev,
      {
        id: `cmd-${Date.now()}-${prev.length}`,
        command: trimmed,
        lines: result.lines,
      },
    ]);

    switch (result.effect.type) {
      case 'navigate': {
        const targetId = result.effect.href.replace(/^#/, '');
        setTimeout(() => {
          document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
        break;
      }
      case 'open_project': {
        const pid = result.effect.projectId;
        setTimeout(() => {
          onClose();
          onSelectProject(pid);
        }, 220);
        break;
      }
      case 'open_resume':
        setTimeout(() => {
          onClose();
          onOpenResume();
        }, 180);
        break;
      case 'toggle_theme':
        toggleTheme();
        break;
      case 'set_mode':
        setTheme(result.effect.mode);
        break;
      case 'set_theme':
        setThemeVariant(result.effect.variant);
        break;
      case 'open_shortlist':
        setTimeout(() => {
          onClose();
          window.dispatchEvent(new CustomEvent('nexus:open-shortlist'));
          document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
        }, 160);
        break;
      case 'open_compare':
        setTimeout(() => {
          onClose();
          if (onOpenCompare) {
            onOpenCompare();
          } else {
            window.dispatchEvent(new CustomEvent('nexus:open-compare'));
          }
        }, 160);
        break;
      case 'start_tour': {
        const tid = result.effect.tourId;
        setTimeout(() => {
          onClose();
          onStartTour(tid);
        }, 180);
        break;
      }
      case 'open_presentation':
        setTimeout(() => {
          onClose();
          onOpenPresentation?.();
        }, 180);
        break;
      case 'open_map':
        setTimeout(() => {
          onClose();
          onOpenPortfolioMap?.();
        }, 180);
        break;
      default:
        break;
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length === 0) return;
      const nextIdx = Math.min(historyIndex + 1, commandHistory.length - 1);
      setHistoryIndex(nextIdx);
      setInput(commandHistory[nextIdx] || '');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex <= 0) {
        setHistoryIndex(-1);
        setInput('');
      } else {
        const nextIdx = historyIndex - 1;
        setHistoryIndex(nextIdx);
        setInput(commandHistory[nextIdx] || '');
      }
    } else if (e.key === 'Tab') {
      const partial = input.trim().toLowerCase();
      if (!partial) return;
      const match = TERMINAL_COMMANDS_LIST.find((cmd) => cmd.startsWith(partial));
      if (match) {
        e.preventDefault();
        setInput(match);
      }
    }
  };

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dev-terminal-title"
      className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl h-[600px] max-h-[86vh] flex flex-col rounded-2xl bg-[var(--bg-canvas)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden font-mono"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Terminal Title Bar */}
        <div className="px-4 py-3 bg-[var(--bg-card-elevated)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500/85" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400/85" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/85" />
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <TerminalIcon className="w-4 h-4 theme-text-secondary-accent shrink-0" />
              <h2 id="dev-terminal-title" className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] truncate">
                shubham@portfolio:~ — Interactive Terminal
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Developer Terminal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Command Shortcuts */}
        <div className="px-4 py-2 bg-[var(--bg-canvas-subtle)] border-b border-[var(--border-subtle)] flex flex-wrap items-center gap-1.5 shrink-0">
          <span className="text-[11px] text-[var(--text-muted)] mr-1 shrink-0 flex items-center gap-1">
            <Sparkles className="w-3 h-3 theme-text-secondary-accent" />
            Quick:
          </span>
          {QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => runCommand(cmd)}
              className="px-2 py-1 rounded text-[11px] bg-[var(--bg-surface)] hover:border-[var(--border-accent)] theme-text-secondary-accent border border-[var(--border-subtle)] transition-colors cursor-pointer shrink-0"
            >
              {cmd}
            </button>
          ))}
        </div>

        {/* Scrollable Terminal Buffer */}
        <div
          className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs leading-relaxed"
          onClick={() => inputRef.current?.focus()}
        >
          {entries.length === 0 ? (
            <p className="text-[var(--text-muted)]">Buffer cleared. Type `help` to view available commands.</p>
          ) : (
            entries.map((entry) => (
              <div key={entry.id} className="space-y-1.5">
                <div className="flex items-center gap-2 theme-text-secondary-accent">
                  <span className="text-emerald-600 dark:text-emerald-400 select-none">$</span>
                  <span className="font-semibold text-[var(--text-primary)]">{entry.command}</span>
                </div>
                <div className="pl-4 space-y-0.5 text-[var(--text-body)] whitespace-pre-wrap break-words">
                  {entry.lines.map((line, lIdx) => (
                    <div key={`${entry.id}-l-${lIdx}`}>{line}</div>
                  ))}
                </div>
              </div>
            ))
          )}
          <div ref={outputEndRef} />
        </div>

        {/* Command Prompt Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCommand(input);
          }}
          className="px-4 py-3 bg-[var(--bg-card-elevated)] border-t border-[var(--border-subtle)] flex items-center gap-2.5 shrink-0"
        >
          <span className="text-emerald-600 dark:text-emerald-400 text-xs font-bold select-none shrink-0">$</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Enter command (e.g. help, projects, open SkillSync, skills, tour, clear)..."
            aria-label="Terminal command input"
            autoComplete="off"
            spellCheck={false}
            className="flex-1 bg-transparent text-xs sm:text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="theme-btn-primary gap-1 px-3 py-1.5 rounded-lg disabled:opacity-40 text-xs font-semibold cursor-pointer shrink-0"
          >
            <span>Run</span>
            <CornerDownLeft className="w-3 h-3" />
          </button>
        </form>
      </div>
    </div>,
    document.body
  );
};
