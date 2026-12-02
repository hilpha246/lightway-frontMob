import type { AppError, Result } from "@/shared/domain/result";
import type { AccountProfile, Profile, ProfilePatch } from "../entities/account";

/** Profil du conducteur connecté (UT04). */
export interface ProfileRepository {
  get(): Promise<Result<AccountProfile, AppError>>;
  update(patch: ProfilePatch): Promise<Result<Profile, AppError>>;
}
