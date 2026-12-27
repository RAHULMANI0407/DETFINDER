import { User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';

/**
 * Verifies whether a signed-in Firebase user is an authorized DET Finder admin.
 *
 * Checks (in order):
 * 1. Explicit env allowlist (`VITE_ADMIN_EMAILS`, comma-separated) if configured
 * 2. Firestore `/admins/{uid}` document existence (mirrors firestore.rules)
 * 3. Token custom claim `admin === true`
 */
export async function verifyAdminAccess(firebaseUser: FirebaseUser | null): Promise<boolean> {
  if (!firebaseUser) return false;

  try {
    // 1. Custom claim check
    const tokenResult = await firebaseUser.getIdTokenResult();
    if (tokenResult.claims?.admin === true) {
      return true;
    }

    // 2. Optional env email allowlist
    const rawAllowlist = (import.meta.env.VITE_ADMIN_EMAILS || '').trim();
    if (rawAllowlist && firebaseUser.email) {
      const allowed = rawAllowlist
        .split(',')
        .map((e: string) => e.trim().toLowerCase())
        .filter(Boolean);
      if (allowed.includes(firebaseUser.email.toLowerCase())) {
        return true;
      }
    }

    // 3. Firestore /admins/{uid} document check
    const adminDoc = await getDoc(doc(db, 'admins', firebaseUser.uid));
    if (adminDoc.exists()) {
      return true;
    }

    // If neither allowlist nor /admins doc exists, deny admin access!
    return false;
  } catch (err) {
    console.warn('Admin verification failed:', err);
    return false;
  }
}
