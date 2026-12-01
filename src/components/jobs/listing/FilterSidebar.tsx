"use client";

import React from "react";
import { Check } from "lucide-react";

export const EDUCATION_OPTIONS = ["School", "ITI", "Diploma", "UG", "PG"] as const;
export const JOB_TYPE_OPTIONS = ["Full Time", "Part Time", "Internship"] as const;
export const WORK_MODE_OPTIONS = ["On-site", "Remote", "Hybrid"] as const;

export interface LocationFilterOption {
  value: string;
  label: string;
  count?: number;
}

interface FilterSidebarProps {
  experienceYears: number;
  experienceActive: boolean;
  onExperienceChange: (years: number) => void;
  selectedEducation: string[];
  onToggleEducation: (edu: string) => void;
  selectedJobTypes: string[];
  onToggleJobType: (type: string) => void;
  selectedWorkModes: string[];
  onToggleWorkMode: (mode: string) => void;
  selectedLocations: string[];
  onToggleLocation: (loc: string) => void;
  locationOptions: LocationFilterOption[];
  onClearAll: () => void;
  hasActiveFilters: boolean;
}

const CheckboxRow: React.FC<{
  label: string;
  count?: number;
  checked: boolean;
  onChange: () => void;
}> = ({ label, count, checked, onChange }) => (
  <label className="flex items-center justify-between gap-2.5 py-1.5 cursor-pointer group select-none">
    <span className="flex items-center gap-3 min-w-0">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className={`w-[18px] h-[18px] rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
          checked
            ? "bg-[#014E9C] border-[#014E9C] text-white"
            : "bg-white border-slate-300 group-hover:border-[#014E9C]"
        }`}
      >
        {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
      </span>
      <span
        className={`text-[14px] truncate transition-colors ${
          checked ? "font-semibold text-[#0B1F4B]" : "font-normal text-slate-700 group-hover:text-[#014E9C]"
        }`}
      >
        {label}
      </span>
    </span>
    {typeof count === "number" && (
      <span className="text-[12px] text-slate-400 font-medium shrink-0">({count})</span>
    )}
  </label>
);

export const FilterSidebar: React.FC<FilterSidebarProps> = ({
  experienceYears,
  experienceActive,
  onExperienceChange,
  selectedEducation,
  onToggleEducation,
  selectedJobTypes,
  onToggleJobType,
  selectedWorkModes,
  onToggleWorkMode,
  selectedLocations,
  onToggleLocation,
  locationOptions,
  onClearAll,
  hasActiveFilters,
}) => {
  const maxExp = 31;
  const pct = Math.min(100, Math.max(0, (experienceYears / maxExp) * 100));
  const badgeLabel = experienceYears === 0 ? "Fresher" : `${experienceYears} yrs`;

  return (
    <div className="bg-white rounded-[8px] p-6 border border-slate-200/70">
      {/* Header Row */}
      <div className="flex items-center justify-between pb-5 border-b border-slate-200">
        <h2 className="text-[26px] font-bold text-[#0B1F4B] leading-tight">Filters</h2>
        <button
          type="button"
          onClick={onClearAll}
          className={`text-[13px] font-semibold transition-colors cursor-pointer ${
            hasActiveFilters
              ? "text-[#014E9C] hover:text-[#F58220] hover:underline"
              : "text-slate-400 hover:text-[#014E9C]"
          }`}
        >
          Clear all
        </button>
      </div>

      {/* Experience Slider */}
      <div className="py-5 border-b border-slate-200">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[15px] font-bold text-[#0B1F4B]">Experience</h3>
          {experienceActive && (
            <span className="text-[11px] font-semibold text-[#014E9C] bg-[#EEF4FD] px-2 py-0.5 rounded-full">
              Active
            </span>
          )}
        </div>

        {/* Slider + Floating Navy Pill Badge */}
        <div className="relative pt-8 pb-1">
          {/* Pill Badge above thumb */}
          <div
            className="absolute top-0 -translate-x-1/2 pointer-events-none transition-[left] duration-75"
            style={{
              left: `calc(${pct}% + ${8 - pct * 0.16}px)`,
            }}
          >
            <span className="inline-block bg-[#014E9C] text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap shadow-xs">
              {badgeLabel}
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={maxExp}
            step={1}
            value={experienceYears}
            onChange={(e) => onExperienceChange(Number(e.target.value))}
            onPointerDown={() => {
              if (!experienceActive) {
                onExperienceChange(experienceYears);
              }
            }}
            aria-label="Experience in years"
            className="wegrow-range-slider w-full cursor-pointer"
            style={{
              background: `linear-gradient(to right, #014E9C 0%, #014E9C ${pct}%, #E2E8F0 ${pct}%, #E2E8F0 100%)`,
            }}
          />
        </div>

        <div className="flex items-center justify-between text-[12px] text-slate-500 font-medium mt-1.5">
          <span>0 years</span>
          <span>31 years</span>
        </div>
      </div>

      {/* Highest Education */}
      <div className="py-5 border-b border-slate-200">
        <h3 className="text-[15px] font-bold text-[#0B1F4B] mb-2.5">Highest Education</h3>
        <div className="space-y-1">
          {EDUCATION_OPTIONS.map((edu) => (
            <CheckboxRow
              key={edu}
              label={edu}
              checked={selectedEducation.includes(edu)}
              onChange={() => onToggleEducation(edu)}
            />
          ))}
        </div>
      </div>

      {/* Job Type */}
      <div className="py-5 border-b border-slate-200">
        <h3 className="text-[15px] font-bold text-[#0B1F4B] mb-2.5">Job Type</h3>
        <div className="space-y-1">
          {JOB_TYPE_OPTIONS.map((type) => (
            <CheckboxRow
              key={type}
              label={type}
              checked={selectedJobTypes.includes(type)}
              onChange={() => onToggleJobType(type)}
            />
          ))}
        </div>
      </div>

      {/* Work Mode */}
      <div className="py-5 border-b border-slate-200">
        <h3 className="text-[15px] font-bold text-[#0B1F4B] mb-2.5">Work Mode</h3>
        <div className="space-y-1">
          {WORK_MODE_OPTIONS.map((mode) => (
            <CheckboxRow
              key={mode}
              label={mode}
              checked={selectedWorkModes.includes(mode)}
              onChange={() => onToggleWorkMode(mode)}
            />
          ))}
        </div>
      </div>

      {/* Location */}
      <div className="pt-5">
        <h3 className="text-[15px] font-bold text-[#0B1F4B] mb-2.5">Location</h3>
        <div className="space-y-1 max-h-[240px] overflow-y-auto pr-1">
          {locationOptions.length > 0 ? (
            locationOptions.map((loc) => (
              <CheckboxRow
                key={loc.value}
                label={loc.label}
                count={loc.count}
                checked={selectedLocations.some(
                  (selected) => selected.toLowerCase() === loc.value.toLowerCase()
                )}
                onChange={() => onToggleLocation(loc.value)}
              />
            ))
          ) : (
            <p className="text-xs text-slate-400">No locations available</p>
          )}
        </div>
      </div>

      <style jsx>{`
        .wegrow-range-slider {
          -webkit-appearance: none;
          appearance: none;
          height: 6px;
          border-radius: 9999px;
          outline: none;
        }
        .wegrow-range-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 18px;
          height: 18px;
          border-radius: 9999px;
          background: #014E9C;
          border: 2.5px solid #ffffff;
          box-shadow: 0 1px 4px rgba(1, 78, 156, 0.35);
          cursor: pointer;
          transition: transform 0.15s ease;
        }
        .wegrow-range-slider::-webkit-slider-thumb:hover {
          transform: scale(1.12);
        }
        .wegrow-range-slider::-moz-range-thumb {
          width: 18px;
          height: 18px;
          border-radius: 9999px;
          background: #014E9C;
          border: 2.5px solid #ffffff;
          box-shadow: 0 1px 4px rgba(1, 78, 156, 0.35);
          cursor: pointer;
        }
      `}</style>
    </div>
  );
};

export default FilterSidebar;
