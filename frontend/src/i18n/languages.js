/** Language config. Add a language by adding a JSON file, an entry here and its resources in index.js. */
export const languages = [
  { code: 'en', name: 'English', enabled: true },
  { code: 'hi', name: 'हिन्दी', enabled: true },
  { code: 'mr', name: 'मराठी', enabled: false },
];

export const enabledLanguages = languages.filter((language) => language.enabled);
export const DEFAULT_LANGUAGE = 'en';
export const LANGUAGE_STORAGE_KEY = 'km-lang';
