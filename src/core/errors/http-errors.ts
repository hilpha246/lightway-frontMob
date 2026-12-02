import type { HttpError } from "@/core/network/http-client";
import type { AppError, AppErrorCode } from "@/shared/domain/result";

/**
 * Traduit une erreur HTTP en code métier. Les surcharges propres à un
 * endpoint (ex. 401 sur la connexion = identifiants invalides) passent en premier.
 */
export function fromHttpError(
  error: HttpError,
  overrides: Partial<Record<number, AppErrorCode>> = {},
): AppError {
  if (error.kind === "network") return { code: "NETWORK" };
  const mapped = overrides[error.status];
  if (mapped) return { code: mapped };
  if (error.status === 401) return { code: "UNAUTHORIZED" };
  if (error.status === 404) return { code: "NOT_FOUND" };
  return { code: "UNKNOWN" };
}
