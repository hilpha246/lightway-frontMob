import { createContext, ReactNode, useContext, useSyncExternalStore } from "react";
import type { IdentityModule } from "../application/identity-module";
import type { SessionState } from "../application/session-controller";
import type { IdentityUseCases } from "../application/use-cases";

const IdentityContext = createContext<IdentityModule | null>(null);

export function IdentityProvider({ value, children }: { value: IdentityModule; children: ReactNode }) {
  return <IdentityContext.Provider value={value}>{children}</IdentityContext.Provider>;
}

function useIdentityModule(): IdentityModule {
  const module = useContext(IdentityContext);
  if (!module) throw new Error("useIdentity doit être utilisé sous IdentityProvider");
  return module;
}

export function useSession(): SessionState {
  const { session } = useIdentityModule();
  // getServerSnapshot est requis pour le rendu serveur (web, output "server").
  return useSyncExternalStore(session.subscribe, session.getState, session.getState);
}

export function useIdentityUseCases(): IdentityUseCases {
  return useIdentityModule().useCases;
}
