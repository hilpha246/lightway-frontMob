import { useColorScheme } from 'react-native';
import { palette, lightColors, darkColors, ThemeColors } from './colors';
import { spacing } from './spacing';
import { typography } from './typography';

export { palette, lightColors, darkColors, spacing, typography };
export type { ThemeColors };

export const colors = lightColors;

export interface Theme {
  colors: ThemeColors;
  spacing: typeof spacing;
  typography: typeof typography;
  isDark: boolean;
}

export function useAppTheme(): Theme {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  return {
    colors: isDark ? darkColors : lightColors,
    spacing,
    typography,
    isDark,
  };
}
