import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConnectivityStatus } from './connectivity-monitor';

interface OfflineBannerProps {
  status: ConnectivityStatus;
  offlineText?: string;
  limitedText?: string;
}

export function OfflineBanner({
  status,
  offlineText = 'Hors ligne',
  limitedText = 'Connexion instable',
}: OfflineBannerProps) {
  const insets = useSafeAreaInsets();

  if (status === 'ONLINE') {
    return null;
  }

  const isOffline = status === 'OFFLINE';
  const backgroundColor = isOffline ? '#DC2626' : '#D97706';
  const text = isOffline ? offlineText : limitedText;

  return (
    <View
      testID="offline-banner"
      style={[styles.banner, { paddingTop: insets.top > 0 ? insets.top : 8, backgroundColor }]}
      accessibilityRole="alert"
    >
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    width: '100%',
    paddingBottom: 6,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  text: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
});
