import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import { readChartTheme } from '../charts/theme.js';

/** A viewport limit around the district's principal towns. It is a view window, not a boundary. */
const VIEW = [
  [18.55, 75.1],
  [19.4, 76.5],
];

// CARTO's raster tiles now ask for an API key, so the map uses the OpenStreetMap standard tiles. Dark mode applies a CSS filter.
const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const FAIL_AFTER = 4;

function markerHtml(taluk, theme) {
  const worst = taluk.urgent > 0 ? 'crit' : taluk.watch > 0 ? 'warn' : 'ok';
  const size = 28 + Math.min(20, Math.round(Math.sqrt(taluk.farmers) * 3));
  return `<span style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:999px;background:rgb(${theme[worst]});color:rgb(${theme.bg});font:600 12px/1 system-ui;border:2px solid rgb(${theme.surface})">${taluk.farmers}</span>`;
}

/**
 * Plain Leaflet map of the taluks that have an approximate centroid. Never draws boundaries or polygons.
 * `taluks`: [{ id, name, centroid: {lat, lng}, farmers, watch, urgent }]. `onTilesFailed` fires if tiles cannot load.
 */
export default function BeedMap({ taluks, dark, label, onTilesFailed, onSelect }) {
  const box = useRef(null);
  const handlers = useRef({ onTilesFailed, onSelect });

  useEffect(() => {
    handlers.current = { onTilesFailed, onSelect };
  });

  useEffect(() => {
    const element = box.current;
    const theme = readChartTheme();
    const map = L.map(element, {
      maxBounds: VIEW,
      maxBoundsViscosity: 1,
      zoomSnap: 0.25,
      maxZoom: 12,
      zoomControl: true,
      attributionControl: true,
    });
    map.fitBounds(VIEW);
    map.setMinZoom(map.getBoundsZoom(VIEW));
    let loaded = 0;
    let failed = 0;
    const layer = L.tileLayer(TILES, {
      className: dark ? 'km-tiles-dark' : '',
      attribution: ATTRIBUTION,
      maxZoom: 12,
    });
    layer.on('tileload', () => {
      loaded += 1;
    });
    layer.on('tileerror', () => {
      failed += 1;
      if (loaded === 0 && failed >= FAIL_AFTER) handlers.current.onTilesFailed?.();
    });
    layer.addTo(map);
    for (const taluk of taluks) {
      const marker = L.marker([taluk.centroid.lat, taluk.centroid.lng], {
        keyboard: true,
        title: `${taluk.name}: ${taluk.farmers}`,
        icon: L.divIcon({
          className: '',
          html: markerHtml(taluk, theme),
          iconSize: [48, 48],
          iconAnchor: [24, 24],
        }),
      });
      marker.on('click', () => handlers.current.onSelect?.(taluk.id));
      marker.addTo(map);
    }
    return () => map.remove();
  }, [taluks, dark]);

  return (
    <div ref={box} role="application" aria-label={label} className="h-96 w-full rounded-ctl" />
  );
}
