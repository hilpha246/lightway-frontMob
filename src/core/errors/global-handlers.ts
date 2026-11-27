import { ErrorMapper } from './error-mapper';
import { ErrorReporter } from './error-reporter';
import { Notifier } from '../notifications/notifier';

interface GlobalHandlerDeps {
  errorMapper: ErrorMapper;
  errorReporter: ErrorReporter;
  notifier: Notifier;
}

let isInstalled = false;
let lastReportedTime = 0;
let lastReportedKey = '';

export function installGlobalErrorHandlers({
  errorMapper,
  errorReporter,
  notifier,
}: GlobalHandlerDeps): void {
  if (isInstalled) return;
  isInstalled = true;

  const defaultHandler = (
    global as unknown as {
      ErrorUtils?: { getGlobalHandler: () => (e: unknown, isFatal?: boolean) => void };
    }
  ).ErrorUtils?.getGlobalHandler?.();

  const handleGlobalError = (error: unknown, isFatal?: boolean) => {
    const appError = errorMapper.map(error);
    const now = Date.now();

    // Dédoublonnage sur 3 secondes
    if (now - lastReportedTime > 3000 || lastReportedKey !== appError.messageKey) {
      lastReportedTime = now;
      lastReportedKey = appError.messageKey;

      errorReporter.report(appError, { isFatal });

      // Ne pas notifier si NETWORK_OFFLINE (le bandeau s'en charge)
      if (appError.code !== 'NETWORK_OFFLINE') {
        notifier.error(appError.messageKey);
      }
    }

    // Ne jamais fermer l'application d'office en mode conduite
    if (isFatal && defaultHandler) {
      defaultHandler(error, false);
    }
  };

  const errorUtils = (
    global as unknown as {
      ErrorUtils?: { setGlobalHandler: (h: typeof handleGlobalError) => void };
    }
  ).ErrorUtils;
  if (errorUtils) {
    errorUtils.setGlobalHandler(handleGlobalError);
  }
}
