"use client";

import React, { useState, useEffect, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Job } from "@/types";
import { Search, SlidersHorizontal, RotateCcw, X, ChevronDown, Briefcase, GraduationCap, Clock } from "lucide-react";
import { authService } from "@/services/auth.service";
import { studentService } from "@/services/student.service";
import { jobsService } from "@/services/jobs.service";
import { SearchBar } from "@/components/jobs/listing/SearchBar";
import {
  FilterSidebar,
  LocationFilterOption,
} from "@/components/jobs/listing/FilterSidebar";
import { JobCard } from "@/components/jobs/listing/JobCard";

interface FilterParams {
  search?: string;
  location?: string;
  jobType?: string;
  experience?: string;
  workMode?: string;
  company?: string;
  sortBy?: "newest" | "salaryHigh" | "salaryLow";
}

function extractCities(loc?: string): string[] {
  if (!loc) return [];
  const cleaned = loc.replace(/\([^)]*\)/g, "").trim();
  const segments = cleaned
    .split(/[/|;,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const cities: string[] = [];
  const ignoredTokens = new Set([
    "tamil nadu",
    "tamilnadu",
    "karnataka",
    "kerala",
    "telangana",
    "andhra pradesh",
    "maharashtra",
    "india",
    "work from home",
    "wfh",
  ]);
  for (const seg of segments) {
    const cleanSeg = seg.replace(/&.*$/, "").trim();
    if (!cleanSeg || cleanSeg.length <= 1) continue;
    const lower = cleanSeg.toLowerCase();
    if (ignoredTokens.has(lower)) continue;
    const norm = lower === "bangalore" ? "Bengaluru" : cleanSeg;
    const titleCase = norm
      .split(" ")
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");
    cities.push(titleCase);
  }
  return cities;
}

function matchesEducation(job: Job, selectedEdus: string[]): boolean {
  if (selectedEdus.length === 0) return true;

  const text = [
    job.eligibility || "",
    job.title || "",
    job.description || "",
    ...(job.requirements || []),
    ...(job.qualifications || []),
    ...(job.skills || []),
  ]
    .join(" ")
    .toLowerCase();

  return selectedEdus.some((edu) => {
    switch (edu) {
      case "School":
        return (
          /\b(school|10th|12th|sslc|hsc|matric|plus two|\+2)\b/i.test(text) ||
          /\b(house keeper|housekeeper|pickup|drop|helper|water wash|driver|peon|delivery|tele calling|telecalling|sales executive)\b/i.test(
            text
          )
        );
      case "ITI":
        return (
          /\b(iti|i\.t\.i)\b/i.test(text) ||
          /\b(technician|electrician|fitter|mechanic|welder|turner|wireman|helper)\b/i.test(
            text
          )
        );
      case "Diploma":
        return (
          /\b(diploma|polytechnic|dme|deee|dece)\b/i.test(text) ||
          /\b(technician|support engineer)\b/i.test(text)
        );
      case "UG":
        return (
          /\b(ug|under\s*graduate|graduate|any degree|degree|b\.?e|b\.?tech|btech|b\.?sc|bsc|b\.?com|bcom|bba|bca|b\.?a)\b/i.test(
            text
          ) ||
          /\b(software|developer|engineer|tester|analyst|executive|manager|coordinator|tutor|marketing|account|tele calling|staff|editor)\b/i.test(
            text
          )
        );
      case "PG":
        return (
          /\b(pg|post\s*graduate|postgraduate|master|m\.?e|m\.?tech|mtech|m\.?sc|msc|m\.?com|mcom|mba|mca)\b/i.test(
            text
          ) ||
          /\b(manager|branch manager|business analyst|coordinator|tutor|lead)\b/i.test(
            text
          )
        );
      default:
        return true;
    }
  });
}

function matchesExperience(job: Job, years: number): boolean {
  const minExp = job.minExperience ?? 0;
  const maxExp = job.maxExperience;
  if (years === 0) {
    return minExp === 0;
  }
  return minExp <= years && (maxExp === undefined || maxExp === null || maxExp >= years);
}

export default function JobsClient({
  initialJobs,
  initialParams,
  basePath = "/jobs",
}: {
  initialJobs: Job[];
  initialParams: FilterParams;
  basePath?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Search bar & query states
  const [search, setSearch] = useState(initialParams.search || "");
  const [companyFilter, setCompanyFilter] = useState(initialParams.company || "");
  const [sortBy, setSortBy] = useState<"newest" | "salaryHigh" | "salaryLow">(
    initialParams.sortBy || "newest"
  );

  // Sidebar & synced filter states
  const [experienceYears, setExperienceYears] = useState<number>(() => {
    const parsed = initialParams.experience ? Number(initialParams.experience) : NaN;
    return !isNaN(parsed) ? Math.min(31, Math.max(0, parsed)) : 0;
  });
  const [experienceActive, setExperienceActive] = useState<boolean>(() => {
    const parsed = initialParams.experience ? Number(initialParams.experience) : NaN;
    return !isNaN(parsed);
  });

  const [selectedEducation, setSelectedEducation] = useState<string[]>([]);
  const [selectedJobTypes, setSelectedJobTypes] = useState<string[]>(() =>
    initialParams.jobType && initialParams.jobType !== "All"
      ? [initialParams.jobType]
      : []
  );
  const [selectedWorkModes, setSelectedWorkModes] = useState<string[]>(() =>
    initialParams.workMode && initialParams.workMode !== "All"
      ? [initialParams.workMode]
      : []
  );
  const [selectedLocations, setSelectedLocations] = useState<string[]>(() =>
    initialParams.location && initialParams.location !== "All"
      ? [initialParams.location]
      : []
  );

  // Mobile/Tablet filter drawer state (< 1024px)
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Saved jobs & fetched lists
  const [savedJobs, setSavedJobs] = useState<Record<string, boolean>>({});
  const [jobsList, setJobsList] = useState<Job[]>(initialJobs);
  const [allPlatformJobs, setAllPlatformJobs] = useState<Job[]>(initialJobs);

  // Pagination / Load More
  const JOBS_PER_PAGE = 12;
  const [visibleCount, setVisibleCount] = useState(JOBS_PER_PAGE);

  useEffect(() => {
    setJobsList(initialJobs);
  }, [initialJobs]);

  useEffect(() => {
    const hasInitialFilter =
      Boolean(initialParams.search) ||
      Boolean(initialParams.company) ||
      (Boolean(initialParams.location) && initialParams.location !== "All") ||
      (Boolean(initialParams.jobType) && initialParams.jobType !== "All") ||
      (Boolean(initialParams.workMode) && initialParams.workMode !== "All");

    if (!hasInitialFilter) {
      setAllPlatformJobs(initialJobs);
    }

    jobsService
      .getJobs({ limit: 100 })
      .then((all) => {
        if (all && all.length > 0) {
          setAllPlatformJobs(all);
        }
      })
      .catch(() => {});
  }, [initialJobs, initialParams]);

  // Re-fetch with student auth if signed in (populates hasApplied badges)
  useEffect(() => {
    let isMounted = true;
    const currentUser = authService.getCurrentUser();
    if (currentUser?.role === "STUDENT") {
      jobsService
        .getJobs({ limit: 100 })
        .then((freshJobs) => {
          if (isMounted && freshJobs && freshJobs.length > 0) {
            setAllPlatformJobs(freshJobs);
            if (!initialParams.search && !initialParams.location) {
              setJobsList(freshJobs);
            }
          }
        })
        .catch(() => {});
    }
    return () => {
      isMounted = false;
    };
  }, [initialParams]);

  // Load saved jobs for student
  useEffect(() => {
    const user = authService.getCurrentUser();
    if (user?.role === "STUDENT") {
      studentService
        .getSavedJobs()
        .then((savedList) => {
          if (Array.isArray(savedList)) {
            const map: Record<string, boolean> = {};
            savedList.forEach((j) => {
              map[j.id] = true;
            });
            setSavedJobs(map);
          }
        })
        .catch(() => {});
    }
  }, []);

  const toggleSave = async (jobId: string) => {
    const isCurrentlySaved = !!savedJobs[jobId];
    setSavedJobs((prev) => ({ ...prev, [jobId]: !isCurrentlySaved }));
    const user = authService.getCurrentUser();
    if (user?.role === "STUDENT") {
      try {
        if (isCurrentlySaved) {
          await studentService.removeSavedJob(jobId);
        } else {
          await studentService.saveJob(jobId);
        }
      } catch {
        setSavedJobs((prev) => ({ ...prev, [jobId]: isCurrentlySaved }));
      }
    }
  };

  // Dynamic Location Options (used by both SearchBar dropdown and FilterSidebar checkboxes)
  const { searchBarLocationOptions, sidebarLocationOptions } = useMemo(() => {
    const sourceJobs = allPlatformJobs.length > 0 ? allPlatformJobs : jobsList;
    const counts: Record<string, number> = {};
    let remoteCount = 0;

    sourceJobs.forEach((j) => {
      const isRemote =
        (j.workMode || "").toLowerCase().includes("remote") ||
        (j.location || "").toLowerCase().includes("remote");
      if (isRemote) remoteCount++;

      const cities = new Set(extractCities(j.location));
      cities.forEach((c) => {
        if (c.toLowerCase() !== "remote") {
          counts[c] = (counts[c] || 0) + 1;
        }
      });
    });

    const sortedCities = Object.entries(counts).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
    );

    const barOpts: [string, string][] = [["All", "Select District / Location"]];
    const sideOpts: LocationFilterOption[] = [];

    if (remoteCount > 0) {
      barOpts.push(["Remote", `Remote (${remoteCount})`]);
      sideOpts.push({ value: "Remote", label: "Remote", count: remoteCount });
    }

    sortedCities.forEach(([city, count]) => {
      barOpts.push([city, `${city} (${count})`]);
      sideOpts.push({ value: city, label: city, count });
    });

    selectedLocations.forEach((loc) => {
      if (
        loc &&
        loc !== "All" &&
        !barOpts.some(([v]) => v.toLowerCase() === loc.toLowerCase())
      ) {
        barOpts.push([loc, loc]);
        sideOpts.push({ value: loc, label: loc });
      }
    });

    return {
      searchBarLocationOptions: barOpts,
      sidebarLocationOptions: sideOpts,
    };
  }, [allPlatformJobs, jobsList, selectedLocations]);

  // Apply all SearchBar + Sidebar filters in real time
  const filteredJobs = useMemo(() => {
    const pool = allPlatformJobs.length > 0 ? allPlatformJobs : jobsList;

    const filtered = pool.filter((job) => {
      // Company filter (from Top Companies link)
      if (companyFilter) {
        const compLower = companyFilter.toLowerCase();
        if (
          job.company.id !== companyFilter &&
          !job.company.name.toLowerCase().includes(compLower)
        ) {
          return false;
        }
      }

      // Keyword search
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const haystack = [
          job.title,
          job.subCompanyName || "",
          job.company.name,
          job.location,
          job.description,
          ...(job.skills || []),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) {
          return false;
        }
      }

      // Job Type filter
      if (selectedJobTypes.length > 0) {
        const matched = selectedJobTypes.some(
          (jt) => jt.toLowerCase() === job.jobType.toLowerCase()
        );
        if (!matched) return false;
      }

      // Work Mode filter
      if (selectedWorkModes.length > 0) {
        const matched = selectedWorkModes.some(
          (wm) => wm.toLowerCase() === job.workMode.toLowerCase()
        );
        if (!matched) return false;
      }

      // Location filter
      if (selectedLocations.length > 0) {
        const jobLocLower = (job.location || "").toLowerCase();
        const matched = selectedLocations.some((loc) => {
          const locLower = loc.toLowerCase();
          if (locLower === "remote") {
            return (
              job.workMode.toLowerCase() === "remote" ||
              jobLocLower.includes("remote")
            );
          }
          if (locLower === "bengaluru") {
            return jobLocLower.includes("bengaluru") || jobLocLower.includes("bangalore");
          }
          return jobLocLower.includes(locLower);
        });
        if (!matched) return false;
      }

      // Experience slider filter
      if (experienceActive) {
        if (!matchesExperience(job, experienceYears)) {
          return false;
        }
      }

      // Highest Education filter
      if (selectedEducation.length > 0) {
        if (!matchesEducation(job, selectedEducation)) {
          return false;
        }
      }

      return true;
    });

    // Apply Sort
    const sorted = [...filtered];
    if (sortBy === "salaryHigh") {
      sorted.sort((a, b) => {
        const salA = a.salaryMax ?? a.salaryMin ?? -1;
        const salB = b.salaryMax ?? b.salaryMin ?? -1;
        return salB - salA;
      });
    } else if (sortBy === "salaryLow") {
      sorted.sort((a, b) => {
        const salA = a.salaryMin ?? a.salaryMax ?? Number.MAX_SAFE_INTEGER;
        const salB = b.salaryMin ?? b.salaryMax ?? Number.MAX_SAFE_INTEGER;
        return salA - salB;
      });
    } else {
      sorted.sort((a, b) => {
        const dateA = Date.parse(a.postedDate || "") || 0;
        const dateB = Date.parse(b.postedDate || "") || 0;
        return dateB - dateA;
      });
    }

    return sorted;
  }, [
    allPlatformJobs,
    jobsList,
    companyFilter,
    search,
    selectedJobTypes,
    selectedWorkModes,
    selectedLocations,
    experienceActive,
    experienceYears,
    selectedEducation,
    sortBy,
  ]);

  // Reset pagination whenever filters change
  useEffect(() => {
    setVisibleCount(JOBS_PER_PAGE);
  }, [
    search,
    companyFilter,
    selectedJobTypes,
    selectedWorkModes,
    selectedLocations,
    experienceActive,
    experienceYears,
    selectedEducation,
    sortBy,
  ]);

  // Toggle helpers
  const toggleItem = (
    item: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter((prev) =>
      prev.some((x) => x.toLowerCase() === item.toLowerCase())
        ? prev.filter((x) => x.toLowerCase() !== item.toLowerCase())
        : [...prev, item]
    );
  };

  // SearchBar single-select dropdown sync handlers
  const searchBarJobTypeValue =
    selectedJobTypes.length === 1 ? selectedJobTypes[0] : "All";
  const searchBarLocationValue =
    selectedLocations.length === 1 ? selectedLocations[0] : "All";
  const searchBarWorkModeValue =
    selectedWorkModes.length === 1 ? selectedWorkModes[0] : "All";

  const handleSearchBarJobType = (val: string) => {
    setSelectedJobTypes(val === "All" ? [] : [val]);
  };

  const handleSearchBarLocation = (val: string) => {
    setSelectedLocations(val === "All" ? [] : [val]);
  };

  const handleSearchBarWorkMode = (val: string) => {
    setSelectedWorkModes(val === "All" ? [] : [val]);
  };

  const applyFilters = () => {
    startTransition(() => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (selectedLocations.length === 1) params.set("location", selectedLocations[0]);
      if (selectedJobTypes.length === 1) params.set("jobType", selectedJobTypes[0]);
      if (selectedWorkModes.length === 1) params.set("workMode", selectedWorkModes[0]);
      if (experienceActive) params.set("experience", String(experienceYears));
      if (sortBy && sortBy !== "newest") params.set("sortBy", sortBy);

      const qs = params.toString();
      router.push(qs ? `/jobs?${qs}` : "/jobs");
    });
  };

  const resetFilters = () => {
    setSearch("");
    setCompanyFilter("");
    setExperienceYears(0);
    setExperienceActive(false);
    setSelectedEducation([]);
    setSelectedJobTypes([]);
    setSelectedWorkModes([]);
    setSelectedLocations([]);
    setSortBy("newest");
    setMobileFilterOpen(false);
    startTransition(() => {
      router.push("/jobs");
    });
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    Boolean(companyFilter) ||
    experienceActive ||
    selectedEducation.length > 0 ||
    selectedJobTypes.length > 0 ||
    selectedWorkModes.length > 0 ||
    selectedLocations.length > 0;

  const activeFilterCount =
    (experienceActive ? 1 : 0) +
    selectedEducation.length +
    selectedJobTypes.length +
    selectedWorkModes.length +
    selectedLocations.length;

  const sidebarNode = (
    <FilterSidebar
      experienceYears={experienceYears}
      experienceActive={experienceActive}
      onExperienceChange={(yrs) => {
        setExperienceYears(yrs);
        setExperienceActive(true);
      }}
      selectedEducation={selectedEducation}
      onToggleEducation={(edu) => toggleItem(edu, setSelectedEducation)}
      selectedJobTypes={selectedJobTypes}
      onToggleJobType={(jt) => toggleItem(jt, setSelectedJobTypes)}
      selectedWorkModes={selectedWorkModes}
      onToggleWorkMode={(wm) => toggleItem(wm, setSelectedWorkModes)}
      selectedLocations={selectedLocations}
      onToggleLocation={(loc) => toggleItem(loc, setSelectedLocations)}
      locationOptions={sidebarLocationOptions}
      onClearAll={resetFilters}
      hasActiveFilters={hasActiveFilters}
    />
  );

  return (
    <div
      className="min-h-screen bg-[#F1F3F6] text-slate-800"
      style={{ fontFamily: "'Poppins', sans-serif" }}
    >
      {/* Plain White Search Strip below Header */}
      <SearchBar
        search={search}
        onSearchChange={setSearch}
        onClearSearch={() => setSearch("")}
        jobType={searchBarJobTypeValue}
        onJobTypeChange={handleSearchBarJobType}
        location={searchBarLocationValue}
        onLocationChange={handleSearchBarLocation}
        locationOptions={searchBarLocationOptions}
        workMode={searchBarWorkModeValue}
        onWorkModeChange={handleSearchBarWorkMode}
        onSubmit={applyFilters}
        isPending={isPending}
      />

      {/* Page Body: 2-Column Layout (max-w 1280px, 24px gap) */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        <div className="flex flex-col lg:flex-row lg:items-start gap-[24px]">
          {/* LEFT: Sticky Desktop Filter Sidebar (hidden below 1024px) */}
          <aside className="hidden lg:block w-[350px] shrink-0 sticky top-[92px]">
            {sidebarNode}
          </aside>

          {/* RIGHT: Job Listings Column */}
          <div className="flex-1 min-w-0">
            {/* Quick Category Filter Strip: All | Full-Time Jobs | Internships */}
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <button
                type="button"
                onClick={() => setSelectedJobTypes([])}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-bold border transition cursor-pointer ${
                  selectedJobTypes.length === 0
                    ? "bg-[#014E9C] text-white border-[#014E9C] shadow-xs"
                    : "bg-white text-[#0B1F4B] border-slate-200 hover:border-[#014E9C]/50"
                }`}
              >
                <span>All Openings</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedJobTypes(["Full Time"])}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-bold border transition cursor-pointer ${
                  selectedJobTypes.length === 1 && selectedJobTypes[0] === "Full Time"
                    ? "bg-[#014E9C] text-white border-[#014E9C] shadow-xs"
                    : "bg-white text-[#0B1F4B] border-slate-200 hover:border-[#014E9C]/50"
                }`}
              >
                <Briefcase className="w-3.5 h-3.5 shrink-0" />
                <span>Full-Time Jobs</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedJobTypes(["Part Time"])}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-bold border transition cursor-pointer ${
                  selectedJobTypes.length === 1 && selectedJobTypes[0] === "Part Time"
                    ? "bg-[#014E9C] text-white border-[#014E9C] shadow-xs"
                    : "bg-white text-[#0B1F4B] border-slate-200 hover:border-[#014E9C]/50"
                }`}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>Part-Time</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedJobTypes(["Internship"])}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-bold border transition cursor-pointer ${
                  selectedJobTypes.length === 1 && selectedJobTypes[0] === "Internship"
                    ? "bg-[#FF6B00] text-white border-[#FF6B00] shadow-xs"
                    : "bg-white text-[#0B1F4B] border-slate-200 hover:border-[#FF6B00]/60"
                }`}
              >
                <GraduationCap className="w-4 h-4 shrink-0" />
                <span>Internships</span>
              </button>
            </div>

            {/* Top Bar above Job List: Responsive Filters button + verified count + Sort */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                {/* Mobile/Tablet Filters Drawer Trigger (< 1024px) */}
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 rounded-[6px] bg-white border border-slate-300 text-[#0B1F4B] text-[13px] font-semibold hover:border-[#014E9C] transition-colors cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4 text-[#014E9C]" />
                  <span>Filters</span>
                  {activeFilterCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#014E9C] text-white text-[11px] font-bold leading-none">
                      {activeFilterCount}
                    </span>
                  )}
                </button>

                <p className="text-[14px] font-medium text-slate-600">
                  <span className="font-bold text-[#0B1F4B]">{filteredJobs.length}</span>{" "}
                  verified {filteredJobs.length === 1 ? "opening" : "openings"}
                </p>
              </div>

              {/* Sort By (moved to top-right of job list column) */}
              <div className="flex items-center gap-2 text-[13px] text-slate-600">
                <span className="text-slate-500">Sort by:</span>
                <div className="relative flex items-center">
                  <select
                    value={sortBy}
                    onChange={(e) => {
                      const newSort = e.target.value as
                        | "newest"
                        | "salaryHigh"
                        | "salaryLow";
                      setSortBy(newSort);
                    }}
                    aria-label="Sort jobs by"
                    className="appearance-none bg-white border border-slate-200 rounded-[6px] pl-3 pr-8 py-1.5 text-[13px] font-semibold text-[#0B1F4B] outline-none focus:border-[#014E9C] cursor-pointer"
                  >
                    <option value="newest">Newest First</option>
                    <option value="salaryHigh">Salary: High to Low</option>
                    <option value="salaryLow">Salary: Low to High</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute right-2.5" />
                </div>
              </div>
            </div>

            {/* Job Cards Stack (Single Column, 20px gap) */}
            {filteredJobs.length > 0 ? (
              <>
                <div className="flex flex-col gap-[20px]">
                  {filteredJobs.slice(0, visibleCount).map((job) => (
                    <JobCard
                      key={job.id}
                      job={job}
                      isSaved={!!savedJobs[job.id]}
                      onToggleSave={toggleSave}
                      basePath={basePath}
                    />
                  ))}
                </div>

                {/* Load More Section */}
                {visibleCount < filteredJobs.length ? (
                  <div className="mt-8 text-center space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + JOBS_PER_PAGE)}
                      className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-[6px] text-[14px] font-semibold text-[#014E9C] bg-white border-[1.5px] border-[#014E9C] hover:bg-[#014E9C] hover:text-white transition-colors cursor-pointer"
                    >
                      <span>
                        Load More Jobs ({filteredJobs.length - visibleCount} remaining)
                      </span>
                    </button>
                    <p className="text-[12px] text-slate-500 font-medium">
                      Showing {Math.min(visibleCount, filteredJobs.length)} of{" "}
                      {filteredJobs.length} vacancies
                    </p>
                  </div>
                ) : (
                  <p className="mt-8 text-center text-[12px] text-slate-500 font-medium">
                    Showing {filteredJobs.length} of {filteredJobs.length} vacancies
                  </p>
                )}
              </>
            ) : (
              <div className="bg-white rounded-[8px] border border-slate-200 p-12 text-center">
                <div className="w-14 h-14 rounded-full bg-[#F1F3F6] text-[#F58220] flex items-center justify-center mx-auto mb-4">
                  <Search className="w-6 h-6" />
                </div>
                <h3 className="text-[18px] font-bold text-[#0B1F4B] mb-2">
                  No matching vacancies found
                </h3>
                <p className="text-sm text-slate-500 mb-6 max-w-md mx-auto">
                  We couldn’t find any openings matching your exact filters. Try clearing
                  some filters or searching with different keywords.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-[6px] text-sm font-semibold text-white bg-[#014E9C] hover:bg-[#013C78] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Clear All Filters</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Slide-in Filter Drawer from Left (< 1024px) */}
      <div
        className={`fixed inset-0 bg-[#0B1F4B]/50 backdrop-blur-xs z-[99] lg:hidden transition-opacity duration-300 ${
          mobileFilterOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setMobileFilterOpen(false)}
      />
      <aside
        aria-label="Filter drawer"
        className={`fixed top-0 left-0 bottom-0 z-[100] w-[350px] max-w-[90vw] bg-[#F1F3F6] shadow-2xl overflow-y-auto p-4 lg:hidden transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          mobileFilterOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between mb-3 px-1">
          <span className="text-sm font-bold text-[#0B1F4B]">Filter Jobs</span>
          <button
            type="button"
            onClick={() => setMobileFilterOpen(false)}
            className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-[#0B1F4B] cursor-pointer"
            aria-label="Close filters"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {sidebarNode}

        <div className="mt-4 sticky bottom-0 bg-[#F1F3F6] pt-2 pb-1">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(false)}
            className="w-full py-3 rounded-[6px] bg-[#014E9C] hover:bg-[#013C78] text-white font-semibold text-sm transition-colors cursor-pointer shadow-md"
          >
            Show {filteredJobs.length} {filteredJobs.length === 1 ? "Job" : "Jobs"}
          </button>
        </div>
      </aside>
    </div>
  );
}
