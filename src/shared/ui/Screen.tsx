import { ReactNode } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { spacing, useTheme } from "./theme";

/** Conteneur standard d'un écran : fond thème, défilement, clavier géré. */
export function Screen({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="automatic"
    >
      {children}
    </ScrollView>
  );
}

export function LoadingScreen() {
  const theme = useTheme();
  return (
    <View style={[styles.loading, { backgroundColor: theme.background }]}>
      <ActivityIndicator size="large" color={theme.primary} />
    </View>
  );
}

export function Notice({ tone = "error", children }: { tone?: "error" | "success"; children: ReactNode }) {
  const theme = useTheme();
  return <Text style={[styles.notice, { color: tone === "error" ? theme.danger : theme.primary }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  notice: { fontSize: 16 },
});
