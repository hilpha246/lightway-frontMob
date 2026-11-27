import { useSyncExternalStore } from 'react';
import { SessionManager } from './session-manager';
import { Session } from './session';

export function useSession(sessionManager: SessionManager): {
  session: Session | null;
  isAuthenticated: boolean;
  user: Session['user'] | null;
} {
  const session = useSyncExternalStore(
    (listener) => sessionManager.subscribe(listener),
    () => sessionManager.getSession(),
  );

  return {
    session,
    isAuthenticated: Boolean(session),
    user: session?.user ?? null,
  };
}
