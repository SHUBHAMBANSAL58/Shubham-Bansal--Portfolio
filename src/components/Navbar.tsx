import React, { useState, useEffect } from 'react';
import { Menu, X, FileDown, Search, Command, Sparkles, UserCheck, Sun, Moon } from 'lucide-react';
import { PERSONAL_INFO } from '../data/portfolioData';
import { useTheme } from '../context/ThemeContext';
import { AnalyticsEvents } from '../utils/firebaseAnalytics';

interface NavbarProps {
  onOpenResume: () => void;
  onOpenCommandCenter: () => void;
  onOpenRecruiterView: () => void;
  onOpenAIAssistant: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenResume,
  onOpenCommandCenter,
  onOpenRecruiterView,
  onOpenAIAssistant
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const { theme, toggleTheme, isDark } = useTheme();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 30);

      const sections = ['home', 'about', 'skills', 'experience', 'projects', 'journey', 'certificates', 'education', 'contact'];
      const scrollPosition = window.scrollY + 120;

      for (const sectionId of sections) {
        const el = document.getElementById(sectionId);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            setActiveSection(sectionId);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const navLinks = [
    { label: 'About', href: '#about', id: 'about' },
    { label: 'Skills', href: '#skills', id: 'skills' },
    { label: 'Experience', href: '#experience', id: 'experience' },
    { label: 'Projects', href: '#projects', id: 'projects' },
    { label: 'Journey', href: '#journey', id: 'journey' },
    { label: 'Contact', href: '#contact', id: 'contact' }
  ];

  const allSections = [
    { label: 'Home', href: '#home', id: 'home' },
    { label: 'About', href: '#about', id: 'about' },
    { label: 'Skills', href: '#skills', id: 'skills' },
    { label: 'Experience', href: '#experience', id: 'experience' },
    { label: 'Projects', href: '#projects', id: 'projects' },
    { label: 'Journey', href: '#journey', id: 'journey' },
    { label: 'Certificates', href: '#certificates', id: 'certificates' },
    { label: 'Education', href: '#education', id: 'education' },
    { label: 'GitHub', href: '#github', id: 'github' },
    { label: 'Contact', href: '#contact', id: 'contact' }
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-200 ${
        scrolled
          ? 'theme-nav-shell backdrop-blur-md shadow-lg shadow-black/5 dark:shadow-black/25'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between gap-6">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#home"
          className="text-lg font-bold tracking-tight text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
        >
          <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-700 to-cyan-700 text-white font-mono font-bold text-sm flex items-center justify-center shadow-md shadow-indigo-500/20">
            SB
          </span>
          <span className="font-semibold text-slate-800 dark:text-slate-100">{PERSONAL_INFO.name}</span>
        </a>

        {/* Zone 2: Concise single-line text links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-700 dark:text-slate-300">
          {navLinks.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <a
                key={link.id}
                href={link.href}
                aria-current={isActive ? 'page' : undefined}
                className={`whitespace-nowrap shrink-0 transition-colors py-1 relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded ${
                  isActive
                    ? 'text-indigo-800 dark:text-white font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {link.label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-indigo-500 to-cyan-400 rounded-full" />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Actions Cluster */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Theme Toggle Switch */}
          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
            aria-label={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
            className="theme-btn-secondary p-2 rounded-xl cursor-pointer"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-700" />
            )}
          </button>

          {/* Command Center Launcher */}
          <button
            type="button"
            onClick={onOpenCommandCenter}
            className="hidden sm:inline-flex theme-btn-secondary items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer"
            title="Open Command Center (Cmd+K)"
          >
            <Search className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
            <span className="hidden md:inline">Search</span>
            <kbd className="text-[10px] font-mono px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold">
              ⌘K
            </kbd>
          </button>

          {/* Recruiter Quick View */}
          <button
            type="button"
            onClick={onOpenRecruiterView}
            className="hidden xl:inline-flex theme-btn-secondary items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5 text-cyan-700 dark:text-cyan-400" />
            <span>Recruiter View</span>
          </button>

          {/* AI Assistant Button */}
          <button
            type="button"
            onClick={() => {
              AnalyticsEvents.trackAskAIAssistantClicked();
              onOpenAIAssistant();
            }}
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-800 dark:text-indigo-200 hover:text-indigo-950 dark:hover:text-white bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/70 border border-indigo-300 dark:border-indigo-700/70 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-700 dark:text-indigo-300" />
            <span>Ask AI</span>
          </button>

          {/* Primary Action: Download Resume */}
          <button
            type="button"
            onClick={onOpenResume}
            className="hidden sm:inline-flex theme-btn-primary items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Resume</span>
          </button>

          {/* Mobile menu toggle button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white dark:bg-[#070b19] border-b border-slate-200 dark:border-slate-800 px-6 py-6 space-y-4 animate-in fade-in slide-in-from-top-4 duration-200 shadow-2xl">
          <div className="grid grid-cols-2 gap-2">
            {allSections.map((item) => (
              <a
                key={item.id}
                href={item.href}
                aria-current={activeSection === item.id ? 'page' : undefined}
                onClick={() => setMobileMenuOpen(false)}
                className={`px-3 py-2 text-sm rounded-md transition-colors ${
                  activeSection === item.id
                    ? 'bg-indigo-50 dark:bg-indigo-600/20 text-indigo-800 dark:text-indigo-200 font-semibold border border-indigo-200 dark:border-indigo-500/30'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenCommandCenter();
              }}
              className="w-full theme-btn-secondary gap-2 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Search className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Command Center (Search)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenRecruiterView();
              }}
              className="w-full theme-btn-cyan gap-2 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer"
            >
              <UserCheck className="w-4 h-4 text-cyan-700 dark:text-cyan-400" />
              <span>Recruiter Quick View</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                AnalyticsEvents.trackAskAIAssistantClicked();
                onOpenAIAssistant();
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-indigo-800 dark:text-indigo-200 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-300 dark:border-indigo-800 rounded-lg cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-indigo-700 dark:text-indigo-300" />
              <span>Ask AI Portfolio Assistant</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenResume();
              }}
              className="w-full theme-btn-primary gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              <span>Download Resume (PDF)</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
