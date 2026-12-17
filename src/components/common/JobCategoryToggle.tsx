"use client";

import React from "react";
import { Briefcase, GraduationCap, Check } from "lucide-react";

type ValueMode = "label" | "enum";

interface JobCategoryToggleProps {
  /** Current value: "Full Time" | "Internship" | "Part Time" | "Contract" (label mode) or "FULL_TIME" | "INTERNSHIP" | "PART_TIME" | "CONTRACT" (enum mode) */
  value: string;
  onChange: (nextValue: string) => void;
  mode?: ValueMode;
  className?: string;
}

const SECONDARY_REGULAR_TYPES: Record<ValueMode, Array<{ value: string; label: string }>> = {
  label: [
    { value: "Full Time", label: "Full Time" },
    { value: "Part Time", label: "Part Time" },
    { value: "Contract", label: "Contract" },
  ],
  enum: [
    { value: "FULL_TIME", label: "Full Time" },
    { value: "PART_TIME", label: "Part Time" },
    { value: "CONTRACT", label: "Contract" },
  ],
};

export function isInternshipCategory(value?: string | null): boolean {
  return (value || "").toUpperCase().includes("INTERN");
}

/**
 * Shared 2-way category toggle separating "Full-Time / Regular Job" vs "Internship"
 * across both HR and Admin job upload modals.
 */
export const JobCategoryToggle: React.FC<JobCategoryToggleProps> = ({
  value,
  onChange,
  mode = "label",
  className = "",
}) => {
  const isIntern = isInternshipCategory(value);
  const fullTimeValue = mode === "enum" ? "FULL_TIME" : "Full Time";
  const internValue = mode === "enum" ? "INTERNSHIP" : "Internship";

  return (
    <div className={`space-y-2.5 ${className}`}>
      <label className="block text-xs font-bold text-[#0B1F4B]">
        Job Category (Separate Job vs Internship) <span className="text-rose-500">*</span>
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {/* Regular / Full-Time Job Card */}
        <button
          type="button"
          onClick={() => {
            if (isIntern) onChange(fullTimeValue);
          }}
          aria-pressed={!isIntern}
          className={`relative flex items-start gap-3 p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
            !isIntern
              ? "border-[#1E5BE0] bg-[#EEF4FF]/70 shadow-2xs"
              : "border-[#E3E8F0] bg-[#F8FAFD] hover:border-slate-300"
          }`}
        >
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
              !isIntern ? "bg-[#1E5BE0] text-white" : "bg-white text-[#6B7694] border border-[#E3E8F0]"
            }`}
          >
            <Briefcase className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1 pr-5">
            <div className={`text-xs font-bold ${!isIntern ? "text-[#0B1F4B]" : "text-slate-700"}`}>
              Full-Time / Regular Job
            </div>
            <p className="text-[11px] text-[#6B7694] mt-0.5 leading-snug">
              Standard salaried employment (Full Time, Part Time, Contract)
            </p>
          </div>
          {!isIntern && (
            <span className="absolute top-2.5 right-2.5 w-4 h-4 rounded-full bg-[#1E5BE0] text-white flex items-center justify-center">
              <Check className="w-2.5 h-2.5 stroke-[3]" />
            </span>
          )}
        </button>

        {/* Internship Card */}
        <button
          type="button"
          onClick={() => onChange(internValue)}
          aria-pressed={isIntern}
          className={`relative flex items-start gap-3 p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
            isIntern
              ? "border-[#FF6B00] bg-[#FFF5EE] shadow-2xs"
              : "border-[#E3E8F0] bg-[#F8FAFD] hover:border-slate-300"
          }`}
        >
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
              isIntern ? "bg-[#FF6B00] text-white" : "bg-white text-[#6B7694] border border-[#E3E8F0]"
            }`}
          >
            <GraduationCap className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1 pr-5">
            <div className={`text-xs font-bold ${isIntern ? "text-[#0B1F4B]" : "text-slate-700"}`}>
              Internship Opening
            </div>
            <p className="text-[11px] text-[#6B7694] mt-0.5 leading-snug">
              Student / fresher internship shown under Internship filter
            </p>
          </div>
          {isIntern && (
            <span className="absolute top-2.5 right-2.5 w-4 h-4 rounded-full bg-[#FF6B00] text-white flex items-center justify-center">
              <Check className="w-2.5 h-2.5 stroke-[3]" />
            </span>
          )}
        </button>
      </div>

      {/* Sub-type selector when Full-Time / Regular Job is active */}
      {!isIntern && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[11px] font-semibold text-[#6B7694] mr-1">
            Employment Type:
          </span>
          {SECONDARY_REGULAR_TYPES[mode].map((opt) => {
            const active = value === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange(opt.value)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  active
                    ? "bg-[#1E5BE0] text-white shadow-2xs"
                    : "bg-[#F1F4F9] text-[#6B7694] hover:bg-[#E4ECF9] hover:text-[#0B1F4B]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
