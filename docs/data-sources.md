# Data sources

Purpose: record where each piece of reference data came from, so nothing is invented.

## Taluk centroids (`backend/src/config/taluks.json`)

Approximate centroids, rounded for display, used only when a farmer gives no location. Each is labelled approximate in the app. Accessed 5 December 2026.

| Taluk        | Latitude  | Longitude | Source                                    |
| ------------ | --------- | --------- | ----------------------------------------- |
| Beed         | 18.99     | 75.76     | https://en.wikipedia.org/wiki/Beed        |
| Ashti        | 18.8054   | 75.1728   | https://en.wikipedia.org/wiki/Ashti,_Beed |
| Georai       | 19.16     | 75.45     | https://en.wikipedia.org/wiki/Gevrai      |
| Ambajogai    | 18.73     | 76.38     | https://en.wikipedia.org/wiki/Ambajogai   |
| Kaij         | 18.70     | 76.0833   | https://en.wikipedia.org/wiki/Kaij        |
| Majalgaon    | 19.15     | 76.2333   | https://en.wikipedia.org/wiki/Majalgaon   |
| Wadwani      | 18.9833   | 76.05     | https://en.wikipedia.org/wiki/Wadwani     |
| Parli        | not found | not found | no value stored                           |
| Patoda       | not found | not found | no value stored                           |
| Shirur-Kasar | not found | not found | no value stored                           |
| Dharur       | not found | not found | no value stored                           |

The four missing centroids are stored as null, not guessed. Until the owner supplies a sourced value, those taluks have no centroid fallback and the map shows no pin for farmers without a location. Figures are point locations of the principal town, not true area centroids.

## Taluk adjacency (`taluks.json`)

ASSUMPTION, confirm. The neighbour list used to find "the nearest taluk" for assignment was written from general geography, not from an official boundary file. It only orders the search for a Mitra; it is never shown as fact.

## Schemes (`backend/src/config/schemes.json`)

Five sample definitions with rule-based eligibility. They are examples, labelled "Sample definitions. Verify before real use." No government service is called.

## Helpline

Tele-MANAS 14416, marked `TODO verify before launch` in settings and in the app.

## Map tiles (Phase 5)

- Source: OpenStreetMap standard tiles, `https://tile.openstreetmap.org/{z}/{x}/{y}.png`. Attribution "© OpenStreetMap contributors" is shown on the map and links to https://www.openstreetmap.org/copyright.
- Why not CARTO: its raster tile URLs returned "API KEY REQUIRED" watermarks when tested in Phase 5, so they were dropped.
- Terms: the OpenStreetMap tile usage policy (https://operations.osmfoundation.org/policies/tiles/) allows light use with attribution and forbids heavy or bulk use. A pilot with a handful of admins is light use. TODO verify the current policy and consider a hosted tile provider with a key before a wider launch. Not verified by the author of this file.
- Dark mode reuses the same tiles with a CSS filter. Tiles are requested by the admin's browser only on the Admin command centre, never on the landing, Farmer or Mitra portals.
- If tiles fail to load, the map shows a schematic grid and the list alternative. The map draws taluk markers at stored centroids and no boundaries.
