import React from 'react';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors, palette } from '../../src/ui/theme';

export default function TabsLayout() {
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: palette.neutral[400],
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('layout.navigationTab'),
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          title: t('layout.reportsTab'),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('layout.profileTab'),
        }}
      />
    </Tabs>
  );
}
