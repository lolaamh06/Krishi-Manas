import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useAdminCases } from '../../../shared/api/hooks.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import {
  Badge,
  Card,
  Checkbox,
  DeadlineRing,
  EmptyState,
  Select,
  SegmentedControl,
  Table,
} from '../../../shared/ui/index.js';
import { PriorityBadge, StatusBadge } from '../../mitra/components/CaseBits.jsx';
import { PageHeader, Pager, useDateFormat } from '../components/AdminBits.jsx';

const ALL = 'all';
const COLUMN_LIMIT = 8;
const STATES = ['open', 'acknowledged', 'contacted', 'visited', 'resolved'];
const PRIORITIES = ['critical', 'high', 'normal'];

function Flags({ c }) {
  const { t } = useTranslation();
  return (
    <span className="flex flex-wrap gap-1">
      {c.escalated ? <Badge tone="crit">{t('mitra.case.escalated')}</Badge> : null}
      {c.stalled ? <Badge tone="warn">{t('mitra.case.stalled')}</Badge> : null}
      {c.needsReack ? <Badge tone="crit">{t('mitra.case.needsReack')}</Badge> : null}
      {!c.mitraId ? <Badge tone="crit">{t('admin.command.noMitra')}</Badge> : null}
    </span>
  );
}

function Board({ items }) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-5">
      {STATES.map((state) => {
        const list = items.filter((c) => c.status === state);
        return (
          <section
            key={state}
            aria-labelledby={`col-${state}`}
            className="rounded-card border border-line bg-surface p-3"
          >
            <h2
              id={`col-${state}`}
              className="mb-2 flex items-center justify-between text-body font-semibold text-ink"
            >
              {t(`mitra.status.${state}`)}
              <Badge>{list.length}</Badge>
            </h2>
            {list.length ? (
              <ul className="flex flex-col gap-2">
                {list.slice(0, COLUMN_LIMIT).map((c) => (
                  <li key={c.id}>
                    <Link
                      to={`/admin/cases/${c.id}`}
                      className="flex flex-col gap-1 rounded-ctl border border-line p-2 hover:bg-ink/5"
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium text-ink">{c.farmerName}</span>
                        {(c.status === 'open' || c.needsReack) && c.ackDeadline ? (
                          <DeadlineRing
                            deadline={c.ackDeadline}
                            totalMinutes={c.priority === 'critical' ? 10 : 15}
                          />
                        ) : null}
                      </span>
                      <span className="text-caption text-muted">
                        {c.taluk} · {c.mitraName ?? t('admin.command.noMitra')}
                      </span>
                      <span className="flex flex-wrap gap-1">
                        <PriorityBadge priority={c.priority} />
                        <Flags c={c} />
                      </span>
                    </Link>
                  </li>
                ))}
                {list.length > COLUMN_LIMIT ? (
                  <li className="text-caption text-muted">
                    {t('admin.cases.moreInTable', { count: list.length - COLUMN_LIMIT })}
                  </li>
                ) : null}
              </ul>
            ) : (
              <p className="text-body-sm text-muted">{t('admin.command.boardEmpty')}</p>
            )}
          </section>
        );
      })}
    </div>
  );
}

export default function Cases() {
  const { t } = useTranslation();
  const date = useDateFormat();
  const [view, setView] = useState('board');
  const [status, setStatus] = useState(ALL);
  const [priority, setPriority] = useState(ALL);
  const [escalated, setEscalated] = useState(false);
  const [stalled, setStalled] = useState(false);
  const [page, setPage] = useState(1);
  const table = view === 'table';
  const query = useAdminCases({
    limit: table ? 25 : 200,
    page: table ? page : 1,
    status: table && status !== ALL ? status : undefined,
    priority: priority === ALL ? undefined : priority,
    escalated: escalated ? 'true' : undefined,
    stalled: stalled ? 'true' : undefined,
  });
  const any = { value: ALL, label: t('admin.filters.any') };
  const again = (setter) => (value) => {
    setter(value);
    setPage(1);
  };
  return (
    <>
      <PageHeader
        title={t('admin.cases.title')}
        subtitle={t('admin.cases.subtitle')}
        actions={
          <SegmentedControl
            label={t('admin.cases.view')}
            value={view}
            onValueChange={setView}
            options={[
              { value: 'board', label: t('admin.cases.board') },
              { value: 'table', label: t('admin.cases.table') },
            ]}
          />
        }
      />
      <Card className="col-span-12">
        <Card.Body className="grid gap-3 md:grid-cols-4">
          {table ? (
            <Select
              label={t('mitra.cases.state')}
              value={status}
              onValueChange={again(setStatus)}
              options={[any, ...STATES.map((s) => ({ value: s, label: t(`mitra.status.${s}`) }))]}
            />
          ) : null}
          <Select
            label={t('mitra.cases.priority')}
            value={priority}
            onValueChange={again(setPriority)}
            options={[
              any,
              ...PRIORITIES.map((p) => ({ value: p, label: t(`mitra.priority.${p}`) })),
            ]}
          />
          <div className="flex items-end">
            <Checkbox
              label={t('admin.cases.onlyEscalated')}
              checked={escalated}
              onCheckedChange={(v) => again(setEscalated)(Boolean(v))}
            />
          </div>
          <div className="flex items-end">
            <Checkbox
              label={t('admin.cases.onlyStalled')}
              checked={stalled}
              onCheckedChange={(v) => again(setStalled)(Boolean(v))}
            />
          </div>
        </Card.Body>
      </Card>
      <div className="col-span-12 flex flex-col gap-3">
        <QueryBoundary query={query}>
          {({ items, total, page: current, limit }) =>
            items.length ? (
              table ? (
                <>
                  <Table
                    caption={t('admin.cases.caption')}
                    maxHeight={640}
                    rows={items}
                    columns={[
                      {
                        key: 'farmerName',
                        header: t('admin.farmers.name'),
                        sortable: true,
                        render: (c) => (
                          <Link
                            to={`/admin/cases/${c.id}`}
                            className="font-medium text-accent-text underline"
                          >
                            {c.farmerName}
                          </Link>
                        ),
                      },
                      {
                        key: 'taluk',
                        header: t('admin.filters.taluk'),
                        sortable: true,
                        render: (c) => c.taluk,
                      },
                      {
                        key: 'priority',
                        header: t('mitra.cases.priority'),
                        render: (c) => <PriorityBadge priority={c.priority} />,
                      },
                      {
                        key: 'status',
                        header: t('mitra.cases.state'),
                        render: (c) => <StatusBadge status={c.status} />,
                      },
                      {
                        key: 'mitraName',
                        header: t('admin.filters.mitra'),
                        sortable: true,
                        render: (c) => c.mitraName ?? t('admin.command.noMitra'),
                      },
                      {
                        key: 'openedAt',
                        header: t('admin.cases.opened'),
                        sortable: true,
                        render: (c) => date(c.openedAt),
                      },
                      {
                        key: 'flags',
                        header: t('admin.cases.flags'),
                        render: (c) => <Flags c={c} />,
                      },
                    ]}
                  />
                  <Pager page={current} limit={limit} total={total} onPage={setPage} />
                </>
              ) : (
                <Board items={items} />
              )
            ) : (
              <EmptyState title={t('admin.cases.emptyTitle')} body={t('admin.cases.emptyBody')} />
            )
          }
        </QueryBoundary>
      </div>
    </>
  );
}
