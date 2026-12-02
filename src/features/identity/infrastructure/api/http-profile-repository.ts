import type { HttpClient } from "@/core/network/http-client";
import { fromHttpError } from "@/core/errors/http-errors";
import { err, ok } from "@/shared/domain/result";
import type { AccountProfile, ProfilePatch } from "../../domain/entities/account";
import type { ProfileRepository } from "../../domain/ports/profile-repository";
import { IDENTITY_ENDPOINTS, MeDto } from "./identity-endpoints";

function toAccountProfile(dto: MeDto): AccountProfile {
  return {
    account: { id: dto.id, email: dto.email },
    profile: { name: dto.nom, language: dto.langue, alertVolume: dto.volumeAlertes },
  };
}

export function createHttpProfileRepository(http: HttpClient): ProfileRepository {
  return {
    async get() {
      const result = await http.request<MeDto>({ method: "GET", path: IDENTITY_ENDPOINTS.me, authenticated: true });
      return result.ok ? ok(toAccountProfile(result.value)) : err(fromHttpError(result.error));
    },

    async update(patch: ProfilePatch) {
      const body: Record<string, unknown> = {};
      if (patch.name !== undefined) body.nom = patch.name;
      if (patch.language !== undefined) body.langue = patch.language;
      if (patch.alertVolume !== undefined) body.volumeAlertes = patch.alertVolume;

      const result = await http.request<MeDto>({
        method: "PATCH",
        path: IDENTITY_ENDPOINTS.me,
        body,
        authenticated: true,
      });
      if (!result.ok) return err(fromHttpError(result.error));
      return ok(toAccountProfile(result.value).profile);
    },
  };
}
