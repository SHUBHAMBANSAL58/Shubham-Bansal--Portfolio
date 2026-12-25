import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useCmsPortfolio } from '../context/CmsContext';
import type { CmsCertification } from '../types/cms';
import { Award, ExternalLink, ShieldCheck, CheckCircle2, X, FileText } from 'lucide-react';
import { TiltGlowCard } from './ui/TiltGlowCard';

export const Certifications: React.FC = () => {
  const { portfolio } = useCmsPortfolio();
  const certifications = portfolio.certifications;
  const [activeCert, setActiveCert] = useState<CmsCertification | null>(null);
  const [certImgError, setCertImgError] = useState(false);

  useEffect(() => {
    setCertImgError(false);
  }, [activeCert]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeCert) setActiveCert(null);
    };
    if (activeCert) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'auto';
    };
  }, [activeCert]);

  if (certifications.length === 0) return null;

  return (
    <section id="certificates" className="py-20 sm:py-24 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] relative">
      <div className="max-w-7xl mx-auto px-5 sm:px-6">
        {/* Section Header */}
        <div className="max-w-2xl mb-12 space-y-3">
          <span className="text-xs font-mono uppercase tracking-widest theme-text-accent font-semibold block">
            Certifications
          </span>
          <h2
            className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]"
            style={{ fontFamily: 'var(--font-heading)' }}
          >
            Verified Credentials
          </h2>
          <p className="text-[16px] leading-[1.6] text-[var(--text-body)]">
            Authenticated certifications from IBM, Google Skills, be10x, and Unstop across AI, cloud, and security.
          </p>
        </div>

        {/* Certificate Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {certifications.map((cert) => (
            <TiltGlowCard
              key={cert.id}
              maxTilt={2}
              glowColor={cert.verificationUrl ? 'emerald' : 'cyan'}
              className="p-6 rounded-2xl theme-card-surface flex flex-col justify-between group"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="w-10 h-10 rounded-xl border theme-accent-soft flex items-center justify-center transition-colors">
                    <Award className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${
                        cert.verificationUrl
                          ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-700 dark:text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                          : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-700 dark:text-cyan-300'
                      }`}
                    >
                      <span className="relative flex h-1.5 w-1.5 shrink-0" aria-hidden="true">
                        {cert.verificationUrl && (
                          <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping motion-reduce:animate-none" />
                        )}
                        <span
                          className={`relative inline-flex rounded-full h-1.5 w-1.5 ${
                            cert.verificationUrl
                              ? 'bg-emerald-500 dark:bg-emerald-400'
                              : 'bg-cyan-500 dark:bg-cyan-400'
                          }`}
                        />
                      </span>
                      <span>{cert.verificationUrl ? 'Verified' : 'Listed'}</span>
                    </span>
                    {cert.verificationUrl && (
                      <a
                        href={cert.verificationUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-mono theme-text-secondary-accent hover:opacity-80 inline-flex items-center gap-1 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus-ring-color)] rounded"
                        aria-label={`Verify ${cert.title} on ${cert.issuer}`}
                      >
                        <span>Verify Credential</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-xs font-mono text-slate-600 dark:text-slate-400">
                    {cert.issuer}
                    {cert.credentialId ? ` · ID: ${cert.credentialId}` : ''}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-[var(--text-accent)] transition-colors leading-snug">
                    {cert.title}
                  </h3>
                </div>

                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {cert.description}
                </p>

                {/* Skills gained (Unboxed text with separators per Zero-Pill rule) */}
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80">
                  <span className="text-[11px] font-mono text-slate-600 dark:text-slate-400 uppercase tracking-wider block mb-1">
                    Validated Competencies:
                  </span>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-slate-700 dark:text-slate-300">
                    {cert.skillsGained.map((skill, idx) => (
                      <React.Fragment key={skill}>
                        {idx > 0 && <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>}
                        <span>{skill}</span>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800/60 flex items-center justify-between text-xs">
                {cert.verificationUrl ? (
                  <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Public Link Available</span>
                  </span>
                ) : (
                  <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5 font-medium">
                    <Award className="w-3.5 h-3.5" />
                    <span>Issuer Listed</span>
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setActiveCert(cert)}
                  className="theme-text-accent hover:underline font-medium cursor-pointer"
                >
                  View Details
                </button>
              </div>
            </TiltGlowCard>
          ))}
        </div>
      </div>

      {/* Certificate Detail Modal */}
      {activeCert && typeof document !== 'undefined' && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setActiveCert(null)}
        >
          <div
            className="relative w-full max-w-lg p-6 sm:p-8 rounded-2xl bg-[var(--bg-card-elevated)] border border-[var(--border-subtle)] shadow-2xl space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveCert(null)}
              className="absolute top-5 right-5 p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800/60 transition-colors cursor-pointer"
              aria-label="Close certificate dialog"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-2 pr-8">
              <span className="text-xs font-mono theme-text-accent">
                {activeCert.issuer}
                {activeCert.credentialId ? ` · Credential ID: ${activeCert.credentialId}` : ''}
              </span>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">{activeCert.title}</h3>
            </div>

            {activeCert.certificateImageUrl && !certImgError && (
              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950">
                <img
                  src={activeCert.certificateImageUrl}
                  alt={`${activeCert.title} certificate preview`}
                  onError={() => setCertImgError(true)}
                  className="w-full max-h-56 object-contain"
                />
              </div>
            )}

            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {activeCert.description}
            </p>

            <div className="space-y-2">
              <span className="text-xs font-mono text-slate-700 dark:text-slate-400 uppercase tracking-wider font-semibold">
                Competencies Gained:
              </span>
              <ul className="space-y-1.5">
                {activeCert.skillsGained.map((skill, idx) => (
                  <li key={idx} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200">
                    <CheckCircle2 className="w-3.5 h-3.5 theme-text-secondary-accent" />
                    <span>{skill}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {activeCert.verificationUrl ? (
                  <a
                    href={activeCert.verificationUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="theme-btn-primary gap-2 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    <span>Open Verification Page</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <span className="text-xs text-slate-600 dark:text-slate-400 font-mono">Issued by {activeCert.issuer}</span>
                )}
                {activeCert.documentUrl && (
                  <a
                    href={activeCert.documentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="theme-btn-secondary gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Certificate File</span>
                  </a>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveCert(null)}
                className="theme-btn-secondary px-4 py-2 text-xs font-medium rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
};
