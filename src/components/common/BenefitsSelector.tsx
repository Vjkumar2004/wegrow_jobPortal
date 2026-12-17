"use client";

import React, { useState } from "react";
import { Check, Gift, Plus, X } from "lucide-react";

export const DEFAULT_JOB_BENEFIT_PRESETS = [
  "Health & Medical Insurance",
  "Flexible Working Hours",
  "Performance Bonus",
  "Free Meals & Snacks",
  "Remote / Hybrid Flexibility",
  "Upskilling & Certification Allowance",
  "PF & Gratuity",
  "Paid Time Off (PTO)",
  "Relocation Assistance",
  "Training Provided",
];

interface BenefitsSelectorProps {
  selectedBenefits: string[];
  onChange: (nextBenefits: string[]) => void;
  presets?: string[];
  title?: string;
  subtitle?: string;
  className?: string;
}

/**
 * Shared Perks & Custom Benefits selector for both HR and Admin job forms.
 * Supports toggling preset perks and adding custom benefits (single or comma-separated).
 */
export const BenefitsSelector: React.FC<BenefitsSelectorProps> = ({
  selectedBenefits,
  onChange,
  presets = DEFAULT_JOB_BENEFIT_PRESETS,
  title = "Perks & Benefits",
  subtitle = "Pick popular perks or upload your own custom benefits (press Enter or click Add).",
  className = "",
}) => {
  const [customInput, setCustomInput] = useState("");

  const handleToggle = (benefit: string) => {
    const exists = selectedBenefits.some(
      (b) => b.toLowerCase() === benefit.toLowerCase()
    );
    if (exists) {
      onChange(
        selectedBenefits.filter((b) => b.toLowerCase() !== benefit.toLowerCase())
      );
    } else {
      onChange([...selectedBenefits, benefit]);
    }
  };

  const handleAddCustom = () => {
    const rawItems = customInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (rawItems.length === 0) return;

    const next = [...selectedBenefits];
    for (const item of rawItems) {
      if (!next.some((b) => b.toLowerCase() === item.toLowerCase())) {
        next.push(item);
      }
    }
    onChange(next);
    setCustomInput("");
  };

  return (
    <div className={`space-y-3 ${className}`}>
      <div>
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#0B1F4B]">
          <Gift className="w-3.5 h-3.5 text-[#1E5BE0] shrink-0" />
          <span>{title}</span>
        </div>
        {subtitle && (
          <p className="text-[11px] text-[#6B7694] mt-0.5">{subtitle}</p>
        )}
      </div>

      {/* Preset Popular Benefit Pills */}
      <div className="flex flex-wrap gap-1.5">
        {presets.map((benefit) => {
          const active = selectedBenefits.some(
            (b) => b.toLowerCase() === benefit.toLowerCase()
          );
          return (
            <button
              key={benefit}
              type="button"
              onClick={() => handleToggle(benefit)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                active
                  ? "bg-[#E8F0FF] text-[#1E5BE0] border border-[#1E5BE0]/30 shadow-2xs font-bold"
                  : "bg-[#F4F6FA] text-[#6B7694] border border-[#E3E8F0] hover:bg-[#EAEFF8] hover:text-[#0B1F4B]"
              }`}
            >
              {active ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
              <span>{benefit}</span>
            </button>
          );
        })}
      </div>

      {/* Custom Benefit Input */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          placeholder="Add custom benefit (e.g. Free Cab, Lunch Allowance, Laptop)..."
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAddCustom();
            }
          }}
          className="flex-1 bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] text-xs px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20 focus:border-[#1E5BE0]"
        />
        <button
          type="button"
          onClick={handleAddCustom}
          className="inline-flex items-center gap-1 px-3.5 py-2 bg-[#1E5BE0] hover:bg-[#1546B0] text-white text-xs font-bold rounded-lg transition cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </div>

      {/* Selected Benefits Summary Chips (includes custom benefits cleanly) */}
      {selectedBenefits.length > 0 && (
        <div className="p-2.5 rounded-xl bg-[#F8FAFD] border border-[#EEF1F7]">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[10px] font-bold text-[#8E9AAC] uppercase tracking-wider">
              Selected Benefits ({selectedBenefits.length})
            </span>
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-[10px] font-semibold text-rose-600 hover:underline cursor-pointer"
            >
              Clear all
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {selectedBenefits.map((b) => {
              const isCustom = !presets.some(
                (p) => p.toLowerCase() === b.toLowerCase()
              );
              return (
                <span
                  key={b}
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-[11px] font-medium shadow-2xs ${
                    isCustom
                      ? "bg-[#FFF5EE] border-[#FFD8BD] text-[#C2410C]"
                      : "bg-white border-[#D0E2FF] text-[#1E5BE0]"
                  }`}
                >
                  <Check
                    className={`w-2.5 h-2.5 ${
                      isCustom ? "text-[#FF6B00]" : "text-[#22B573]"
                    }`}
                  />
                  <span>{b}</span>
                  {isCustom && (
                    <span className="text-[9px] font-bold uppercase opacity-75">
                      Custom
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleToggle(b)}
                    aria-label={`Remove ${b}`}
                    className="text-[#8E9AAC] hover:text-rose-500 cursor-pointer ml-0.5"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
