"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { jobsService } from "@/services/jobs.service";
import { Job } from "@/types";
import { formatSalary, normalizeCompanyNameKey } from "@/lib/utils";
import { MapPin, Flame, ChevronRight } from "lucide-react";

// Fallback featured high-priority jobs to ensure continuous smooth rendering
const FALLBACK_PRIORITY_JOBS: Partial<Job>[] = [
  {
    id: "external-athena",
    title: "Associate Member of Technical Staff - AMTS",
    company: {
      id: "comp-athena",
      name: "Athenahealth",
      logo: "/wegrow-logo.png",
      industry: "Healthcare Tech",
      location: "Bengaluru, Karnataka",
      size: "1000+ Employees",
    },
    location: "Bengaluru, Karnataka",
    jobType: "Full Time",
    workMode: "On-site",
    isExternal: true,
    salaryMin: 400000,
    salaryMax: 700000,
    salaryCurrency: "INR",
  },
  {
    id: "external-aws",
    title: "Graduate Cloud Support Engineer (2026 Batch)",
    company: {
      id: "comp-aws",
      name: "Amazon Web Services",
      logo: "/wegrow-logo.png",
      industry: "Cloud Computing",
      location: "Hyderabad / Bengaluru",
      size: "10000+ Employees",
    },
    location: "Hyderabad, Telangana",
    jobType: "Full Time",
    workMode: "Hybrid",
    isExternal: true,
    salaryMin: 650000,
    salaryMax: 1200000,
    salaryCurrency: "INR",
  },
  {
    id: "priority-zoho",
    title: "Software Development Engineer (Fresher / 1-2 Yrs)",
    company: {
      id: "comp-zoho",
      name: "Zoho Corporation",
      logo: "https://upload.wikimedia.org/wikipedia/commons/6/6d/Zoho_Corporation_logo.svg",
      industry: "SaaS & Cloud",
      location: "Chennai / Tenkasi",
      size: "10000+ Employees",
    },
    location: "Chennai, Tamil Nadu",
    jobType: "Full Time",
    workMode: "On-site",
    isExternal: false,
    salaryMin: 500000,
    salaryMax: 850000,
    salaryCurrency: "INR",
  },
];

