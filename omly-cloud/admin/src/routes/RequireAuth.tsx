/* Route guard: redirect to /login when there is no session. */
import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { session } from '@/lib/session';

export function RequireAuth({ children }: { children: ReactNode }) {
  const location = useLocation();
  if (!session.isAuthed()) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
}
