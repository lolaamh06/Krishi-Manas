import { useTranslation } from 'react-i18next';
import { Heatmap, Histogram, HorizontalBars } from '../../../shared/charts/index.js';
import { sample } from '../../../shared/lib/sampleData.js';
import { useSampleLabels } from '../../../shared/lib/useSampleLabels.js';
import { SampleBadge } from '../../../shared/ui/index.js';

export default function Analytics() {
  const { t } = useTranslation();
  const label = useSampleLabels();
  return (
    <>
      <header className="col-span-12 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-h1 text-ink">{t('admin.analytics.title')}</h1>
        <SampleBadge />
      </header>
      <div className="col-span-12 lg:col-span-8">
        <Heatmap
          rows={[1, 2, 3].map((n) => label.taluk(n))}
          cols={[1, 2, 3, 4].map((n) => label.week(n))}
          values={sample.heat}
          title={t('admin.analytics.heatTitle')}
          subtitle={t('admin.analytics.heatSubtitle')}
          action={<SampleBadge />}
        />
      </div>
      <div className="col-span-12 lg:col-span-4">
        <Histogram
          data={sample.histogram.map((row, index) => ({ ...row, label: label.bin(index * 15) }))}
          title={t('admin.analytics.histTitle')}
          subtitle={t('admin.analytics.histSubtitle')}
          valueLabel={t('common.farmers')}
          action={<SampleBadge />}
        />
      </div>
      <div className="col-span-12">
        <HorizontalBars
          data={sample.byTaluk.map((value, index) => ({ label: label.taluk(index + 1), value }))}
          title={t('admin.analytics.barsTitle')}
          subtitle={t('admin.analytics.barsSubtitle')}
          unit={t('common.farmers')}
          action={<SampleBadge />}
        />
      </div>
    </>
  );
}
