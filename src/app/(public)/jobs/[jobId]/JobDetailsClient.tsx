"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Job } from "@/types";
import { formatSalary, formatDate, getCompanyLogoUrl, getCompanyLogoProxyUrl } from "@/lib/utils";
import {
  MapPin,
  Briefcase,
  IndianRupee,
  Calendar,
  Building2,
  Bookmark,
  Share2,
  CheckCircle2,
  Globe,
  ArrowLeft,
  Users,
  ExternalLink,
  Lock,
  BadgeCheck,
  GraduationCap,
  Check,
  Laptop,
  Layers,
} from "lucide-react";
import { authService } from "@/services/auth.service";
import { studentService } from "@/services/student.service";
import { HiringTypePill, HiringTypeProcessCard } from "@/components/jobs/HiringTypeBadge";

function formatDeadlineDisplay(dateStr?: string): string {
  if (!dateStr) return "Open until filled";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return formatDate(dateStr);
  return formatDate(d);
}

export default function JobDetailsClient({ job }: { job: Job }) {
  const router = useRouter();
  const { hasApplied } = job;
  const [isSaved, setIsSaved] = useState(false);
  const [applied] = useState(Boolean(hasApplied));
  const [copiedShare, setCopiedShare] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    const user = authService.getCurrentUser();
    setCurrentUser(user);
    if (user && user.role === "STUDENT") {
      router.replace(`/student/jobs/${job.id}`);
    }
  }, [job.id, router]);

  useEffect(() => {
    const user = authService.getCurrentUser();
    if (user?.role === "STUDENT") {
      studentService
        .getSavedJobs()
        .then((savedList) => {
          if (Array.isArray(savedList)) {
            setIsSaved(savedList.some((j) => j.id === job.id));
          }
        })
        .catch(() => {});
    }
  }, [job.id]);

  const handleToggleSave = async () => {
    const nextSaved = !isSaved;
    setIsSaved(nextSaved);
    const user = authService.getCurrentUser();
    if (user?.role === "STUDENT") {
      try {
        if (nextSaved) {
          await studentService.saveJob(job.id);
        } else {
          await studentService.removeSavedJob(job.id);
        }
      } catch {
        setIsSaved(!nextSaved);
      }
    }
  };

  const handleShare = async () => {
    const shareUrl = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${job.title} at ${job.company.name}`,
          text: `Check out this opening for ${job.title} at ${job.company.name} on WeGrow Jobz!`,
          url: shareUrl,
        });
        return;
      }
    } catch {
      // Fallback to clipboard copy
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleApplyClick = () => {
    const user = authService.getCurrentUser();
    if (!user || user.role !== "STUDENT") {
      router.push(`/student/login?redirect=/student/jobs/${job.id}?apply=true`);
      return;
    }
    if (job.isExternal && job.externalApplyUrl) {
      window.open(job.externalApplyUrl, "_blank", "noopener,noreferrer");
      return;
    }
    router.push(`/student/jobs/${job.id}?apply=true`);
  };

  const salaryText = formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency, job.salaryPeriod);
  const typeLabel = job.jobType.toUpperCase().replace(/\s+/g, "-");

  const renderApplyButton = (fullWidth = false) => {
    const widthClass = fullWidth ? "w-full" : "";

    if (job.isExternal && job.externalApplyUrl) {
      return (
        <button
          type="button"
          onClick={handleApplyClick}
          className={`${widthClass} inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[6px] text-sm font-semibold text-white bg-[#F58220] hover:bg-[#e07212] transition-colors cursor-pointer`}
        >
          {!currentUser && <Lock className="w-4 h-4" />}
          <span>
            {currentUser
              ? job.externalApplyUrl.startsWith("mailto:")
                ? "Apply via Email"
                : "Apply on Official Site"
              : "Login to Apply"}
          </span>
          <ExternalLink className="w-4 h-4" />
        </button>
      );
    }

    if (applied) {
      return (
        <button
          type="button"
          disabled
          className={`${widthClass} inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[6px] text-sm font-semibold text-white bg-emerald-600 cursor-not-allowed`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Already Applied</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={handleApplyClick}
        className={`${widthClass} inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[6px] text-sm font-semibold text-white bg-[#014E9C] hover:bg-[#013C78] transition-colors cursor-pointer`}
      >
        {!currentUser && <Lock className="w-4 h-4" />}
        <span>{currentUser ? "Apply Now" : "Login to Apply"}</span>
      </button>
    );
  };

  const openingsCount = job.openings || 1;

  return (
    <div
      className="min-h-screen bg-[#F1F3F6] text-slate-800 py-6 lg:py-8"
      style={{ fontFamily: "'Poppins', sans-serif" }}
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Breadcrumb / Back Navigation */}
        <div className="mb-5 flex items-center justify-between gap-4">
          <Link
            href="/jobs"
            className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#014E9C] hover:text-[#013C78] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Explore Careers</span>
          </Link>

          <span className="text-[12px] text-slate-500 hidden sm:inline">
            Posted {formatDate(job.postedDate)}
          </span>
        </div>

        {/* Two-Column Layout matching Explore Careers */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[24px] items-start">
          {/* LEFT / MAIN CONTENT COLUMN (8 cols) */}
          <div className="lg:col-span-8 space-y-[20px]">
            {/* Hero / Overview Card */}
            <div className="bg-white rounded-[8px] border border-slate-200/80 border-l-4 border-l-[#014E9C] p-5 sm:p-7">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-4 min-w-0">
                  {/* 64px Circular Company Logo */}
                  <div className="w-[64px] h-[64px] rounded-full bg-slate-50 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0 p-1.5">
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
                          const proxyUrl = job.company.id
                            ? getCompanyLogoProxyUrl(job.company.id)
                            : "";
                          if (proxyUrl && target.src !== proxyUrl) {
                            target.src = proxyUrl;
                            return;
                          }
                          target.style.display = "none";
                          if (target.parentElement && !target.parentElement.querySelector("svg")) {
                            target.parentElement.innerHTML =
                              '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>';
                          }
                        }}
                      />
                    ) : (
                      <Building2 className="w-7 h-7 text-slate-400" />
                    )}
                  </div>

                  {/* Title & Company Name */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h1 className="text-[22px] sm:text-[28px] font-bold text-[#0B1F4B] leading-tight">
                        {job.title}
                      </h1>
                      {job.isExternal && (
                        <span className="inline-flex items-center gap-1 bg-orange-50 text-[#F58220] text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-orange-200">
                          Official External Opening ↗
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-[16px] sm:text-[18px] font-medium text-slate-600">
                        {job.company.name}
                      </span>
                      <span title="Verified Employer" className="inline-flex shrink-0">
                        <BadgeCheck className="w-5 h-5 text-emerald-500" />
                      </span>
                    </div>
                    {job.subCompanyName && (
                      <p className="text-[13px] font-medium text-slate-500 mt-0.5">
                        Hiring for: <span className="font-semibold text-[#0B1F4B]">{job.subCompanyName}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Top Right Action Buttons */}
                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleShare}
                    className="p-2.5 rounded-[6px] border border-slate-200 text-slate-500 hover:text-[#014E9C] hover:bg-slate-50 transition-colors cursor-pointer"
                    title="Share Job"
                    aria-label="Share job link"
                  >
                    {copiedShare ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Share2 className="w-4 h-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleSave}
                    className={`p-2.5 rounded-[6px] border transition-colors cursor-pointer ${
                      isSaved
                        ? "bg-amber-50 text-[#F58220] border-[#F58220]/40"
                        : "border-slate-200 text-slate-500 hover:text-[#014E9C] hover:bg-slate-50"
                    }`}
                    title={isSaved ? "Saved" : "Save Job"}
                    aria-label={isSaved ? "Unsave job" : "Save job"}
                  >
                    <Bookmark className={`w-4 h-4 ${isSaved ? "fill-current" : ""}`} />
                  </button>

                  {renderApplyButton(false)}
                </div>
              </div>

              {/* Quick Info 2x2 Grid with 44px Grey Circles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 mt-6 pt-6 border-t border-slate-100">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-[44px] h-[44px] rounded-full bg-[#F1F3F6] flex items-center justify-center shrink-0 text-slate-500">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold block">
                      Location
                    </span>
                    <span className="text-[14px] font-semibold text-[#0B1F4B] truncate block">
                      {job.location}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-[44px] h-[44px] rounded-full bg-[#F1F3F6] flex items-center justify-center shrink-0 text-slate-500">
                    <IndianRupee className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold block">
                      Salary / Stipend
                    </span>
                    <span className="text-[14px] font-semibold text-[#0B1F4B] truncate block">
                      {salaryText}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-[44px] h-[44px] rounded-full bg-[#F1F3F6] flex items-center justify-center shrink-0 text-slate-500">
                    <Briefcase className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold block">
                      Experience &amp; Type
                    </span>
                    <span className="text-[14px] font-semibold text-[#0B1F4B] truncate block">
                      {job.experience || "Fresher"} &bull; {typeLabel}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-[44px] h-[44px] rounded-full bg-[#F1F3F6] flex items-center justify-center shrink-0 text-slate-500">
                    <Laptop className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold block">
                      Work Mode &amp; Deadline
                    </span>
                    <span className="text-[14px] font-semibold text-[#0B1F4B] truncate block">
                      {job.workMode}
                      {job.deadline ? ` • Ends ${formatDeadlineDisplay(job.deadline)}` : ""}
                    </span>
                  </div>
                </div>
              </div>

              {/* Qualification / Eligibility Pill Strip */}
              {job.eligibility && (
                <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#014E9C] bg-[#EEF4FD] px-3 py-1.5 rounded-full">
                    <GraduationCap className="w-4 h-4" />
                    <span>Eligibility: {job.eligibility}</span>
                  </span>
                </div>
              )}
            </div>

            {/* Job Details Content Card */}
            <div className="bg-white rounded-[8px] border border-slate-200/80 p-5 sm:p-7 space-y-7">
              {/* Description */}
              {job.description && (
                <div>
                  <h2 className="text-[16px] font-bold text-[#0B1F4B] mb-3 pb-2 border-b border-slate-100">
                    Job Description
                  </h2>
                  <p className="text-[14px] text-slate-600 leading-relaxed whitespace-pre-line">
                    {job.description}
                  </p>
                </div>
              )}

              {/* Key Responsibilities */}
              {job.responsibilities && job.responsibilities.length > 0 && (
                <div>
                  <h3 className="text-[16px] font-bold text-[#0B1F4B] mb-3 pb-2 border-b border-slate-100">
                    Key Responsibilities
                  </h3>
                  <ul className="space-y-2.5">
                    {job.responsibilities.map((resp, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-3 text-[14px] text-slate-600 leading-relaxed"
                      >
                        <span className="w-2 h-2 rounded-full bg-[#014E9C] mt-2 shrink-0" />
                        <span>{resp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Requirements & Eligibility */}
              {(job.eligibility || (job.requirements && job.requirements.length > 0)) && (
                <div>
                  <h3 className="text-[16px] font-bold text-[#0B1F4B] mb-3 pb-2 border-b border-slate-100">
                    Requirements &amp; Eligibility
                  </h3>
                  <ul className="space-y-2.5">
                    {job.eligibility && (
                      <li className="flex items-start gap-3 text-[14px] text-slate-700 font-medium leading-relaxed">
                        <span className="w-2 h-2 rounded-full bg-[#F58220] mt-2 shrink-0" />
                        <span>Qualification: {job.eligibility}</span>
                      </li>
                    )}
                    {job.requirements.map((req, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-3 text-[14px] text-slate-600 leading-relaxed"
                      >
                        <span className="w-2 h-2 rounded-full bg-[#F58220] mt-2 shrink-0" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Skills Required */}
              {job.skills && job.skills.length > 0 && (
                <div>
                  <h3 className="text-[16px] font-bold text-[#0B1F4B] mb-3 pb-2 border-b border-slate-100">
                    Skills Required
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {job.skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-3 py-1 rounded-full bg-[#EEF4FD] text-[#014E9C] text-[13px] font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Benefits & Perks */}
              {job.benefits && job.benefits.length > 0 && (
                <div>
                  <h3 className="text-[16px] font-bold text-[#0B1F4B] mb-3 pb-2 border-b border-slate-100">
                    Benefits &amp; Perks
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {job.benefits.map((benefit, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-[6px] bg-[#F8FAFC] border border-slate-200/70 flex items-center gap-2.5 text-[13px] font-medium text-slate-700"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span>{benefit}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Hiring Process */}
              {(job.hiringType || (job.hiringStages && job.hiringStages.length > 0)) && (
                <div>
                  <h3 className="text-[16px] font-bold text-[#0B1F4B] mb-3 pb-2 border-b border-slate-100 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#014E9C]" />
                    <span>Hiring Process</span>
                  </h3>
                  {job.hiringType ? (
                    <HiringTypeProcessCard hiringType={job.hiringType} />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {job.hiringStages!.map((stage, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-[6px] bg-[#F8FAFC] border border-slate-200/70 flex items-start gap-3"
                        >
                          <span className="w-7 h-7 rounded-full bg-[#014E9C] text-white text-[12px] font-bold flex items-center justify-center shrink-0">
                            {stage.step || idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[14px] font-bold text-[#0B1F4B]">
                              {stage.title}
                            </div>
                            {stage.desc && (
                              <p className="text-[12px] text-slate-500 mt-0.5 leading-snug">
                                {stage.desc}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT SIDEBAR COLUMN (4 cols, sticky) */}
          <div className="lg:col-span-4 space-y-[20px] lg:sticky lg:top-[92px]">
            {/* Job Summary Card */}
            <div className="bg-white rounded-[8px] border border-slate-200/80 p-6 space-y-4">
              <h3 className="text-[16px] font-bold text-[#0B1F4B] pb-3 border-b border-slate-100">
                Job Summary
              </h3>

              <div className="space-y-3 text-[13px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    Posted On
                  </span>
                  <span className="font-semibold text-[#0B1F4B]">
                    {formatDate(job.postedDate)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    Closing Date
                  </span>
                  <span className="font-semibold text-[#F58220]">
                    {formatDeadlineDisplay(job.deadline)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 flex items-center gap-2">
                    <Users className="w-4 h-4 text-slate-400" />
                    Openings
                  </span>
                  <span className="font-semibold text-[#0B1F4B]">
                    {openingsCount} {openingsCount === 1 ? "Position" : "Positions"}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-slate-400" />
                    Total Applicants
                  </span>
                  <span className="font-bold text-[#014E9C]">
                    {job.applicantsCount || 0} applied
                  </span>
                </div>

                {job.hiringType && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 flex items-center gap-2">
                      <Layers className="w-4 h-4 text-slate-400" />
                      Hiring Type
                    </span>
                    <HiringTypePill hiringType={job.hiringType} variant="soft" />
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100">
                {renderApplyButton(true)}
                {!currentUser && (
                  <p className="text-[11px] text-slate-500 text-center mt-2.5 flex items-center justify-center gap-1.5 font-medium">
                    <Lock className="w-3 h-3 text-slate-400" />
                    <span>Student sign-in required to submit application</span>
                  </p>
                )}
              </div>
            </div>

            {/* About the Company Card */}
            <div className="bg-white rounded-[8px] border border-slate-200/80 p-6 space-y-4">
              <h3 className="text-[16px] font-bold text-[#0B1F4B] pb-3 border-b border-slate-100">
                About the Company
              </h3>

              <p className="text-[13px] text-slate-600 leading-relaxed whitespace-pre-line">
                {job.company.about ||
                  "Verified employer partnering with WeGrow Jobz to recruit candidates across India."}
              </p>

              <div className="space-y-2.5 text-[13px] pt-3 border-t border-slate-100">
                {job.subCompanyName && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Hiring For</span>
                    <span className="font-bold text-[#014E9C] text-right">
                      {job.subCompanyName}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Industry</span>
                  <span className="font-semibold text-[#0B1F4B] text-right">
                    {job.company.industry || "Corporate"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Company Size</span>
                  <span className="font-semibold text-[#0B1F4B] text-right">
                    {job.company.size || "50+ Employees"}
                  </span>
                </div>
                {job.company.location && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Headquarters</span>
                    <span className="font-semibold text-[#0B1F4B] text-right truncate max-w-[190px]">
                      {job.company.location}
                    </span>
                  </div>
                )}
                {job.company.website && (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-slate-400" />
                      Website
                    </span>
                    <a
                      href={job.company.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#014E9C] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Visit Site</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
