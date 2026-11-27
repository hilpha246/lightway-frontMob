import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';
import { Screen, EmptyState, Button, ConfirmDialog, spacing } from '../../src/ui';
import { useContainer } from '../../src/core/di/container-context';

export default function ProfileScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { sessionManager } = useContainer();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogout = async () => {
    setShowLogoutConfirm(false);
    await sessionManager.logout();
    router.replace('/(auth)/login');
  };

  return (
    <Screen>
      <EmptyState
        action={
          <View style={styles.actionContainer}>
            <Button
              onPress={() => setShowLogoutConfirm(true)}
              title={t('auth.logout')}
              variant="danger"
            />
          </View>
        }
        description={t('layout.comingSoon')}
        title={t('layout.profileTab')}
      />

      <ConfirmDialog
        cancelText={t('common.cancel')}
        confirmText={t('auth.logout')}
        isDestructive
        message={t('auth.logoutConfirmMessage')}
        onCancel={() => setShowLogoutConfirm(false)}
        onConfirm={handleLogout}
        title={t('auth.logoutConfirmTitle')}
        visible={showLogoutConfirm}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  actionContainer: {
    marginTop: spacing.md,
    minWidth: 200,
  },
});
