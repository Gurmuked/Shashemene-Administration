import { createContext, useContext, useMemo, useState } from 'react';
import { SUPPORTED_LANGUAGES, translations } from '../i18n/translations';

const LocaleContext = createContext(null);

function resolveKey(obj, path) {
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function LocaleProvider({ children }) {
  const [locale, setLocale] = useState(() => {
    try {
      const saved = localStorage.getItem('sscrcms_locale');
      return SUPPORTED_LANGUAGES.some((lang) => lang.code === saved) ? saved : 'en';
    } catch {
      return 'en';
    }
  });

  const changeLocale = (nextLocale) => {
    if (!SUPPORTED_LANGUAGES.some((lang) => lang.code === nextLocale)) return;
    setLocale(nextLocale);
    try {
      localStorage.setItem('sscrcms_locale', nextLocale);
    } catch {
      // Ignore storage failures in restricted browser modes
    }
  };

  const value = useMemo(() => {
    const activeDict = translations[locale] || translations.en;
    const t = (key, fallback = '') => {
      return resolveKey(activeDict, key) ?? resolveKey(translations.en, key) ?? fallback ?? key;
    };
    return {
      locale,
      setLocale: changeLocale,
      languages: SUPPORTED_LANGUAGES,
      t,
    };
  }, [locale]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error('useLocale must be used inside LocaleProvider');
  }
  return ctx;
}
