import { err, ok, Result } from "@/shared/domain/result";
import type { AppError } from "@/shared/domain/result";
import type { Profile, ProfilePatch } from "../domain/entities/account";
import { Consent, ConsentPurpose, latestConsentsByPurpose } from "../domain/entities/consent";
import type { AuthGateway, Credentials, RegistrationInput } from "../domain/ports/auth-gateway";
import type { ConsentRepository } from "../domain/ports/consent-repository";
import type { ProfileRepository } from "../domain/ports/profile-repository";
import { checkEmail, checkName, checkPassword } from "../domain/services/validation";
import type { SessionController } from "./session-controller";

export interface IdentityUseCases {
  /** UT01 */
  register(input: RegistrationInput): Promise<Result<void, AppError>>;
  /** UT02 */
  signIn(credentials: Credentials): Promise<Result<void, AppError>>;
  signOut(): Promise<void>;
  /** UT03 */
  requestPasswordReset(email: string): Promise<Result<void, AppError>>;
  resetPassword(input: { readonly token: string; readonly newPassword: string }): Promise<Result<void, AppError>>;
  /** UT04 */
  updateProfile(patch: ProfilePatch): Promise<Result<Profile, AppError>>;
  /** UT05 */
  listConsents(): Promise<Result<Consent[], AppError>>;
  recordConsent(purpose: ConsentPurpose, accepted: boolean): Promise<Result<void, AppError>>;
}

interface UseCaseDeps {
  readonly auth: AuthGateway;
  readonly profiles: ProfileRepository;
  readonly consents: ConsentRepository;
  readonly session: SessionController;
  readonly consentTextVersion: string;
}

const invalid = (issue: AppError["code"] | null): Result<void, AppError> =>
  issue ? err({ code: issue }) : ok(undefined);

export function createIdentityUseCases({
  auth,
  profiles,
  consents,
  session,
  consentTextVersion,
}: UseCaseDeps): IdentityUseCases {
  return {
    async register(input) {
      const check = checkEmail(input.email) ?? checkName(input.name) ?? checkPassword(input.password);
      if (check) return invalid(check);
      return auth.register({ ...input, email: input.email.trim(), name: input.name.trim() });
    },

    async signIn(credentials) {
      return session.signIn({ ...credentials, email: credentials.email.trim() });
    },

    signOut: () => session.signOut(),

    async requestPasswordReset(email) {
      const check = checkEmail(email);
      if (check) return invalid(check);
      return auth.requestPasswordReset(email.trim());
    },

    async resetPassword(input) {
      const check = checkPassword(input.newPassword);
      if (check) return invalid(check);
      return auth.resetPassword(input);
    },

    async updateProfile(patch) {
      if (patch.name !== undefined) {
        const check = checkName(patch.name);
        if (check) return err({ code: check });
      }
      const result = await profiles.update(patch);
      if (!result.ok) return result;
      session.replaceProfile(result.value);
      return ok(result.value);
    },

    async listConsents() {
      const result = await consents.list();
      if (!result.ok) return result;
      return ok(latestConsentsByPurpose(result.value));
    },

    async recordConsent(purpose, accepted) {
      return consents.record({ purpose, accepted, textVersion: consentTextVersion });
    },
  };
}
