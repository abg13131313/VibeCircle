/**
 * Session Management
 * Generates unique session IDs for anonymous users
 * Prevents data collisions and enables per-session isolation
 */

const SESSION_ID_KEY = 'strategic_marketing_session_id';
const SESSION_CREATED_KEY = 'strategic_marketing_session_created';
const SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

/**
 * Generate a UUID v4
 */
function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  // Fallback for older browsers
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Get or create session ID for current browser
 */
export function getOrCreateSessionId(): string {
  try {
    // Check if session ID exists in localStorage
    const existingId = localStorage.getItem(SESSION_ID_KEY);
    const createdAt = localStorage.getItem(SESSION_CREATED_KEY);

    if (existingId && createdAt) {
      // Check if session is still valid
      const age = Date.now() - parseInt(createdAt, 10);

      if (age < SESSION_MAX_AGE_MS) {
        console.log('✅ Using existing session ID:', existingId.slice(0, 8) + '...');
        return existingId;
      }

      console.log('⏰ Session expired, creating new session');
    }

    // Create new session ID
    const newSessionId = generateUUID();
    localStorage.setItem(SESSION_ID_KEY, newSessionId);
    localStorage.setItem(SESSION_CREATED_KEY, Date.now().toString());

    console.log('🆕 Created new session ID:', newSessionId.slice(0, 8) + '...');
    return newSessionId;

  } catch (error) {
    console.error('❌ LocalStorage not available, using temporary session ID');

    // Fallback: generate temporary session ID (valid for page session only)
    if (!(window as any).__tempSessionId) {
      (window as any).__tempSessionId = generateUUID();
    }

    return (window as any).__tempSessionId;
  }
}

/**
 * Clear current session (force new session on next call)
 */
export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_ID_KEY);
    localStorage.removeItem(SESSION_CREATED_KEY);
    delete (window as any).__tempSessionId;
    console.log('🗑️ Session cleared');
  } catch (error) {
    console.error('❌ Failed to clear session:', error);
  }
}

/**
 * Get session info
 */
export function getSessionInfo(): {
  sessionId: string;
  createdAt: number | null;
  age: number | null;
  isValid: boolean;
} {
  const sessionId = getOrCreateSessionId();
  const createdAtStr = localStorage.getItem(SESSION_CREATED_KEY);
  const createdAt = createdAtStr ? parseInt(createdAtStr, 10) : null;
  const age = createdAt ? Date.now() - createdAt : null;
  const isValid = age ? age < SESSION_MAX_AGE_MS : false;

  return { sessionId, createdAt, age, isValid };
}

/**
 * Migrate from hardcoded anonymous UUID to session-based IDs
 * Call this once on app startup
 */
export function migrateFromAnonymousUUID(
  anonymousUUID: string = '00000000-0000-0000-0000-000000000000'
): void {
  try {
    // Check if migration flag exists
    const migrationKey = 'strategic_marketing_migrated_from_anonymous';
    const alreadyMigrated = localStorage.getItem(migrationKey);

    if (alreadyMigrated === 'true') {
      console.log('✅ Already migrated from anonymous UUID');
      return;
    }

    // Get or create new session ID
    const newSessionId = getOrCreateSessionId();

    console.log('🔄 Migrating from anonymous UUID to session-based ID');
    console.log('  Old ID:', anonymousUUID);
    console.log('  New ID:', newSessionId.slice(0, 8) + '...');

    // Note: This migration should happen on backend if you need to
    // reassign existing brands/campaigns from anonymous UUID to session ID

    // Mark as migrated
    localStorage.setItem(migrationKey, 'true');
    console.log('✅ Migration complete');

  } catch (error) {
    console.error('❌ Migration failed:', error);
  }
}

/**
 * Hook: Use session ID in React components
 */
export function useSessionId(): {
  sessionId: string;
  clearSession: () => void;
  sessionInfo: ReturnType<typeof getSessionInfo>;
} {
  const sessionId = getOrCreateSessionId();
  const sessionInfo = getSessionInfo();

  return {
    sessionId,
    clearSession,
    sessionInfo
  };
}
