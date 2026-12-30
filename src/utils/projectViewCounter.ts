import {
  doc,
  collection,
  setDoc,
  getDoc,
  getDocs,
  query,
  limit,
  serverTimestamp,
  increment,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { trackEvent } from './firebaseAnalytics';

// Zero baseline — never invent or seed artificial view counts.
export const INITIAL_PROJECT_VIEWS: Record<string, number> = {};

const VIEWS_CACHE_KEY = 'sb_portfolio_project_views_v1';
const VIEWS_CACHE_TTL_MS = 5 * 60 * 1000;

let memoryViewsCache: { expiresAt: number; counts: Record<string, number> } | null = null;
let inFlightViewsFetch: Promise<Record<string, number>> | null = null;
const viewSubscribers = new Set<(views: Record<string, number>) => void>();

function readCachedViews(): Record<string, number> | null {
  if (memoryViewsCache && memoryViewsCache.expiresAt > Date.now()) {
    return memoryViewsCache.counts;
  }
  if (typeof window !== 'undefined') {
    try {
      const raw = window.sessionStorage.getItem(VIEWS_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { expiresAt: number; counts: Record<string, number> };
        if (parsed && parsed.expiresAt > Date.now() && parsed.counts && typeof parsed.counts === 'object') {
          memoryViewsCache = parsed;
          return parsed.counts;
        }
      }
    } catch {
      // Ignore corrupt cache
    }
  }
  return null;
}

function writeCachedViews(counts: Record<string, number>): void {
  const entry = { expiresAt: Date.now() + VIEWS_CACHE_TTL_MS, counts };
  memoryViewsCache = entry;
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(VIEWS_CACHE_KEY, JSON.stringify(entry));
    } catch {
      // Ignore storage quota errors
    }
  }
}

function notifySubscribers(counts: Record<string, number>): void {
  viewSubscribers.forEach((cb) => {
    try {
      cb(counts);
    } catch {
      // Ignore individual subscriber errors
    }
  });
}

async function fetchProjectViewsOnce(): Promise<Record<string, number>> {
  const cached = readCachedViews();
  if (cached) return cached;

  if (inFlightViewsFetch) return inFlightViewsFetch;

  const path = 'projectViews';
  inFlightViewsFetch = (async () => {
    try {
      const colRef = collection(db, path);
      const snapshot = await getDocs(query(colRef, limit(50)));
      const counts: Record<string, number> = {};
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (data && typeof data.views === 'number' && data.views > 0) {
          counts[docSnap.id] = data.views;
        }
      });
      writeCachedViews(counts);
      return counts;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.toLowerCase().includes('permission')) {
        try {
          handleFirestoreError(error, OperationType.GET, path);
        } catch {
          // Non-blocking fallback after structured error log
        }
      } else {
        console.debug('Firestore view fetch offline:', msg);
      }
      return {};
    } finally {
      inFlightViewsFetch = null;
    }
  })();

  return inFlightViewsFetch;
}

/**
 * Increments the view counter for a project in Firestore and logs analytics
 */
export async function incrementProjectView(projectId: string, projectTitle?: string): Promise<number> {
  if (!projectId) return 0;

  trackEvent('project_view_details', { project_id: projectId, project_title: projectTitle });

  const path = `projectViews/${projectId}`;
  try {
    const docRef = doc(db, 'projectViews', projectId);
    const snap = await getDoc(docRef);

    let nextCount = 1;
    if (snap.exists()) {
      await setDoc(
        docRef,
        {
          projectId,
          views: increment(1),
          lastViewedAt: serverTimestamp(),
        },
        { merge: true }
      );
      const current = snap.data()?.views;
      nextCount = typeof current === 'number' ? current + 1 : 1;
    } else {
      await setDoc(docRef, {
        projectId,
        views: 1,
        lastViewedAt: serverTimestamp(),
      });
      nextCount = 1;
    }

    const updated = { ...(memoryViewsCache?.counts || {}), [projectId]: nextCount };
    writeCachedViews(updated);
    notifySubscribers(updated);
    return nextCount;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission')) {
      try {
        handleFirestoreError(error, OperationType.WRITE, path);
      } catch {
        // Non-blocking UI fallback after structured diagnostic error log
      }
    } else {
      console.debug('Firestore view increment offline:', msg);
    }
    return 0;
  }
}

/**
 * Cached one-shot loader + local subscriber registry for project view counts.
 * Replaces a permanent Firestore onSnapshot Listen channel to avoid repeated
 * streaming requests and idle socket overhead on public portfolio loads.
 */
export function subscribeToProjectViews(
  onUpdate: (views: Record<string, number>) => void
): () => void {
  viewSubscribers.add(onUpdate);
  let cancelled = false;

  const cached = readCachedViews();
  if (cached) {
    onUpdate(cached);
  } else {
    void fetchProjectViewsOnce().then((counts) => {
      if (!cancelled) onUpdate(counts);
    });
  }

  return () => {
    cancelled = true;
    viewSubscribers.delete(onUpdate);
  };
}

