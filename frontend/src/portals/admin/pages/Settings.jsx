import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../../shared/api/client.js';
import { errorText } from '../../../shared/api/errors.js';
import {
  useAdminMutation,
  useAdminSettings,
  useAudit,
  useTaluks,
} from '../../../shared/api/hooks.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  Select,
  Table,
  TextField,
} from '../../../shared/ui/index.js';
import { ConfirmDialog, PageHeader, Pager, useDateFormat } from '../components/AdminBits.jsx';

const num = (value) => (value === '' ? NaN : Number(value));

function SaveRow({ mutation, disabled }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="submit" loading={mutation.isPending} disabled={disabled}>
        {t('common.save')}
      </Button>
      {mutation.isSuccess ? (
        <p role="status" className="text-body-sm text-ok-text">
          {t('admin.settings.saved')}
        </p>
      ) : null}
      {mutation.isError ? (
        <p role="alert" className="text-body-sm font-medium text-crit-text">
          {errorText(t, mutation.error)}
        </p>
      ) : null}
    </div>
  );
}

function Scoring({ settings }) {
  const { t } = useTranslation();
  const [w, setW] = useState(() =>
    Object.fromEntries(Object.entries(settings['dpi.weights']).map(([k, v]) => [k, String(v)])),
  );
  const [z, setZ] = useState({
    safeBelow: String(settings['dpi.zones'].safeBelow),
    urgentFrom: String(settings['dpi.zones'].urgentFrom),
  });
  const total = ['F', 'P', 'M', 'W'].reduce((n, k) => n + (num(w[k]) || 0), 0);
  const zonesOk = num(z.safeBelow) < num(z.urgentFrom);
  const save = useAdminMutation(() =>
    api.put('/api/admin/settings', {
      'dpi.weights': { F: num(w.F), P: num(w.P), M: num(w.M), W: num(w.W) },
      'dpi.zones': { safeBelow: num(z.safeBelow), urgentFrom: num(z.urgentFrom) },
    }),
  );
  return (
    <Card className="col-span-12 xl:col-span-6">
      <Card.Header
        title={t('admin.settings.scoringTitle')}
        subtitle={t('admin.settings.scoringNote')}
      />
      <Card.Body>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <fieldset className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <legend className="mb-2 text-body-sm font-medium text-ink">
              {t('admin.settings.weights')}
            </legend>
            {['F', 'P', 'M', 'W'].map((k) => (
              <TextField
                key={k}
                label={t(`admin.farmer.pillar.${k}`)}
                type="number"
                min="0"
                max="100"
                value={w[k]}
                onChange={(e) => setW({ ...w, [k]: e.target.value })}
              />
            ))}
          </fieldset>
          <p
            role="status"
            className={
              total === 100
                ? 'text-body-sm text-ok-text'
                : 'text-body-sm font-medium text-crit-text'
            }
          >
            {t('admin.settings.weightsTotal', { total })}
          </p>
          <fieldset className="grid grid-cols-2 gap-3">
            <legend className="mb-2 text-body-sm font-medium text-ink">
              {t('admin.settings.zones')}
            </legend>
            <TextField
              label={t('admin.settings.safeBelow')}
              type="number"
              min="1"
              max="99"
              value={z.safeBelow}
              onChange={(e) => setZ({ ...z, safeBelow: e.target.value })}
            />
            <TextField
              label={t('admin.settings.urgentFrom')}
              type="number"
              min="2"
              max="100"
              value={z.urgentFrom}
              onChange={(e) => setZ({ ...z, urgentFrom: e.target.value })}
            />
          </fieldset>
          <SaveRow mutation={save} disabled={total !== 100 || !zonesOk} />
        </form>
      </Card.Body>
    </Card>
  );
}

