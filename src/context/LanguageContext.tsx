"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  STATE_OPTIONS,
  SUPPORTED_LANGUAGES,
  type AppLanguageCode,
  type LanguageOption,
  type StateOption,
} from "@/constants/languages.constants";
import { isSupportedLanguage, translateMessage } from "@/lib/i18n";
import { LanguageSelectorModal } from "@/components/common/LanguageSelectorModal";
import { DomPageTranslator } from "@/components/common/DomPageTranslator";

const STORAGE_LANG_KEY = "wegrow_app_language";
const STORAGE_STATE_KEY = "wegrow_app_state";

interface LanguageContextValue {
  language: AppLanguageCode;
  stateId: string;
  currentLangMeta: LanguageOption;
  currentStateMeta: StateOption;
  isLanguageModalOpen: boolean;
  setLanguage: (lang: AppLanguageCode) => void;
  setLanguageAndState: (lang: AppLanguageCode, nextStateId?: string) => void;
  openLanguageModal: () => void;
  closeLanguageModal: () => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  // Initialize to English on SSR & initial client render to avoid hydration mismatch
  const [language, setLanguageState] = useState<AppLanguageCode>("en");
  const [stateId, setStateId] = useState<string>("tamil_nadu");
  const [isLanguageModalOpen, setIsLanguageModalOpen] = useState(false);

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem(STORAGE_LANG_KEY);
      if (isSupportedLanguage(savedLang)) {
        setLanguageState(savedLang);
        document.documentElement.lang = savedLang;
        document.documentElement.setAttribute("data-locale-indic", savedLang !== "en" ? "true" : "false");
      } else {
        document.documentElement.setAttribute("data-locale-indic", "false");
      }
      const savedState = localStorage.getItem(STORAGE_STATE_KEY);
      if (savedState && STATE_OPTIONS.some((s) => s.id === savedState)) {
        setStateId(savedState);
      }
    } catch {}
  }, []);

  const setLanguage = useCallback((lang: AppLanguageCode) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(STORAGE_LANG_KEY, lang);
      document.documentElement.lang = lang;
      document.documentElement.setAttribute("data-locale-indic", lang !== "en" ? "true" : "false");
    } catch {}
  }, []);

  const setLanguageAndState = useCallback((lang: AppLanguageCode, nextStateId?: string) => {
    setLanguageState(lang);
    if (nextStateId && STATE_OPTIONS.some((s) => s.id === nextStateId)) {
      setStateId(nextStateId);
    }
    try {
      localStorage.setItem(STORAGE_LANG_KEY, lang);
      document.documentElement.lang = lang;
      document.documentElement.setAttribute("data-locale-indic", lang !== "en" ? "true" : "false");
      if (nextStateId && STATE_OPTIONS.some((s) => s.id === nextStateId)) {
        localStorage.setItem(STORAGE_STATE_KEY, nextStateId);
      }
    } catch {}
  }, []);

  const openLanguageModal = useCallback(() => setIsLanguageModalOpen(true), []);
  const closeLanguageModal = useCallback(() => setIsLanguageModalOpen(false), []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => translateMessage(language, key, vars),
    [language]
  );

  const currentLangMeta = SUPPORTED_LANGUAGES[language] || SUPPORTED_LANGUAGES.en;
  const currentStateMeta =
    STATE_OPTIONS.find((s) => s.id === stateId) || STATE_OPTIONS[0];

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      stateId,
      currentLangMeta,
      currentStateMeta,
      isLanguageModalOpen,
      setLanguage,
      setLanguageAndState,
      openLanguageModal,
      closeLanguageModal,
      t,
    }),
    [
      language,
      stateId,
      currentLangMeta,
      currentStateMeta,
      isLanguageModalOpen,
      setLanguage,
      setLanguageAndState,
      openLanguageModal,
      closeLanguageModal,
      t,
    ]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
      <DomPageTranslator language={language} />
      <LanguageSelectorModal />
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
}
