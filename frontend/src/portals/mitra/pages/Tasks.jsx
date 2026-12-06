import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../../shared/api/client.js';
import { errorText } from '../../../shared/api/errors.js';
import { useChecklist, useMitraFarmers, useTasks, useVisits } from '../../../shared/api/hooks.js';
import { useNow } from '../../../shared/hooks/useNow.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import {
  Button,
  Card,
  Checkbox,
  EmptyState,
  Select,
  TextArea,
  TextField,
} from '../../../shared/ui/index.js';

const OUTCOMES = ['met', 'not_available', 'follow_up_needed', 'resolved_on_site'];

function WeekStrip({ tasks, t, locale }) {
  const now = useNow(60_000);
  const days = Array.from({ length: 7 }, (_, i) => new Date(now + i * 86_400_000));
  const fmt = new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric' });
  return (
    <ol aria-label={t('mitra.tasks.week')} className="grid grid-cols-7 gap-1">
      {days.map((d) => {
        const count = tasks.filter(
          (x) => x.dueAt && new Date(x.dueAt).toDateString() === d.toDateString(),
        ).length;
        return (
          <li key={d.toISOString()} className="rounded-ctl border border-line p-2 text-center">
            <p className="text-caption text-muted">{fmt.format(d)}</p>
            <p className="font-mono text-ink">{count}</p>
          </li>
        );
      })}
    </ol>
  );
}

export default function Tasks() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const tasks = useTasks();
  const visits = useVisits();
  const checklist = useChecklist();
  const farmers = useMitraFarmers({ limit: 100 });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['mitra'] });
  const [title, setTitle] = useState('');
  const create = useMutation({
    mutationFn: () => api.post('/api/mitras/me/tasks', { title }),
    onSuccess: () => {
      setTitle('');
      refresh();
    },
  });
  const done = useMutation({
    mutationFn: (id) => api.patch(`/api/mitras/me/tasks/${id}`, { done: true }),
    onSuccess: refresh,
  });
  const [visit, setVisit] = useState({ farmerId: '', outcome: 'met', notes: '', checked: [] });
  const log = useMutation({
    mutationFn: () =>
      api.post(`/api/mitras/me/farmers/${visit.farmerId}/visits`, {
        outcome: visit.outcome,
        notes: visit.notes,
        checklist: (checklist.data?.items ?? []).map((c) => ({
          id: c.id,
          done: visit.checked.includes(c.id),
        })),
      }),
    onSuccess: () => {
      setVisit({ farmerId: '', outcome: 'met', notes: '', checked: [] });
      refresh();
    },
  });
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' });
  return (
    <>
      <header>
        <h1 className="font-display text-h1 text-ink">{t('mitra.tasks.title')}</h1>
        <p className="text-body text-muted">{t('mitra.tasks.subtitle')}</p>
      </header>
      <QueryBoundary query={tasks}>
        {({ tasks: list }) => (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <Card.Header title={t('mitra.tasks.listTitle')} />
              <Card.Body className="flex flex-col gap-4">
                <WeekStrip tasks={list} t={t} locale={i18n.language} />
                <form
                  className="flex items-end gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (title.trim()) create.mutate();
                  }}
                >
                  <div className="flex-1">
                    <TextField
                      label={t('mitra.tasks.newTask')}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </div>
                  <Button type="submit" loading={create.isPending} disabled={!title.trim()}>
                    {t('mitra.tasks.add')}
                  </Button>
                </form>
                {create.isError ? (
                  <p role="alert" className="text-body-sm text-crit-text">
                    {errorText(t, create.error)}
                  </p>
                ) : null}
                {list.length ? (
                  <ul className="divide-y divide-line">
                    {list.map((x) => (
                      <li key={x.id} className="flex items-center justify-between gap-2 py-2">
                        <span>
                          <span className="block text-ink">{x.title}</span>
                          <span className="text-caption text-muted">
                            {[x.farmerName, x.dueAt ? date.format(new Date(x.dueAt)) : null]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        </span>
                        <Button variant="secondary" size="sm" onClick={() => done.mutate(x.id)}>
                          {t('mitra.tasks.done')}
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState
                    title={t('mitra.tasks.emptyTitle')}
                    body={t('mitra.tasks.emptyBody')}
                  />
                )}
              </Card.Body>
            </Card>
            <Card>
              <Card.Header
                title={t('mitra.tasks.visitTitle')}
                subtitle={t('mitra.tasks.visitSubtitle')}
              />
              <Card.Body>
                <form
                  className="flex flex-col gap-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    log.mutate();
                  }}
                >
                  <Select
                    label={t('mitra.tasks.farmer')}
                    value={visit.farmerId || undefined}
                    onValueChange={(farmerId) => setVisit((v) => ({ ...v, farmerId }))}
                    options={(farmers.data?.items ?? []).map((f) => ({
                      value: String(f.id),
                      label: f.name,
                    }))}
                  />
                  <Select
                    label={t('mitra.tasks.outcome')}
                    value={visit.outcome}
                    onValueChange={(outcome) => setVisit((v) => ({ ...v, outcome }))}
                    options={OUTCOMES.map((o) => ({
                      value: o,
                      label: t(`mitra.tasks.outcomes.${o}`),
                    }))}
                  />
                  <fieldset className="flex flex-col gap-1">
                    <legend className="text-body-sm font-medium text-ink">
                      {t('mitra.tasks.checklist')}
                    </legend>
                    {(checklist.data?.items ?? []).map((c) => (
                      <Checkbox
                        key={c.id}
                        label={c.label}
                        checked={visit.checked.includes(c.id)}
                        onCheckedChange={(on) =>
                          setVisit((v) => ({
                            ...v,
                            checked: on
                              ? [...v.checked, c.id]
                              : v.checked.filter((x) => x !== c.id),
                          }))
                        }
                      />
                    ))}
                  </fieldset>
                  <TextArea
                    label={t('mitra.tasks.notes')}
                    value={visit.notes}
                    onChange={(e) => setVisit((v) => ({ ...v, notes: e.target.value }))}
                  />
                  {log.isError ? (
                    <p role="alert" className="text-body-sm text-crit-text">
                      {errorText(t, log.error)}
                    </p>
                  ) : null}
                  <Button
                    type="submit"
                    loading={log.isPending}
                    disabled={!visit.farmerId || !visit.notes.trim()}
                  >
                    {t('mitra.tasks.log')}
                  </Button>
                </form>
              </Card.Body>
            </Card>
          </div>
        )}
      </QueryBoundary>
      <QueryBoundary query={visits}>
        {({ visits: list }) => (
          <Card>
            <Card.Header title={t('mitra.tasks.recentVisits')} />
            <Card.Body>
              {list.length ? (
                <ul className="divide-y divide-line">
                  {list.slice(0, 20).map((v) => (
                    <li key={v.id} className="py-2 text-body-sm">
                      <span className="font-medium text-ink">{v.farmerName}</span>{' '}
                      <span className="text-muted">
                        · {t(`mitra.tasks.outcomes.${v.outcome}`)} ·{' '}
                        {date.format(new Date(v.visitedAt))}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  title={t('mitra.tasks.noVisitsTitle')}
                  body={t('mitra.tasks.noVisitsBody')}
                />
              )}
            </Card.Body>
          </Card>
        )}
      </QueryBoundary>
    </>
  );
}
