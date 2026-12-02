import type { HttpClient } from "@/core/network/http-client";
import { fromHttpError } from "@/core/errors/http-errors";
import { err, ok } from "@/shared/domain/result";
import type { Consent, ConsentPurpose } from "../../domain/entities/consent";
import type { ConsentRepository } from "../../domain/ports/consent-repository";
import { ConsentDto, IDENTITY_ENDPOINTS } from "./identity-endpoints";

export function createHttpConsentRepository(http: HttpClient): ConsentRepository {
  return {
    async list() {
      const result = await http.request<ConsentDto[]>({
        method: "GET",
        path: IDENTITY_ENDPOINTS.consents,
        authenticated: true,
      });
      if (!result.ok) return err(fromHttpError(result.error));
      const history: Consent[] = result.value.map((dto) => ({
        purpose: dto.finalite,
        accepted: dto.accepte,
        textVersion: dto.versionTexte,
        decidedAt: dto.dateDecision,
      }));
      return ok(history);
    },

    async record({ purpose, accepted, textVersion }: { purpose: ConsentPurpose; accepted: boolean; textVersion: string }) {
      // Le serveur ajoute une entrée à l'historique : rien n'est écrasé.
      const result = await http.request<void>({
        method: "POST",
        path: IDENTITY_ENDPOINTS.consents,
        body: { finalite: purpose, accepte: accepted, versionTexte: textVersion },
        authenticated: true,
      });
      return result.ok ? ok(undefined) : err(fromHttpError(result.error));
    },
  };
}
