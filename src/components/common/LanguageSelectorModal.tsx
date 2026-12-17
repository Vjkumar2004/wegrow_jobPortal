"use client";

import React, { useEffect, useState } from "react";
import { Languages, CheckCircle2, ArrowRight, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  LANGUAGE_LIST,
  STATE_OPTIONS,
  SUPPORTED_LANGUAGES,
  type AppLanguageCode,
} from "@/constants/languages.constants";
import { useLanguage } from "@/context/LanguageContext";
import { translateMessage } from "@/lib/i18n";
import { authService } from "@/services/auth.service";
import { studentService } from "@/services/student.service";
import type { StudentProfile } from "@/types";

export function LanguageSelectorModal() {
  const {
    language,
    stateId,
    isLanguageModalOpen,
    setLanguageAndState,
    closeLanguageModal,
  } = useLanguage();
  const queryClient = useQueryClient();

  const [draftStateId, setDraftStateId] = useState(stateId);
  const [draftLanguage, setDraftLanguage] = useState<AppLanguageCode>(language);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isLanguageModalOpen) {
      setDraftStateId(stateId);
      setDraftLanguage(language);
    }
  }, [isLanguageModalOpen, stateId, language]);

  useEffect(() => {
    if (!isLanguageModalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLanguageModal();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isLanguageModalOpen, closeLanguageModal]);

  if (!isLanguageModalOpen) return null;

  const currentState =
    STATE_OPTIONS.find((s) => s.id === draftStateId) || STATE_OPTIONS[0];
  const tp = (key: string, vars?: Record<string, string | number>) =>
    translateMessage(draftLanguage, key, vars);

  const handleStatePress = (nextStateId: string) => {
    setDraftStateId(nextStateId);
    const nextState = STATE_OPTIONS.find((s) => s.id === nextStateId);
    if (nextState && !nextState.languages.includes(draftLanguage)) {
      setDraftLanguage(nextState.languages[0]);
    }
  };

  const handleQuickLanguagePress = (code: AppLanguageCode) => {
    setDraftLanguage(code);
    // Sync state chip if current state does not include this language
    if (!currentState.languages.includes(code)) {
      const matchingState = STATE_OPTIONS.find((s) => s.languages.includes(code));
      if (matchingState) {
        setDraftStateId(matchingState.id);
      }
    }
  };

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      setLanguageAndState(draftLanguage, draftStateId);

      // Sync to backend student careerPreferences if signed in as candidate
      const currentUser = authService.getCurrentUser();
      if (currentUser?.role === "STUDENT") {
        try {
          const cached =
            queryClient.getQueryData<StudentProfile>(["student-profile"]) ||
            (await studentService.getProfile().catch(() => null));
          if (cached) {
            const existingPrefs =
              cached.careerPreferences && typeof cached.careerPreferences === "object"
                ? cached.careerPreferences
                : {};
            await studentService.updateProfile({
              careerPreferences: {
                ...existingPrefs,
                preferredState: currentState.name,
                preferredStateId: currentState.id,
                preferredLanguage: draftLanguage,
              } as any,
            });
            queryClient.invalidateQueries({ queryKey: ["student-profile"] });
          }
        } catch {
          // Local storage language preference already saved
        }
      }

      closeLanguageModal();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4"
      onClick={closeLanguageModal}
      role="dialog"
      aria-modal="true"
      aria-label={tp("languageSelect.title")}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-[#F8FAFC] rounded-3xl shadow-2xl border border-slate-200 p-5 sm:p-7 relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Row: Badge + Close */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#014E9C] text-[11px] font-extrabold uppercase tracking-wider">
            <Languages className="w-3.5 h-3.5" />
            <span>{tp("languageSelect.headerBadge")}</span>
          </div>
          <button
            type="button"
            onClick={closeLanguageModal}
            aria-label={tp("common.close")}
            className="w-8 h-8 rounded-full bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-500 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Heading */}
        <div className="mb-5">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B1F4B] tracking-tight">
            {tp("languageSelect.title")}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {tp("languageSelect.subtitle")}
          </p>
        </div>

        {/* STEP 1: SELECT YOUR STATE */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 mb-4 shadow-2xs">
          <h3 className="text-xs sm:text-sm font-bold text-[#0B1F4B] mb-3">
            {tp("languageSelect.step1Title")}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {STATE_OPTIONS.map((state) => {
              const isSelected = state.id === draftStateId;
              return (
                <button
                  key={state.id}
                  type="button"
                  onClick={() => handleStatePress(state.id)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[#EFF6FF] border-[#014E9C] shadow-xs"
                      : "bg-slate-50/70 border-slate-200 hover:border-slate-300 hover:bg-white"
                  }`}
                >
                  <div data-no-translate className="flex items-center justify-between gap-1.5">
                    <span
                      className={`text-xs font-bold truncate ${
                        isSelected ? "text-[#014E9C]" : "text-[#0B1F4B]"
                      }`}
                    >
                      {state.name}
                    </span>
                    {isSelected && (
                      <CheckCircle2 className="w-4 h-4 text-[#014E9C] shrink-0" />
                    )}
                  </div>
                  <p
                    data-no-translate
                    className={`text-[11px] font-semibold mt-0.5 truncate ${
                      isSelected ? "text-[#1E5BE0]" : "text-slate-500"
                    }`}
                  >
                    {state.nativeName}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* STEP 2: SELECT LANGUAGE FOR CHOSEN STATE */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 mb-4 shadow-2xs">
          <h3 className="text-xs sm:text-sm font-bold text-[#0B1F4B] mb-3">
            {tp("languageSelect.step2Title")}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {currentState.languages.map((langCode) => {
              const lang = SUPPORTED_LANGUAGES[langCode];
              const isSelected = draftLanguage === langCode;
              return (
                <button
                  key={langCode}
                  type="button"
                  onClick={() => setDraftLanguage(langCode)}
                  className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[#EFF6FF] border-[#014E9C] shadow-xs"
                      : "bg-white border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                      isSelected
                        ? "bg-[#014E9C] text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {lang.code.toUpperCase()}
                  </div>
                  <div data-no-translate className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-bold ${
                        isSelected ? "text-[#014E9C]" : "text-[#0B1F4B]"
                      }`}
                    >
                      {lang.nativeName}
                    </p>
                    <p className="text-[11px] text-slate-500">{lang.name}</p>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      isSelected ? "border-[#014E9C]" : "border-slate-300"
                    }`}
                  >
                    {isSelected && (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#014E9C]" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* All 6 Supported Languages Quick Picker */}
          <div className="mt-4 pt-3 border-t border-slate-100">
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
              {tp("web.allLanguagesLabel")}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {LANGUAGE_LIST.map((lang) => {
                const isSelected = draftLanguage === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    data-no-translate
                    onClick={() => handleQuickLanguagePress(lang.code)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                      isSelected
                        ? "bg-[#014E9C] text-white border-[#014E9C]"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {lang.nativeName}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <p className="text-[11px] text-center text-slate-500 mb-4">
          {tp("languageSelect.changeAnytimeNote")}
        </p>

        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="w-full py-3.5 rounded-xl bg-[#014E9C] hover:bg-[#013d7a] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md shadow-[#014E9C]/20 transition cursor-pointer"
        >
          <span>{tp("languageSelect.saveLanguageBtn")}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
