import { useTranslation } from 'react-i18next';
import { Badge } from './Badge.jsx';

/** Marks a region that shows placeholder content. Every sample region in Phase 1 carries one. */
export function SampleBadge() {
  const { t } = useTranslation();
  return <Badge tone="sample">{t('common.sampleData')}</Badge>;
}
