export type Language = "fr" | "en";

/** Identité du conducteur (UT01, UT02). */
export interface Account {
  readonly id: string;
  readonly email: string;
}

/** Profil modifiable (UT04) : nom, langue et volume des alertes vocales (0 à 100). */
export interface Profile {
  readonly name: string;
  readonly language: Language;
  readonly alertVolume: number;
}

export type ProfilePatch = Partial<Profile>;

export interface AccountProfile {
  readonly account: Account;
  readonly profile: Profile;
}
