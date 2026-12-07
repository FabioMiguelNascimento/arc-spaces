import { enUS } from "../locales/en_US";
import { es } from "../locales/es";
import { ptBR } from "../locales/pt_BR";

export type MessageKey = keyof typeof enUS;
type Locale = "pt-BR" | "en-US" | "es";
const LOCALE_KEY = "spacesSidebar.locale";
const catalogs: Record<Locale, Record<MessageKey, string>> = {
  "pt-BR": ptBR,
  "en-US": enUS,
  es
};

function detectLocale(): Locale {
  const browserLanguage = (browser.i18n?.getUILanguage?.() || navigator.language).replaceAll("_", "-");
  if (/^pt(?:-|$)/i.test(browserLanguage)) return "pt-BR";
  if (/^es(?:-|$)/i.test(browserLanguage)) return "es";
  return "en-US";
}

function isLocale(value: unknown): value is Locale {
  return value === "pt-BR" || value === "en-US" || value === "es";
}

let currentLocale: Locale = detectLocale();

export async function initializeLocale() {
  try {
    const stored = (await browser.storage.local.get(LOCALE_KEY))[LOCALE_KEY];
    if (isLocale(stored)) currentLocale = stored;
    else await browser.storage.local.set({ [LOCALE_KEY]: currentLocale });
  } catch {
    // Keep the browser language if storage is unavailable.
  }
  document.documentElement.lang = currentLocale;
}

export function t(key: MessageKey, ...values: Array<string | number>): string {
  return catalogs[currentLocale][key].replace(/\$(\d+)/g, (_, index: string) =>
    String(values[Number(index) - 1] ?? ""));
}
