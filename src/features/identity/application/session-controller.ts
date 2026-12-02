import { err, ok, Result } from "@/shared/domain/result";
import type { AppError } from "@/shared/domain/result";
import type { Account, Profile } from "../domain/entities/account";
import type { AuthGateway, Credentials } from "../domain/ports/auth-gateway";
import type { ProfileRepository } from "../domain/ports/profile-repository";
import type { SessionStore } from "../domain/ports/session-store";

export type SessionState =
  | { readonly status: "loading" }
  | { readonly status: "signedOut" }
  | { readonly status: "signedIn"; readonly account: Account; readonly profile: Profile };

export interface SessionController {
  getState(): SessionState;
  subscribe(listener: () => void): () => void;
  accessToken(): string | null;
  /** Renouvelle le jeton d'accès ; un seul renouvellement à la fois. */
  refresh(): Promise<string | null>;
  restore(): Promise<void>;
  signIn(credentials: Credentials): Promise<Result<void, AppError>>;
  signOut(): Promise<void>;
  replaceProfile(profile: Profile): void;
}

interface SessionDeps {
  readonly auth: AuthGateway;
  readonly profiles: ProfileRepository;
  readonly store: SessionStore;
}

export function createSessionController({ auth, profiles, store }: SessionDeps): SessionController {
  let state: SessionState = { status: "loading" };
  let token: string | null = null;
  let inflightRefresh: Promise<string | null> | null = null;
  const listeners = new Set<() => void>();

  const setState = (next: SessionState) => {
    state = next;
    listeners.forEach((listener) => listener());
  };

  async function endSession() {
    token = null;
    setState({ status: "signedOut" });
    await store.clear();
  }

  async function doRefresh(): Promise<string | null> {
    const refreshToken = await store.getRefreshToken();
    if (!refreshToken) {
      await endSession();
      return null;
    }

    const result = await auth.refresh(refreshToken);
    if (!result.ok) {
      // Hors réseau, la session reste en place : on réessaiera au prochain appel.
      if (result.error.code === "UNAUTHORIZED") await endSession();
      return null;
    }

    token = result.value.accessToken;
    await store.setRefreshToken(result.value.refreshToken);
    return token;
  }

  function refresh(): Promise<string | null> {
    if (!inflightRefresh) {
      inflightRefresh = doRefresh().finally(() => {
        inflightRefresh = null;
      });
    }
    return inflightRefresh;
  }

  async function restore() {
    setState({ status: "loading" });

    const refreshToken = await store.getRefreshToken();
    if (!refreshToken || !(await refresh())) {
      setState({ status: "signedOut" });
      return;
    }

    const accountProfile = await profiles.get();
    if (!accountProfile.ok) {
      setState({ status: "signedOut" });
      return;
    }

    setState({
      status: "signedIn",
      account: accountProfile.value.account,
      profile: accountProfile.value.profile,
    });
  }

  async function signIn(credentials: Credentials): Promise<Result<void, AppError>> {
    const tokens = await auth.login(credentials);
    if (!tokens.ok) return err(tokens.error);

    token = tokens.value.accessToken;
    await store.setRefreshToken(tokens.value.refreshToken);

    const accountProfile = await profiles.get();
    if (!accountProfile.ok) {
      await endSession();
      return err(accountProfile.error);
    }

    setState({
      status: "signedIn",
      account: accountProfile.value.account,
      profile: accountProfile.value.profile,
    });
    return ok(undefined);
  }

  async function signOut() {
    const refreshToken = await store.getRefreshToken();
    if (refreshToken) await auth.logout(refreshToken);
    await endSession();
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    accessToken: () => token,
    refresh,
    restore,
    signIn,
    signOut,
    replaceProfile(profile) {
      if (state.status === "signedIn") setState({ ...state, profile });
    },
  };
}
