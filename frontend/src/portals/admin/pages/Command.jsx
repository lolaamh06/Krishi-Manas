import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import {
  useAdminAnalytics,
  useAdminCases,
  useAdminTaluks,
  useAudit,
} from '../../../shared/api/hooks.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { Donut, Sparkline, StackedArea } from '../../../shared/charts/index.js';
import { useTheme } from '../../../shared/lib/theme.jsx';
import { TalukMap } from '../../../shared/maps/TalukMap.jsx';
import { District3D } from '../../../shared/three/District3D.jsx';
import {
  Badge,
  Card,
  DeadlineRing,
  EmptyState,
  StatTile,
  Switch,
} from '../../../shared/ui/index.js';
import { PageHeader, useDateFormat, ZONE_TONE } from '../components/AdminBits.jsx';

const FILTER = { weeks: 12 };

const BOARD = [
  {
    id: 'unacknowledged',
    test: (c) => c.status === 'open' && !c.escalated && !c.needsReack && c.mitraId,
  },
  { id: 'escalated', test: (c) => c.status !== 'resolved' && c.escalated },
  { id: 'stalled', test: (c) => c.status !== 'resolved' && c.stalled },
  { id: 'needsReack', test: (c) => c.status !== 'resolved' && c.needsReack },
  { id: 'noMitra', test: (c) => c.status !== 'resolved' && (c.noMitra || !c.mitraId) },
];

function Tiles({ analytics }) {
  const { t } = useTranslation();
  const a = analytics;
  const last = a.weekly.at(-1);
  const series = (key) => a.weekly.map((w) => w[key] ?? 0);
  const open = a.casesByState
    .filter((s) => s.status !== 'resolved')
    .reduce((n, s) => n + s.count, 0);
  const critical = a.casesByPriority.find((p) => p.priority === 'critical')?.count ?? 0;
  const tile = (key, value, data, tone = 'accent') => (
    <StatTile
      key={key}
      label={t(`admin.command.tile.${key}`)}
      value={value}
      spark={
        <Sparkline
          data={data}
          title={t(`admin.command.tile.${key}`)}
          tone={tone}
          unit={t(`admin.command.unit.${key}`)}
        />
      }
    />
  );
  return (
    <div className="col-span-12 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
      {tile('farmers', last.farmers, series('farmers'))}
      {tile('activeCases', open, series('activeCases'), 'warn')}
      {tile('criticalCases', critical, series('criticalCases'), 'crit')}
      {tile('unassigned', last.unassigned, series('unassigned'), 'warn')}
      {tile(
        'compliance',
        a.checkinCompliance.rate == null ? '-' : `${a.checkinCompliance.rate}%`,
        a.weekly.map((w) => w.compliance ?? 0),
        'ok',
      )}
      {tile(
        'ackTime',
        a.responseTimes.acknowledgeMedianMinutes == null
          ? '-'
          : t('admin.command.minutes', { count: a.responseTimes.acknowledgeMedianMinutes }),
        a.weekly.map((w) => w.acknowledgeMedianMinutes ?? 0),
      )}
    </div>
  );
}

