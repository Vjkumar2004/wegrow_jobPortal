"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { AdminLayout } from "@/layouts/AdminLayout";
import {
  Users,
  Briefcase,
  GraduationCap,
  Sparkles,
  Search,
  Download,
  Filter,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Trash2,
  RefreshCw,
  Printer,
  X,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Building2,
  Award,
  ChevronDown,
} from "lucide-react";
import {
  jobFairService,
  JobFairRegistration,
  JobFairListResponse,
} from "@/services/jobfair.service";

const STATUS_COLORS: Record<string, string> = {
  REGISTERED: "bg-blue-50 text-blue-700 border-blue-200",
  SHORTLISTED: "bg-amber-50 text-amber-700 border-amber-200",
  INTERVIEWED: "bg-purple-50 text-purple-700 border-purple-200",
  SELECTED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REJECTED: "bg-rose-50 text-rose-700 border-rose-200",
};

const ALL_ROLES = [
  "Junior Developer",
  "Digital Marketing",
  "Video Editor",
  "Graphic Designer",
  "Trainer",
];

export default function AdminJobFairPage() {
  const [data, setData] = useState<JobFairListResponse>({
    items: [],
    pagination: { page: 1, limit: 20, total: 0, totalPages: 1 },
    summary: { totalRegistered: 0, working: 0, freshers: 0, shortlisted: 0 },
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>("");
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [filterWork, setFilterWork] = useState<string>("");
  const [filterRole, setFilterRole] = useState<string>("");
  const [page, setPage] = useState<number>(1);

  // Selected Candidate Modal
  const [selectedCandidate, setSelectedCandidate] = useState<JobFairRegistration | null>(null);
  const [modalNotes, setModalNotes] = useState<string>("");
  const [savingNotes, setSavingNotes] = useState<boolean>(false);

  const fetchRegistrations = async () => {
    setLoading(true);
    try {
      const res = await jobFairService.getRegistrations({
        page,
        limit: 20,
        search: search.trim() || undefined,
        status: filterStatus || undefined,
        role: filterRole || undefined,
        isWorking: filterWork === "working" ? true : filterWork === "fresher" ? false : undefined,
      });
      setData(res);
    } catch (err) {
      console.error("Failed to fetch job fair registrations:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRegistrations();
  }, [page, filterStatus, filterWork, filterRole]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchRegistrations();
  };

  // Status Update
  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      const updated = await jobFairService.updateRegistration(id, { status: newStatus });
      setData((prev) => ({
        ...prev,
        items: prev.items.map((it) => (it.id === id ? { ...it, status: updated.status } : it)),
      }));
      if (selectedCandidate && selectedCandidate.id === id) {
        setSelectedCandidate((prev) => (prev ? { ...prev, status: updated.status } : null));
      }
    } catch (err) {
      alert("Failed to update status");
    }
  };

  // Save Notes
  const handleSaveNotes = async () => {
    if (!selectedCandidate) return;
    setSavingNotes(true);
    try {
      const updated = await jobFairService.updateRegistration(selectedCandidate.id, {
        notes: modalNotes,
      });
      setSelectedCandidate(updated);
      setData((prev) => ({
        ...prev,
        items: prev.items.map((it) => (it.id === updated.id ? updated : it)),
      }));
    } catch (err) {
      alert("Failed to save notes");
    } finally {
      setSavingNotes(false);
    }
  };

  // Delete Candidate
  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this candidate registration?")) return;
    try {
      await jobFairService.deleteRegistration(id);
      setData((prev) => ({
        ...prev,
        items: prev.items.filter((it) => it.id !== id),
        pagination: { ...prev.pagination, total: Math.max(0, prev.pagination.total - 1) },
      }));
      if (selectedCandidate?.id === id) {
        setSelectedCandidate(null);
      }
    } catch (err) {
      alert("Failed to delete registration");
    }
  };

  // CSV Export
  const handleExportCSV = async () => {
    try {
      const allItems = await jobFairService.exportRegistrations();
      if (allItems.length === 0) {
        alert("No registrations to export.");
        return;
      }

      const headers = [
        "Reg No",
        "Full Name",
        "Phone",
        "WhatsApp",
        "Email",
        "Address",
        "Working Status",
        "Current Company",
        "Current Designation",
        "Experience",
        "Current CTC",
        "Not Working Reason",
        "Interested Roles",
        "Status",
        "Registration Date",
      ];

      const rows = allItems.map((c) => [
        `"${c.registrationNo}"`,
        `"${c.fullName.replace(/"/g, '""')}"`,
        `"${c.phone}"`,
        `"${c.whatsapp}"`,
        `"${c.email}"`,
        `"${c.address.replace(/"/g, '""')}"`,
        `"${c.isWorking ? "Working" : "Fresher / Not Working"}"`,
        `"${(c.currentCompany || "").replace(/"/g, '""')}"`,
        `"${(c.currentDesignation || "").replace(/"/g, '""')}"`,
        `"${c.totalExperience || ""}"`,
        `"${c.currentSalary || ""}"`,
        `"${(c.notWorkingReason || "").replace(/"/g, '""')}"`,
        `"${c.interestedRoles.join(", ")}"`,
        `"${c.status}"`,
        `"${new Date(c.createdAt).toLocaleDateString()}"`,
      ]);

      const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `WeGrow_JobFair_Registrations_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      alert("Failed to export registrations");
    }
  };

  const openCandidateModal = (candidate: JobFairRegistration) => {
    setSelectedCandidate(candidate);
    setModalNotes(candidate.notes || "");
  };

  return (
    <AdminLayout>
      <div className="p-4 sm:p-6 lg:p-7 space-y-6">
        {/* Banner */}
        <div className="relative overflow-hidden rounded-2xl p-5 sm:p-7 border border-[#EEF1F7] shadow-xs bg-gradient-to-r from-[#FFF5EE] via-[#F4F8FF] to-[#E9F2FF] flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-[#0052B4] text-xs font-bold uppercase tracking-wider mb-2">
              <Award className="w-3.5 h-3.5" /> Job Fair Portal Desk
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F4B] tracking-tight">
              Job Fair Registrations
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Screen candidate entries, filter by roles & working experience, view registration slips, and export to CSV.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Link
              href="/jobfair"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-[#0052B4] hover:bg-blue-50 text-xs font-bold transition shadow-xs"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Public Form (/jobfair)</span>
            </Link>

            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0052B4] hover:bg-[#004090] text-white text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* 4 Metrics Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold">Total Candidates</span>
              <Users className="w-4 h-4 text-[#0052B4]" />
            </div>
            <div className="text-2xl font-black text-[#0B1F4B]">
              {data.summary.totalRegistered}
            </div>
            <span className="text-[11px] text-slate-400 font-medium">Job Fair Registrations</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold">Currently Working</span>
              <Briefcase className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-black text-[#0B1F4B]">
              {data.summary.working}
            </div>
            <span className="text-[11px] text-slate-400 font-medium">Experienced Candidates</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold">Freshers / Seeking</span>
              <GraduationCap className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-black text-[#0B1F4B]">
              {data.summary.freshers}
            </div>
            <span className="text-[11px] text-slate-400 font-medium">Entry-Level Candidates</span>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-bold">Shortlisted</span>
              <Sparkles className="w-4 h-4 text-purple-500" />
            </div>
            <div className="text-2xl font-black text-[#0B1F4B]">
              {data.summary.shortlisted}
            </div>
            <span className="text-[11px] text-slate-400 font-medium">Selected for Rounds</span>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, phone, email, reg no, company..."
              className="w-full bg-[#F5F8FC] border border-slate-200 rounded-xl pl-9 pr-3.5 py-2 text-xs text-[#0B1F4B] focus:border-[#0052B4] focus:outline-none transition"
            />
          </form>

          {/* Dropdown Filters */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Work Status Filter */}
            <select
              value={filterWork}
              onChange={(e) => {
                setFilterWork(e.target.value);
                setPage(1);
              }}
              className="bg-[#F5F8FC] border border-slate-200 text-xs text-slate-700 px-3 py-2 rounded-xl focus:outline-none cursor-pointer font-medium"
            >
              <option value="">All Experience</option>
              <option value="working">Currently Working</option>
              <option value="fresher">Freshers / Not Working</option>
            </select>

            {/* Role Filter */}
            <select
              value={filterRole}
              onChange={(e) => {
                setFilterRole(e.target.value);
                setPage(1);
              }}
              className="bg-[#F5F8FC] border border-slate-200 text-xs text-slate-700 px-3 py-2 rounded-xl focus:outline-none cursor-pointer font-medium"
            >
              <option value="">All Roles</option>
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            {/* Candidate Status Filter */}
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setPage(1);
              }}
              className="bg-[#F5F8FC] border border-slate-200 text-xs text-slate-700 px-3 py-2 rounded-xl focus:outline-none cursor-pointer font-medium"
            >
              <option value="">All Statuses</option>
              <option value="REGISTERED">Registered</option>
              <option value="SHORTLISTED">Shortlisted</option>
              <option value="INTERVIEWED">Interviewed</option>
              <option value="SELECTED">Selected</option>
              <option value="REJECTED">Rejected</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                setFilterStatus("");
                setFilterWork("");
                setFilterRole("");
                setPage(1);
                fetchRegistrations();
              }}
              className="p-2 border border-slate-200 hover:bg-slate-100 rounded-xl text-slate-600 transition"
              title="Reset Filters"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Candidate Registrations Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFD] border-b border-slate-200 text-slate-600 text-xs font-bold uppercase tracking-wider">
                  <th className="p-3.5 sm:px-4">Reg No</th>
                  <th className="p-3.5 sm:px-4">Candidate</th>
                  <th className="p-3.5 sm:px-4">Work Status</th>
                  <th className="p-3.5 sm:px-4">Interested Roles</th>
                  <th className="p-3.5 sm:px-4">Status</th>
                  <th className="p-3.5 sm:px-4 text-center">Registered</th>
                  <th className="p-3.5 sm:px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-slate-400">
                      Loading candidate registrations...
                    </td>
                  </tr>
                ) : data.items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-slate-400">
                      No registrations found matching the filters.
                    </td>
                  </tr>
                ) : (
                  data.items.map((candidate) => (
                    <tr key={candidate.id} className="hover:bg-[#F9FBFE] transition">
                      {/* Reg No */}
                      <td className="p-3.5 sm:px-4 font-black text-[#0052B4]">
                        {candidate.registrationNo}
                      </td>

                      {/* Candidate Name & Contact */}
                      <td className="p-3.5 sm:px-4">
                        <div className="font-bold text-[#0B1F4B] text-sm">{candidate.fullName}</div>
                        <div className="flex items-center gap-2 text-slate-500 text-[11px] mt-0.5">
                          <span>{candidate.phone}</span>
                          <span>•</span>
                          <span>{candidate.email}</span>
                        </div>
                      </td>

                      {/* Work Status */}
                      <td className="p-3.5 sm:px-4">
                        {candidate.isWorking ? (
                          <div>
                            <span className="font-bold text-slate-700">{candidate.currentDesignation || "Employee"}</span>
                            <div className="text-[11px] text-slate-500">
                              {candidate.currentCompany} {candidate.totalExperience ? `(${candidate.totalExperience})` : ""}
                            </div>
                          </div>
                        ) : (
                          <div>
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-200">
                              Fresher / Available
                            </span>
                            {candidate.notWorkingReason && (
                              <div className="text-[11px] text-slate-400 mt-0.5 truncate max-w-[150px]">
                                {candidate.notWorkingReason}
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Interested Roles */}
                      <td className="p-3.5 sm:px-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {candidate.interestedRoles.map((role, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-md bg-blue-50 text-[#0052B4] font-semibold text-[10px] border border-blue-200"
                            >
                              {role}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="p-3.5 sm:px-4">
                        <select
                          value={candidate.status}
                          onChange={(e) => handleStatusChange(candidate.id, e.target.value)}
                          className={`text-xs font-bold px-2.5 py-1 rounded-full border cursor-pointer focus:outline-none ${
                            STATUS_COLORS[candidate.status] || "bg-slate-100 text-slate-700 border-slate-200"
                          }`}
                        >
                          <option value="REGISTERED">Registered</option>
                          <option value="SHORTLISTED">Shortlisted</option>
                          <option value="INTERVIEWED">Interviewed</option>
                          <option value="SELECTED">Selected</option>
                          <option value="REJECTED">Rejected</option>
                        </select>
                      </td>

                      {/* Registered Date */}
                      <td className="p-3.5 sm:px-4 text-center text-slate-500 text-[11px]">
                        {new Date(candidate.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>

                      {/* Actions */}
                      <td className="p-3.5 sm:px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openCandidateModal(candidate)}
                            className="p-1.5 rounded-lg border border-slate-200 text-[#0052B4] hover:bg-blue-50 transition"
                            title="View Full Registration Slip"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(candidate.id)}
                            className="p-1.5 rounded-lg border border-slate-200 text-rose-500 hover:bg-rose-50 transition"
                            title="Delete Registration"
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

          {/* Pagination */}
          {data.pagination.totalPages > 1 && (
            <div className="p-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <div>
                Showing page {data.pagination.page} of {data.pagination.totalPages} ({data.pagination.total} registrations)
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= data.pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        {/* CANDIDATE DETAILS MODAL (Exact Flyer Layout View) */}
        {selectedCandidate && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
              {/* Modal Top Bar */}
              <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-black px-3 py-1 rounded-full bg-blue-100 text-[#0052B4]">
                    {selectedCandidate.registrationNo}
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-[#0B1F4B]">
                    Candidate Registration Slip
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-white text-xs font-semibold flex items-center gap-1 transition"
                    title="Print Slip"
                  >
                    <Printer className="w-4 h-4" />
                    <span className="hidden sm:inline">Print</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedCandidate(null)}
                    className="p-2 rounded-xl text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-5 sm:p-7 overflow-y-auto space-y-6">
                {/* Header branding */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                  <div className="flex items-center gap-3">
                    <img
                      src="/wegrow-jobz-logo.png"
                      alt="WeGrow JobZ"
                      className="h-10 w-auto object-contain"
                    />
                    <div>
                      <div className="text-xs font-black text-[#0052B4]">WeGrow Skill Campus</div>
                      <div className="text-[10px] text-slate-400">Job Fair Candidate Application</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Status</span>
                    <span className={`text-xs font-bold px-3 py-0.5 rounded-full border ${STATUS_COLORS[selectedCandidate.status]}`}>
                      {selectedCandidate.status}
                    </span>
                  </div>
                </div>

                {/* 1. Personal Details */}
                <div className="border border-blue-200 rounded-2xl p-4 bg-white space-y-3">
                  <div className="text-xs font-bold text-[#0052B4] flex items-center gap-1.5 border-b border-slate-100 pb-2">
                    <Users className="w-4 h-4" /> 1. Personal Details
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Full Name</span>
                      <span className="font-bold text-[#0B1F4B] text-sm">{selectedCandidate.fullName}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Phone / WhatsApp</span>
                      <span className="font-bold text-[#0B1F4B]">
                        {selectedCandidate.phone} {selectedCandidate.whatsapp ? `(WA: ${selectedCandidate.whatsapp})` : ""}
                      </span>
                    </div>
                    {selectedCandidate.altPhone && (
                      <div>
                        <span className="text-slate-400 block text-[11px]">Alt Phone</span>
                        <span className="font-bold text-[#0B1F4B]">{selectedCandidate.altPhone}</span>
                      </div>
                    )}
                    <div>
                      <span className="text-slate-400 block text-[11px]">Email ID</span>
                      <span className="font-bold text-[#0B1F4B]">{selectedCandidate.email}</span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-slate-400 block text-[11px]">Address</span>
                      <span className="font-medium text-slate-700">{selectedCandidate.address}</span>
                    </div>
                  </div>
                </div>

                {/* 2. Education Details */}
                <div className="border border-blue-200 rounded-2xl p-4 bg-white space-y-3">
                  <div className="text-xs font-bold text-[#0052B4] flex items-center gap-1.5 border-b border-slate-100 pb-2">
                    <GraduationCap className="w-4 h-4" /> 2. Education Details
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#FFF4E8] text-[#0B1F4B] text-[11px] font-bold border border-orange-200">
                          <th className="p-2 border-r border-orange-200">Level</th>
                          <th className="p-2 border-r border-orange-200">Course / Degree</th>
                          <th className="p-2 border-r border-orange-200">Institution</th>
                          <th className="p-2 border-r border-orange-200 text-center">Year</th>
                          <th className="p-2 text-center">% / CGPA</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Array.isArray(selectedCandidate.education) && selectedCandidate.education.length > 0 ? (
                          selectedCandidate.education.map((edu, idx) => (
                            <tr key={idx} className="border border-slate-200">
                              <td className="p-2 font-bold text-slate-700 bg-slate-50 border-r border-slate-200">
                                {edu.level}
                              </td>
                              <td className="p-2 border-r border-slate-200">{edu.course || "—"}</td>
                              <td className="p-2 border-r border-slate-200">{edu.institution || "—"}</td>
                              <td className="p-2 border-r border-slate-200 text-center">{edu.yearOfPassing || "—"}</td>
                              <td className="p-2 text-center font-bold text-[#0052B4]">{edu.percentage || "—"}</td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={5} className="p-3 text-center text-slate-400">
                              No education records provided.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 3 & 4: Working & Roles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Working Details */}
                  <div className="border border-blue-200 rounded-2xl p-4 bg-white space-y-2">
                    <div className="text-xs font-bold text-[#0052B4] flex items-center gap-1.5 border-b border-slate-100 pb-2">
                      <Briefcase className="w-4 h-4" /> 3. Current Working Details
                    </div>
                    <div className="text-xs space-y-1.5 pt-1">
                      <div>
                        <span className="text-slate-400 text-[11px]">Currently Working: </span>
                        <span className="font-bold text-[#0B1F4B]">
                          {selectedCandidate.isWorking ? "Yes" : "No"}
                        </span>
                      </div>
                      {selectedCandidate.isWorking ? (
                        <>
                          <div>
                            <span className="text-slate-400 text-[11px]">Company: </span>
                            <span className="font-bold text-[#0B1F4B]">{selectedCandidate.currentCompany || "—"}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 text-[11px]">Designation: </span>
                            <span className="font-bold text-[#0B1F4B]">{selectedCandidate.currentDesignation || "—"}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 text-[11px]">Experience: </span>
                            <span className="font-bold text-[#0B1F4B]">{selectedCandidate.totalExperience || "—"}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 text-[11px]">Current Salary: </span>
                            <span className="font-bold text-[#0B1F4B]">{selectedCandidate.currentSalary || "—"}</span>
                          </div>
                        </>
                      ) : (
                        <div>
                          <span className="text-slate-400 text-[11px]">Reason / Status: </span>
                          <span className="font-medium text-slate-700">
                            {selectedCandidate.notWorkingReason || "Fresher"}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Interested Roles */}
                  <div className="border border-blue-200 rounded-2xl p-4 bg-white space-y-2">
                    <div className="text-xs font-bold text-[#0052B4] flex items-center gap-1.5 border-b border-slate-100 pb-2">
                      <Sparkles className="w-4 h-4" /> 4. Interested Roles
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-2">
                      {selectedCandidate.interestedRoles.map((role, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-xl bg-blue-50 text-[#0052B4] font-bold text-xs border border-blue-200"
                        >
                          {role}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Admin Internal Notes */}
                <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/70 space-y-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Admin Interviewer / Screening Notes:
                  </label>
                  <textarea
                    rows={3}
                    value={modalNotes}
                    onChange={(e) => setModalNotes(e.target.value)}
                    placeholder="Add interview feedback, screening remarks, salary expectations, or interview round status..."
                    className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-[#0B1F4B] focus:border-[#0052B4] focus:outline-none"
                  />
                  <div className="flex items-center justify-end pt-1">
                    <button
                      type="button"
                      onClick={handleSaveNotes}
                      disabled={savingNotes}
                      className="px-4 py-2 bg-[#0052B4] hover:bg-[#004090] text-white rounded-xl text-xs font-bold transition cursor-pointer disabled:opacity-50"
                    >
                      {savingNotes ? "Saving..." : "Save Notes"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

