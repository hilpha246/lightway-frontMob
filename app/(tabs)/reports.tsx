import React from 'react';
import { useTranslation } from 'react-i18next';
import { Screen, EmptyState } from '../../src/ui';

export default function ReportsScreen() {
  const { t } = useTranslation();

  return (
    <Screen>
      <EmptyState description={t('layout.comingSoon')} title={t('layout.reportsTab')} />
    </Screen>
  );
}
