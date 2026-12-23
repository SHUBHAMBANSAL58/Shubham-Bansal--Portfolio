import {
  doc,
  collection,
  setDoc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  increment,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { trackEvent } from './firebaseAnalytics';

// Fallback initial counts keyed to exact project IDs in portfolioData.ts
export const INITIAL_PROJECT_VIEWS: Record<string, number> = {
  'skillsync-ai': 142,
  'project-management-tool': 118,
  'simple-ecommerce-store': 95,
  'hrms-system': 127,
  aethergrid: 0,
  'nexora-v3': 0,
  tracenest: 0,
  'quizverse-nexus': 0,
};

/**
 * Increments the view counter for a project in Firestore and logs analytics
 */
export async function incrementProjectView(projectId: string, projectTitle?: string): Promise<number> {
  if (!projectId) return 0;

  // Track event in Firebase Analytics
  trackEvent('project_view_details', { project_id: projectId, project_title: projectTitle });

  const path = `projectViews/${projectId}`;
  try {
    const docRef = doc(db, 'projectViews', projectId);
    const snap = await getDoc(docRef);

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
      return typeof current === 'number' ? current + 1 : 1;
    } else {
      const initialSeed = (INITIAL_PROJECT_VIEWS[projectId] || 1) + 1;
      await setDoc(docRef, {
        projectId,
        views: initialSeed,
        lastViewedAt: serverTimestamp(),
      });
      return initialSeed;
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission')) {
      try {
        handleFirestoreError(error, OperationType.WRITE, path);
      } catch {
        // Non-blocking UI fallback after structured diagnostic error log
      }
    } else {
      console.debug('Firestore view increment offline fallback:', msg);
    }
    return (INITIAL_PROJECT_VIEWS[projectId] || 100) + 1;
  }
}

/**
 * Real-time listener for project view counts from Firestore
 */
export function subscribeToProjectViews(
  onUpdate: (views: Record<string, number>) => void
): () => void {
  const path = 'projectViews';
  try {
    const colRef = collection(db, path);
    const unsubscribe = onSnapshot(
      colRef,
      (snapshot) => {
        const counts: Record<string, number> = { ...INITIAL_PROJECT_VIEWS };
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (data && typeof data.views === 'number') {
            counts[docSnap.id] = data.views;
          }
        });
        onUpdate(counts);
      },
      (error) => {
        const msg = error instanceof Error ? error.message : String(error);
        if (msg.toLowerCase().includes('permission')) {
          try {
            handleFirestoreError(error, OperationType.GET, path);
          } catch {
            // Non-blocking fallback after structured error log
          }
        } else {
          console.debug('Firestore subscription offline fallback:', msg);
        }
        onUpdate(INITIAL_PROJECT_VIEWS);
      }
    );
    return unsubscribe;
  } catch {
    onUpdate(INITIAL_PROJECT_VIEWS);
    return () => {};
  }
}
