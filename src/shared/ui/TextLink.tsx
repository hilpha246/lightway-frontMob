import { Pressable, StyleSheet, Text } from "react-native";
import { useTheme } from "./theme";

export function TextLink({ label, onPress }: { label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable accessibilityRole="link" onPress={onPress} hitSlop={8}>
      <Text style={[styles.link, { color: theme.primary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: { fontSize: 15, fontWeight: "600", textAlign: "center" },
});
