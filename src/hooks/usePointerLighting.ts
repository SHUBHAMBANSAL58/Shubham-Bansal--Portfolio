import { useEffect } from 'react';

/**
 * Kept for backwards compatibility.
 * Previously wrote --pointer-nx, --pointer-ny, and --nexus-light-intensity onto :root
 * at 60Hz on every pointer move, causing full-document style recalculations despite
 * having no CSS/JS consumers. Active pointer lighting is handled via transform3d refs
 * inside BackgroundGlow and CustomCursor.
 */
export function usePointerLighting(_enabled: boolean): void {
  useEffect(() => {
    // Intentionally no-op to avoid :root style invalidation on pointermove
  }, []);
}

