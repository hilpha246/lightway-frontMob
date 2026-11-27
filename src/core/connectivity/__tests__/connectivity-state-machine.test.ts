import { ConnectivityStateMachine } from '../connectivity-state-machine';
import { FakeClock } from '../../testing/fake-clock';

describe('ConnectivityStateMachine', () => {
  let clock: FakeClock;
  let scheduledDelays: number[];
  let machine: ConnectivityStateMachine;

  beforeEach(() => {
    clock = new FakeClock(new Date('2026-01-01T00:00:00Z'));
    scheduledDelays = [];
    machine = new ConnectivityStateMachine(
      clock,
      (delayMs) => scheduledDelays.push(delayMs),
      'ONLINE',
    );
  });

  it('anti-rebond de 1,5s avant de passer en OFFLINE', () => {
    // Perte brute de signal
    machine.rawSignal({ isConnected: false, isInternetReachable: false });

    // Avant 1,5s, statut non encore OFFLINE
    clock.advance(1000);
    machine.checkDebouncedOffline();
    expect(machine.getStatus()).toBe('ONLINE');

    // Après 1,5s de stabilité
    clock.advance(600);
    machine.checkDebouncedOffline();
    expect(machine.getStatus()).toBe('OFFLINE');
  });

  it('le signal système isInternetReachable=true ne suffit jamais à conclure ONLINE', () => {
    machine = new ConnectivityStateMachine(clock, (d) => scheduledDelays.push(d), 'LIMITED');
    machine.rawSignal({ isConnected: true, isInternetReachable: true });

    // Reste LIMITED tant que la sonde na pas validé
    expect(machine.getStatus()).toBe('LIMITED');

    // Seule la sonde réussie passe ONLINE
    machine.probeResult(true);
    expect(machine.getStatus()).toBe('ONLINE');
  });

  it('2 échecs consécutifs en ONLINE font basculer en LIMITED avec backoff 15s -> 30s -> 60s', () => {
    machine.rawSignal({ isConnected: true, isInternetReachable: true });
    machine.probeResult(true);
    expect(machine.getStatus()).toBe('ONLINE');

    // 1er échec
    machine.recordRequestFailure('NETWORK');
    expect(machine.getStatus()).toBe('ONLINE');
    expect(scheduledDelays[scheduledDelays.length - 1]).toBe(15000);

    // 2e échec consécutif -> LIMITED
    machine.recordRequestFailure('NETWORK');
    expect(machine.getStatus()).toBe('LIMITED');
    expect(scheduledDelays[scheduledDelays.length - 1]).toBe(30000);

    // 3e échec -> plafond 60s
    machine.recordRequestFailure('NETWORK');
    expect(scheduledDelays[scheduledDelays.length - 1]).toBe(60000);

    // 4e échec -> reste à 60s
    machine.recordRequestFailure('NETWORK');
    expect(scheduledDelays[scheduledDelays.length - 1]).toBe(60000);
  });

  it('un succès de requête réelle remet ONLINE et réinitialise le backoff', () => {
    machine.rawSignal({ isConnected: true, isInternetReachable: true });
    machine.recordRequestFailure('NETWORK');
    machine.recordRequestFailure('NETWORK');
    expect(machine.getStatus()).toBe('LIMITED');

    machine.recordRequestSuccess();
    expect(machine.getStatus()).toBe('ONLINE');

    // Le prochain échec repartira à 15s
    machine.recordRequestFailure('NETWORK');
    expect(scheduledDelays[scheduledDelays.length - 1]).toBe(15000);
  });
});