function Escalation({ settings }) {
  const { t } = useTranslation();
  const keys = [
    'escalation.ackMinutes',
    'escalation.sosAckMinutes',
    'escalation.contactWindowMinutes',
    'escalation.maxReminders',
  ];
  const [v, setV] = useState(() => Object.fromEntries(keys.map((k) => [k, String(settings[k])])));
  const save = useAdminMutation(() =>
    api.put('/api/admin/settings', Object.fromEntries(keys.map((k) => [k, num(v[k])]))),
  );
  const valid = keys.every(
    (k) => Number.isInteger(num(v[k])) && num(v[k]) >= (k.endsWith('maxReminders') ? 0 : 1),
  );
  return (
    <Card className="col-span-12 xl:col-span-6">
      <Card.Header
        title={t('admin.settings.escalationTitle')}
        subtitle={t('admin.settings.escalationNote')}
      />
      <Card.Body>
        <form
          className="grid gap-3 md:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          {keys.map((k) => (
            <TextField
              key={k}
              label={t(`admin.settings.${k}`)}
              type="number"
              min="0"
              value={v[k]}
              onChange={(e) => setV({ ...v, [k]: e.target.value })}
            />
          ))}
          <div className="md:col-span-2">
            <SaveRow mutation={save} disabled={!valid} />
          </div>
        </form>
      </Card.Body>
    </Card>
  );
}

function Helpline({ settings }) {
  const { t } = useTranslation();
  const [h, setH] = useState({ ...settings.helpline });
  const save = useAdminMutation(() =>
    api.put('/api/admin/settings', {
      helpline: { name: h.name.trim(), number: h.number.trim(), todoVerify: h.todoVerify },
    }),
  );
  return (
    <Card className="col-span-12 xl:col-span-6">
      <Card.Header
        title={t('admin.settings.helplineTitle')}
        subtitle={t('admin.settings.helplineNote')}
      />
      <Card.Body>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <div className="grid gap-3 md:grid-cols-2">
            <TextField
              label={t('admin.settings.helplineName')}
              value={h.name}
              onChange={(e) => setH({ ...h, name: e.target.value })}
            />
            <TextField
              label={t('admin.settings.helplineNumber')}
              inputMode="numeric"
              value={h.number}
              onChange={(e) => setH({ ...h, number: e.target.value })}
            />
          </div>
          <Checkbox
            label={t('admin.settings.todoVerify')}
            checked={h.todoVerify}
            onCheckedChange={(v) => setH({ ...h, todoVerify: Boolean(v) })}
          />
          {h.todoVerify ? <Badge tone="warn">{t('admin.settings.todoBadge')}</Badge> : null}
          <SaveRow mutation={save} disabled={!/^\d{3,12}$/.test(h.number) || !h.name.trim()} />
        </form>
      </Card.Body>
    </Card>
  );
}

function Weather() {
  const { t } = useTranslation();
  const taluks = useTaluks();
  const [talukId, setTaluk] = useState('');
  const [advisory, setAdvisory] = useState('none');
  const [result, setResult] = useState(null);
  const [open, setOpen] = useState(false);
  const preview = useAdminMutation(() =>
    api.post('/api/admin/weather-advisory/preview', { talukId: Number(talukId), advisory }),
  );
  const apply = useAdminMutation(() =>
    api.post('/api/admin/weather-advisory', { talukId: Number(talukId), advisory, confirm: true }),
  );
  const data = preview.data;
  return (
    <Card className="col-span-12 xl:col-span-6">
      <Card.Header
        title={t('admin.settings.weatherTitle')}
        subtitle={t('admin.settings.weatherNote')}
      />
      <Card.Body className="flex flex-col gap-3">
        <div className="grid gap-3 md:grid-cols-2">
          <Select
            label={t('admin.filters.taluk')}
            value={talukId}
            onValueChange={(v) => {
              setTaluk(v);
              preview.reset();
              setResult(null);
            }}
            placeholder={t('admin.broadcasts.chooseTaluk')}
            options={(taluks.data?.taluks ?? []).map((x) => ({
              value: String(x.id),
              label: x.name,
            }))}
          />
          <Select
            label={t('admin.settings.advisory')}
            value={advisory}
            onValueChange={(v) => {
              setAdvisory(v);
              preview.reset();
              setResult(null);
            }}
            options={['none', 'flood', 'drought'].map((a) => ({
              value: a,
              label: t(`admin.settings.advisoryOption.${a}`),
            }))}
          />
        </div>
        <div>
          <Button
            variant="secondary"
            loading={preview.isPending}
            disabled={!talukId}
            onClick={() => preview.mutate()}
          >
            {t('admin.settings.previewAdvisory')}
          </Button>
        </div>
        {preview.isError ? (
          <p role="alert" className="text-body-sm font-medium text-crit-text">
            {errorText(t, preview.error)}
          </p>
        ) : null}
        {data ? (
          <div role="status" className="rounded-ctl border border-line-strong p-3">
            <p className="text-body font-medium text-ink">
              {t('admin.settings.previewTitle', {
                name: data.taluk.name,
                from: t(`admin.settings.advisoryOption.${data.taluk.current}`),
                to: t(`admin.settings.advisoryOption.${data.taluk.proposed}`),
              })}
            </p>
            <ul className="mt-1 text-body-sm text-muted">
              <li>{t('admin.settings.previewFarmers', { count: data.farmersAffected })}</li>
              <li>{t('admin.settings.previewZones', { count: data.zoneChanges })}</li>
              <li>{t('admin.settings.previewCases', { count: data.casesToOpen })}</li>
            </ul>
            <div className="mt-3">
              <Button onClick={() => setOpen(true)}>{t('admin.settings.applyAdvisory')}</Button>
            </div>
          </div>
        ) : null}
        {result ? (
          <p role="status" className="text-body-sm text-ok-text">
            {t('admin.settings.applied', {
              recomputed: result.recomputed,
              opened: result.casesOpened,
            })}
          </p>
        ) : null}
        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          title={t('admin.settings.confirmAdvisoryTitle')}
          description={t('admin.settings.confirmAdvisoryBody', {
            zones: data?.zoneChanges ?? 0,
            cases: data?.casesToOpen ?? 0,
          })}
          mutation={apply}
          onConfirm={async () => {
            setResult(await apply.mutateAsync());
            preview.reset();
            setOpen(false);
          }}
        />
      </Card.Body>
    </Card>
  );
}

