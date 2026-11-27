import React from 'react';
import { useTranslation } from 'react-i18next';
import { Screen, EmptyState } from '../../src/ui';

export default function NavigationScreen() {
  const { t } = useTranslation();

  return (
    <Screen>
      <EmptyState description={t('layout.comingSoon')} title={t('layout.navigationTab')} />
    </Screen>
  );
}
