"use client";

import React from "react";
import { Languages, ChevronDown } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

interface LanguageButtonProps {
  className?: string;
  compact?: boolean;
}

export function LanguageButton({ className = "", compact = false }: LanguageButtonProps) {
  const { currentLangMeta, openLanguageModal } = useLanguage();

  return (
    <button
      type="button"
      onClick={openLanguageModal}
      aria-label={`Change language (${currentLangMeta.name})`}
      title={`Language: ${currentLangMeta.nativeName} (${currentLangMeta.name})`}
      className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 hover:border-[#014E9C]/40 text-[#0B1F4B] font-semibold transition-all cursor-pointer ${
        compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-[13px]"
      } ${className}`}
    >
      <Languages className="w-4 h-4 text-[#014E9C] shrink-0" />
      <span data-no-translate className="truncate max-w-[90px]">{currentLangMeta.nativeName}</span>
      <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
    </button>
  );
}
