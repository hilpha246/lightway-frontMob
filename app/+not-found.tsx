import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Link } from 'expo-router';
import { Screen, EmptyState, Button, spacing } from '../src/ui';

export default function NotFoundScreen() {
  return (
    <Screen>
      <EmptyState
        action={
          <View style={styles.buttonWrapper}>
            <Link asChild href="/(tabs)">
              <Button title="Retour à l'accueil" />
            </Link>
          </View>
        }
        description="Cette page n'existe pas ou a été déplacée."
        title="Page introuvable"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  buttonWrapper: {
    marginTop: spacing.md,
    minWidth: 200,
  },
});
