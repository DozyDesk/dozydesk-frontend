import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import hi from './locales/hi.json';
import kn from './locales/kn.json';
import ml from './locales/ml.json';
import ta from './locales/ta.json';
import te from './locales/te.json';

export const LANGUAGES = [
  { code: 'en', label: 'English', english: 'English' },
  { code: 'hi', label: 'हिन्दी', english: 'Hindi' },
  { code: 'te', label: 'తెలుగు', english: 'Telugu' },
  { code: 'kn', label: 'ಕನ್ನಡ', english: 'Kannada' },
  { code: 'ml', label: 'മലയാളം', english: 'Malayalam' },
  { code: 'ta', label: 'தமிழ்', english: 'Tamil' },
] as const;

const STORAGE_KEY = 'dozydesk-language';

i18n.on('languageChanged', (code) => {
  document.documentElement.lang = code;
  localStorage.setItem(STORAGE_KEY, code);
});

const resources = { en, hi, te, kn, ml, ta };

// English until the person picks another language in Settings.
void i18n.use(initReactI18next).init({
  lng: localStorage.getItem(STORAGE_KEY) ?? 'en',
  fallbackLng: 'en',
  resources: Object.fromEntries(
    Object.entries(resources).map(([code, translation]) => [code, { translation }]),
  ),
  interpolation: { escapeValue: false },
});

export default i18n;