function Board({ cases }) {
  const { t } = useTranslation();
  const rows = cases.items;
  return (
    <Card className="col-span-12 xl:col-span-8">
      <Card.Header
        title={t('admin.command.boardTitle')}
        subtitle={t('admin.command.boardSubtitle')}
      />
      <Card.Body>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {BOARD.map((column) => {
            const list = rows.filter(column.test);
            return (
              <section key={column.id} aria-labelledby={`board-${column.id}`}>
                <h3
                  id={`board-${column.id}`}
                  className="mb-2 flex items-center justify-between text-body font-semibold text-ink"
                >
                  {t(`admin.command.board.${column.id}`)}
                  <Badge tone={list.length && column.id !== 'unacknowledged' ? 'crit' : 'neutral'}>
                    {list.length}
                  </Badge>
                </h3>
                {list.length ? (
                  <ul className="flex flex-col gap-2">
                    {list.slice(0, 5).map((c) => (
                      <li key={c.id}>
                        <Link
                          to={`/admin/cases/${c.id}`}
                          className="flex items-center justify-between gap-2 rounded-ctl border border-line p-2 hover:bg-ink/5"
                        >
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-ink">
                              {c.farmerName}
                            </span>
                            <span className="block truncate text-caption text-muted">
                              {c.taluk} · {c.mitraName ?? t('admin.command.noMitra')}
                            </span>
                          </span>
                          {c.ackDeadline && (c.status === 'open' || c.needsReack) ? (
                            <DeadlineRing
                              deadline={c.ackDeadline}
                              totalMinutes={c.priority === 'critical' ? 10 : 15}
                            />
                          ) : (
                            <Badge tone="neutral">{t(`mitra.status.${c.status}`)}</Badge>
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-body-sm text-muted">{t('admin.command.boardEmpty')}</p>
                )}
              </section>
            );
          })}
        </div>
      </Card.Body>
    </Card>
  );
}

function Activity({ query }) {
  const { t } = useTranslation();
  const date = useDateFormat();
  return (
    <Card className="col-span-12 xl:col-span-5">
      <Card.Header
        title={t('admin.command.activityTitle')}
        subtitle={t('admin.command.activitySubtitle')}
      />
      <Card.Body>
        <QueryBoundary query={query}>
          {({ items }) =>
            items.length ? (
              <ul className="divide-y divide-line">
                {items.map((item) => (
                  <li key={item.id} className="flex items-baseline justify-between gap-3 py-2">
                    <span className="text-body-sm text-ink">
                      {t(`admin.audit.action.${item.action}`, { defaultValue: item.action })}
                      <span className="text-muted">
                        {' '}
                        · {item.actorName ?? t('admin.audit.system')}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-caption text-muted">
                      {date(item.at)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title={t('admin.command.activityEmpty')} />
            )
          }
        </QueryBoundary>
      </Card.Body>
    </Card>
  );
}

function District({ analytics }) {
  const { t } = useTranslation();
  const { resolved } = useTheme();
  const taluks = useAdminTaluks();
  const [threeD, setThreeD] = useState(false);
  const merged = useMemo(() => {
    if (!taluks.data) return [];
    return taluks.data.taluks.map((taluk) => {
      const row = analytics.talukBreakdown.find((r) => r.talukId === taluk.id);
      return {
        id: taluk.id,
        name: taluk.name,
        centroid: taluk.centroid,
        farmers: row?.farmers ?? 0,
        watch: row?.watch ?? 0,
        urgent: row?.urgent ?? 0,
      };
    });
  }, [taluks.data, analytics]);
  return (
    <Card className="col-span-12">
      <Card.Header
        title={threeD ? t('admin.command.districtTitle3d') : t('admin.command.mapTitle')}
        subtitle={threeD ? t('admin.command.schematic') : t('admin.command.mapSubtitle')}
        action={
          <Switch
            label={t('admin.command.toggle3d')}
            checked={threeD}
            onCheckedChange={setThreeD}
          />
        }
      />
      <Card.Body>
        <QueryBoundary query={taluks}>
          {() =>
            threeD ? (
              <div className="flex flex-col gap-3">
                <District3D
                  className="h-72 w-full"
                  blocks={merged.map((taluk) => ({
                    id: taluk.id,
                    name: taluk.name,
                    farmers: taluk.farmers,
                    zone: !taluk.farmers
                      ? 'none'
                      : taluk.urgent
                        ? 'urgent'
                        : taluk.watch
                          ? 'watch'
                          : 'safe',
                  }))}
                />
                <p className="text-caption text-muted">{t('admin.command.schematicNote')}</p>
              </div>
            ) : (
              <TalukMap taluks={merged} dark={resolved === 'dark'} />
            )
          }
        </QueryBoundary>
      </Card.Body>
    </Card>
  );
}

export default function Command() {
  const { t } = useTranslation();
  const analytics = useAdminAnalytics(FILTER);
  const cases = useAdminCases({ limit: 100 });
  const audit = useAudit({ limit: 8 });
  return (
    <>
      <PageHeader title={t('admin.command.title')} subtitle={t('admin.command.subtitle')} />
      <QueryBoundary
        query={analytics}
        skeleton={<div className="col-span-12 h-24 animate-pulse rounded-card bg-ink/10" />}
      >
        {(a) => (
          <>
            <Tiles analytics={a} />
            <QueryBoundary query={cases}>{(list) => <Board cases={list} />}</QueryBoundary>
            <div className="col-span-12 xl:col-span-4">
              <Donut
                title={t('admin.command.zoneTitle')}
                subtitle={t('admin.command.zoneSubtitle')}
                totalLabel={t('common.farmers')}
                data={a.zoneDistribution.map((z) => ({
                  label: t(`zone.${z.zone}`),
                  value: z.count,
                  tone: ZONE_TONE[z.zone],
                }))}
              />
            </div>
            <div className="col-span-12 xl:col-span-7">
              <StackedArea
                title={t('admin.command.trendTitle')}
                subtitle={t('admin.command.trendSubtitle')}
                data={
                  a.zoneTrend.some((w) => w.safe + w.watch + w.urgent)
                    ? a.zoneTrend.map((w) => ({
                        label: w.weekEnding,
                        safe: w.safe,
                        watch: w.watch,
                        urgent: w.urgent,
                      }))
                    : []
                }
                series={['safe', 'watch', 'urgent'].map((zone) => ({
                  key: zone,
                  label: t(`zone.${zone}`),
                  tone: ZONE_TONE[zone],
                }))}
              />
            </div>
            <Activity query={audit} />
            <District analytics={a} />
          </>
        )}
      </QueryBoundary>
    </>
  );
}
