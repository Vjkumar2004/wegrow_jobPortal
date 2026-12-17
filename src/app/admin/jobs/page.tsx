"use client";

import React, { useState, useEffect } from "react";
import { AdminLayout } from "@/layouts/AdminLayout";
import { adminService } from "@/services/admin.service";
import { jobsService } from "@/services/jobs.service";
import AdminJobDetailsModal from "@/components/admin/AdminJobDetailsModal";
import { Job } from "@/types";
import { formatDate, formatSalary } from "@/lib/utils";
import {
  JobCategoryToggle,
  isInternshipCategory,
} from "@/components/common/JobCategoryToggle";
import { BenefitsSelector } from "@/components/common/BenefitsSelector";
import {
  Briefcase,
  Search,
  MapPin,
  Eye,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  ExternalLink,
  Trash2,
  X,
  AlertCircle,
  Building2,
  Globe,
  Check,
} from "lucide-react";
import { getCompanyLogoUrl } from "@/lib/utils";

export default function AdminJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalJobs, setTotalJobs] = useState(0);
  const [stats, setStats] = useState({
    totalOpenings: 0,
    livePublished: 0,
    totalApplicants: 0,
  });
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Admin Job Details Preview Modal State
  const [selectedJobForView, setSelectedJobForView] = useState<Job | null>(null);

  // External Job Modal State
  const [isExternalModalOpen, setIsExternalModalOpen] = useState(false);
  const [isSubmittingExternal, setIsSubmittingExternal] = useState(false);
  const [externalForm, setExternalForm] = useState({
    title: "",
    companyName: "",
    companySize: "",
    externalApplyUrl: "",
    location: "Bengaluru, Karnataka",
    employmentType: "FULL_TIME",
    workMode: "ON_SITE",
    openings: "1",
    minExperience: "0",
    maxExperience: "2",
    salaryMin: "",
    salaryMax: "",
    isSalaryDisclosed: true,
    description: "",
    responsibilities: "",
    requirements: "",
    skills: "",
    benefits: [] as string[],
    deadline: "",
    status: "PUBLISHED",
  });

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleCreateExternalJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!externalForm.title.trim()) {
      showToast("Job title is required", "error");
      return;
    }
    if (!externalForm.companyName.trim()) {
      showToast("Company name is required", "error");
      return;
    }
    if (!externalForm.externalApplyUrl.trim()) {
      showToast("Official application link or HR email is required", "error");
      return;
    }
    if (!externalForm.description.trim()) {
      showToast("Job description is required", "error");
      return;
    }

    try {
      setIsSubmittingExternal(true);
      const skillsArray = externalForm.skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      // Normalize application URL or HR email
      const rawTarget = externalForm.externalApplyUrl.trim();
      let normalizedApplyUrl = rawTarget;
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawTarget) || rawTarget.toLowerCase().startsWith("mailto:");
      if (isEmail) {
        normalizedApplyUrl = rawTarget.toLowerCase().startsWith("mailto:") ? rawTarget : `mailto:${rawTarget}`;
      } else if (!/^https?:\/\//i.test(rawTarget)) {
        normalizedApplyUrl = `https://${rawTarget}`;
      }

      const minExp = externalForm.minExperience !== "" && !isNaN(Number(externalForm.minExperience))
        ? Number(externalForm.minExperience)
        : 0;
      const maxExp = externalForm.maxExperience !== "" && !isNaN(Number(externalForm.maxExperience))
        ? Number(externalForm.maxExperience)
        : undefined;

      const payload = {
        title: externalForm.title.trim(),
        companyName: externalForm.companyName.trim(),
        companySize: externalForm.companySize || undefined,
        externalApplyUrl: normalizedApplyUrl,
        location: externalForm.location.trim(),
        employmentType: externalForm.employmentType,
        workMode: externalForm.workMode,
        openings: Math.max(1, Number(externalForm.openings) || 1),
        minExperience: minExp,
        maxExperience: maxExp,
        salaryMin: externalForm.salaryMin !== "" ? Number(externalForm.salaryMin) : undefined,
        salaryMax: externalForm.salaryMax !== "" ? Number(externalForm.salaryMax) : undefined,
        salaryPeriod: "MONTHLY" as const,
        isSalaryDisclosed: externalForm.isSalaryDisclosed,
        description: externalForm.description.trim(),
        responsibilities: externalForm.responsibilities.trim() || undefined,
        requirements: externalForm.requirements.trim() || undefined,
        skills: skillsArray,
        benefits: externalForm.benefits,
        deadline: externalForm.deadline || undefined,
        status: externalForm.status,
      };

      await adminService.createExternalJob(payload);
      setIsExternalModalOpen(false);
      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", window.location.pathname);
      }
      showToast("External job posted successfully with WeGrow Jobz logo branding!");
      setExternalForm({
        title: "",
        companyName: "",
        companySize: "",
        externalApplyUrl: "",
        location: "Bengaluru, Karnataka",
        employmentType: "FULL_TIME",
        workMode: "ON_SITE",
        openings: "1",
        minExperience: "0",
        maxExperience: "2",
        salaryMin: "",
        salaryMax: "",
        isSalaryDisclosed: true,
        description: "",
        responsibilities: "",
        requirements: "",
        skills: "",
        benefits: [],
        deadline: "",
        status: "PUBLISHED",
      });
      fetchJobs(1);
      refreshStats();
    } catch (err: any) {
      showToast(err.message || "Failed to post external job", "error");
    } finally {
      setIsSubmittingExternal(false);
    }
  };

  const handleDeleteJob = async (jobId: string, jobTitle: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete the job post "${jobTitle}"?`)) {
      return;
    }
    try {
      const ok = await adminService.deleteJob(jobId);
      if (ok) {
        setJobs((prev) => prev.filter((j) => j.id !== jobId));
        refreshStats();
        showToast("Job post deleted successfully.");
      } else {
        showToast("Failed to delete job post.", "error");
      }
    } catch {
      showToast("Error deleting job post.", "error");
    }
  };

  const refreshStats = async () => {
    try {
      const [allJobsRes, publishedJobsRes, appsRes] = await Promise.all([
        adminService.getJobs({ page: 1, limit: 1 }),
        adminService.getJobs({ page: 1, limit: 1, status: "Published" }),
        adminService.getApplications({ page: 1, limit: 1 }),
      ]);
      setStats({
        totalOpenings: allJobsRes?.total ?? 0,
        livePublished: publishedJobsRes?.total ?? 0,
        totalApplicants: appsRes?.total ?? 0,
      });
    } catch (err) {
      console.error("Failed to fetch jobs stats:", err);
    }
  };

  const mapFilterTypeToEnum = (val: string) => {
    if (val === "Full Time") return "FULL_TIME";
    if (val === "Internship") return "INTERNSHIP";
    if (val === "Part Time") return "PART_TIME";
    return undefined;
  };

  const fetchJobs = (pageToFetch: number = page, search = searchQuery) => {
    setIsLoading(true);
    adminService
      .getJobs({
        page: pageToFetch,
        limit: 10,
        status: filterStatus !== "ALL" ? filterStatus : undefined,
        employmentType: mapFilterTypeToEnum(filterType),
        search: search.trim() || undefined,
      })
      .then((res) => {
        setJobs(res.items);
        setTotalPages(res.totalPages);
        setTotalJobs(res.total);
        setPage(res.page);
        if (filterStatus === "ALL" && filterType === "ALL" && !search.trim()) {
          setStats((prev) => ({ ...prev, totalOpenings: res.total }));
        }
      })
      .catch(() => {
        setJobs([]);
      })
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    fetchJobs(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, filterStatus, filterType]);

  useEffect(() => {
    refreshStats();
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("create") === "external" || params.get("action") === "new") {
        setIsExternalModalOpen(true);
        window.history.replaceState(null, "", window.location.pathname);
      }
    }
  }, []);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchJobs(1, searchQuery);
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchJobs(1, searchQuery);
  };

  const handleViewJobDetails = async (job: Job) => {
    setSelectedJobForView(job);
    if (job.status === "Published" && (!job.description || !job.hiringStages?.length)) {
      try {
        const full = await jobsService.getJobById(job.id);
        if (full) {
          setSelectedJobForView((prev) =>
            prev && prev.id === job.id ? { ...job, ...full } : prev
          );
        }
      } catch {
        // Keep initial admin job details
      }
    }
  };

  const handleStatusChange = async (jobId: string, newStatus: "Published" | "Paused" | "Closed" | "Draft") => {
    try {
      const ok = await adminService.updateJobStatus(jobId, newStatus);
      if (ok) {
        setJobs((prev) =>
          prev.map((j) => (j.id === jobId ? { ...j, status: newStatus } : j))
        );
        setSelectedJobForView((prev) =>
          prev && prev.id === jobId ? { ...prev, status: newStatus } : prev
        );
        refreshStats();
        showToast(`Job status updated to ${newStatus}.`);
      } else {
        showToast("Failed to update job status.", "error");
      }
    } catch {
      showToast("Error updating job status.", "error");
    }
  };

  const filteredJobs = jobs.filter((job) => {
    const matchesType = filterType === "ALL" || job.jobType === filterType;
    return matchesType;
  });

  return (
    <AdminLayout>
      <div className="p-4 sm:p-6 lg:p-7 space-y-6">
        {/* Toast Alert */}
        {toast && (
          <div
            className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl shadow-xl border text-xs font-semibold flex items-center gap-2 animate-bounce ${toast.type === "success"
                ? "bg-[#0B1F4B] text-white border-blue-400/20"
                : "bg-rose-600 text-white border-rose-500/20"
              }`}
          >
            {toast.message}
          </div>
        )}

        {/* Banner */}
        <div className="relative overflow-hidden rounded-[14px] p-4 sm:p-7 border border-[#EEF1F7] shadow-[0_4px_14px_rgba(11,31,75,0.05)] bg-gradient-to-r from-[#FFF5EE] via-[#F4F8FF] to-[#E9F2FF] flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-[#0756A8] text-xs font-bold uppercase tracking-wider mb-2">
              <Briefcase className="w-3.5 h-3.5" /> Opportunity Moderation Hub
            </div>
            <h1 className="text-[20px] sm:text-[26px] font-bold text-[#0B1F4B] tracking-tight">
              Jobs & Openings Moderation
            </h1>
            <p className="text-[12px] sm:text-[13px] text-[#6B7694] mt-1">
              Supervise campus postings, verify salary packages and eligibility criteria, approve new listings, or pause active recruitments.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto shrink-0">
            <button
              onClick={() => setIsExternalModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#E05E00] hover:from-[#E05E00] hover:to-[#C95400] text-white text-xs sm:text-sm font-bold shadow-md shadow-orange-500/20 active:scale-98 transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Post External Job</span>
            </button>

            <div className="flex items-center justify-around sm:justify-start gap-3 bg-white rounded-xl p-3 border border-[#EEF1F7] shadow-sm w-full sm:w-auto shrink-0">
              <div className="text-center px-3">
                <div className="text-lg font-bold text-[#0B1F4B] leading-none">
                  {stats.totalOpenings || totalJobs}
                </div>
                <div className="text-[11px] text-[#6B7694] mt-1">Total Openings</div>
              </div>
              <div className="h-8 w-[1px] bg-slate-200" />
              <div className="text-center px-3">
                <div className="text-lg font-bold text-[#22B573] leading-none">
                  {stats.livePublished}
                </div>
                <div className="text-[11px] text-[#6B7694] mt-1">Live Published</div>
              </div>
              <div className="h-8 w-[1px] bg-slate-200" />
              <div className="text-center px-3">
                <div className="text-lg font-bold text-[#0756A8] leading-none">
                  {stats.totalApplicants}
                </div>
                <div className="text-[11px] text-[#6B7694] mt-1">Total Applicants</div>
              </div>
            </div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white rounded-[14px] border border-[#EEF1F7] shadow-[0_4px_14px_rgba(11,31,75,0.05)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-72">
              <Search className="w-4 h-4 text-[#6B7694] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search job title, employer, city..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#F5F7FB] text-xs text-[#0B1F4B] placeholder-[#6B7694] pl-9 pr-3 py-2 rounded-xl border border-transparent focus:border-[#1E5BE0] focus:bg-white focus:outline-none transition-all"
              />
            </div>

            <select
              value={filterType}
              onChange={(e) => {
                setPage(1);
                setFilterType(e.target.value);
              }}
              className="bg-[#F5F7FB] text-xs text-[#0B1F4B] px-3 py-2 rounded-xl border-none focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Job Types</option>
              <option value="Full Time">Full Time</option>
              <option value="Internship">Internship</option>
              <option value="Part Time">Part Time</option>
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-[#F5F7FB] text-xs text-[#0B1F4B] px-3 py-2 rounded-xl border-none focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="Published">Published</option>
              <option value="Draft">Draft</option>
              <option value="Paused">Paused</option>
              <option value="Closed">Closed</option>
            </select>
          </div>

          <span className="text-xs text-[#6B7694] font-medium">
            Showing <strong className="text-[#0B1F4B]">{filteredJobs.length}</strong> active posts
          </span>
        </div>

        {/* Formatted Table (Responsive: Desktop Table + Mobile Cards) */}
        <div className="bg-white rounded-[14px] border border-[#EEF1F7] shadow-[0_4px_14px_rgba(11,31,75,0.05)] overflow-hidden">
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F5F7FB] text-[12px] font-semibold text-[#6B7694] h-[48px]">
                  <th className="px-5 py-3 rounded-l-lg">Job Designation</th>
                  <th className="px-5 py-3">Hiring Company</th>
                  <th className="px-5 py-3">Compensation</th>
                  <th className="px-5 py-3">Posted Date</th>
                  <th className="px-5 py-3 text-center">Applicants</th>
                  <th className="px-5 py-3 text-center">Status</th>
                  <th className="px-5 py-3 text-right rounded-r-lg">Moderation Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1F7] text-[13px]">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-[#6B7694]">
                      Loading job listings...
                    </td>
                  </tr>
                ) : filteredJobs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-[#6B7694]">
                      No job postings found.
                    </td>
                  </tr>
                ) : (
                  filteredJobs.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Job Title */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-[#0B1F4B] text-sm leading-snug">
                            {job.title}
                          </p>
                          {job.isExternal && (
                            <span className="bg-orange-100 text-[#FF6B00] border border-orange-200 text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0">
                              External ↗
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-[#6B7694] mt-1">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> {job.location}
                          </span>
                          <span>•</span>
                          <span className="bg-[#E8F0FF] text-[#1E5BE0] font-medium px-2 py-0.5 rounded">
                            {job.jobType}
                          </span>
                        </div>
                      </td>

                      {/* Company */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-white text-[#0756A8] font-bold text-xs flex items-center justify-center shrink-0 border border-slate-200 overflow-hidden p-0.5">
                            {job.isExternal ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src="/wegrow-logo.png"
                                alt="WeGrow Jobz"
                                className="w-full h-full object-contain"
                              />
                            ) : job.company.id ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={getCompanyLogoUrl(job.company, job.company.id)}
                                alt={job.company.name}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).style.display = "none";
                                  e.currentTarget.parentElement!.innerText = job.company.name.substring(0, 2).toUpperCase();
                                }}
                              />
                            ) : (
                              job.company.name.substring(0, 2).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <span className="font-medium text-[#0B1F4B] block truncate">{job.company.name}</span>
                            {job.isExternal && (
                              <span className="text-[10px] text-slate-400 block truncate">WeGrow Brand Logo</span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Compensation */}
                      <td className="px-5 py-4 font-semibold text-[#22B573]">
                        {job.salaryMin || job.salaryMax
                          ? formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency || "₹", job.salaryPeriod)
                          : "Competitive"}
                      </td>

                      {/* Posted Date */}
                      <td className="px-5 py-4 text-[#6B7694]">
                        {formatDate(job.postedDate)}
                      </td>

                      {/* Applicants */}
                      <td className="px-5 py-4 text-center font-bold text-[#0756A8]">
                        {job.isExternal ? (
                          <span className="text-xs text-slate-400 font-normal">External Direct</span>
                        ) : (
                          job.applicantsCount || 0
                        )}
                      </td>

                      {/* Status Pill */}
                      <td className="px-5 py-4 text-center">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-[11px] font-semibold ${job.status === "Published"
                              ? "bg-[#D8F3E5] text-[#22B573]"
                              : job.status === "Draft"
                                ? "bg-[#FFE9D6] text-[#E8650A]"
                                : job.status === "Paused"
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-slate-100 text-slate-600"
                            }`}
                        >
                          {job.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <select
                            value={job.status}
                            onChange={(e) => handleStatusChange(job.id, e.target.value as any)}
                            className="text-[11px] font-medium bg-[#F5F7FB] hover:bg-slate-100 text-[#0B1F4B] px-2 py-1 rounded-lg border border-[#E3E8F0] cursor-pointer focus:outline-none"
                            title="Change moderation status"
                          >
                            <option value="Published">Publish</option>
                            <option value="Paused">Pause</option>
                            <option value="Closed">Close</option>
                            <option value="Draft">Draft</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => handleViewJobDetails(job)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#1E5BE0] hover:bg-blue-50 transition inline-flex cursor-pointer"
                            title="View Full Job Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {job.externalApplyUrl && (
                            <a
                              href={job.externalApplyUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-[#FF6B00] hover:bg-orange-50 transition inline-flex"
                              title="Open Official Apply URL"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                          <button
                            onClick={() => handleDeleteJob(job.id, job.title)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition inline-flex cursor-pointer"
                            title="Delete Job Post"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List View (block md:hidden) */}
          <div className="block md:hidden divide-y divide-[#EEF1F7]">
            {isLoading ? (
              <div className="py-10 px-4 text-center text-[#6B7694] text-xs">
                Loading job listings...
              </div>
            ) : filteredJobs.length === 0 ? (
              <div className="py-10 px-4 text-center text-[#6B7694] text-xs">
                No job postings found.
              </div>
            ) : (
              filteredJobs.map((job) => (
                <div key={job.id} className="p-4 space-y-3">
                  {/* Top: Company Logo + Title + Status */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-white text-[#0756A8] font-bold text-xs flex items-center justify-center shrink-0 border border-slate-200 overflow-hidden p-0.5">
                        {job.isExternal ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src="/wegrow-logo.png"
                            alt="WeGrow Jobz"
                            className="w-full h-full object-contain"
                          />
                        ) : job.company.id ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={getCompanyLogoUrl(job.company, job.company.id)}
                            alt={job.company.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display = "none";
                              e.currentTarget.parentElement!.innerText = job.company.name.substring(0, 2).toUpperCase();
                            }}
                          />
                        ) : (
                          job.company.name.substring(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="font-bold text-[#0B1F4B] text-[15px] leading-snug truncate">
                            {job.title}
                          </h4>
                          {job.isExternal && (
                            <span className="bg-orange-100 text-[#FF6B00] border border-orange-200 text-[9px] font-bold px-1.5 py-0.2 rounded-full">
                              External ↗
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#6B7694] truncate">{job.company.name}</p>
                      </div>
                    </div>

                    <span
                      className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${job.status === "Published"
                          ? "bg-[#D8F3E5] text-[#22B573]"
                          : job.status === "Draft"
                            ? "bg-[#FFE9D6] text-[#E8650A]"
                            : job.status === "Paused"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-slate-100 text-slate-600"
                        }`}
                    >
                      {job.status}
                    </span>
                  </div>

                  {/* Metadata Chips: Location, Job Type, Salary */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F1F4F9] text-[#6B7694]">
                      <MapPin className="w-3 h-3" />
                      {job.location}
                    </span>
                    <span className="bg-[#E8F0FF] text-[#1E5BE0] font-semibold px-2 py-0.5 rounded-md">
                      {job.jobType}
                    </span>
                    <span className="font-bold text-[#22B573] px-2 py-0.5 rounded-md bg-emerald-50">
                      {job.salaryMin || job.salaryMax
                        ? formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency || "₹", job.salaryPeriod)
                        : "Competitive"}
                    </span>
                  </div>

                  {/* Bottom: Date, Applicants count, Moderation & View button */}
                  <div className="pt-2 border-t border-[#EEF1F7] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B7694]">
                    <span>Posted {formatDate(job.postedDate)}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#0756A8]">
                        {job.isExternal ? "External" : `${job.applicantsCount || 0} Applicants`}
                      </span>
                      <select
                        value={job.status}
                        onChange={(e) => handleStatusChange(job.id, e.target.value as any)}
                        className="text-[10px] font-medium bg-[#F5F7FB] text-[#0B1F4B] px-2 py-1 rounded border border-[#E3E8F0] cursor-pointer"
                      >
                        <option value="Published">Publish</option>
                        <option value="Paused">Pause</option>
                        <option value="Closed">Close</option>
                        <option value="Draft">Draft</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleViewJobDetails(job)}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 text-[#1E5BE0] font-bold rounded-lg hover:bg-blue-100 transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>
                      {job.externalApplyUrl && (
                        <a
                          href={job.externalApplyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1 rounded-lg text-slate-400 hover:text-[#FF6B00] hover:bg-orange-50 transition"
                          title="Open URL"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        onClick={() => handleDeleteJob(job.id, job.title)}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Pagination Controls */}
          {totalJobs > 0 && (
            <div className="p-4 sm:p-5 border-t border-[#EEF1F7] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-slate-50/50">
              <span className="text-[#6B7694]">
                Showing <strong className="text-[#0B1F4B]">{(page - 1) * 10 + 1}</strong> to{" "}
                <strong className="text-[#0B1F4B]">{Math.min(page * 10, totalJobs)}</strong> of{" "}
                <strong className="text-[#0B1F4B]">{totalJobs}</strong> postings
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1 || isLoading}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E3E8F0] bg-white text-[#0B1F4B] font-medium hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <div className="flex items-center gap-1 px-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                    <button
                      key={pNum}
                      onClick={() => setPage(pNum)}
                      disabled={isLoading}
                      className={`w-7 h-7 rounded-lg text-xs font-semibold transition ${page === pNum
                          ? "bg-[#1E5BE0] text-white shadow-sm"
                          : "text-[#6B7694] hover:bg-slate-100"
                        }`}
                    >
                      {pNum}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages || isLoading}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E3E8F0] bg-white text-[#0B1F4B] font-medium hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Admin In-Panel Job Details Modal */}
        <AdminJobDetailsModal
          job={selectedJobForView}
          isOpen={Boolean(selectedJobForView)}
          onClose={() => setSelectedJobForView(null)}
          onStatusChange={handleStatusChange}
          onDeleteJob={handleDeleteJob}
        />

        {/* ============================================================== */}
        {/* POST EXTERNAL JOB MODAL                                        */}
        {/* ============================================================== */}
        {isExternalModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
            onClick={() => {
              setIsExternalModalOpen(false);
              if (typeof window !== "undefined") {
                window.history.replaceState(null, "", window.location.pathname);
              }
            }}
          >
            <div
              className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col animate-in fade-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-orange-50/50 via-white to-blue-50/30">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FFF0E6] text-[#FF6B00] flex items-center justify-center shrink-0 border border-orange-200/60 shadow-xs">
                    <ExternalLink className="w-5 h-5 stroke-[2.5]" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#0B1F4B]">
                      Post External Job Opportunity
                    </h3>
                    <p className="text-xs text-[#6B7694]">
                      External job posts display the <span className="font-semibold text-[#FF6B00]">WeGrow Jobz logo</span> and redirect candidates to the official careers site.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsExternalModalOpen(false);
                    if (typeof window !== "undefined") {
                      window.history.replaceState(null, "", window.location.pathname);
                    }
                  }}
                  className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable Form Body */}
              <form onSubmit={handleCreateExternalJob} className="flex-1 overflow-y-auto p-6 space-y-5 text-xs text-[#0B1F4B]">
                {/* Branding Notice Alert */}
                <div className="p-3.5 rounded-xl bg-orange-50 border border-orange-200 flex items-start gap-3">
                  <AlertCircle className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                  <div className="space-y-1 text-[11px] leading-relaxed text-[#9A3412]">
                    <p className="font-bold">Branding & Redirect Guarantee:</p>
                    <p>
                      This job will show the <strong>WeGrow Jobz</strong> logo across both the Student Web Portal and Student Mobile App. When a student clicks <strong>&quot;Apply on Official Site&quot;</strong>, they will be redirected to the official careers link specified below.
                    </p>
                  </div>
                </div>

                {/* Category Toggle: Full-Time Job vs Internship */}
                <JobCategoryToggle
                  mode="enum"
                  value={externalForm.employmentType}
                  onChange={(nextType) => {
                    const isIntern = isInternshipCategory(nextType);
                    setExternalForm((prev) => ({
                      ...prev,
                      employmentType: nextType as "FULL_TIME" | "PART_TIME" | "INTERNSHIP" | "CONTRACT",
                      minExperience: isIntern ? "0" : prev.minExperience,
                      maxExperience: isIntern
                        ? "0"
                        : prev.maxExperience === "0"
                          ? "2"
                          : prev.maxExperience,
                    }));
                  }}
                />

                {/* Grid 1: Title, Company Name & Company Size */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">
                      {isInternshipCategory(externalForm.employmentType)
                        ? "Internship Role / Title"
                        : "Job Designation / Title"}{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={
                        isInternshipCategory(externalForm.employmentType)
                          ? "e.g. Software Engineer Intern"
                          : "e.g. Associate Software Engineer"
                      }
                      value={externalForm.title}
                      onChange={(e) => setExternalForm({ ...externalForm, title: e.target.value })}
                      className="w-full bg-[#F5F7FB] border border-[#E3E8F0] focus:border-[#FF6B00] focus:bg-white rounded-xl px-3.5 py-2.5 text-xs outline-none transition"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">
                      Hiring Company Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Google, Amazon, Zoho, TCS"
                      value={externalForm.companyName}
                      onChange={(e) => setExternalForm({ ...externalForm, companyName: e.target.value })}
                      className="w-full bg-[#F5F7FB] border border-[#E3E8F0] focus:border-[#FF6B00] focus:bg-white rounded-xl px-3.5 py-2.5 text-xs outline-none transition"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">
                      Company Size <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <select
                      value={externalForm.companySize}
                      onChange={(e) => setExternalForm({ ...externalForm, companySize: e.target.value })}
                      className="w-full bg-[#F5F7FB] border border-[#E3E8F0] focus:border-[#FF6B00] focus:bg-white rounded-xl px-3 py-2.5 text-xs outline-none cursor-pointer"
                    >
                      <option value="">Select Company Size...</option>
                      <option value="SIZE_1_10">1-10 Employees</option>
                      <option value="SIZE_11_50">11-50 Employees</option>
                      <option value="SIZE_51_200">51-200 Employees</option>
                      <option value="SIZE_201_500">201-500 Employees</option>
                      <option value="SIZE_500_PLUS">500+ Employees</option>
                    </select>
                  </div>
                </div>

                {/* Official Apply URL / HR Email */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 flex items-center justify-between">
                    <span>
                      Official Application Link or HR Email <span className="text-rose-500">*</span>
                    </span>
                    <span className="text-[10px] text-[#6B7694] font-normal">Candidate redirection destination or apply email</span>
                  </label>
                  <div className="relative">
                    <Globe className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. https://careers.company.com/job/123 or hr@company.com"
                      value={externalForm.externalApplyUrl}
                      onChange={(e) => setExternalForm({ ...externalForm, externalApplyUrl: e.target.value })}
                      className="w-full bg-[#F5F7FB] border border-[#E3E8F0] focus:border-[#FF6B00] focus:bg-white rounded-xl pl-10 pr-3.5 py-2.5 text-xs outline-none transition"
                    />
                  </div>
                </div>

                {/* Grid 2: Location & Work Mode */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">
                      Location <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Bengaluru, Karnataka or Pan India"
                      value={externalForm.location}
                      onChange={(e) => setExternalForm({ ...externalForm, location: e.target.value })}
                      className="w-full bg-[#F5F7FB] border border-[#E3E8F0] focus:border-[#FF6B00] focus:bg-white rounded-xl px-3.5 py-2.5 text-xs outline-none transition"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">Work Mode</label>
                    <select
                      value={externalForm.workMode}
                      onChange={(e) => setExternalForm({ ...externalForm, workMode: e.target.value })}
                      className="w-full bg-[#F5F7FB] border border-[#E3E8F0] focus:border-[#FF6B00] focus:bg-white rounded-xl px-3 py-2.5 text-xs outline-none cursor-pointer"
                    >
                      <option value="ON_SITE">On-site</option>
                      <option value="HYBRID">Hybrid</option>
                      <option value="REMOTE">Remote</option>
                    </select>
                  </div>
                </div>

                {/* Grid 3: Openings & Experience Range */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">Number of Openings</label>
                    <input
                      type="number"
                      min={1}
                      placeholder="e.g. 5"
                      value={externalForm.openings}
                      onChange={(e) => setExternalForm({ ...externalForm, openings: e.target.value })}
                      className="w-full bg-[#F5F7FB] border border-[#E3E8F0] focus:border-[#FF6B00] focus:bg-white rounded-xl px-3.5 py-2.5 text-xs outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">Min Experience (Yrs)</label>
                    <input
                      type="number"
                      min={0}
                      placeholder="0 for Fresher"
                      value={externalForm.minExperience}
                      onChange={(e) => setExternalForm({ ...externalForm, minExperience: e.target.value })}
                      className="w-full bg-[#F5F7FB] border border-[#E3E8F0] focus:border-[#FF6B00] focus:bg-white rounded-xl px-3.5 py-2.5 text-xs outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">Max Experience (Yrs)</label>
                    <input
                      type="number"
                      min={0}
                      placeholder="e.g. 2 (Leave empty if none)"
                      value={externalForm.maxExperience}
                      onChange={(e) => setExternalForm({ ...externalForm, maxExperience: e.target.value })}
                      className="w-full bg-[#F5F7FB] border border-[#E3E8F0] focus:border-[#FF6B00] focus:bg-white rounded-xl px-3.5 py-2.5 text-xs outline-none"
                    />
                  </div>
                </div>

                {/* Grid 4: Salary / Stipend Min & Max */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">
                      {isInternshipCategory(externalForm.employmentType)
                        ? "Min Monthly Stipend (₹/mo)"
                        : "Min Monthly Salary (₹/mo)"}
                    </label>
                    <input
                      type="number"
                      placeholder="e.g. 15000"
                      value={externalForm.salaryMin}
                      onChange={(e) => setExternalForm({ ...externalForm, salaryMin: e.target.value })}
                      className="w-full bg-[#F5F7FB] border border-[#E3E8F0] focus:border-[#FF6B00] focus:bg-white rounded-xl px-3.5 py-2.5 text-xs outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">
                      {isInternshipCategory(externalForm.employmentType)
                        ? "Max Monthly Stipend (₹/mo)"
                        : "Max Monthly Salary (₹/mo)"}
                    </label>
                    <input
                      type="number"
                      placeholder="e.g. 30000"
                      value={externalForm.salaryMax}
                      onChange={(e) => setExternalForm({ ...externalForm, salaryMax: e.target.value })}
                      className="w-full bg-[#F5F7FB] border border-[#E3E8F0] focus:border-[#FF6B00] focus:bg-white rounded-xl px-3.5 py-2.5 text-xs outline-none"
                    />
                  </div>
                </div>

                {/* Skills Tags */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">
                    Key Required Skills (Comma Separated)
                  </label>
                  <input
                    type="text"
                    placeholder="React, TypeScript, Node.js, Python, SQL"
                    value={externalForm.skills}
                    onChange={(e) => setExternalForm({ ...externalForm, skills: e.target.value })}
                    className="w-full bg-[#F5F7FB] border border-[#E3E8F0] focus:border-[#FF6B00] focus:bg-white rounded-xl px-3.5 py-2.5 text-xs outline-none"
                  />
                </div>

                {/* Grid 5: Deadline & Publishing Status */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">Application Deadline (Optional)</label>
                    <input
                      type="date"
                      value={externalForm.deadline}
                      onChange={(e) => setExternalForm({ ...externalForm, deadline: e.target.value })}
                      className="w-full bg-[#F5F7FB] border border-[#E3E8F0] focus:border-[#FF6B00] focus:bg-white rounded-xl px-3.5 py-2 text-xs outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700 block">Publishing Status</label>
                    <select
                      value={externalForm.status}
                      onChange={(e) => setExternalForm({ ...externalForm, status: e.target.value })}
                      className="w-full bg-[#F5F7FB] border border-[#E3E8F0] focus:border-[#FF6B00] focus:bg-white rounded-xl px-3 py-2 text-xs outline-none cursor-pointer"
                    >
                      <option value="PUBLISHED">Publish Immediately</option>
                      <option value="DRAFT">Save as Draft</option>
                    </select>
                  </div>
                </div>

                {/* Job Description */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">
                    Job Overview / Description <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Provide overview of the role, team, and company culture..."
                    value={externalForm.description}
                    onChange={(e) => setExternalForm({ ...externalForm, description: e.target.value })}
                    className="w-full bg-[#F5F7FB] border border-[#E3E8F0] focus:border-[#FF6B00] focus:bg-white rounded-xl p-3 text-xs outline-none leading-relaxed"
                  />
                </div>

                {/* Responsibilities */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">
                    Key Responsibilities (One per line)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Build and deploy features&#10;Collaborate with product and design&#10;Write clean unit tests"
                    value={externalForm.responsibilities}
                    onChange={(e) => setExternalForm({ ...externalForm, responsibilities: e.target.value })}
                    className="w-full bg-[#F5F7FB] border border-[#E3E8F0] focus:border-[#FF6B00] focus:bg-white rounded-xl p-3 text-xs outline-none leading-relaxed"
                  />
                </div>

                {/* Requirements */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">
                    Requirements & Eligibility (One per line)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="B.Tech / B.E in CS / IT or relevant branch&#10;Good foundation in Data Structures&#10;Strong communication skills"
                    value={externalForm.requirements}
                    onChange={(e) => setExternalForm({ ...externalForm, requirements: e.target.value })}
                    className="w-full bg-[#F5F7FB] border border-[#E3E8F0] focus:border-[#FF6B00] focus:bg-white rounded-xl p-3 text-xs outline-none leading-relaxed"
                  />
                </div>

                {/* Perks & Custom Benefits */}
                <div className="pt-2 border-t border-slate-100">
                  <BenefitsSelector
                    selectedBenefits={externalForm.benefits}
                    onChange={(nextBenefits) =>
                      setExternalForm((prev) => ({ ...prev, benefits: nextBenefits }))
                    }
                    title="Perks & Custom Benefits"
                    subtitle="Highlight standard perks or add your own custom benefits for this opening."
                  />
                </div>

                {/* Modal Footer */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setIsExternalModalOpen(false);
                      if (typeof window !== "undefined") {
                        window.history.replaceState(null, "", window.location.pathname);
                      }
                    }}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingExternal}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#E05E00] hover:from-[#E05E00] hover:to-[#C95400] text-white font-bold text-xs shadow-md shadow-orange-500/20 active:scale-98 transition disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isSubmittingExternal ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Posting External Job...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4 stroke-[3]" />
                        <span>Post External Job</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
