import { createContext, useContext } from 'react';
import type { Auth } from './types';

export const AuthContext = createContext<Auth | null>(null);

/** The logged-in user. Only for pages behind RequireAuth. */
export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used inside AuthProvider');
  return auth;
}
