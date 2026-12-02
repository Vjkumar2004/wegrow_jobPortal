"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Job } from "@/types";
import { MapPin, Briefcase, IndianRupee, Clock, Bookmark, Building2, ExternalLink } from "lucide-react";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";
import { formatSalary, formatDate, getCompanyLogoUrl, getCompanyLogoProxyUrl } from "@/lib/utils";
import { HiringTypePill } from "./HiringTypeBadge";

interface JobCardProps {
  job: Job;
  onSave?: (jobId: string) => void;
  isSaved?: boolean;
  basePath?: string;
}

export const JobCard: React.FC<JobCardProps> = ({ job, onSave, isSaved = false, basePath = "/student/jobs" }) => {
  const [saved, setSaved] = useState(isSaved);

  const handleToggleSave = () => {
    setSaved(!saved);
    if (onSave) {
      onSave(job.id);
    }
  };

  return (
    <div className="group relative bg-white border border-slate-200/90 hover:border-[#0756A8]/40 rounded-xl p-5 transition-all duration-200 hover:shadow-md flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0 p-1">
              {job.isExternal ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src="/wegrow-logo.png"
                  alt="WeGrow Jobz"
                  className="w-full h-full object-contain"
                />
              ) : job.company.logo || job.company.id ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={getCompanyLogoUrl(job.company, job.company.id)}
                  alt={job.company.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    const target = e.currentTarget as HTMLImageElement;
                    const proxyUrl = job.company.id ? getCompanyLogoProxyUrl(job.company.id) : "";
                    if (proxyUrl && target.src !== proxyUrl) {
                      target.src = proxyUrl;
                    } else {
                      target.style.display = "none";
                      const parent = target.parentElement;
                      if (parent && !parent.querySelector("svg")) {
                        parent.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>';
                      }
                    }
                  }}
                />
              ) : (
                <Building2 className="w-6 h-6 text-slate-400" />
              )}
            </div>
            <div>
              <h4 className="font-bold text-slate-900 group-hover:text-[#0756A8] transition-colors line-clamp-1 text-base">
                <Link href={`${basePath}/${job.id}`}>{job.title}</Link>
              </h4>
              <p className="text-xs text-slate-500 font-medium flex items-center gap-1.5 flex-wrap">
                <span>{job.company.name}</span>
                {job.isExternal && (
                  <span className="inline-flex items-center gap-0.5 bg-orange-50 text-[#FF6B00] text-[10px] font-bold px-2 py-0.5 rounded-full border border-orange-200">
                    Official External ↗
                  </span>
                )}
                {job.hasApplied && (
                  <span className="inline-flex items-center gap-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-semibold px-2 py-0.5 rounded-full border border-emerald-200">
                    Applied ✓
                  </span>
                )}
              </p>
              {job.subCompanyName && (
                <p className="text-[11px] text-slate-500 font-medium mt-0.5 truncate">
                  Hiring for: <span className="font-semibold text-slate-700">{job.subCompanyName}</span>
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={handleToggleSave}
            className={`p-2 rounded-lg border transition-colors cursor-pointer ${
              saved
                ? "bg-amber-50 text-[#F79400] border-[#F79400]/30"
                : "border-slate-200 text-slate-400 hover:text-slate-600 hover:bg-slate-50"
            }`}
            title={saved ? "Saved" : "Save Job"}
          >
            <Bookmark className={`w-4 h-4 ${saved ? "fill-current" : ""}`} />
          </button>
        </div>

        {/* Chips */}
        <div className="flex flex-wrap items-center gap-2 mt-4 text-xs text-slate-600 font-medium">
          <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-md">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            {job.location}
          </span>
          <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-md">
            <Briefcase className="w-3.5 h-3.5 text-slate-400" />
            {job.jobType}
          </span>
          {job.experience && (
            <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-md">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {job.experience}
            </span>
          )}
          <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-md">
            <IndianRupee className="w-3.5 h-3.5 text-slate-400" />
            {formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency, job.salaryPeriod)}
          </span>
          <span className="inline-flex items-center gap-1 bg-blue-50 text-[#0756A8] px-2.5 py-1 rounded-md">
            {job.workMode}
          </span>
          {job.hiringType && <HiringTypePill hiringType={job.hiringType} variant="soft" />}
        </div>

        {/* Skills */}
        <div className="flex flex-wrap gap-1.5 mt-3.5">
          {job.skills.slice(0, 4).map((skill) => (
            <Badge key={skill} variant="neutral" size="sm">
              {skill}
            </Badge>
          ))}
          {job.skills.length > 4 && (
            <span className="text-[11px] text-slate-400 self-center">+{job.skills.length - 4} more</span>
          )}
        </div>
      </div>

      <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
        <div className="flex flex-col text-[11px]">
          {job.deadline ? (
            <span className="inline-flex items-center gap-1 font-semibold text-[#FF6B00]">
              <Clock className="w-3.5 h-3.5 text-[#FF6B00]" />
              Apply by {formatDate(job.deadline)}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-slate-400">
              <Clock className="w-3.5 h-3.5" />
              Posted {formatDate(job.postedDate)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Link href={`${basePath}/${job.id}`}>
            <Button variant="soft" size="sm" className="cursor-pointer">
              View Details
            </Button>
          </Link>
          {job.isExternal && job.externalApplyUrl ? (
            <a
              href={job.externalApplyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 bg-[#FF6B00] hover:bg-[#E05E00] text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              Apply on Official Site
              <ExternalLink className="w-3.5 h-3.5 ml-0.5" />
            </a>
          ) : job.hasApplied ? (
            <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-emerald-200">
              Applied ✓
            </span>
          ) : (
            <Link
              href={`${basePath}/${job.id}?apply=true`}
              className="inline-flex items-center gap-1 bg-[#1E5BE0] hover:bg-[#1548b8] text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              Apply Now
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};
