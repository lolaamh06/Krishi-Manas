import { useTranslation } from 'react-i18next';

/** Placeholder labels for sample data, so even the filler text goes through i18n. */
export function useSampleLabels() {
  const { t } = useTranslation();
  return {
    week: (n) => t('sample.week', { n }),
    farmer: (id) => t('sample.farmer', { id: id.toUpperCase() }),
    taluk: (n) => t('sample.taluk', { n }),
    reason: (n) => t('sample.reason', { n }),
    stage: (n) => t('sample.stage', { n }),
    axis: (n) => t('sample.axis', { n }),
    bin: (from) => t('sample.bin', { from, to: from + 15 }),
    day: (n) => t('sample.day', { n }),
  };
}
