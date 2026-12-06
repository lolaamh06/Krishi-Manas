/**
 * Every statistic on the landing page. Each value comes from a VERIFIED row of docs/story.md
 * (rows 1, 2, 3 and 8). A test checks these against that file. Never add an unverified figure here.
 */
export const SOURCES = Object.freeze({
  siasat: {
    id: 'siasat',
    name: 'Siasat',
    date: '2026-01-14',
    url: 'https://www.siasat.com/over-5000-farmer-suicides-in-5-years-in-maharashtra-highest-last-year-3325864/',
  },
  scroll: {
    id: 'scroll',
    name: 'Scroll',
    date: '2025-04-22',
    url: 'https://scroll.in/latest/1081590/marathwada-recorded-32-increase-in-farmer-suicides-in-2025',
  },
});

/** Story rows 1 and 2 (Siasat) and row 3 (Scroll). */
export const STATS = Object.freeze([
  { id: 'stat1', value: 1129, source: SOURCES.siasat, citesCommissioner: true },
  { id: 'stat2', value: 256, source: SOURCES.siasat, citesCommissioner: true },
  { id: 'stat3', value: 71, before: 44, source: SOURCES.scroll, citesCommissioner: false },
]);

/** Story row 1: Marathwada, eight districts, reported each year. */
export const MARATHWADA_SERIES = Object.freeze([
  { year: 2021, value: 887 },
  { year: 2022, value: 1023 },
  { year: 2023, value: 1088 },
  { year: 2024, value: 948 },
  { year: 2025, value: 1129 },
]);

/** Story row 8: the 11 talukas of Beed district. Keys match `landing.pilot.talukas`. */
export const TALUKAS = Object.freeze([
  'beed',
  'ashti',
  'georai',
  'ambajogai',
  'kaij',
  'parli',
  'majalgaon',
  'patoda',
  'shirur',
  'wadwani',
  'dharur',
]);

export const HELPLINE = Object.freeze({ number: '14416', href: 'tel:14416' });
