"use client";

import React, { useEffect } from "react";
import Portal from "@/components/common/Portal";
import { Job } from "@/types";
import {
  formatDate,
  formatSalary,
  getCompanyLogoUrl,
  getCompanyLogoProxyUrl,
} from "@/lib/utils";
import {
  HiringTypePill,
  HiringTypeProcessCard,
} from "@/components/jobs/HiringTypeBadge";
import {
  Briefcase,
  MapPin,
  Clock,
  IndianRupee,
  Users,
  X,
  ExternalLink,
  Building2,
  Calendar,
  FileText,
  Check,
  Sparkles,
  Trash2,
  Globe,
  CheckCircle2,
} from "lucide-react";

interface AdminJobDetailsModalProps {
  job: Job | null;
  isOpen: boolean;
  onClose: () => void;
  onStatusChange?: (
    jobId: string,
    newStatus: "Published" | "Paused" | "Closed" | "Draft"
  ) => void;
  onDeleteJob?: (jobId: string, jobTitle: string) => void;
}

export default function AdminJobDetailsModal({
  job,
  isOpen,
  onClose,
  onStatusChange,
  onDeleteJob,
}: AdminJobDetailsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  if (!isOpen || !job) return null;

  const statusBadgeClass =
    job.status === "Published"
      ? "bg-[#D8F3E5] text-[#22B573] border-[#B7EAD0]"
      : job.status === "Draft"
        ? "bg-[#FFE9D6] text-[#E8650A] border-[#FFD3AD]"
        : job.status === "Paused"
          ? "bg-amber-100 text-amber-700 border-amber-200"
          : "bg-slate-100 text-slate-600 border-slate-200";

  const responsibilitiesList = Array.isArray(job.responsibilities)
    ? job.responsibilities
    : [];
  const requirementsList = Array.isArray(job.requirements)
    ? job.requirements
    : [];
  const skillsList = Array.isArray(job.skills) ? job.skills : [];
  const benefitsList = Array.isArray(job.benefits) ? job.benefits : [];
  const hiringStagesList = Array.isArray(job.hiringStages)
    ? job.hiringStages
    : [];

  return (
    <Portal>
      <div
        className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-modal-job-title"
      >
        <div className="absolute inset-0" onClick={onClose} />

        <div className="relative w-full max-w-4xl max-h-[92vh] bg-white rounded-2xl shadow-2xl border border-[#EEF1F7] flex flex-col overflow-hidden z-10 font-['Poppins',sans-serif]">
          {/* Header */}
          <div className="p-5 sm:p-6 border-b border-[#EEF1F7] bg-gradient-to-r from-[#F8FAFD] via-white to-[#FFF7F1] flex items-start justify-between gap-4 shrink-0">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-[#E8F0FF] text-[#1E5BE0] flex items-center justify-center shrink-0 border border-[#D5E4FF] shadow-2xs overflow-hidden font-bold text-sm">
                {job.company?.logo || job.company?.id ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={getCompanyLogoUrl(job.company, job.company?.id)}
                    alt={job.company?.name || "Company"}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const target = e.currentTarget as HTMLImageElement;
                      const proxyUrl = job.company?.id
                        ? getCompanyLogoProxyUrl(job.company.id)
                        : "";
                      if (proxyUrl && target.src !== proxyUrl) {
                        target.src = proxyUrl;
                      } else {
                        target.style.display = "none";
                        if (target.parentElement) {
                          target.parentElement.innerText = (
                            job.company?.name || "JB"
                          )
                            .substring(0, 2)
                            .toUpperCase();
                        }
                      }
                    }}
                  />
                ) : (
                  <Briefcase className="w-6 h-6" />
                )}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#1E5BE0] bg-[#E8F0FF] px-2.5 py-0.5 rounded-full">
                    Admin Job Preview
                  </span>
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeClass}`}
                  >
                    {job.status}
                  </span>
                  {job.isExternal && (
                    <span className="px-2 py-0.5 rounded-full bg-orange-100 text-[#FF6B00] text-[10px] font-bold border border-orange-200">
                      External Direct
                    </span>
                  )}
                  {job.hiringType && (
                    <HiringTypePill hiringType={job.hiringType} variant="soft" />
                  )}
                </div>

                <h2
                  id="admin-modal-job-title"
                  className="text-lg sm:text-xl font-extrabold text-[#0B1F4B] leading-snug"
                >
                  {job.title}
                </h2>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B7694] mt-1">
                  <span className="font-semibold text-[#0B1F4B] inline-flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-[#1E5BE0]" />
                    {job.company?.name || "Partner Company"}
                  </span>
                  <span>&bull;</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#FF6B00]" />
                    {job.location}
                  </span>
                  {job.postedDate && (
                    <>
                      <span>&bull;</span>
                      <span>Posted {formatDate(job.postedDate)}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer shrink-0"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs text-[#0B1F4B]">
            {/* Key Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-[#F8FAFD] border border-[#EEF1F7]">
                <div className="text-[10px] font-bold text-[#6B7694] uppercase tracking-wider flex items-center gap-1">
                  <IndianRupee className="w-3 h-3 text-[#22B573]" />
                  <span>
                    {(job.jobType || "").toLowerCase().includes("intern")
                      ? "Stipend"
                      : "Compensation"}
                  </span>
                </div>
                <div className="text-sm font-extrabold text-[#0B1F4B] mt-1">
                  {(job as any).isSalaryDisclosed !== false &&
                  (job.salaryMin || job.salaryMax)
                    ? formatSalary(
                        job.salaryMin,
                        job.salaryMax,
                        job.salaryCurrency || "₹",
                        job.salaryPeriod
                      )
                    : "Not Disclosed / Competitive"}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#F8FAFD] border border-[#EEF1F7]">
                <div className="text-[10px] font-bold text-[#6B7694] uppercase tracking-wider flex items-center gap-1">
                  <Briefcase className="w-3 h-3 text-[#1E5BE0]" />
                  <span>Type &amp; Mode</span>
                </div>
                <div className="text-sm font-extrabold text-[#0B1F4B] mt-1">
                  {job.jobType || "Full Time"} &bull; {job.workMode || "On-site"}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#F8FAFD] border border-[#EEF1F7]">
                <div className="text-[10px] font-bold text-[#6B7694] uppercase tracking-wider flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#FF6B00]" />
                  <span>Experience</span>
                </div>
                <div className="text-sm font-extrabold text-[#0B1F4B] mt-1">
                  {job.experience || "Fresher"}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#F8FAFD] border border-[#EEF1F7]">
                <div className="text-[10px] font-bold text-[#6B7694] uppercase tracking-wider flex items-center gap-1">
                  <Users className="w-3 h-3 text-purple-600" />
                  <span>Openings / Applied</span>
                </div>
                <div className="text-sm font-extrabold text-[#0B1F4B] mt-1">
                  {job.openings ?? 1} Openings &bull;{" "}
                  <span className="text-[#1E5BE0]">
                    {job.isExternal
                      ? "External"
                      : `${job.applicantsCount ?? 0} Applied`}
                  </span>
                </div>
              </div>
            </div>

            {/* Deadline & External Apply URL */}
            {(job.deadline || job.externalApplyUrl) && (
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                {job.deadline && (
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Calendar className="w-4 h-4 text-[#FF6B00]" />
                    <span>Application Deadline:</span>
                    <strong className="text-[#0B1F4B]">
                      {formatDate(job.deadline)}
                    </strong>
                  </div>
                )}

                {job.externalApplyUrl && (
                  <a
                    href={job.externalApplyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFF0E6] hover:bg-[#FFE2CC] text-[#FF6B00] font-bold text-xs border border-[#FFD6B8] transition"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span className="truncate max-w-[260px]">
                      {job.externalApplyUrl}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                )}
              </div>
            )}

            {/* Description */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E5BE0] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                <span>Job Overview &amp; Description</span>
              </h3>
              <div className="p-4 rounded-xl bg-[#F8FAFD] border border-[#EEF1F7] text-slate-700 leading-relaxed whitespace-pre-line">
                {job.description || "No description provided."}
              </div>
            </div>

            {/* Responsibilities & Requirements */}
            {(responsibilitiesList.length > 0 || requirementsList.length > 0 || job.eligibility) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {responsibilitiesList.length > 0 && (
                  <div className="p-4 rounded-xl bg-[#F8FAFD] border border-[#EEF1F7] space-y-2">
                    <h4 className="font-bold text-[#0B1F4B] uppercase tracking-wider text-[11px]">
                      Key Responsibilities
                    </h4>
                    <ul className="space-y-1.5">
                      {responsibilitiesList.map((item, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-slate-700 leading-snug"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#1E5BE0] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {(requirementsList.length > 0 || job.eligibility) && (
                  <div className="p-4 rounded-xl bg-[#F8FAFD] border border-[#EEF1F7] space-y-2">
                    <h4 className="font-bold text-[#0B1F4B] uppercase tracking-wider text-[11px]">
                      Requirements &amp; Eligibility
                    </h4>
                    {job.eligibility && (
                      <div className="p-2 rounded-lg bg-blue-50/70 border border-blue-100 text-[#0B1F4B] font-medium">
                        Eligibility: {job.eligibility}
                      </div>
                    )}
                    {requirementsList.length > 0 && (
                      <ul className="space-y-1.5">
                        {requirementsList.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-slate-700 leading-snug"
                          >
                            <Check className="w-3.5 h-3.5 text-[#22B573] shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Skills & Benefits */}
            {(skillsList.length > 0 || benefitsList.length > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {skillsList.length > 0 && (
                  <div className="p-4 rounded-xl bg-[#F8FAFD] border border-[#EEF1F7] space-y-2">
                    <h4 className="font-bold text-[#0B1F4B] uppercase tracking-wider text-[11px]">
                      Required Skills
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {skillsList.map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[#0B1F4B] text-[11px] font-semibold"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {benefitsList.length > 0 && (
                  <div className="p-4 rounded-xl bg-[#F8FAFD] border border-[#EEF1F7] space-y-2">
                    <h4 className="font-bold text-[#0B1F4B] uppercase tracking-wider text-[11px] flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
                      <span>Perks &amp; Benefits</span>
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {benefitsList.map((benefit, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E8F8EF] border border-[#C6F0D8] text-[#17784C] text-[11px] font-semibold"
                        >
                          <Check className="w-3 h-3" />
                          <span>{benefit}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Hiring Flow / Type */}
            {job.hiringType ? (
              <HiringTypeProcessCard hiringType={job.hiringType} />
            ) : hiringStagesList.length > 0 ? (
              <div className="p-4 rounded-xl bg-[#F8FAFD] border border-[#EEF1F7] space-y-2.5">
                <h4 className="font-bold text-[#0B1F4B] uppercase tracking-wider text-[11px]">
                  Hiring Process Stages
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                  {hiringStagesList.map((st, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-white border border-slate-200/80"
                    >
                      <span className="text-[10px] font-bold text-[#1E5BE0]">
                        Step {st.step || `0${idx + 1}`}
                      </span>
                      <div className="font-bold text-[#0B1F4B] text-xs mt-0.5">
                        {st.title}
                      </div>
                      {st.desc && (
                        <div className="text-[11px] text-[#6B7694] mt-0.5">
                          {st.desc}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Company Summary */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1.5">
              <div className="font-bold text-[#0B1F4B] uppercase tracking-wider text-[11px]">
                Company Info
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-600">
                <span>
                  Name:{" "}
                  <strong className="text-[#0B1F4B]">
                    {job.company?.name || "Partner Company"}
                  </strong>
                </span>
                {job.company?.industry && (
                  <span>
                    Industry:{" "}
                    <strong className="text-[#0B1F4B]">
                      {job.company.industry}
                    </strong>
                  </span>
                )}
                {job.company?.size && (
                  <span>
                    Size:{" "}
                    <strong className="text-[#0B1F4B]">
                      {job.company.size}
                    </strong>
                  </span>
                )}
                {job.company?.location && (
                  <span>
                    HQ:{" "}
                    <strong className="text-[#0B1F4B]">
                      {job.company.location}
                    </strong>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Sticky Footer with Admin Moderation Controls */}
          <div className="px-5 sm:px-6 py-3.5 border-t border-[#EEF1F7] bg-[#F8FAFD] flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              {onStatusChange && (
                <>
                  <span className="text-xs font-bold text-[#6B7694]">
                    Status:
                  </span>
                  <select
                    value={job.status}
                    onChange={(e) =>
                      onStatusChange(job.id, e.target.value as any)
                    }
                    className="text-xs font-bold bg-white text-[#0B1F4B] px-3 py-1.5 rounded-lg border border-[#E3E8F0] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  >
                    <option value="Published">Published</option>
                    <option value="Paused">Paused</option>
                    <option value="Closed">Closed</option>
                    <option value="Draft">Draft</option>
                  </select>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              {onDeleteJob && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteJob(job.id, job.title);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Job</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-xl bg-[#0B1F4B] hover:bg-[#1E5BE0] text-white text-xs font-bold transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </Portal>
  );
}