export default function HighPriorityJobMarquee() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [scrollDistance, setScrollDistance] = useState(0);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadJobs() {
      try {
        const fetched = await jobsService.getJobs({ limit: 50, sortBy: "latest" });
        if (isMounted && Array.isArray(fetched) && fetched.length > 0) {
          // Sort non-external real-logo company jobs first, then external jobs, newest first
          const sorted = [...fetched].sort((a, b) => {
            const aExt = Boolean(a.isExternal);
            const bExt = Boolean(b.isExternal);
            if (!aExt && bExt) return -1;
            if (aExt && !bExt) return 1;
            return new Date(b.postedDate || 0).getTime() - new Date(a.postedDate || 0).getTime();
          });

          // Deduplicate strictly so each company and each logo appears only ONCE
          const uniqueJobs: Job[] = [];
          const seenCompanies = new Set<string>();
          const seenLogos = new Set<string>();

          for (const job of sorted) {
            const compKey = normalizeCompanyNameKey(job.company?.name);
            const rawLogo = job.isExternal
              ? "/wegrow-logo.png"
              : (job.company?.logo || "/wegrow-logo.png").split("?")[0].trim().toLowerCase();

            if (!compKey || seenCompanies.has(compKey) || seenLogos.has(rawLogo)) {
              continue;
            }
            seenCompanies.add(compKey);
            seenLogos.add(rawLogo);
            uniqueJobs.push(job);
          }

          setJobs(uniqueJobs.length > 0 ? uniqueJobs : (FALLBACK_PRIORITY_JOBS as Job[]));
        } else if (isMounted) {
          setJobs(FALLBACK_PRIORITY_JOBS as Job[]);
        }
      } catch {
        if (isMounted) {
          setJobs(FALLBACK_PRIORITY_JOBS as Job[]);
        }
      }
    }

    loadJobs();
    return () => {
      isMounted = false;
    };
  }, []);

  const displayJobs = jobs.length > 0 ? jobs : (FALLBACK_PRIORITY_JOBS as Job[]);

  useEffect(() => {
    const measure = () => {
      const vp = viewportRef.current;
      const tr = trackRef.current;
      if (!vp || !tr) return;
      const dist = Math.max(0, tr.scrollWidth - vp.clientWidth);
      setScrollDistance(dist);
    };

    measure();
    const rafId = window.requestAnimationFrame(measure);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro) {
      if (viewportRef.current) ro.observe(viewportRef.current);
      if (trackRef.current) ro.observe(trackRef.current);
    }
    window.addEventListener("resize", measure);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [jobs]);

  const marqueeItems = displayJobs;

  return (
    <div className="relative w-full bg-gradient-to-r from-[#0B1F4B] via-[#0E2864] to-[#0B1F4B] text-white border-y border-blue-900/60 shadow-[0_4px_20px_rgba(11,31,75,0.18)] select-none z-30 overflow-hidden py-2 sm:py-2.5">
      <div className="max-w-[1700px] mx-auto flex items-center">
        {/* Left Sticky Label / Badge */}
        <div className="flex items-center gap-2 px-3 sm:px-5 py-1 shrink-0 z-20 bg-gradient-to-r from-[#0B1F4B] via-[#0B1F4B] to-transparent">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-[#FF6B00] to-[#E05E00] text-white font-bold text-[10px] sm:text-[11px] shadow-sm tracking-wide uppercase">
            <Flame className="w-3.5 h-3.5 fill-white animate-pulse" />
            <span className="hidden xs:inline">High Priority</span>
            <span>Alerts</span>
          </div>
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping hidden md:inline-block" />
        </div>

        {/* Marquee Scroller Container */}
        <div ref={viewportRef} className="relative flex-1 overflow-hidden min-w-0">
          {/* Gradient fade edge masks */}
          <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-8 sm:w-16 bg-gradient-to-r from-[#0B1F4B] to-transparent z-10" />
          <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 sm:w-16 bg-gradient-to-l from-[#0B1F4B] to-transparent z-10" />

          {/* Scrolling Track */}
          <div
            ref={trackRef}
            className={`flex flex-nowrap items-center gap-3 sm:gap-4 w-max will-change-transform ${
              scrollDistance > 0 ? "marquee-jobs-track" : ""
            }`}
            style={
              scrollDistance > 0
                ? ({
                    "--jobs-scroll-dist": `-${scrollDistance}px`,
                    "--jobs-marquee-duration": `${Math.max(24, Math.round((scrollDistance / 60) * 2))}s`,
                  } as React.CSSProperties)
                : undefined
            }
          >
            {marqueeItems.map((job, idx) => {
              const uniqueKey = `${job.id}-${idx}`;
              // Always navigate to the dedicated Job Details page first
              const targetUrl = `/jobs/${job.id}`;
              const isExternal = Boolean(job.isExternal);
              const salaryText = (job.salaryMin || job.salaryMax) ? formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency || "₹", job.salaryPeriod) : null;

              return (
                <div
                  key={uniqueKey}
                  className="shrink-0 transition-transform duration-200 hover:scale-[1.02] cursor-pointer"
                >
                  <Link
                    href={targetUrl}
                    className="group inline-flex items-center gap-2.5 sm:gap-3 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-white/10 hover:bg-white border border-white/15 hover:border-orange-400/60 shadow-xs hover:shadow-lg backdrop-blur-md transition-all duration-200"
                  >
                    {/* Logo */}
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white p-1 flex items-center justify-center shrink-0 border border-slate-200 overflow-hidden shadow-2xs">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={isExternal ? "/wegrow-logo.png" : (job.company?.logo || "/wegrow-logo.png")}
                        alt={job.company?.name || "WeGrow"}
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = "/wegrow-logo.png";
                        }}
                      />
                    </div>

                    {/* Company & Title */}
                    <div className="flex flex-col min-w-0 pr-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] sm:text-[11px] font-semibold text-slate-300 group-hover:text-slate-600 transition-colors truncate max-w-[130px]">
                          {job.company?.name || "WeGrow Partner"}
                        </span>
                        {isExternal ? (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-md bg-[#FF6B00]/90 group-hover:bg-[#FF6B00] text-white text-[9px] font-extrabold uppercase tracking-tight">
                            External
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-1.5 py-0.2 rounded-md bg-emerald-500/90 group-hover:bg-emerald-600 text-white text-[9px] font-extrabold uppercase tracking-tight">
                            Active
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <h4 className="text-[12px] sm:text-[13px] font-bold text-white group-hover:text-[#0B1F4B] transition-colors truncate max-w-[200px] sm:max-w-[280px]">
                          {job.title}
                        </h4>
                      </div>
                    </div>

                    {/* Meta info tags */}
                    <div className="hidden md:flex items-center gap-1.5 text-[10px] font-medium border-l border-white/20 group-hover:border-slate-200 pl-2.5 transition-colors">
                      {job.location && (
                        <span className="flex items-center gap-1 text-slate-300 group-hover:text-slate-600">
                          <MapPin className="w-3 h-3 text-[#FF6B00] shrink-0" />
                          <span className="truncate max-w-[100px]">{job.location.split(",")[0]}</span>
                        </span>
                      )}
                      {salaryText && (
                        <span className="px-1.5 py-0.5 rounded-md bg-white/10 group-hover:bg-orange-50 text-orange-300 group-hover:text-[#FF6B00] font-bold text-[10px]">
                          {salaryText}
                        </span>
                      )}
                    </div>

                    {/* Arrow / Action Icon */}
                    <div className="w-5 h-5 rounded-full bg-white/15 group-hover:bg-[#FF6B00] flex items-center justify-center shrink-0 text-white transition-all duration-200 group-hover:translate-x-0.5">
                      <ChevronRight className="w-3 h-3 stroke-[2.5]" />
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes marqueeJobsLoop {
          0% {
            transform: translateX(0);
          }
          50% {
            transform: translateX(var(--jobs-scroll-dist, 0px));
          }
          100% {
            transform: translateX(0);
          }
        }

        .marquee-jobs-track {
          display: flex;
          width: max-content;
          animation: marqueeJobsLoop var(--jobs-marquee-duration, 45s) linear infinite;
        }

        .marquee-jobs-track:hover {
          animation-play-state: paused !important;
        }
      `}</style>
    </div>
  );
}
