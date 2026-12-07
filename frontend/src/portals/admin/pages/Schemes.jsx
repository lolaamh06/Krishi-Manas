import { useTranslation } from 'react-i18next';
import { useAdminAnalytics } from '../../../shared/api/hooks.js';
import { QueryBoundary } from '../../../shared/api/QueryBoundary.jsx';
import { Heatmap, HorizontalBars } from '../../../shared/charts/index.js';
import { Card, SampleBadge } from '../../../shared/ui/index.js';
import { PageHeader } from '../components/AdminBits.jsx';

const FILTER = { weeks: 12 };

export default function Schemes() {
  const { t } = useTranslation();
  const query = useAdminAnalytics(FILTER);
  return (
    <>
      <PageHeader
        title={t('admin.schemes.title')}
        subtitle={t('admin.schemes.subtitle')}
        actions={<SampleBadge />}
      />
      <p className="col-span-12 text-body-sm text-muted">{t('admin.schemes.verify')}</p>
      <QueryBoundary
        query={query}
        skeleton={<div className="col-span-12 h-64 animate-pulse rounded-card bg-ink/10" />}
      >
        {(a) => {
          const slugs = a.schemeUptake.map((s) => s.slug);
          const taluks = [...new Set(a.schemeUptakeByTaluk.map((r) => r.taluk))];
          const cell = (taluk, slug, key) =>
            a.schemeUptakeByTaluk.find((r) => r.taluk === taluk && r.slug === slug)?.[key] ?? 0;
          return (
            <>
              <Card className="col-span-12 xl:col-span-6">
                <Card.Body>
                  <HorizontalBars
                    title={t('admin.schemes.interestedTitle')}
                    subtitle={t('admin.schemes.interestedSub')}
                    unit={t('common.farmers')}
                    data={a.schemeUptake.map((s) => ({ label: s.name, value: s.interested }))}
                  />
                </Card.Body>
              </Card>
              <Card className="col-span-12 xl:col-span-6">
                <Card.Body>
                  <HorizontalBars
                    title={t('admin.schemes.appliedTitle')}
                    subtitle={t('admin.schemes.appliedSub')}
                    unit={t('common.farmers')}
                    data={a.schemeUptake.map((s) => ({ label: s.name, value: s.applied }))}
                  />
                </Card.Body>
              </Card>
              <div className="col-span-12 xl:col-span-6">
                <Heatmap
                  title={t('admin.schemes.talukInterestedTitle')}
                  subtitle={t('admin.schemes.talukSub')}
                  rows={taluks}
                  cols={a.schemeUptake.map((s) => s.name)}
                  values={taluks.map((x) => slugs.map((slug) => cell(x, slug, 'interested')))}
                />
              </div>
              <div className="col-span-12 xl:col-span-6">
                <Heatmap
                  title={t('admin.schemes.talukAppliedTitle')}
                  subtitle={t('admin.schemes.talukSub')}
                  rows={taluks}
                  cols={a.schemeUptake.map((s) => s.name)}
                  values={taluks.map((x) => slugs.map((slug) => cell(x, slug, 'applied')))}
                />
              </div>
            </>
          );
        }}
      </QueryBoundary>
    </>
  );
}
