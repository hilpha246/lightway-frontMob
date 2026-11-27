import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  Screen,
  Button,
  TextField,
  FormFieldError,
  colors,
  spacing,
  typography,
} from '../../src/ui';
import { useContainer } from '../../src/core/di/container-context';

export default function LoginScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { sessionManager, notifier } = useContainer();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [passwordError, setPasswordError] = useState<string | undefined>(undefined);

  const handleLogin = async () => {
    // Validation locale préalable
    let hasValidationErr = false;
    setEmailError(undefined);
    setPasswordError(undefined);
    setGeneralError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError(t('errors.validation'));
      hasValidationErr = true;
    }
    if (!password) {
      setPasswordError(t('errors.validation'));
      hasValidationErr = true;
    }

    if (hasValidationErr) {
      return;
    }

    setIsLoading(true);

    const loginRes = await sessionManager.login(trimmedEmail, password);
    setIsLoading(false);

    if (!loginRes.ok) {
      const appErr = loginRes.error;
      if (appErr.fields?.email) {
        setEmailError(appErr.fields.email.join(', '));
      }
      if (appErr.fields?.password) {
        setPasswordError(appErr.fields.password.join(', '));
      }
      setGeneralError(appErr.message);
      notifier.show({
        level: 'error',
        messageKey: appErr.message,
      });
      return;
    }

    notifier.show({
      level: 'info',
      messageKey: 'auth.title',
    });

    router.replace('/(tabs)');
  };

  return (
    <Screen scrollable>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <View style={styles.header}>
          <Text style={styles.title}>{t('auth.title')}</Text>
          <Text style={styles.subtitle}>{t('auth.subtitle')}</Text>
        </View>

        <View style={styles.form}>
          <FormFieldError error={generalError ?? undefined} />

          <TextField
            autoCapitalize="none"
            autoComplete="email"
            error={emailError}
            keyboardType="email-address"
            label={t('auth.emailLabel')}
            onChangeText={setEmail}
            placeholder={t('auth.emailPlaceholder')}
            value={email}
          />

          <TextField
            autoCapitalize="none"
            autoComplete="password"
            error={passwordError}
            label={t('auth.passwordLabel')}
            onChangeText={setPassword}
            placeholder={t('auth.passwordPlaceholder')}
            secureTextEntry
            value={password}
          />

          <Button
            isLoading={isLoading}
            onPress={handleLogin}
            style={styles.submitButton}
            title={isLoading ? t('auth.loggingIn') : t('auth.submit')}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.offlineNotice}>{t('auth.offlineNotice')}</Text>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: spacing.xl,
  },
  header: {
    marginBottom: spacing.xl,
    alignItems: 'center',
  },
  title: {
    ...typography.h1,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  form: {
    width: '100%',
  },
  submitButton: {
    marginTop: spacing.md,
  },
  footer: {
    marginTop: spacing.xxl,
    alignItems: 'center',
  },
  offlineNotice: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: spacing.md,
  },
});
