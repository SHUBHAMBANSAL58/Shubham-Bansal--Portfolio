/**
 * Progressive-enhancement wrapper around the browser View Transitions API.
 * Falls back cleanly to synchronous navigation when unsupported or under reduced motion.
 */
export function runViewTransition(update: () => void): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    update();
    return;
  }

  const prefersReduced = Boolean(
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { finished: Promise<void> };
  };

  if (!prefersReduced && typeof doc.startViewTransition === 'function') {
    try {
      doc.startViewTransition(() => {
        update();
      });
      return;
    } catch {
      // Fall back safely
    }
  }

  update();
}

export function navigateWithViewTransition(
  path: string,
  onNavigate?: (path: string) => void
): void {
  const go = () => {
    if (onNavigate) {
      onNavigate(path);
    } else if (typeof window !== 'undefined') {
      window.history.pushState({}, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };
  runViewTransition(go);
}
