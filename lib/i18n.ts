/**
 * Languages for the pages clients see (/pay, /invoice, /client). The language comes from the
 * visitor's saved choice (cookie) or their browser's Accept-Language, so links never change.
 * Add a language: add it here and add messages/<code>.json. `dir: "rtl"` is supported for
 * right-to-left scripts such as Arabic.
 */
export const LOCALES = [
  { code: "en", name: "English", dir: "ltr" },
  { code: "fr", name: "Français", dir: "ltr" },
  { code: "es", name: "Español", dir: "ltr" },
  { code: "pt", name: "Português", dir: "ltr" },
  { code: "id", name: "Bahasa Indonesia", dir: "ltr" },
] as const;

export type Locale = (typeof LOCALES)[number]["code"];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "sl_locale";

const codes = LOCALES.map((l) => l.code) as readonly string[];
export const isLocale = (v: string | undefined | null): v is Locale => Boolean(v && codes.includes(v));
export const directionOf = (l: Locale) => LOCALES.find((x) => x.code === l)?.dir ?? "ltr";

/** Picks the best supported language from a saved choice, then the Accept-Language header. */
export function negotiateLocale(saved: string | undefined, acceptLanguage: string | null): Locale {
  if (isLocale(saved)) return saved;
  const wanted = (acceptLanguage || "")
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { base: tag.toLowerCase().split("-")[0], q: q ? Number(q) : 1 };
    })
    .filter((x) => x.base)
    .sort((a, b) => b.q - a.q);
  for (const w of wanted) if (isLocale(w.base)) return w.base;
  return DEFAULT_LOCALE;
}
