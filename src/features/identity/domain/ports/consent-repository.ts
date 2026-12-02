import type { AppError, Result } from "@/shared/domain/result";
import type { Consent, ConsentPurpose } from "../entities/consent";

/** Consentements du conducteur (UT05). */
export interface ConsentRepository {
  list(): Promise<Result<Consent[], AppError>>;
  record(input: {
    readonly purpose: ConsentPurpose;
    readonly accepted: boolean;
    readonly textVersion: string;
  }): Promise<Result<void, AppError>>;
}
