export const CONSENT_PURPOSES = [
  "LOCALISATION_ARRIERE_PLAN",
  "STATISTIQUES_ANONYMES",
  "PARTAGE_SCORE_ENTREPRISE",
] as const;

export type ConsentPurpose = (typeof CONSENT_PURPOSES)[number];

/** Une décision de consentement (UT05). L'historique est conservé côté serveur. */
export interface Consent {
  readonly purpose: ConsentPurpose;
  readonly accepted: boolean;
  readonly textVersion: string;
  readonly decidedAt: string;
}

/** Le plus récent par finalité fait foi (cahier, règles de conflit). */
export function latestConsentsByPurpose(history: readonly Consent[]): Consent[] {
  const latest = new Map<ConsentPurpose, Consent>();
  for (const consent of history) {
    const current = latest.get(consent.purpose);
    if (!current || consent.decidedAt > current.decidedAt) {
      latest.set(consent.purpose, consent);
    }
  }
  return [...latest.values()];
}
