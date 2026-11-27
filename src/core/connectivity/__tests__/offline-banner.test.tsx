import React from 'react';
import { render } from '@testing-library/react-native';
import { OfflineBanner } from '../offline-banner';

// Mock react-native-safe-area-context
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 20, bottom: 0, left: 0, right: 0 }),
}));

describe('OfflineBanner', () => {
  it('ne rend rien lorsque status est ONLINE', async () => {
    const screen = await render(<OfflineBanner status="ONLINE" />);
    expect(screen.queryByTestId('offline-banner')).toBeNull();
  });

  it('affiche le bandeau Hors ligne lorsque status est OFFLINE', async () => {
    const screen = await render(<OfflineBanner status="OFFLINE" />);
    expect(screen.getByTestId('offline-banner')).toBeTruthy();
    expect(screen.getByText('Hors ligne')).toBeTruthy();
  });

  it('affiche le bandeau Connexion instable lorsque status est LIMITED', async () => {
    const screen = await render(<OfflineBanner status="LIMITED" />);
    expect(screen.getByTestId('offline-banner')).toBeTruthy();
    expect(screen.getByText('Connexion instable')).toBeTruthy();
  });
});
