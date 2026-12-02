"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { hrService } from "@/services/hr.service";
import Link from "next/link";
import { Job } from "@/types";
import { formatDate, formatSalary } from "@/lib/utils";
import {
  Briefcase,
  PlusCircle,
  Pause,
  Play,
  Trash2,
  Eye,
  Pencil,
  MapPin,
  Clock,
  Users,
  Search,
  CheckCircle2,
  Sparkles,
  ArrowUpRight,
  Filter,
  DollarSign,
} from "lucide-react";
import PostJobModal from "@/components/hr/PostJobModal";
import HRJobDetailsModal from "@/components/hr/HRJobDetailsModal";

export default function HRJobsClient({ initialJobs }: { initialJobs: Job[] }) {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [selectedJobForView, setSelectedJobForView] = useState<Job | null>(null);

  const { data: jobs = initialJobs } = useQuery({
    queryKey: ["hr-jobs"],
    queryFn: () => hrService.getMyJobs(),
    initialData: initialJobs.length > 0 ? initialJobs : undefined,
    staleTime: 30_000,
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync selected job if redirected from dashboard with ?jobId=...
  React.useEffect(() => {
    if (typeof window !== "undefined" && jobs.length > 0) {
      const params = new URLSearchParams(window.location.search);
      const queryJobId = params.get("jobId") || params.get("viewId");
      if (queryJobId) {
        const found = jobs.find((j) => j.id === queryJobId);
        if (found) {
          handleViewJobDetails(found);
        }
      }
    }
  }, [jobs]);

  const handleViewJobDetails = async (job: Job) => {
    setSelectedJobForView(job);
    if (!job.description || !job.responsibilities?.length) {
      try {
        const full = await hrService.getJobById(job.id);
        if (full) {
          setSelectedJobForView(full);
        }
      } catch {
        // Fallback to loaded job
      }
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const toggleStatus = async (id: string) => {
    const target = jobs.find((j) => j.id === id);
    if (!target) return;
    const isPublished = target.status === "Published";
    try {
      if (isPublished) {
        await hrService.pauseJob(id);
      } else {
        await hrService.publishJob(id);
      }
      // Optimistic local update then refetch to sync server state
      queryClient.setQueryData<Job[]>(["hr-jobs"], (prev) =>
        (prev ?? []).map((j) => (j.id === id ? { ...j, status: isPublished ? "Paused" : "Published" } as Job : j))
      );
      setSelectedJobForView((prev) =>
        prev && prev.id === id ? ({ ...prev, status: isPublished ? "Paused" : "Published" } as Job) : prev
      );
      showToast(`Job "${target.title}" is now ${isPublished ? "Paused" : "Published"}!`);
    } catch {
      showToast(`Failed to update status for "${target.title}".`);
    }
  };

  const [deletingId, setDeletingId] = useState<string | null>(null);

  const deleteJob = async (id: string, jobTitle: string) => {
    if (!confirm(`Close the job opening "${jobTitle}"? It will no longer accept applications.`)) return;
    setDeletingId(id);
    try {
      const ok = await hrService.closeJob(id);
      if (ok) {
        queryClient.setQueryData<Job[]>(["hr-jobs"], (prev) =>
          (prev ?? []).filter((j) => j.id !== id)
        );
        setSelectedJobForView((prev) => (prev?.id === id ? null : prev));
        showToast(`Job opening "${jobTitle}" has been closed.`);
      } else {
        showToast(`Failed to close "${jobTitle}". Please try again.`);
      }
    } catch {
      showToast(`Failed to close "${jobTitle}". Please try again.`);
    } finally {
      setDeletingId(null);
    }
  };

  const handleJobCreated = (newJob: Job) => {
    queryClient.setQueryData<Job[]>(["hr-jobs"], (prev) => [newJob, ...(prev ?? [])]);
    showToast(`New job "${newJob.title}" published!`);
  };

  const handleOpenEditJob = async (job: Job) => {
    if (job.description) {
      setEditingJob(job);
      setIsPostModalOpen(true);
      return;
    }
    try {
      const full = await hrService.getJobById(job.id);
      setEditingJob(full || job);
    } catch {
      setEditingJob(job);
    }
    setIsPostModalOpen(true);
  };

  const handleJobUpdated = (updatedJob: Job) => {
    queryClient.setQueryData<Job[]>(["hr-jobs"], (prev) =>
      (prev ?? []).map((j) => (j.id === updatedJob.id ? updatedJob : j))
    );
    setSelectedJobForView((prev) => (prev?.id === updatedJob.id ? updatedJob : prev));
    showToast(`Job "${updatedJob.title}" updated successfully!`);
  };

  const filteredJobs = jobs.filter((job) => {
    const matchesSearch =
      job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (job.subCompanyName?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false) ||
      job.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.skills.some((s) => s.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus =
      filterStatus === "All" || job.status.toLowerCase() === filterStatus.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const activeCount = jobs.filter((j) => j.status === "Published").length;
  const totalApplicants = jobs.reduce((acc, j) => acc + (j.applicantsCount || 0), 0);

  return (
    <div className="p-4 sm:p-6 lg:p-7 space-y-6 max-w-7xl mx-auto w-full font-['Poppins',sans-serif]">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0B1F4B] text-white px-5 py-3 rounded-xl shadow-xl border border-blue-400/20 text-xs font-semibold flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-[#22B573]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Embedded Post / Edit Job Modal */}
      <PostJobModal
        isOpen={isPostModalOpen}
        onClose={() => {
          setIsPostModalOpen(false);
          setEditingJob(null);
        }}
        onJobCreated={handleJobCreated}
        initialJob={editingJob}
        onJobUpdated={handleJobUpdated}
      />

      {/* 1. Header with Post Job Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8F0FF] text-[#1E5BE0] text-xs font-bold uppercase tracking-wider mb-2">
            <Briefcase className="w-3.5 h-3.5" /> Corporate Openings Directory
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F4B] tracking-tight">
            Manage Campus Job Listings
          </h1>
          <p className="text-sm text-[#6B7694] mt-1">
            Create, publish, pause, or view student applications for your active campus vacancies.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingJob(null);
            setIsPostModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 bg-[#FF6B00] hover:bg-[#e05e00] text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-[10px] transition shadow-md shadow-[#FF6B00]/25 cursor-pointer shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Post New Job Opening</span>
        </button>
      </div>

      {/* 2. Quick Metrics Row (4 Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-[14px] p-4 sm:p-5 border border-[#EEF1F7] shadow-[0_4px_14px_rgba(11,31,75,0.05)]">
          <span className="text-[11px] font-bold text-[#6B7694] uppercase tracking-wider">Total Listings</span>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#0B1F4B] mt-1.5">{jobs.length}</div>
          <span className="text-xs text-[#1E5BE0] font-semibold mt-1 block">Campus Drive 2026</span>
        </div>
        <div className="bg-white rounded-[14px] p-4 sm:p-5 border border-[#EEF1F7] shadow-[0_4px_14px_rgba(11,31,75,0.05)]">
          <span className="text-[11px] font-bold text-[#6B7694] uppercase tracking-wider">Published & Active</span>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#22B573] mt-1.5">{activeCount}</div>
          <span className="text-xs text-[#22B573] font-semibold mt-1 block">Accepting students</span>
        </div>
        <div className="bg-white rounded-[14px] p-4 sm:p-5 border border-[#EEF1F7] shadow-[0_4px_14px_rgba(11,31,75,0.05)]">
          <span className="text-[11px] font-bold text-[#6B7694] uppercase tracking-wider">Applications Inflow</span>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#FF6B00] mt-1.5">{totalApplicants}</div>
          <span className="text-xs text-[#FF6B00] font-semibold mt-1 block">Across all positions</span>
        </div>
        <div className="bg-white rounded-[14px] p-4 sm:p-5 border border-[#EEF1F7] shadow-[0_4px_14px_rgba(11,31,75,0.05)]">
          <span className="text-[11px] font-bold text-[#6B7694] uppercase tracking-wider">Avg Applicants</span>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#8B5CF6] mt-1.5">
            {jobs.length ? Math.round(totalApplicants / jobs.length) : 0}
          </div>
          <span className="text-xs text-[#8B5CF6] font-semibold mt-1 block">Per job opening</span>
        </div>
      </div>

      {/* 3. Search Bar & Status Filter Bar */}
      <div className="bg-white rounded-[14px] border border-[#EEF1F7] p-3.5 shadow-[0_4px_14px_rgba(11,31,75,0.05)] flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-[#6B7694] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by job title, location, or skills..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#F4F6FA] text-xs text-[#0B1F4B] placeholder-[#6B7694] pl-10 pr-4 py-2.5 rounded-[10px] border border-[#E3E8F0] focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs font-semibold text-[#6B7694] hidden sm:inline">Status:</span>
          <div className="inline-flex p-1 bg-[#F1F4F9] rounded-lg text-xs font-semibold w-full sm:w-auto">
            {["All", "Published", "Paused"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-md transition cursor-pointer ${
                  filterStatus === st
                    ? "bg-white text-[#1E5BE0] shadow-2xs font-bold"
                    : "text-[#6B7694] hover:text-[#0B1F4B]"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Desktop Jobs Table & Mobile Native Cards */}
      <div className="bg-white rounded-[16px] border border-[#EEF1F7] shadow-[0_4px_14px_rgba(11,31,75,0.05)] overflow-hidden">
        {/* Desktop View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F7F9FD] text-[#6B7694] font-semibold uppercase text-[11px] border-b border-[#EEF1F7]">
              <tr>
                <th className="py-4 px-5">Job Title & Work Mode</th>
                <th className="py-4 px-4">Experience</th>
                <th className="py-4 px-4">Monthly Salary</th>
                <th className="py-4 px-4">Posted Date</th>
                <th className="py-4 px-4 text-center">Applicants</th>
                <th className="py-4 px-4 text-center">Status</th>
                <th className="py-4 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1F7]">
              {filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#6B7694]">
                    No job postings found matching your search criteria.
                  </td>
                </tr>
              ) : (
                filteredJobs.map((job) => (
                  <tr key={job.id} className="hover:bg-[#F7F9FD]/60 transition-colors">
                    {/* Job Title & Details */}
                    <td className="py-4 px-5">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#E8F0FF] text-[#1E5BE0] flex items-center justify-center shrink-0 mt-0.5">
                          <Briefcase className="w-5 h-5" />
                        </div>
                        <div>
                          <button
                            type="button"
                            onClick={() => setSelectedJobForView(job)}
                            className="text-left font-bold text-[#0B1F4B] text-[13px] hover:text-[#1E5BE0] transition cursor-pointer block"
                          >
                            {job.title}
                          </button>
                          {job.subCompanyName && (
                            <span className="text-[11px] font-medium text-[#6B7694] block mt-0.5">
                              Sub Company: <span className="font-semibold text-[#0B1F4B]">{job.subCompanyName}</span>
                            </span>
                          )}
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#6B7694] mt-1">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-[#1E5BE0]" /> {job.location}
                            </span>
                            <span>•</span>
                            <span className="px-2 py-0.2 rounded-md bg-[#F1F4F9] text-[#0B1F4B] font-medium">
                              {job.workMode}
                            </span>
                            <span>•</span>
                            <span>{job.jobType}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Experience */}
                    <td className="py-4 px-4 text-[#0B1F4B] font-medium">
                      {job.experience}
                    </td>

                    {/* Salary Package */}
                    <td className="py-4 px-4 font-bold text-[#0B1F4B]">
                      {formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency, job.salaryPeriod)}
                    </td>

                    {/* Posted & Expiry Date */}
                    <td className="py-4 px-4 text-[#6B7694]">
                      <div>{formatDate(job.postedDate)}</div>
                      {job.deadline && (
                        <div className="text-[10px] text-[#FF6B00] font-semibold mt-0.5">
                          Exp: {formatDate(job.deadline)}
                        </div>
                      )}
                    </td>

                    {/* Applicants Pill */}
                    <td className="py-4 px-4 text-center">
                      <Link
                        href={`/hr/applicants?jobId=${encodeURIComponent(job.id)}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#E8F0FF] text-[#1E5BE0] hover:bg-[#d8e6ff] transition cursor-pointer shadow-2xs hover:scale-105"
                        title={`View applicants for ${job.title}`}
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>{job.applicantsCount || 0}</span>
                      </Link>
                    </td>

                    {/* Status Badge */}
                    <td className="py-4 px-4 text-center">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-[11px] font-bold ${
                          job.status === "Published"
                            ? "bg-[#E8F8EF] text-[#22B573] border border-[#C6F0D8]"
                            : "bg-[#FFF0E6] text-[#FF6B00] border border-[#FFE0CC]"
                        }`}
                      >
                        {job.status}
                      </span>
                    </td>

                    {/* Actions Group */}
                    <td className="py-4 px-5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleViewJobDetails(job)}
                          className="p-2 rounded-[8px] text-[#6B7694] hover:text-[#1E5BE0] hover:bg-[#E8F0FF] transition cursor-pointer"
                          title="View Job Details in HR Portal"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {job.status !== "Closed" && (
                          <button
                            type="button"
                            onClick={() => handleOpenEditJob(job)}
                            className="p-2 rounded-[8px] text-[#6B7694] hover:text-[#1E5BE0] hover:bg-[#E8F0FF] transition cursor-pointer"
                            title="Edit Job Opening"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => toggleStatus(job.id)}
                          className={`p-2 rounded-[8px] transition cursor-pointer ${
                            job.status === "Published"
                              ? "text-[#6B7694] hover:text-[#FF6B00] hover:bg-[#FFF0E6]"
                              : "text-[#22B573] hover:bg-[#E8F8EF]"
                          }`}
                          title={job.status === "Published" ? "Pause Job" : "Publish Job"}
                        >
                          {job.status === "Published" ? (
                            <Pause className="w-4 h-4" />
                          ) : (
                            <Play className="w-4 h-4" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteJob(job.id, job.title)}
                          disabled={deletingId === job.id}
                          className="p-2 rounded-[8px] text-[#6B7694] hover:text-[#EF4444] hover:bg-rose-50 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                          title="Close Job"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Native APK Card List */}
        <div className="md:hidden divide-y divide-[#EEF1F7] p-3 space-y-3">
          {filteredJobs.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#6B7694]">
              No job postings found matching your search criteria.
            </div>
          ) : (
            filteredJobs.map((job) => (
              <div
                key={job.id}
                className="bg-[#F8FAFC] border border-[#E9EFF6] rounded-2xl p-4 space-y-3 shadow-2xs"
              >
                {/* Header: Title + Status */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#E8F0FF] text-[#1E5BE0] flex items-center justify-center shrink-0">
                      <Briefcase className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => handleViewJobDetails(job)}
                        className="text-left font-bold text-[#0B1F4B] text-sm hover:text-[#1E5BE0] transition truncate block"
                      >
                        {job.title}
                      </button>
                      {job.subCompanyName && (
                        <span className="text-[11px] font-medium text-[#6B7694] truncate block">
                          Sub Company: <span className="font-semibold text-[#0B1F4B]">{job.subCompanyName}</span>
                        </span>
                      )}
                      <div className="flex items-center gap-1.5 text-[11px] text-[#6B7694] mt-0.5">
                        <MapPin className="w-3 h-3 text-[#1E5BE0]" />
                        <span className="truncate">{job.location}</span>
                        <span>•</span>
                        <span>{job.workMode}</span>
                      </div>
                    </div>
                  </div>

                  <span
                    className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${
                      job.status === "Published"
                        ? "bg-[#E8F8EF] text-[#22B573] border border-[#C6F0D8]"
                        : "bg-[#FFF0E6] text-[#FF6B00] border border-[#FFE0CC]"
                    }`}
                  >
                    {job.status}
                  </span>
                </div>

                {/* Details pill row */}
                <div className="grid grid-cols-2 gap-2 bg-white rounded-xl p-2.5 border border-[#EEF1F7] text-xs">
                  <div>
                    <span className="text-[#6B7694] text-[10px] uppercase font-semibold block">Monthly Salary</span>
                    <span className="font-bold text-[#0B1F4B] text-[12px]">
                      {formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency, job.salaryPeriod)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#6B7694] text-[10px] uppercase font-semibold block">Experience</span>
                    <span className="font-medium text-[#0B1F4B] text-[12px]">{job.experience}</span>
                  </div>
                  <div>
                    <span className="text-[#6B7694] text-[10px] uppercase font-semibold block">Applicants</span>
                    <Link
                      href={`/hr/applicants?jobId=${encodeURIComponent(job.id)}`}
                      className="inline-flex items-center gap-1 font-bold text-[#1E5BE0] text-[12px] hover:underline"
                      title={`View applicants for ${job.title}`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>{job.applicantsCount || 0} applied</span>
                    </Link>
                  </div>
                  <div>
                    <span className="text-[#6B7694] text-[10px] uppercase font-semibold block">Posted / Expiry</span>
                    <span className="text-[#6B7694] text-[11px] block">{formatDate(job.postedDate)}</span>
                    {job.deadline && (
                      <span className="text-[#FF6B00] text-[10px] font-semibold block">
                        Exp: {formatDate(job.deadline)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions row */}
                <div className="flex items-center gap-2 pt-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleViewJobDetails(job)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 bg-[#E8F0FF] text-[#1E5BE0] active:bg-[#d8e6ff] rounded-xl text-xs font-bold"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View</span>
                  </button>

                  {job.status !== "Closed" && (
                    <button
                      type="button"
                      onClick={() => handleOpenEditJob(job)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 bg-slate-100 text-[#0B1F4B] active:bg-slate-200 rounded-xl text-xs font-bold border border-slate-200"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => toggleStatus(job.id)}
                    className={`inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl text-xs font-bold border transition ${
                      job.status === "Published"
                        ? "bg-amber-50 text-amber-700 border-amber-200"
                        : "bg-emerald-50 text-emerald-700 border-emerald-200"
                    }`}
                    title={job.status === "Published" ? "Pause Job" : "Publish Job"}
                  >
                    {job.status === "Published" ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>Publish</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteJob(job.id, job.title)}
                    disabled={deletingId === job.id}
                    className="inline-flex items-center justify-center p-2 text-rose-600 bg-rose-50 border border-rose-200 rounded-xl active:bg-rose-100 disabled:opacity-40"
                    title="Close Job"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Embedded Job Details Modal (Opens within HR portal without redirecting) */}
      <HRJobDetailsModal
        job={selectedJobForView}
        isOpen={Boolean(selectedJobForView)}
        onClose={() => setSelectedJobForView(null)}
        onEditJob={handleOpenEditJob}
        onToggleStatus={toggleStatus}
        onDeleteJob={deleteJob}
        isDeleting={deletingId === selectedJobForView?.id}
      />
    </div>
  );
}
