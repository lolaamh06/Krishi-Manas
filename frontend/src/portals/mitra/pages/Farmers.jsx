import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useMitraFarmers } from '../../../shared/api/hooks.js';
import { useNow } from '../../../shared/hooks/useNow.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { Badge, Card, EmptyState, Select, TextField, ZoneChip } from '../../../shared/ui/index.js';

const ALL = 'all';
const DUE_MS = 14 * 24 * 3600 * 1000;

export default function Farmers() {
  const { t, i18n } = useTranslation();
  const [zone, setZone] = useState(ALL);
  const [search, setSearch] = useState('');
  const now = useNow(60_000);
  const query = useMitraFarmers({
    limit: 100,
    zone: zone === ALL ? undefined : zone,
    search: search.trim() || undefined,
  });
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' });
  return (
    <>
      <header>
        <h1 className="font-display text-h1 text-ink">{t('mitra.farmers.title')}</h1>
        <p className="text-body text-muted">{t('mitra.farmers.subtitle')}</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          label={t('mitra.farmers.zone')}
          value={zone}
          onValueChange={setZone}
          options={[
            { value: ALL, label: t('mitra.cases.any') },
            ...['safe', 'watch', 'urgent'].map((z) => ({ value: z, label: t(`zone.${z}`) })),
          ]}
        />
        <TextField
          label={t('mitra.cases.search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <QueryBoundary query={query}>
        {({ items }) =>
          items.length ? (
            <ul className="flex flex-col gap-3">
              {items.map((f) => {
                const due =
                  f.lastCheckinAt &&
                  now - new Date(f.lastCheckinAt).getTime() > DUE_MS - 2 * 24 * 3600 * 1000;
                return (
                  <li key={f.id}>
                    <Card interactive>
                      <Link
                        to={`/mitra/farmers/${f.id}`}
                        className="flex flex-wrap items-center justify-between gap-2 p-4"
                      >
                        <span>
                          <span className="block font-medium text-ink">{f.name}</span>
                          <span className="block text-body-sm text-muted">
                            {f.village}, {f.taluk}
                            {f.lastCheckinAt
                              ? ` · ${t('mitra.farmers.lastCheckin', { date: date.format(new Date(f.lastCheckinAt)) })}`
                              : ''}
                          </span>
                        </span>
                        <span className="flex flex-wrap items-center gap-2">
                          {due ? <Badge tone="warn">{t('mitra.farmers.dueSoon')}</Badge> : null}
                          {f.hasOpenCase ? (
                            <Badge tone="crit">{t('mitra.farmers.openCase')}</Badge>
                          ) : null}
                          {f.zone ? (
                            <>
                              <ZoneChip zone={f.zone} />
                              <span className="font-mono text-ink">{f.score}</span>
                            </>
                          ) : (
                            <Badge>{t('mitra.farmers.noScore')}</Badge>
                          )}
                        </span>
                      </Link>
                    </Card>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState title={t('mitra.farmers.emptyTitle')} body={t('mitra.farmers.emptyBody')} />
          )
        }
      </QueryBoundary>
    </>
  );
}
