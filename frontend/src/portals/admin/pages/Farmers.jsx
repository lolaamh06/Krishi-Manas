import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { useAdminFarmers, useAdminMitras, useTaluks } from '../../../shared/api/hooks.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import {
  Badge,
  Card,
  Checkbox,
  EmptyState,
  Select,
  Table,
  TextField,
  ZoneChip,
} from '../../../shared/ui/index.js';
import { PageHeader, Pager, useDateFormat } from '../components/AdminBits.jsx';

const ALL = 'all';
const LIMIT = 25;

function useDebounced(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

export default function Farmers() {
  const { t } = useTranslation();
  const date = useDateFormat();
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(params.get('search') ?? '');
  const search = useDebounced(text.trim());
  const [zone, setZone] = useState(ALL);
  const [talukId, setTaluk] = useState(ALL);
  const [mitraId, setMitra] = useState(ALL);
  const [overdue, setOverdue] = useState(false);
  const [page, setPage] = useState(1);
  const taluks = useTaluks();
  const mitras = useAdminMitras({ approval: 'approved', limit: 200 });

  const query = useAdminFarmers({
    page,
    limit: LIMIT,
    search: search || undefined,
    zone: zone === ALL ? undefined : zone,
    talukId: talukId === ALL ? undefined : talukId,
    mitraId: mitraId === ALL ? undefined : mitraId,
    overdue: overdue ? 'true' : undefined,
  });

  const reset = (setter) => (value) => {
    setter(value);
    setPage(1);
  };
  const any = { value: ALL, label: t('admin.filters.any') };

  return (
    <>
      <PageHeader title={t('admin.farmers.title')} subtitle={t('admin.farmers.subtitle')} />
      <Card className="col-span-12">
        <Card.Body className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <TextField
            label={t('admin.filters.search')}
            type="search"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setPage(1);
              if (params.has('search')) setParams({}, { replace: true });
            }}
          />
          <Select
            label={t('admin.filters.zone')}
            value={zone}
            onValueChange={reset(setZone)}
            options={[
              any,
              ...['safe', 'watch', 'urgent'].map((z) => ({ value: z, label: t(`zone.${z}`) })),
            ]}
          />
          <Select
            label={t('admin.filters.taluk')}
            value={talukId}
            onValueChange={reset(setTaluk)}
            options={[
              any,
              ...(taluks.data?.taluks ?? []).map((x) => ({ value: String(x.id), label: x.name })),
            ]}
          />
          <Select
            label={t('admin.filters.mitra')}
            value={mitraId}
            onValueChange={reset(setMitra)}
            options={[
              any,
              ...(mitras.data?.items ?? []).map((m) => ({ value: String(m.id), label: m.name })),
            ]}
          />
          <div className="flex items-end">
            <Checkbox
              label={t('admin.filters.overdue')}
              checked={overdue}
              onCheckedChange={(v) => reset(setOverdue)(Boolean(v))}
            />
          </div>
        </Card.Body>
      </Card>
      <div className="col-span-12 flex flex-col gap-3">
        <QueryBoundary query={query}>
          {({ items, total, page: current, limit }) =>
            items.length ? (
              <>
                <Table
                  caption={t('admin.farmers.caption')}
                  maxHeight={640}
                  rows={items}
                  columns={[
                    {
                      key: 'name',
                      header: t('admin.farmers.name'),
                      sortable: true,
                      render: (f) => (
                        <Link
                          to={`/admin/farmers/${f.id}`}
                          className="font-medium text-accent-text underline"
                        >
                          {f.name}
                        </Link>
                      ),
                    },
                    {
                      key: 'taluk',
                      header: t('admin.filters.taluk'),
                      sortable: true,
                      render: (f) => f.taluk,
                    },
                    {
                      key: 'score',
                      header: t('admin.farmers.result'),
                      sortable: true,
                      render: (f) =>
                        f.zone ? (
                          <span className="inline-flex items-center gap-2">
                            <ZoneChip zone={f.zone} />
                            <span className="font-mono">{f.score}</span>
                          </span>
                        ) : (
                          <Badge>{t('mitra.farmers.noScore')}</Badge>
                        ),
                    },
                    {
                      key: 'mitraName',
                      header: t('admin.filters.mitra'),
                      sortable: true,
                      render: (f) =>
                        f.mitraName ?? <Badge tone="warn">{t('admin.farmers.unassigned')}</Badge>,
                    },
                    {
                      key: 'lastCheckinAt',
                      header: t('admin.farmers.lastCheckin'),
                      sortable: true,
                      render: (f) =>
                        f.lastCheckinAt ? date(f.lastCheckinAt) : t('admin.farmers.never'),
                    },
                    {
                      key: 'hasOpenCase',
                      header: t('admin.farmers.case'),
                      render: (f) =>
                        f.hasOpenCase ? (
                          <Badge tone="crit">{t('mitra.farmers.openCase')}</Badge>
                        ) : null,
                    },
                  ]}
                />
                <Pager page={current} limit={limit} total={total} onPage={setPage} />
              </>
            ) : (
              <EmptyState
                title={t('admin.farmers.emptyTitle')}
                body={t('admin.farmers.emptyBody')}
              />
            )
          }
        </QueryBoundary>
      </div>
    </>
  );
}
