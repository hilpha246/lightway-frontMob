import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";
import { spacing, useTheme } from "./theme";

interface BigButtonProps {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary";
  disabled?: boolean;
  loading?: boolean;
}

/** Bouton de grande taille (cahier §3.1.2 : peu d'interaction au volant). */
export function BigButton({ label, onPress, variant = "primary", disabled, loading }: BigButtonProps) {
  const theme = useTheme();
  const isPrimary = variant === "primary";
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: isPrimary ? theme.primary : "transparent",
          borderColor: theme.primary,
          borderWidth: isPrimary ? 0 : 2,
          opacity: inactive ? 0.5 : pressed ? 0.85 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? theme.onPrimary : theme.primary} />
      ) : (
        <Text style={[styles.label, { color: isPrimary ? theme.onPrimary : theme.primary }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 56,
    borderRadius: 14,
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 17,
    fontWeight: "700",
  },
});
