import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { AppError } from './app-error';
import { ErrorReporter } from './error-reporter';
import { ErrorMapper } from './error-mapper';

interface Props {
  children: ReactNode;
  errorMapper: ErrorMapper;
  errorReporter: ErrorReporter;
  retryLabel?: string;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  error: AppError | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    error: null,
  };

  static getDerivedStateFromError(error: unknown): State {
    return { hasError: true, error: null };
  }

  componentDidCatch(error: unknown, errorInfo: ErrorInfo): void {
    const appError = this.props.errorMapper.map(error);
    this.setState({ error: appError });
    this.props.errorReporter.report(appError, { componentStack: errorInfo.componentStack });
  }

  handleRetry = (): void => {
    this.setState({ hasError: false, error: null });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <Text style={styles.title}>{this.props.fallbackTitle ?? 'Une erreur est survenue'}</Text>
          <Text style={styles.message}>{this.state.error?.messageKey ?? 'errors.UNKNOWN'}</Text>
          <TouchableOpacity
            style={styles.button}
            onPress={this.handleRetry}
            accessibilityRole="button"
          >
            <Text style={styles.buttonText}>{this.props.retryLabel ?? 'Réessayer'}</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#0F172A',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 8,
  },
  message: {
    fontSize: 15,
    color: '#94A3B8',
    textAlign: 'center',
    marginBottom: 24,
  },
  button: {
    minHeight: 48,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#4F46E5',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
