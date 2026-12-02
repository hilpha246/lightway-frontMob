export interface Theme {
  readonly background: string;
  readonly surface: string;
  readonly text: string;
  readonly mutedText: string;
  readonly primary: string;
  readonly onPrimary: string;
  readonly accent: string;
  readonly danger: string;
  readonly dangerSoft: string;
  readonly border: string;
  readonly waveA: string;
  readonly waveB: string;
}

const palette: Theme = {
  background: "#FFF6E9",
  surface: "#FFFFFF",
  text: "#2A1A12",
  mutedText: "#8C6E5E",
  primary: "#E73F1E",
  onPrimary: "#FFFFFF",
  accent: "#FB6C00",
  danger: "#E73F1E",
  dangerSoft: "#FFDD9C",
  border: "#FFDD9C",
  waveA: "#FFDD9C",
  waveB: "#F9B637",
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

/** Thème unique, clair : l'application ne propose pas de mode sombre. */
export function useTheme(): Theme {
  return palette;
}
