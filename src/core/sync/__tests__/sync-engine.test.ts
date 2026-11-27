import { SyncEngine } from '../sync-engine';
import { InMemoryOutbox } from '../../testing/in-memory-outbox';
import { FakeClock } from '../../testing/fake-clock';
import { FakeIdGenerator } from '../../testing/fake-id-generator';
import { FakeConnectivityMonitor } from '../../testing/fake-connectivity-monitor';
import { DefaultRetryPolicy } from '../../time/retry-policy';
import { ok, fail, AppError } from '../../errors/app-error';

describe('SyncEngine & OutboxRepository', () => {
  let clock: FakeClock;
  let idGen: FakeIdGenerator;
  let outbox: InMemoryOutbox;
  let connectivity: FakeConnectivityMonitor;
  let retryPolicy: DefaultRetryPolicy;
  let engine: SyncEngine;
  let sentMutations: { payload: Record<string, unknown>; clientMutationId: string }[];

  beforeEach(() => {
    clock = new FakeClock(new Date('2026-01-01T00:00:00Z'));
    idGen = new FakeIdGenerator();
    outbox = new InMemoryOutbox(idGen, clock);
    connectivity = new FakeConnectivityMonitor('ONLINE');
    retryPolicy = new DefaultRetryPolicy([500, 1000], 0);
    sentMutations = [];

    engine = new SyncEngine({
      outboxRepository: outbox,
      connectivityMonitor: connectivity,
      retryPolicy,
      clock,
      hasValidSession: async () => true,
    });

    engine.register({
      type: 'CREATE_REPORT',
      send: async (payload, clientMutationId) => {
        sentMutations.push({ payload, clientMutationId });
        return ok(undefined);
      },
    });
  });

  it('envoie les éléments un par un dans l ordre de création', async () => {
    await outbox.enqueue('CREATE_REPORT', { title: 'First' }, 'id-1');
    clock.advance(100);
    await outbox.enqueue('CREATE_REPORT', { title: 'Second' }, 'id-2');

    const result = await engine.flush();
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.processed).toBe(2);
    }

    expect(sentMutations).toHaveLength(2);
    expect(sentMutations[0].clientMutationId).toBe('id-1');
    expect(sentMutations[1].clientMutationId).toBe('id-2');

    expect(outbox.getItem('id-1')?.status).toBe('DONE');
    expect(outbox.getItem('id-2')?.status).toBe('DONE');
  });

  it('garantit l idempotence : conserve et transmet le même clientMutationId', async () => {
    await outbox.enqueue('CREATE_REPORT', { desc: 'Pothole' }, 'custom-uuid-1234');

    await engine.flush();

    expect(sentMutations).toHaveLength(1);
    expect(sentMutations[0].clientMutationId).toBe('custom-uuid-1234');
  });

  it('reprend les mutations restées bloquées en SENDING au démarrage', async () => {
    const item = await outbox.enqueue('CREATE_REPORT', { title: 'Interrupted' }, 'id-stuck');
    await outbox.markSending([item.id]);
    expect(outbox.getItem('id-stuck')?.status).toBe('SENDING');

    const result = await engine.flush();
    expect(result.ok).toBe(true);
    expect(outbox.getItem('id-stuck')?.status).toBe('DONE');
  });

  it('marque une erreur définitive (ex. VALIDATION_FAILED) directement en FAILED sans rejeu', async () => {
    engine.register({
      type: 'INVALID_MUTATION',
      send: async () =>
        fail(new AppError('VALIDATION_FAILED', 'errors.VALIDATION_FAILED', { retryable: false })),
    });

    await outbox.enqueue('INVALID_MUTATION', {}, 'id-fail');
    const result = await engine.flush();

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.failed).toBe(1);
    }
    const item = outbox.getItem('id-fail');
    expect(item?.status).toBe('FAILED');
    expect(item?.lastErrorCode).toBe('VALIDATION_FAILED');
  });

  it('ne tente aucun envoi lorsque la connectivité est OFFLINE', async () => {
    connectivity.setStatus('OFFLINE');
    await outbox.enqueue('CREATE_REPORT', { title: 'Offline' }, 'id-offline');

    const result = await engine.flush();
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('NETWORK_OFFLINE');
    }
    expect(sentMutations).toHaveLength(0);
    expect(outbox.getItem('id-offline')?.status).toBe('PENDING');
  });

  it('respecte le verrou : un seul flush simultané à la fois', async () => {
    let slowResolve: () => void;
    const slowPromise = new Promise<void>((resolve) => {
      slowResolve = resolve;
    });

    engine.register({
      type: 'SLOW_MUTATION',
      send: async () => {
        await slowPromise;
        return ok(undefined);
      },
    });

    await outbox.enqueue('SLOW_MUTATION', {}, 'id-slow');

    const firstFlush = engine.flush();
    // Deuxième flush pendant que le premier tourne
    const secondFlush = await engine.flush();
    expect(secondFlush.ok).toBe(true);
    if (secondFlush.ok) {
      expect(secondFlush.value.processed).toBe(0);
    }

    slowResolve!();
    await firstFlush;
  });
});
