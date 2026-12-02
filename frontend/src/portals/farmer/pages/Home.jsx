import { useTranslation } from 'react-i18next';
import { ProgressRing, RadialGauge, StreakStrip } from '../../../shared/charts/index.js';
import { sample } from '../../../shared/lib/sampleData.js';
import { useSampleLabels } from '../../../shared/lib/useSampleLabels.js';
import { SampleBadge } from '../../../shared/ui/index.js';

export default function Home() {
  const { t } = useTranslation();
  const label = useSampleLabels();
  return (
    <>
      <header>
        <h1 className="font-display text-h1 text-ink">{t('farmer.home.title')}</h1>
        <p className="text-body text-muted">{t('farmer.home.subtitle')}</p>
      </header>
      <RadialGauge
        value={sample.score.value}
        zone={sample.score.zone}
        title={t('farmer.home.scoreTitle')}
        subtitle={t('farmer.home.scoreSubtitle')}
        action={<SampleBadge />}
      />
      <StreakStrip
        days={sample.streak.map((status, index) => ({ label: label.day(index + 1), status }))}
        title={t('farmer.home.streakTitle')}
        subtitle={t('farmer.home.streakSubtitle')}
        action={<SampleBadge />}
      />
      <ProgressRing
        value={64}
        title={t('farmer.home.nextTitle')}
        subtitle={t('farmer.home.nextSubtitle')}
        caption={t('farmer.home.nextCaption')}
        action={<SampleBadge />}
      />
    </>
  );
}
