import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useMitraCases } from '../../../shared/api/hooks.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { Card, EmptyState, Select, TextField } from '../../../shared/ui/index.js';
import { AckCountdown, PriorityBadge, StatusBadge } from '../components/CaseBits.jsx';

const ALL = 'all';
const STATES = ['open', 'acknowledged', 'contacted', 'visited', 'resolved'];
const PRIORITIES = ['critical', 'high', 'normal'];

export default function Cases() {
  const { t, i18n } = useTranslation();
  const [status, setStatus] = useState(ALL);
  const [priority, setPriority] = useState(ALL);
  const [search, setSearch] = useState('');
  const query = useMitraCases({
    limit: 100,
    status: status === ALL ? undefined : status,
    priority: priority === ALL ? undefined : priority,
  });
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' });
  const opts = (list, ns) => [
    { value: ALL, label: t('mitra.cases.any') },
    ...list.map((v) => ({ value: v, label: t(`${ns}.${v}`) })),
  ];
  return (
    <>
      <header>
        <h1 className="font-display text-h1 text-ink">{t('mitra.cases.title')}</h1>
        <p className="text-body text-muted">{t('mitra.cases.subtitle')}</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-3">
        <Select
          label={t('mitra.cases.state')}
          value={status}
          onValueChange={setStatus}
          options={opts(STATES, 'mitra.status')}
        />
        <Select
          label={t('mitra.cases.priority')}
          value={priority}
          onValueChange={setPriority}
          options={opts(PRIORITIES, 'mitra.priority')}
        />
        <TextField
          label={t('mitra.cases.search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <QueryBoundary query={query}>
        {({ items }) => {
          const rows = items.filter((c) =>
            c.farmerName.toLowerCase().includes(search.trim().toLowerCase()),
          );
          return rows.length ? (
            <ul className="flex flex-col gap-3">
              {rows.map((c) => (
                <li key={c.id}>
                  <Card interactive edge={c.priority === 'critical' ? 'crit' : undefined}>
                    <Link
                      to={`/mitra/cases/${c.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 p-4"
                    >
                      <span>
                        <span className="block font-medium text-ink">{c.farmerName}</span>
                        <span className="block text-body-sm text-muted">
                          {c.taluk} ·{' '}
                          <time dateTime={c.openedAt}>{date.format(new Date(c.openedAt))}</time>
                        </span>
                      </span>
                      <span className="flex flex-wrap items-center gap-2">
                        <PriorityBadge priority={c.priority} />
                        <StatusBadge status={c.status} />
                        {c.status === 'open' || c.needsReack ? (
                          <AckCountdown deadline={c.ackDeadline} />
                        ) : null}
                      </span>
                    </Link>
                  </Card>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title={t('mitra.cases.emptyTitle')} body={t('mitra.cases.emptyBody')} />
          );
        }}
      </QueryBoundary>
    </>
  );
}
