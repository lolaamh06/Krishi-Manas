import { describe, expect, it } from 'vitest';
import story from '../../../../../docs/story.md?raw';
import en from '../../../i18n/en.json';
import { MARATHWADA_SERIES, SOURCES, STATS, TALUKAS } from './figures.js';

const rows = story
  .split('\n')
  .filter((line) => /^\| \d+ \|/.test(line))
  .map((line) => line.split('|').map((cell) => cell.trim()));
const verified = rows.filter((cells) => cells[3] === 'VERIFIED').map((cells) => cells.join(' '));
const unverified = rows.filter((cells) => cells[3] !== 'VERIFIED').map((cells) => cells.join(' '));
const normalise = (text) => text.replaceAll(',', '');
const verifiedText = normalise(verified.join(' '));

const flatten = (object) =>
  Object.values(object).flatMap((value) => (typeof value === 'object' ? flatten(value) : [value]));

describe('landing figures against docs/story.md', () => {
  it('reads the story table', () => {
    expect(rows.length).toBeGreaterThanOrEqual(8);
    expect(verified.length).toBeGreaterThanOrEqual(5);
  });

  it('every shown figure appears in a VERIFIED row', () => {
    const shown = [
      ...STATS.flatMap((stat) => [stat.value, stat.before].filter(Boolean)),
      ...MARATHWADA_SERIES.map((point) => point.value),
    ];
    for (const value of shown) expect(verifiedText, String(value)).toContain(String(value));
  });

  it('the series matches story row 1 year by year', () => {
    const row = verified
      .map(normalise)
      .find((text) => text.includes('1129 farmer suicides in 2025'));
    for (const { year, value } of MARATHWADA_SERIES) {
      expect(row).toContain(
        year === 2025 ? `${value} farmer suicides in 2025` : `${year}: ${value}`,
      );
    }
  });

  it('each source and date matches a cited page', () => {
    for (const source of Object.values(SOURCES)) expect(story).toContain(source.url);
    expect(SOURCES.siasat.date).toBe('2026-01-14');
    expect(SOURCES.scroll.date).toBe('2025-04-22');
  });

  it('lists the 11 talukas of story row 8', () => {
    expect(TALUKAS).toHaveLength(11);
    const names = Object.values(en.landing.pilot.talukas);
    for (const name of names) {
      const base = name.replace(/ \(.*\)/, '');
      expect(story, base).toContain(base);
    }
  });

  it('numbers in the problem and pilot copy are verified, and unverified figures are absent', () => {
    const copy = flatten({ problem: en.landing.problem, pilot: en.landing.pilot }).join(' ');
    const numbers = (copy.match(/\d[\d,]*/g) ?? [])
      .map(normalise)
      .filter(
        (n) =>
          !['2021', '2022', '2023', '2024', '2025', '2026', '14416', '30'].includes(n) || false,
      );
    for (const n of numbers) {
      if (n.length >= 3) expect(verifiedText, n).toContain(n);
    }
    for (const row of unverified) {
      const figures = normalise(row).match(/\b\d{2,}\b/g) ?? [];
      for (const figure of figures.filter((f) => !verifiedText.includes(f))) {
        expect(copy).not.toContain(figure);
      }
    }
  });
});
