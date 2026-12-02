import { useTranslation } from 'react-i18next';
import { Card } from '../../shared/ui/index.js';
import { CountUp, PageTransition, Reveal, Stagger } from '../../shared/motion/index.js';
import Replay from './Replay.jsx';

function Tile({ children }) {
  return <div className="rounded-card border border-line bg-surface p-4 text-body">{children}</div>;
}

export default function MotionSection() {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="p-4">
        <h3 className="mb-3 font-display text-h3 text-ink">{t('design.m.page')}</h3>
        <Replay>
          <PageTransition>
            <Tile>{t('design.m.pageBody')}</Tile>
          </PageTransition>
        </Replay>
      </Card>
      <Card className="p-4">
        <h3 className="mb-3 font-display text-h3 text-ink">{t('design.m.reveal')}</h3>
        <Replay>
          <Reveal>
            <Tile>{t('design.m.revealBody')}</Tile>
          </Reveal>
        </Replay>
      </Card>
      <Card className="p-4">
        <h3 className="mb-3 font-display text-h3 text-ink">{t('design.m.stagger')}</h3>
        <Replay>
          <Stagger className="flex flex-col gap-2">
            {Array.from({ length: 10 }, (_, i) => (
              <Tile key={i}>{t('design.m.item', { n: i + 1 })}</Tile>
            ))}
          </Stagger>
        </Replay>
      </Card>
      <Card className="p-4">
        <h3 className="mb-3 font-display text-h3 text-ink">{t('design.m.count')}</h3>
        <Replay>
          <p className="font-display text-display-lg text-ink">
            <CountUp value={12480} />
          </p>
        </Replay>
      </Card>
    </div>
  );
}
