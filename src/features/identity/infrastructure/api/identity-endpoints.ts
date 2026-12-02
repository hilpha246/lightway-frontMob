/**
 * Endpoints exposés par la gateway pour les cas UT01 à UT05.
 * auth-service : UT01 à UT03 ; utilisateurs-service : UT04 à UT05.
 * Les noms de champs reprennent ceux du diagramme de classes (cahier, §4.1).
 * À remplacer par le client généré depuis les contrats OpenAPI dès qu'ils existent.
 */
export const IDENTITY_ENDPOINTS = {
  register: "/auth/register",
  login: "/auth/login",
  refresh: "/auth/refresh",
  logout: "/auth/logout",
  passwordForgot: "/auth/password/forgot",
  passwordReset: "/auth/password/reset",
  me: "/users/me",
  consents: "/users/me/consents",
} as const;

export interface TokensDto {
  accessToken: string;
  refreshToken: string;
}

export interface MeDto {
  id: string;
  email: string;
  nom: string;
  langue: "fr" | "en";
  volumeAlertes: number;
}

export interface ConsentDto {
  finalite: "LOCALISATION_ARRIERE_PLAN" | "STATISTIQUES_ANONYMES" | "PARTAGE_SCORE_ENTREPRISE";
  accepte: boolean;
  versionTexte: string;
  dateDecision: string;
}