function AuditLog() {
  const { t } = useTranslation();
  const date = useDateFormat();
  const [action, setAction] = useState('');
  const [entity, setEntity] = useState('');
  const [page, setPage] = useState(1);
  const query = useAudit({
    page,
    limit: 25,
    action: action.trim() || undefined,
    entity: entity || undefined,
  });
  return (
    <Card className="col-span-12">
      <Card.Header title={t('admin.audit.title')} subtitle={t('admin.audit.subtitle')} />
      <Card.Body className="flex flex-col gap-3">
        <div className="grid gap-3 md:grid-cols-2">
          <TextField
            label={t('admin.audit.actionFilter')}
            hint={t('admin.audit.actionHint')}
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1);
            }}
          />
          <Select
            label={t('admin.audit.entityFilter')}
            value={entity || 'all'}
            onValueChange={(v) => {
              setEntity(v === 'all' ? '' : v);
              setPage(1);
            }}
            options={[
              'all',
              'user',
              'case',
              'settings',
              'broadcast',
              'reassignment',
              'document',
            ].map((e) => ({ value: e, label: t(`admin.audit.entity.${e}`) }))}
          />
        </div>
        <QueryBoundary query={query}>
          {({ items, total, page: current, limit }) =>
            items.length ? (
              <>
                <Table
                  caption={t('admin.audit.caption')}
                  maxHeight={520}
                  rows={items}
                  columns={[
                    {
                      key: 'at',
                      header: t('admin.audit.when'),
                      sortable: true,
                      render: (a) => date(a.at),
                    },
                    {
                      key: 'action',
                      header: t('admin.audit.what'),
                      render: (a) =>
                        t(`admin.audit.action.${a.action}`, { defaultValue: a.action }),
                    },
                    {
                      key: 'actorName',
                      header: t('admin.audit.who'),
                      render: (a) => a.actorName ?? t('admin.audit.system'),
                    },
                    {
                      key: 'entity',
                      header: t('admin.audit.target'),
                      render: (a) => `${a.entity}${a.entityId ? ` #${a.entityId}` : ''}`,
                    },
                  ]}
                />
                <Pager page={current} limit={limit} total={total} onPage={setPage} />
              </>
            ) : (
              <EmptyState title={t('admin.audit.emptyTitle')} />
            )
          }
        </QueryBoundary>
      </Card.Body>
    </Card>
  );
}

export default function Settings() {
  const { t } = useTranslation();
  const query = useAdminSettings();
  return (
    <>
      <PageHeader title={t('admin.settings.title')} subtitle={t('admin.settings.subtitle')} />
      <QueryBoundary
        query={query}
        skeleton={<div className="col-span-12 h-64 animate-pulse rounded-card bg-ink/10" />}
      >
        {({ settings }) => (
          <>
            <Scoring settings={settings} />
            <Escalation settings={settings} />
            <Helpline settings={settings} />
            <Weather />
          </>
        )}
      </QueryBoundary>
      <AuditLog />
    </>
  );
}
