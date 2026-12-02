import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";
import { IconName } from "./Brand";
import { spacing, useTheme } from "./theme";

interface FormFieldProps extends TextInputProps {
  /** Libellé lu par les lecteurs d'écran ; affiché en placeholder. */
  label: string;
  error?: string;
  icon?: IconName;
}

/** Champ blanc arrondi, icône à gauche, bascule d'affichage pour les mots de passe. */
export function FormField({ label, error, icon, secureTextEntry, ...inputProps }: FormFieldProps) {
  const theme = useTheme();
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));

  return (
    <View style={styles.container}>
      <View style={[styles.field, { backgroundColor: theme.surface, borderColor: error ? theme.danger : theme.border }]}>
        {icon ? <Ionicons name={icon} size={20} color={theme.mutedText} /> : null}
        <TextInput
          accessibilityLabel={label}
          placeholder={label}
          placeholderTextColor={theme.mutedText}
          autoCapitalize="none"
          secureTextEntry={hidden}
          style={[styles.input, { color: theme.text }]}
          {...inputProps}
        />
        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? "Afficher" : "Masquer"}
            onPress={() => setHidden((value) => !value)}
          >
            <Ionicons name={hidden ? "eye-off-outline" : "eye-outline"} size={20} color={theme.mutedText} />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={[styles.error, { color: theme.danger }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  field: {
    minHeight: 56,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  input: { flex: 1, fontSize: 16, paddingVertical: spacing.sm },
  error: { fontSize: 14 },
});
