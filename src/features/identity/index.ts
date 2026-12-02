// API publique du module identité : seuls ces exports sont utilisables hors du module.
export { createIdentityModule } from "./application/identity-module";
export type { IdentityModule } from "./application/identity-module";
export type { SessionState } from "./application/session-controller";
export type { IdentityUseCases } from "./application/use-cases";
export { IdentityProvider, useIdentityUseCases, useSession } from "./presentation/identity-provider";
export type { Account, AccountProfile, Language, Profile, ProfilePatch } from "./domain/entities/account";
export { CONSENT_PURPOSES, latestConsentsByPurpose } from "./domain/entities/consent";
export type { Consent, ConsentPurpose } from "./domain/entities/consent";
export type { Credentials, RegistrationInput } from "./domain/ports/auth-gateway";
