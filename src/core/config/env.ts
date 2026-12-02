/** Configuration lue à la compilation (variables EXPO_PUBLIC_*). */
export const config = {
  /** Point d'entrée unique : la gateway du backend. */
  apiUrl: process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000",
  /** Phase de réalisation activée (cahier, §3.3 et tableau des cas). */
  phase: Number(process.env.EXPO_PUBLIC_PHASE ?? 1) as 1 | 2 | 3,
  /** Version du texte de consentement affiché à l'utilisateur. */
  consentTextVersion: "2026-11-01",
} as const;

export const isPhaseEnabled = (phase: 1 | 2 | 3): boolean => phase <= config.phase;
