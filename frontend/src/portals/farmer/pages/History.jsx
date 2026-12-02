import { useTranslation } from 'react-i18next';
import { AreaTrendChart, HorizontalBars } from '../../../shared/charts/index.js';
import { sample } from '../../../shared/lib/sampleData.js';
import { useSampleLabels } from '../../../shared/lib/useSampleLabels.js';
import { SampleBadge } from '../../../shared/ui/index.js';

export default function History() {
  const { t } = useTranslation();
  const label = useSampleLabels();
  return (
    <>
      <header>
        <h1 className="font-display text-h1 text-ink">{t('farmer.history.title')}</h1>
        <p className="text-body text-muted">{t('farmer.history.subtitle')}</p>
      </header>
      <AreaTrendChart
        data={sample.trend.map((value, index) => ({ label: label.week(index + 1), value }))}
        title={t('farmer.history.trendTitle')}
        subtitle={t('farmer.history.trendSubtitle')}
        seriesLabel={t('farmer.history.series')}
        height={240}
        action={<SampleBadge />}
      />
      <HorizontalBars
        data={sample.reasons.map((row, index) => ({ ...row, label: label.reason(index + 1) }))}
        title={t('farmer.history.reasonsTitle')}
        subtitle={t('farmer.history.reasonsSubtitle')}
        unit={t('common.points')}
        action={<SampleBadge />}
      />
    </>
  );
}
