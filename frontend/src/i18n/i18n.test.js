import { describe, expect, it } from 'vitest';
import en from './en.json';
import hi from './hi.json';
import { enabledLanguages, languages } from './languages.js';

const flatten = (object, prefix = '') =>
  Object.entries(object).flatMap(([key, value]) =>
    typeof value === 'object' ? flatten(value, `${prefix}${key}.`) : [[`${prefix}${key}`, value]],
  );

const enEntries = flatten(en);
const hiEntries = flatten(hi);
const enKeys = new Set(enEntries.map(([key]) => key));

const sources = import.meta.glob('../**/*.{js,jsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const appSources = Object.entries(sources).filter(([path]) => !/\.test\.|\/i18n\//.test(path));

describe('translations', () => {
  it('Hindi has exactly the keys English has', () => {
    expect(hiEntries.map(([key]) => key).sort()).toEqual([...enKeys].sort());
  });

  it('has no empty strings', () => {
    expect([...enEntries, ...hiEntries].filter(([, value]) => !String(value).trim())).toEqual([]);
  });

  it('uses no em dashes in UI copy', () => {
    expect([...enEntries, ...hiEntries].filter(([, value]) => value.includes('—'))).toEqual([]);
  });

  it('keeps interpolation placeholders identical across languages', () => {
    const placeholders = (text) => (text.match(/{{\w+}}/g) ?? []).sort().join();
    const hiMap = new Map(hiEntries);
    const mismatched = enEntries.filter(
      ([key, value]) => placeholders(value) !== placeholders(hiMap.get(key)),
    );
    expect(mismatched).toEqual([]);
  });

  it('defines every key used in the source as a literal', () => {
    const literal = /\bt\(\s*['"]([\w.]+)['"]/g;
    const keyed = /\bkey:\s*['"]([a-z]+\.[\w.]+)['"]/g;
    const used = appSources.flatMap(([path, text]) =>
      [...text.matchAll(literal), ...text.matchAll(keyed)].map((match) => [path, match[1]]),
    );
    expect(used.length).toBeGreaterThan(50);
    expect(used.filter(([, key]) => !enKeys.has(key))).toEqual([]);
  });

  it('defines at least one key under every dynamic prefix used in the source', () => {
    const dynamic = /\bt\(\s*`([\w.]+?\.?)\$\{/g;
    const prefixes = appSources.flatMap(([, text]) =>
      [...text.matchAll(dynamic)].map((match) => match[1]),
    );
    expect(prefixes.length).toBeGreaterThan(5);
    expect(prefixes.filter((prefix) => ![...enKeys].some((key) => key.startsWith(prefix)))).toEqual(
      [],
    );
  });
});

describe('languages config', () => {
  it('enables English and Hindi and lists Marathi as disabled', () => {
    expect(enabledLanguages.map((l) => l.code)).toEqual(['en', 'hi']);
    expect(languages.find((l) => l.code === 'mr')?.enabled).toBe(false);
  });
});
