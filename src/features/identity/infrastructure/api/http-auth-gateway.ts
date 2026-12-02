import type { HttpClient } from "@/core/network/http-client";
import { fromHttpError } from "@/core/errors/http-errors";
import { err, ok } from "@/shared/domain/result";
import type { AuthGateway } from "../../domain/ports/auth-gateway";
import { IDENTITY_ENDPOINTS, TokensDto } from "./identity-endpoints";

export function createHttpAuthGateway(http: HttpClient): AuthGateway {
  return {
    async register(input) {
      const result = await http.request<void>({
        method: "POST",
        path: IDENTITY_ENDPOINTS.register,
        body: { email: input.email, motDePasse: input.password, nom: input.name, langue: input.language },
      });
      return result.ok ? ok(undefined) : err(fromHttpError(result.error, { 409: "EMAIL_TAKEN" }));
    },

    async login(credentials) {
      const result = await http.request<TokensDto>({
        method: "POST",
        path: IDENTITY_ENDPOINTS.login,
        body: { email: credentials.email, motDePasse: credentials.password },
      });
      if (!result.ok) return err(fromHttpError(result.error, { 401: "INVALID_CREDENTIALS" }));
      return ok({ accessToken: result.value.accessToken, refreshToken: result.value.refreshToken });
    },

    async refresh(refreshToken) {
      const result = await http.request<TokensDto>({
        method: "POST",
        path: IDENTITY_ENDPOINTS.refresh,
        body: { refreshToken },
      });
      if (!result.ok) return err(fromHttpError(result.error));
      return ok({ accessToken: result.value.accessToken, refreshToken: result.value.refreshToken });
    },

    async logout(refreshToken) {
      const result = await http.request<void>({
        method: "POST",
        path: IDENTITY_ENDPOINTS.logout,
        body: { refreshToken },
      });
      return result.ok ? ok(undefined) : err(fromHttpError(result.error));
    },

    async requestPasswordReset(email) {
      const result = await http.request<void>({
        method: "POST",
        path: IDENTITY_ENDPOINTS.passwordForgot,
        body: { email },
      });
      return result.ok ? ok(undefined) : err(fromHttpError(result.error));
    },

    async resetPassword({ token, newPassword }) {
      const result = await http.request<void>({
        method: "POST",
        path: IDENTITY_ENDPOINTS.passwordReset,
        body: { jeton: token, motDePasse: newPassword },
      });
      return result.ok ? ok(undefined) : err(fromHttpError(result.error, { 400: "INVALID_TOKEN", 404: "INVALID_TOKEN" }));
    },
  };
}
