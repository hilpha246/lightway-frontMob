import { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BackButton } from "./BackButton";
import { HeroIcon, IconName, WaveBottom } from "./Brand";
import { spacing, useTheme } from "./theme";

interface AuthScreenProps {
  title?: string;
  subtitle?: string;
  icon?: IconName;
  showBack?: boolean;
  children: ReactNode;
}

/** Gabarit des pages publiques : fond ondulé, icône de titre, contenu. */
export function AuthScreen({ title, subtitle, icon, showBack, children }: AuthScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <WaveBottom />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.xl },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {showBack ? <BackButton /> : null}
        {icon ? <HeroIcon name={icon} /> : null}
        {title ? <Text style={[styles.title, { color: theme.text }]}>{title}</Text> : null}
        {subtitle ? <Text style={[styles.subtitle, { color: theme.mutedText }]}>{subtitle}</Text> : null}
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, gap: spacing.md },
  title: { fontSize: 24, fontWeight: "800", textAlign: "center" },
  subtitle: { fontSize: 15, textAlign: "center", lineHeight: 22 },
});
