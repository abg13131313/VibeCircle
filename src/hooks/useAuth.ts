/**
 * Authentication Hook
 * Delegates to AuthContext so all components share a single Supabase
 * auth subscription instead of creating one per component instance.
 */

export type { AuthState } from '../contexts/AuthContext';
export { useAuthContext as useAuth } from '../contexts/AuthContext';
