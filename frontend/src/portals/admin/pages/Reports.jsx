import { Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useReports } from '../../../shared/api/hooks.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { buttonClasses } from '../../../shared/ui/Button.jsx';
import { Card, Icon, StatTile } from '../../../shared/ui/index.js';
import { PageHeader, useDateFormat } from '../components/AdminBits.jsx';

const KINDS = ['farmers', 'cases', 'mitras'];
const TILES = [
  'farmers',
  'mitras',
  'pendingMitras',
  'openCases',
  'resolvedCases',
  'checkins',
  'unassignedFarmers',
];

export default function Reports() {
  const { t } = useTranslation();
  const date = useDateFormat();
  const query = useReports();
  return (
    <>
      <PageHeader title={t('admin.reports.title')} subtitle={t('admin.reports.subtitle')} />
      <QueryBoundary query={query}>
        {(summary) => (
          <>
            <div className="col-span-12 grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-7">
              {TILES.map((key) => (
                <StatTile key={key} label={t(`admin.reports.tile.${key}`)} value={summary[key]} />
              ))}
            </div>
            <p className="col-span-12 text-caption text-muted">
              {t('admin.reports.generated', { date: date(summary.generatedAt) })}
            </p>
          </>
        )}
      </QueryBoundary>
      {KINDS.map((kind) => (
        <Card key={kind} className="col-span-12 md:col-span-4">
          <Card.Header
            title={t(`admin.reports.kind.${kind}`)}
            subtitle={t(`admin.reports.kindHint.${kind}`)}
          />
          <Card.Body className="flex flex-col gap-3">
            <p className="text-body-sm text-muted">{t('admin.reports.excluded')}</p>
            <a
              href={`/api/admin/reports/${kind}.csv`}
              download
              className={buttonClasses({ variant: 'secondary' })}
            >
              <Icon icon={Download} />
              {t('admin.reports.download')}
            </a>
          </Card.Body>
        </Card>
      ))}
    </>
  );
}
