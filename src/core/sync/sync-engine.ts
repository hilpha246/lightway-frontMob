import { OutboxRepository } from './outbox-repository';
import { MutationHandler } from './mutation-handler';
import { ConnectivityMonitor } from '../connectivity/connectivity-monitor';
import { RetryPolicy } from '../time/retry-policy';
import { Result, ok, fail, AppError } from '../errors/app-error';
import { Clock } from '../time/clock';

export interface SyncEngineDeps {
  outboxRepository: OutboxRepository;
  connectivityMonitor: ConnectivityMonitor;
  retryPolicy: RetryPolicy;
  clock: Clock;
  hasValidSession: () => Promise<boolean>;
}

export class SyncEngine {
  private readonly handlers = new Map<string, MutationHandler>();
  private isFlushing = false;

  constructor(private readonly deps: SyncEngineDeps) {}

  register(handler: MutationHandler): void {
    this.handlers.set(handler.type, handler);
  }

  async flush(): Promise<Result<{ processed: number; failed: number }>> {
    // 1. Verrou synchrone : un seul flush à la fois
    if (this.isFlushing) {
      return ok({ processed: 0, failed: 0 });
    }
    this.isFlushing = true;

    try {
      // 2. Vérification connectivité : pas d'envoi hors ligne
      if (this.deps.connectivityMonitor.getStatus() === 'OFFLINE') {
        return fail(new AppError('NETWORK_OFFLINE', 'errors.NETWORK_OFFLINE'));
      }

      // 3. Vérification de session
      const hasSession = await this.deps.hasValidSession();
      if (!hasSession) {
        return fail(new AppError('UNAUTHENTICATED', 'errors.UNAUTHENTICATED'));
      }

      let processed = 0;
      let failed = 0;

      // Reprise des SENDING bloqués
      await this.deps.outboxRepository.resetSendingToPending();

      // Dépiler les éléments un par un dans l'ordre de création
      const batch = await this.deps.outboxRepository.nextBatch(50);

      for (const item of batch) {
        // Stopper si on passe OFFLINE pendant le flush
        if (this.deps.connectivityMonitor.getStatus() === 'OFFLINE') {
          break;
        }

        const handler = this.handlers.get(item.type);
        if (!handler) {
          // Aucun handler enregistré pour ce type : marquer en échec
          await this.deps.outboxRepository.markFailed(item.id, 'UNKNOWN_MUTATION_TYPE', null);
          failed += 1;
          continue;
        }

        await this.deps.outboxRepository.markSending([item.id]);
        const result = await handler.send(item.payload, item.id);

        if (result.ok) {
          await this.deps.outboxRepository.markDone(item.id);
          this.deps.connectivityMonitor.recordRequestSuccess();
          processed += 1;
        } else {
          const err = result.error;
          this.deps.connectivityMonitor.recordRequestFailure(
            err.code === 'TIMEOUT' ? 'TIMEOUT' : 'NETWORK',
          );

          if (err.retryable) {
            // Erreur retryable -> PENDING avec attente croissante
            const nextDelay = this.deps.retryPolicy.nextDelayMs(item.attempts + 1);
            if (nextDelay !== null) {
              const nextAttemptAt = new Date(this.deps.clock.now().getTime() + nextDelay);
              await this.deps.outboxRepository.markFailed(item.id, err.code, nextAttemptAt);
            } else {
              // Plafond d'essais atteint -> échec définitif
              await this.deps.outboxRepository.markFailed(item.id, err.code, null);
            }
          } else {
            // Erreur définitive (VALIDATION_FAILED, FORBIDDEN, CONFLICT, etc.)
            await this.deps.outboxRepository.markFailed(item.id, err.code, null);
          }
          failed += 1;
        }
      }

      return ok({ processed, failed });
    } finally {
      this.isFlushing = false;
    }
  }
}
