export const locales = [
  'en',
  'fr',
  'ru',
  'de',
  'es',
  'pt',
  'it',
  'nl',
  'pl',
  'tr',
  'zh-CN',
] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'pt';
export const localeCookieName = 'gymcoach.locale';
export const localeCookieMaxAge = 60 * 60 * 24 * 365;

export function isLocale(value: string | null | undefined): value is Locale {
  return locales.includes(value as Locale);
}

export const localeLabels: Record<Locale, string> = {
  en: 'English',
  fr: 'Français',
  ru: 'Русский',
  de: 'Deutsch',
  es: 'Español',
  pt: 'Português (Brasil)',
  it: 'Italiano',
  nl: 'Nederlands',
  pl: 'Polski',
  tr: 'Türkçe',
  'zh-CN': '简体中文',
};

// HTTP API handlers receive the same language preference as the UI. This does
// not change any API input/output field or the authentication cookie.
export function localeForCookieHeader(header: string | null): Locale {
  const value = header?.split(';').map((piece) => piece.trim())
    .find((piece) => piece.startsWith(localeCookieName + '='))?.slice(localeCookieName.length + 1);
  return isLocale(value) ? value : defaultLocale;
}
