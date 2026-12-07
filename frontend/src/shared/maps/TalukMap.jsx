import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DistrictGrid } from '../three/DistrictGrid.jsx';
import { Skeleton } from '../ui/Skeleton.jsx';

const BeedMap = lazy(() => import('./BeedMap.jsx'));

const worstZone = (taluk) => (taluk.urgent > 0 ? 'urgent' : taluk.watch > 0 ? 'watch' : 'safe');

/**
 * Map panel for the command centre. Taluks with an approximate centroid get a Leaflet marker; taluks without one are
 * listed in a labelled panel. If tiles cannot load, a schematic tile grid with the same counts takes over.
 * A table below carries the same numbers for keyboard and screen-reader users.
 */
export function TalukMap({ taluks, dark }) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);
  const placed = taluks.filter((taluk) => taluk.centroid);
  const missing = taluks.filter((taluk) => !taluk.centroid);
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const showGrid = failed || offline || placed.length === 0;

  return (
    <div className="flex flex-col gap-3">
      {showGrid ? (
        <div>
          <p role="status" className="mb-2 text-body-sm text-muted">
            {t('admin.map.fallback')}
          </p>
          <DistrictGrid
            aria-hidden="true"
            blocks={taluks.map((taluk) => ({
              id: taluk.id,
              name: taluk.name,
              farmers: taluk.farmers,
              zone: taluk.farmers ? worstZone(taluk) : 'none',
            }))}
          />
        </div>
      ) : (
        <Suspense fallback={<Skeleton className="h-80 w-full" />}>
          <BeedMap
            taluks={placed}
            dark={dark}
            label={t('admin.map.label')}
            onTilesFailed={() => setFailed(true)}
          />
        </Suspense>
      )}
      <p className="text-caption text-muted">{t('admin.map.approximate')}</p>
      {missing.length ? (
        <div className="rounded-ctl border border-dashed border-line-strong p-3">
          <p className="text-body-sm font-medium text-ink">{t('admin.map.noCentroidTitle')}</p>
          <p className="text-body-sm text-muted">{t('admin.map.noCentroidBody')}</p>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-body-sm text-ink">
            {missing.map((taluk) => (
              <li key={taluk.id}>
                {taluk.name}: {taluk.farmers}
                {taluk.urgent ? ` (${t('zone.urgent')} ${taluk.urgent})` : ''}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <table className="w-full text-body-sm">
        <caption className="sr-only">{t('admin.map.tableCaption')}</caption>
        <thead>
          <tr className="text-start text-muted">
            <th scope="col" className="py-1 text-start font-medium">
              {t('admin.map.taluk')}
            </th>
            <th scope="col" className="py-1 text-end font-medium">
              {t('common.farmers')}
            </th>
            <th scope="col" className="py-1 text-end font-medium">
              {t('zone.watch')}
            </th>
            <th scope="col" className="py-1 text-end font-medium">
              {t('zone.urgent')}
            </th>
          </tr>
        </thead>
        <tbody>
          {taluks.map((taluk) => (
            <tr key={taluk.id} className="border-t border-line">
              <th scope="row" className="py-1 text-start font-normal text-ink">
                {taluk.name}
              </th>
              <td className="py-1 text-end font-mono text-ink">{taluk.farmers}</td>
              <td className="py-1 text-end font-mono text-ink">{taluk.watch}</td>
              <td className="py-1 text-end font-mono text-ink">{taluk.urgent}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
