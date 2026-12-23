/* Minimal auth-token store backed by localStorage.
   Kept tiny and framework-free so the API client can read it directly. */
import type { AuthUser } from '@/api/types';

const TOKEN_KEY = 'omlydesk.admin.token';
const USER_KEY = 'omlydesk.admin.user';

export const session = {
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },
  getUser(): AuthUser | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  },
  set(token: string, user: AuthUser): void {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
  isAuthed(): boolean {
    return Boolean(localStorage.getItem(TOKEN_KEY));
  },
};
