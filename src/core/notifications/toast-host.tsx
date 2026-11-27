import React, { useSyncExternalStore } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { toastStore } from './toast-store';

interface ToastHostProps {
  translate?: (key: string, params?: Record<string, unknown>) => string;
}

export function ToastHost({ translate }: ToastHostProps) {
  const currentToast = useSyncExternalStore(toastStore.subscribe, toastStore.getSnapshot);
  const insets = useSafeAreaInsets();

  if (!currentToast) return null;

  const message = translate
    ? translate(currentToast.messageKey, currentToast.params)
    : currentToast.messageKey;

  const isError = currentToast.level === 'error';
  const isWarning = currentToast.level === 'warning';
  const isSuccess = currentToast.level === 'success';

  let backgroundColor = '#334155';
  if (isError) backgroundColor = '#DC2626';
  else if (isWarning) backgroundColor = '#D97706';
  else if (isSuccess) backgroundColor = '#16A34A';

  return (
    <View
      style={[styles.container, { top: insets.top + 8, backgroundColor }]}
      accessibilityLiveRegion="polite"
      accessibilityRole={isError ? 'alert' : 'none'}
    >
      <Text style={styles.text}>{message}</Text>
      {currentToast.action && (
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => {
            currentToast.action?.run();
            toastStore.dismiss(currentToast.dedupeKey);
          }}
          accessibilityRole="button"
          accessibilityLabel={currentToast.action.labelKey}
        >
          <Text style={styles.actionText}>
            {translate ? translate(currentToast.action.labelKey) : currentToast.action.labelKey}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  text: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '500',
    flex: 1,
  },
  actionButton: {
    minHeight: 48,
    minWidth: 48,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
    marginLeft: 8,
  },
  actionText: {
    color: '#FFFFFF',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});
