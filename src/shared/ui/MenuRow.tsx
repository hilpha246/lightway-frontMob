import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text } from "react-native";
import { IconName } from "./Brand";
import { spacing, useTheme } from "./theme";

interface MenuRowProps {
  icon: IconName;
  label: string;
  onPress: () => void;
  tone?: "default" | "danger";
}

/** Ligne de menu : icône, libellé, chevron. Variante « danger » pour la déconnexion. */
export function MenuRow({ icon, label, onPress, tone = "default" }: MenuRowProps) {
  const theme = useTheme();
  const danger = tone === "danger";
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: danger ? theme.dangerSoft : theme.surface, opacity: pressed ? 0.85 : 1 },
      ]}
    >
      <Ionicons name={icon} size={22} color={danger ? theme.danger : theme.primary} />
      <Text style={[styles.label, { color: danger ? theme.danger : theme.text }]}>{label}</Text>
      {danger ? null : <Ionicons name="chevron-forward" size={20} color={theme.mutedText} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  label: { flex: 1, fontSize: 17, fontWeight: "600" },
});
