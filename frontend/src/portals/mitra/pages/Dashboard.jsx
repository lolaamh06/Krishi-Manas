import { useTranslation } from 'react-i18next';
import { HorizontalBars, Sparkline } from '../../../shared/charts/index.js';
import { sample } from '../../../shared/lib/sampleData.js';
import { useSampleLabels } from '../../../shared/lib/useSampleLabels.js';
import { Card, SampleBadge, StatTile, Table, ZoneChip } from '../../../shared/ui/index.js';

const TILE_KEYS = ['farmers', 'open', 'overdue'];

export default function Dashboard() {
  const { t } = useTranslation();
  const label = useSampleLabels();

  const columns = [
    { key: 'name', header: t('mitra.dashboard.colFarmer'), sortable: true },
    { key: 'score', header: t('mitra.dashboard.colScore'), sortable: true, align: 'end' },
    {
      key: 'zone',
      header: t('mitra.dashboard.colZone'),
      render: (row) => <ZoneChip zone={row.zone} />,
    },
    { key: 'days', header: t('mitra.dashboard.colDays'), sortable: true, align: 'end' },
  ];
  const rows = sample.farmers.map((row) => ({ ...row, name: label.farmer(row.id) }));

  return (
    <>
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-h1 text-ink">{t('mitra.dashboard.title')}</h1>
        <SampleBadge />
      </header>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {sample.tiles.map((tile, index) => (
          <StatTile
            key={TILE_KEYS[index]}
            label={t(`mitra.dashboard.tile.${TILE_KEYS[index]}`)}
            value={tile.value}
            spark={
              <Sparkline data={tile.spark} title={t(`mitra.dashboard.tile.${TILE_KEYS[index]}`)} />
            }
          />
        ))}
      </div>
      <HorizontalBars
        data={sample.byTaluk.map((value, index) => ({ label: label.taluk(index + 1), value }))}
        title={t('mitra.dashboard.byTalukTitle')}
        subtitle={t('mitra.dashboard.byTalukSubtitle')}
        unit={t('common.farmers')}
        action={<SampleBadge />}
      />
      <Card>
        <Card.Header
          title={t('mitra.dashboard.tableTitle')}
          subtitle={t('mitra.dashboard.tableSubtitle')}
          action={<SampleBadge />}
        />
        <Card.Body>
          <Table caption={t('mitra.dashboard.tableTitle')} columns={columns} rows={rows} />
        </Card.Body>
      </Card>
    </>
  );
}
