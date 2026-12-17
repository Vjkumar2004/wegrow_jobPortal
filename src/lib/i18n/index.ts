import {
  SUPPORTED_LANGUAGES,
  WEB_TRANSLATIONS,
  type AppLanguageCode,
} from "@/constants/languages.constants";
import { en } from "./en";
import { ta } from "./ta";
import { ml } from "./ml";
import { kn } from "./kn";
import { te } from "./te";
import { hi } from "./hi";

const RESOURCES: Record<AppLanguageCode, Record<string, any>> = {
  en: { ...en, web: WEB_TRANSLATIONS.en },
  ta: { ...ta, web: WEB_TRANSLATIONS.ta },
  ml: { ...ml, web: WEB_TRANSLATIONS.ml },
  kn: { ...kn, web: WEB_TRANSLATIONS.kn },
  te: { ...te, web: WEB_TRANSLATIONS.te },
  hi: { ...hi, web: WEB_TRANSLATIONS.hi },
};

export function isSupportedLanguage(code: unknown): code is AppLanguageCode {
  return typeof code === "string" && code in SUPPORTED_LANGUAGES;
}

function getNestedValue(obj: Record<string, any> | undefined, path: string): string | undefined {
  if (!obj) return undefined;
  const parts = path.split(".");
  let current: any = obj;
  for (const part of parts) {
    if (current == null || typeof current !== "object") return undefined;
    current = current[part];
  }
  return typeof current === "string" ? current : undefined;
}

export function translateMessage(
  language: AppLanguageCode,
  key: string,
  vars?: Record<string, string | number>
): string {
  const dict = RESOURCES[language] || RESOURCES.en;
  let template = getNestedValue(dict, key) ?? getNestedValue(RESOURCES.en, key) ?? key;

  if (vars) {
    for (const [varKey, varVal] of Object.entries(vars)) {
      template = template.replace(new RegExp(`\\{\\{\\s*${varKey}\\s*\\}\\}`, "g"), String(varVal));
    }
  }
  return template;
}

const LOCALE_BCP47: Record<AppLanguageCode, string> = {
  en: "en-IN",
  ta: "ta-IN",
  hi: "hi-IN",
  ml: "ml-IN",
  kn: "kn-IN",
  te: "te-IN",
};

export function formatApplyByDeadline(
  dateInput: string | Date,
  language: AppLanguageCode
): string {
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) {
    return typeof dateInput === "string" ? dateInput : "";
  }

  const locale = LOCALE_BCP47[language] || "en-IN";
  const formattedDate = parsed
    .toLocaleDateString(locale, {
      day: "numeric",
      month: language === "en" ? "short" : "long",
      year: "numeric",
    })
    .replace(/,/g, "")
    .replace(/\s+/g, " ")
    .trim();

  switch (language) {
    case "ta":
      return `${formattedDate} -க்குள் விண்ணப்பிக்கவும்`;
    case "hi":
      return `${formattedDate} तक आवेदन करें`;
    case "ml":
      return `${formattedDate}-നകം അപേക്ഷിക്കുക`;
    case "kn":
      return `${formattedDate} ರೊಳಗೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ`;
    case "te":
      return `${formattedDate} లోపు దరఖాస్తు చేయండి`;
    default:
      return `Apply by ${formattedDate}`;
  }
}
