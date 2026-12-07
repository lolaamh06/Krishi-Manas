import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { api } from '../../../shared/api/client.js';
import { useAdminMitra, useAdminMutation } from '../../../shared/api/hooks.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { Donut, HorizontalBars } from '../../../shared/charts/index.js';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Table,
  TextField,
  ZoneChip,
} from '../../../shared/ui/index.js';
import { ConfirmDialog, PageHeader, ZONE_TONE } from '../components/AdminBits.jsx';

function Capacity({ mitra }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(String(mitra.capacity));
  const save = useAdminMutation(() =>
    api.patch(`/api/admin/mitras/${mitra.id}`, { capacity: Number(value) }),
  );
  const number = Number(value);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        {t('admin.mitra.editCapacity')}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t('admin.mitra.capacityTitle')}
        description={t('admin.mitra.capacityBody')}
        mutation={save}
        disabled={!Number.isInteger(number) || number < 1 || number > 100}
        onConfirm={async () => {
          await save.mutateAsync();
          setOpen(false);
        }}
      >
        <TextField
          label={t('admin.mitra.capacity')}
          type="number"
          min="1"
          max="100"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </ConfirmDialog>
    </>
  );
}

export default function MitraDetail() {
  const { t } = useTranslation();
  const { id } = useParams();
  const query = useAdminMitra(id);
  return (
    <QueryBoundary query={query}>
      {({ mitra, farmers, performance }) => {
        const zones = ['safe', 'watch', 'urgent'].map((zone) => ({
          label: t(`zone.${zone}`),
          value: farmers.filter((f) => f.zone === zone).length,
          tone: ZONE_TONE[zone],
        }));
        return (
          <>
            <PageHeader
              title={mitra.name}
              subtitle={`${mitra.taluk} · ${mitra.phone}`}
              actions={<Capacity key={mitra.capacity} mitra={mitra} />}
            />
            <div className="col-span-12 flex flex-wrap gap-2">
              <Badge tone={mitra.onDuty ? 'ok' : 'neutral'}>
                {mitra.onDuty ? t('admin.mitras.onDuty') : t('admin.mitras.offDuty')}
              </Badge>
              <Badge tone="info">{t(`admin.mitras.approval.${mitra.approval}`)}</Badge>
              <Badge>
                {t('admin.mitras.loadLabel', { farmers: mitra.farmers, capacity: mitra.capacity })}
              </Badge>
            </div>
            <div className="col-span-12 md:col-span-6 xl:col-span-4">
              <Donut
                title={t('admin.mitra.zonesTitle')}
                subtitle={t('admin.mitra.zonesSubtitle')}
                totalLabel={t('common.farmers')}
                data={farmers.length ? zones : []}
              />
            </div>
            <div className="col-span-12 md:col-span-6 xl:col-span-8">
              <HorizontalBars
                title={t('admin.mitra.performanceTitle')}
                subtitle={t('admin.mitra.performanceSubtitle')}
                unit={t('admin.mitra.performanceUnit')}
                data={
                  performance.cases
                    ? [
                        { label: t('admin.mitra.casesTotal'), value: performance.cases },
                        { label: t('admin.mitra.casesResolved'), value: performance.resolved },
                        {
                          label: t('admin.mitra.ackMedian'),
                          value: performance.acknowledgeMedianMinutes ?? 0,
                        },
                        {
                          label: t('admin.mitra.contactMedian'),
                          value: performance.contactMedianMinutes ?? 0,
                        },
                      ]
                    : []
                }
              />
            </div>
            <div className="col-span-12">
              {farmers.length ? (
                <Table
                  caption={t('admin.mitra.farmersCaption')}
                  maxHeight={480}
                  rows={farmers}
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
                        ) : null,
                    },
                  ]}
                />
              ) : (
                <Card>
                  <Card.Body>
                    <EmptyState title={t('admin.mitra.noFarmers')} />
                  </Card.Body>
                </Card>
              )}
            </div>
          </>
        );
      }}
    </QueryBoundary>
  );
}
