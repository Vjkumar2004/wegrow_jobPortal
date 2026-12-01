"use client";

import React from "react";
import { Search, Briefcase, Building2, MapPin, ChevronDown, X } from "lucide-react";

interface SearchBarProps {
  search: string;
  onSearchChange: (val: string) => void;
  onClearSearch: () => void;
  jobType: string;
  onJobTypeChange: (val: string) => void;
  location: string;
  onLocationChange: (val: string) => void;
  locationOptions: [string, string][];
  workMode: string;
  onWorkModeChange: (val: string) => void;
  onSubmit: () => void;
  isPending?: boolean;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  search,
  onSearchChange,
  onClearSearch,
  jobType,
  onJobTypeChange,
  location,
  onLocationChange,
  locationOptions,
  workMode,
  onWorkModeChange,
  onSubmit,
  isPending = false,
}) => {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      onSubmit();
    }
  };

  return (
    <div className="w-full bg-white border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center md:h-[90px] py-3 md:py-0 gap-1 md:gap-0">
          {/* 1. Search Keyword */}
          <div className="flex items-center gap-3 flex-[1.35] min-w-0 py-2.5 md:py-0 md:pr-4 border-b border-slate-100 md:border-b-0">
            <Search className="w-[18px] h-[18px] text-slate-400 shrink-0" />
            <input
              type="text"
              placeholder="Search keyword / role..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={handleKeyDown}
              aria-label="Search keyword"
              className="w-full bg-transparent border-0 outline-none text-[14px] font-medium text-[#0B1F4B] placeholder:text-slate-400"
            />
            {search ? (
              <button
                type="button"
                onClick={onClearSearch}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 pointer-events-none hidden md:block opacity-0" />
            )}
          </div>

          <div className="hidden md:block w-px h-9 bg-slate-200 shrink-0" />

          {/* 2. Job Type */}
          <div className="relative flex items-center gap-3 flex-1 min-w-0 py-2.5 md:py-0 md:px-4 border-b border-slate-100 md:border-b-0">
            <Briefcase className="w-[18px] h-[18px] text-slate-400 shrink-0" />
            <select
              value={jobType}
              onChange={(e) => onJobTypeChange(e.target.value)}
              aria-label="Select Job Type"
              className="w-full appearance-none bg-transparent border-0 outline-none text-[14px] font-medium text-slate-700 pr-6 cursor-pointer truncate"
            >
              <option value="All">Select Job Type</option>
              <option value="Full Time">Full Time</option>
              <option value="Part Time">Part Time</option>
              <option value="Internship">Internship</option>
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 pointer-events-none absolute right-2 md:right-4" />
          </div>

          <div className="hidden md:block w-px h-9 bg-slate-200 shrink-0" />

          {/* 3. District / Location */}
          <div className="relative flex items-center gap-3 flex-1 min-w-0 py-2.5 md:py-0 md:px-4 border-b border-slate-100 md:border-b-0">
            <Building2 className="w-[18px] h-[18px] text-slate-400 shrink-0" />
            <select
              value={location}
              onChange={(e) => onLocationChange(e.target.value)}
              aria-label="Select District or Location"
              className="w-full appearance-none bg-transparent border-0 outline-none text-[14px] font-medium text-slate-700 pr-6 cursor-pointer truncate"
            >
              {locationOptions.map(([val, label]) => (
                <option key={val} value={val}>
                  {val === "All" ? "Select District / Location" : label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 pointer-events-none absolute right-2 md:right-4" />
          </div>

          <div className="hidden md:block w-px h-9 bg-slate-200 shrink-0" />

          {/* 4. Work Mode */}
          <div className="relative flex items-center gap-3 flex-1 min-w-0 py-2.5 md:py-0 md:px-4 mb-2 md:mb-0">
            <MapPin className="w-[18px] h-[18px] text-slate-400 shrink-0" />
            <select
              value={workMode}
              onChange={(e) => onWorkModeChange(e.target.value)}
              aria-label="Select Work Mode"
              className="w-full appearance-none bg-transparent border-0 outline-none text-[14px] font-medium text-slate-700 pr-6 cursor-pointer truncate"
            >
              <option value="All">Work Mode</option>
              <option value="On-site">On-site</option>
              <option value="Remote">Remote</option>
              <option value="Hybrid">Hybrid</option>
            </select>
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 pointer-events-none absolute right-2 md:right-4" />
          </div>

          {/* 5. Search Jobs Button */}
          <button
            type="button"
            onClick={onSubmit}
            disabled={isPending}
            className="w-full md:w-[220px] h-[52px] md:h-[56px] rounded-[6px] bg-[#014E9C] hover:bg-[#013C78] active:bg-[#012F5E] text-white font-semibold text-[15px] transition-colors shrink-0 flex items-center justify-center cursor-pointer disabled:opacity-70 md:ml-2"
          >
            {isPending ? "Searching..." : "Search Jobs"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SearchBar;
