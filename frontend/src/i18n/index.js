import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import { DEFAULT_LANGUAGE, enabledLanguages, LANGUAGE_STORAGE_KEY } from './languages.js';

function storedLanguage() {
  try {
    const value = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return enabledLanguages.some((language) => language.code === value) ? value : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

// English ships in the entry chunk. Other languages load on demand, so a first visit downloads one language.
const loaders = { hi: () => import('./hi.json') };

async function loadLanguage(code) {
  if (!loaders[code] || i18next.hasResourceBundle(code, 'translation')) return;
  const module = await loaders[code]();
  i18next.addResourceBundle(code, 'translation', module.default);
}

const initial = storedLanguage();
i18next.use(initReactI18next).init({
  resources: { en: { translation: en } },
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  interpolation: { escapeValue: false },
});

const changeLanguage = i18next.changeLanguage.bind(i18next);
i18next.changeLanguage = async (code, callback) => {
  if (code) await loadLanguage(code);
  return changeLanguage(code, callback);
};

/** Resolves once the stored language is loaded and active. Await it before the first render. */
export const i18nReady =
  initial === DEFAULT_LANGUAGE
    ? Promise.resolve()
    : i18next.changeLanguage(initial).catch(() => undefined);

i18next.on('languageChanged', (code) => {
  document.documentElement.lang = code;
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
  } catch {
    /* storage unavailable: the choice lasts for this visit only */
  }
});

export default i18next;
