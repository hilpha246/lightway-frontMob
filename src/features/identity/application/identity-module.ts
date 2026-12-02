import type { AuthGateway } from "../domain/ports/auth-gateway";
import type { ConsentRepository } from "../domain/ports/consent-repository";
import type { ProfileRepository } from "../domain/ports/profile-repository";
import type { SessionStore } from "../domain/ports/session-store";
import { createSessionController, SessionController } from "./session-controller";
import { createIdentityUseCases, IdentityUseCases } from "./use-cases";

export interface IdentityModuleDeps {
  readonly auth: AuthGateway;
  readonly profiles: ProfileRepository;
  readonly consents: ConsentRepository;
  readonly store: SessionStore;
  readonly consentTextVersion: string;
}

export interface IdentityModule {
  readonly session: SessionController;
  readonly useCases: IdentityUseCases;
}

/** Assemble le module à partir des adaptateurs fournis par la racine de composition. */
export function createIdentityModule({ auth, profiles, consents, store, consentTextVersion }: IdentityModuleDeps): IdentityModule {
  const session = createSessionController({ auth, profiles, store });
  const useCases = createIdentityUseCases({ auth, profiles, consents, session, consentTextVersion });
  return { session, useCases };
}
