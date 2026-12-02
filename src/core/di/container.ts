import { config } from "@/core/config/env";
import { createHttpClient } from "@/core/network/http-client";
import { createIdentityModule, IdentityModule } from "@/features/identity";
import { createHttpAuthGateway } from "@/features/identity/infrastructure/api/http-auth-gateway";
import { createHttpConsentRepository } from "@/features/identity/infrastructure/api/http-consent-repository";
import { createHttpProfileRepository } from "@/features/identity/infrastructure/api/http-profile-repository";
import { secureSessionStore } from "@/features/identity/infrastructure/storage/secure-session-store";

export interface AppContainer {
  readonly identity: IdentityModule;
}

let container: AppContainer | null = null;

/**
 * Racine de composition : seul endroit qui connaît les implémentations concrètes.
 * Idempotent : appelé par app/_layout.tsx et, plus tard, par les tâches d'arrière-plan.
 */
export function bootstrap(): AppContainer {
  if (container) return container;

  // Le module identité n'existe pas encore quand le client HTTP est créé :
  // les jetons sont lus à la demande, une fois la session construite.
  let identity: IdentityModule | undefined;

  const http = createHttpClient({
    baseUrl: config.apiUrl,
    tokens: {
      current: () => identity?.session.accessToken() ?? null,
      refresh: () => identity?.session.refresh() ?? Promise.resolve(null),
    },
  });

  identity = createIdentityModule({
    auth: createHttpAuthGateway(http),
    profiles: createHttpProfileRepository(http),
    consents: createHttpConsentRepository(http),
    store: secureSessionStore,
    consentTextVersion: config.consentTextVersion,
  });

  container = { identity };
  return container;
}
