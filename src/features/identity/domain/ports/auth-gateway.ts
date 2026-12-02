import type { AppError, Result } from "@/shared/domain/result";
import type { Language } from "../entities/account";

export interface Credentials {
  readonly email: string;
  readonly password: string;
}

export interface RegistrationInput extends Credentials {
  readonly name: string;
  readonly language: Language;
}

export interface Tokens {
  readonly accessToken: string;
  readonly refreshToken: string;
}

/** Ports d'authentification : UT01 à UT03. */
export interface AuthGateway {
  register(input: RegistrationInput): Promise<Result<void, AppError>>;
  login(credentials: Credentials): Promise<Result<Tokens, AppError>>;
  refresh(refreshToken: string): Promise<Result<Tokens, AppError>>;
  logout(refreshToken: string): Promise<Result<void, AppError>>;
  requestPasswordReset(email: string): Promise<Result<void, AppError>>;
  resetPassword(input: { readonly token: string; readonly newPassword: string }): Promise<Result<void, AppError>>;
}
