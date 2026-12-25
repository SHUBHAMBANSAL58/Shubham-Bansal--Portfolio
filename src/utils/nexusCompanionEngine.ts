export type CompanionState = 'idle' | 'hover' | 'pulse' | 'inspect' | 'sleep';

export const COMPANION_STORAGE_KEY = 'sb_portfolio_companion_enabled';

export interface CompanionKinematics {
  lookX: number;
  lookY: number;
  tiltRad: number;
  pulseEnergy: number;
  bobPhase: number;
}

export interface CompanionStepInput {
  current: CompanionKinematics;
  targetLookX: number;
  targetLookY: number;
  dtSeconds: number;
  state: CompanionState;
}

const MAX_LOOK = 1;
const MAX_TILT_RAD = 0.24;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function stepCompanionKinematics(input: CompanionStepInput): CompanionKinematics {
  const dt = clamp(input.dtSeconds, 0, 0.1);
  const stiffness = input.state === 'hover' || input.state === 'pulse' ? 11.5 : 6.0;
  const alpha = 1 - Math.exp(-stiffness * dt);

  const tx = clamp(input.targetLookX, -MAX_LOOK, MAX_LOOK);
  const ty = clamp(input.targetLookY, -MAX_LOOK, MAX_LOOK);

  const lookX = input.current.lookX + (tx - input.current.lookX) * alpha;
  const lookY = input.current.lookY + (ty - input.current.lookY) * alpha;
  const targetTilt = clamp(lookX * 0.2, -MAX_TILT_RAD, MAX_TILT_RAD);
  const tiltRad = input.current.tiltRad + (targetTilt - input.current.tiltRad) * alpha;

  const decay = input.state === 'pulse' ? 1.8 : 3.2;
  const pulseEnergy = Math.max(0, input.current.pulseEnergy * Math.exp(-decay * dt));

  const speed = input.state === 'sleep' ? 0.9 : input.state === 'hover' ? 3.2 : 2.1;
  const bobPhase = (input.current.bobPhase + dt * speed) % (Math.PI * 2);

  return { lookX, lookY, tiltRad, pulseEnergy, bobPhase };
}

export function triggerCompanionPulse(current: CompanionKinematics): CompanionKinematics {
  return {
    ...current,
    pulseEnergy: 1.0,
  };
}

export function getCompanionWhisper(sectionId: string): string {
  switch (sectionId) {
    case 'projects':
      return 'Projects — try Galaxy View or click any card for architecture.';
    case 'skills':
      return 'Skills — switch to 3D Constellation to explore stack links.';
    case 'experience':
      return 'Experience — verified internships at CodSoft, CodeAlpha & Thiranex.';
    case 'github':
      return 'GitHub — live public repository metrics for @SHUBHAMBANSAL58.';
    case 'contact':
      return 'Contact — open to SWE & Full Stack internships.';
    case 'about':
      return 'About — B.Tech CSE student at IMS Engineering College (AKTU).';
    case 'certificates':
      return 'Certifications — IBM SkillsBuild, Google Skills & more.';
    default:
      return 'Tip — press Cmd+K to jump anywhere or toggle 3D Core in the hero.';
  }
}

export function buildSpriteCacheKey(
  themeVariant: string,
  sizePx: number,
  dpr: number
): string {
  const safeDpr = Math.max(1, Math.min(2, Math.round(dpr * 10) / 10));
  return `${themeVariant}:${Math.round(sizePx)}:${safeDpr}`;
}

export function resolveCompanionPalette(themeVariant: string): {
  shell: string;
  edge: string;
  core: string;
  glow: string;
} {
  switch (themeVariant) {
    case 'signal':
      return { shell: '#0e1116', edge: '#ff5b2e', core: '#7cf4d2', glow: 'rgba(255, 91, 46, 0.24)' };
    case 'paper':
      return { shell: '#fffdf8', edge: '#b93814', core: '#0e6b56', glow: 'rgba(185, 56, 20, 0.16)' };
    case 'aurora':
      return { shell: '#0b2523', edge: '#2dd4bf', core: '#5eead4', glow: 'rgba(45, 212, 191, 0.34)' };
    case 'cosmic-blue':
      return { shell: '#071a33', edge: '#38bdf8', core: '#7dd3fc', glow: 'rgba(56, 189, 248, 0.36)' };
    case 'midnight':
      return { shell: '#0c1933', edge: '#60a5fa', core: '#93c5fd', glow: 'rgba(96, 165, 250, 0.32)' };
    case 'monochrome':
      return { shell: '#1f1f23', edge: '#a1a1aa', core: '#f4f4f5', glow: 'rgba(212, 212, 216, 0.28)' };
    case 'neural-light':
      return { shell: '#f8fafc', edge: '#4f46e5', core: '#0284c7', glow: 'rgba(79, 70, 229, 0.22)' };
    case 'omega-dark':
    default:
      return { shell: '#11162b', edge: '#818cf8', core: '#22d3ee', glow: 'rgba(129, 140, 248, 0.34)' };
  }
}

export function getInitialCompanionEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(COMPANION_STORAGE_KEY);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    return false; // Subordinate & strictly opt-in by default
  } catch {
    return false;
  }
}

export const COMPANION_PREF_CHANGED_EVENT = 'sb_portfolio_companion_changed';

export function saveCompanionEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(COMPANION_STORAGE_KEY, enabled ? 'true' : 'false');
    window.dispatchEvent(new CustomEvent(COMPANION_PREF_CHANGED_EVENT, { detail: { enabled } }));
  } catch {
    // Ignore storage errors
  }
}
