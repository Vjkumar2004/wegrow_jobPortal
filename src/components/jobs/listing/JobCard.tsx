"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Job } from "@/types";
import { formatSalary, formatDate, getCompanyLogoUrl, getCompanyLogoProxyUrl } from "@/lib/utils";
import { HiringTypePill } from "@/components/jobs/HiringTypeBadge";
import {
  MapPin,
  Calendar,
  IndianRupee,
  Briefcase,
  Bookmark,
  Building2,
  BadgeCheck,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";

interface JobCardProps {
  job: Job;
  isSaved: boolean;
  onToggleSave: (jobId: string) => void;
  basePath?: string;
}

function formatDeadlineDDMMYYYY(dateStr?: string): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return formatDate(dateStr);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export const JobCard: React.FC<JobCardProps> = ({
  job,
  isSaved,
  onToggleSave,
  basePath = "/jobs",
}) => {
  const router = useRouter();
  const detailHref = `${basePath === "/student/jobs" ? "/student/jobs" : "/jobs"}/${job.id}`;

  const handleCardClick = () => {
    router.push(detailHref);
  };

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      router.push(detailHref);
    }
  };

  const salaryText = formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency, job.salaryPeriod);
  const dateDisplay = job.deadline
    ? `Ending Date: ${formatDeadlineDDMMYYYY(job.deadline)}`
    : `Posted: ${formatDate(job.postedDate)}`;
  const typeLabel = `Type: ${job.jobType.toUpperCase().replace(/\s+/g, "-")}`;
  const visibleSkills = (job.skills || []).slice(0, 3);
  const remainingSkills = (job.skills || []).length - visibleSkills.length;

  return (
    <div
      role="link"
      tabIndex={0}
      onClick={handleCardClick}
      onKeyDown={handleCardKeyDown}
      className="group bg-white rounded-[8px] p-5 sm:p-[24px] border border-slate-200/80 border-l-4 border-l-transparent transition-all duration-200 hover:shadow-[0_4px_16px_rgba(11,31,75,0.08)] hover:border-l-[#014E9C] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#014E9C]/30"
    >
      {/* Top Row: 60px Circular Logo + Title/Company + Bookmark */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4 min-w-0 flex-1">
          {/* 60px Circle Logo */}
          <div className="w-[60px] h-[60px] rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden p-1.5">
            {job.isExternal ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src="/wegrow-logo.png"
                alt="WeGrow Jobz"
                className="w-full h-full object-contain rounded-full"
              />
            ) : job.company.logo || job.company.id ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={getCompanyLogoUrl(job.company, job.company.id)}
                alt={job.company.name}
                className="w-full h-full object-contain rounded-full"
                onError={(e) => {
                  const target = e.currentTarget as HTMLImageElement;
                  const proxyUrl = job.company.id ? getCompanyLogoProxyUrl(job.company.id) : "";
                  if (proxyUrl && target.src !== proxyUrl) {
                    target.src = proxyUrl;
                    return;
                  }
                  target.style.display = "none";
                  if (target.parentElement && !target.parentElement.querySelector("svg")) {
                    target.parentElement.innerHTML =
                      '<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>';
                  }
                }}
              />
            ) : (
              <Building2 className="w-6 h-6 text-slate-400" />
            )}
          </div>

          {/* Title & Company Name */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-[20px] sm:text-[26px] font-bold text-[#0B1F4B] group-hover:text-[#014E9C] transition-colors leading-tight">
                {job.title}
              </h3>
              {job.hasApplied && (
                <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border border-emerald-200 shrink-0">
                  <CheckCircle2 className="w-3 h-3" />
                  Applied
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 mt-1">
              <span className="text-[16px] sm:text-[20px] text-slate-500 font-normal truncate">
                {job.company.name}
              </span>
              <span title="Verified Employer" className="inline-flex shrink-0">
                <BadgeCheck className="w-5 h-5 text-emerald-500" />
              </span>
            </div>
            {job.subCompanyName && (
              <p className="text-[12px] sm:text-[13px] font-medium text-slate-500 mt-0.5 truncate">
                Hiring for: <span className="font-semibold text-slate-700">{job.subCompanyName}</span>
              </p>
            )}
          </div>
        </div>

        {/* Bookmark Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(job.id);
          }}
          className={`p-2.5 rounded-lg border transition-colors shrink-0 cursor-pointer ${
            isSaved
              ? "bg-amber-50 text-[#F58220] border-[#F58220]/40"
              : "border-slate-200 text-slate-400 hover:text-[#014E9C] hover:bg-slate-50"
          }`}
          title={isSaved ? "Saved" : "Save Job"}
          aria-label={isSaved ? "Unsave job" : "Save job"}
        >
          <Bookmark className={`w-4 h-4 ${isSaved ? "fill-current" : ""}`} />
        </button>
      </div>

      {/* 2x2 Info Grid (1 column on < 768px) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 mt-5">
        {/* Location */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-[44px] h-[44px] rounded-full bg-[#F1F3F6] flex items-center justify-center shrink-0 text-slate-500">
            <MapPin className="w-5 h-5" />
          </div>
          <span className="text-[14px] text-slate-600 font-medium truncate" title={job.location}>
            {job.location}
          </span>
        </div>

        {/* Posted / Ending Date */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-[44px] h-[44px] rounded-full bg-[#F1F3F6] flex items-center justify-center shrink-0 text-slate-500">
            <Calendar className="w-5 h-5" />
          </div>
          <span className="text-[14px] text-slate-600 font-medium truncate">{dateDisplay}</span>
        </div>

        {/* Salary */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-[44px] h-[44px] rounded-full bg-[#F1F3F6] flex items-center justify-center shrink-0 text-slate-500">
            <IndianRupee className="w-5 h-5" />
          </div>
          <span className="text-[14px] text-slate-600 font-medium truncate">{salaryText}</span>
        </div>

        {/* Job Type */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-[44px] h-[44px] rounded-full bg-[#F1F3F6] flex items-center justify-center shrink-0 text-slate-500">
            <Briefcase className="w-5 h-5" />
          </div>
          <span className="text-[14px] text-slate-600 font-medium truncate">{typeLabel}</span>
        </div>
      </div>

      {/* Bottom Pills + Chevron */}
      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {job.experience && (
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[12px] font-medium">
              {job.experience}
            </span>
          )}
          {job.workMode && (
            <span className="px-2.5 py-1 rounded-full bg-[#EEF4FD] text-[#014E9C] text-[12px] font-semibold">
              {job.workMode}
            </span>
          )}
          {job.hiringType && <HiringTypePill hiringType={job.hiringType} variant="soft" />}
          {visibleSkills.map((skill) => (
            <span
              key={skill}
              className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[12px] font-medium"
            >
              {skill}
            </span>
          ))}
          {remainingSkills > 0 && (
            <span className="text-[12px] text-slate-500 font-medium">
              +{remainingSkills} more
            </span>
          )}
        </div>

        <ChevronRight
          aria-hidden="true"
          className="w-6 h-6 text-slate-400 group-hover:text-[#014E9C] group-hover:translate-x-0.5 transition-all shrink-0"
        />
      </div>
    </div>
  );
};

export default JobCard;
