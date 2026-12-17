"use client";

import React, { useState, useEffect } from "react";
import { Company, CompanyPlanTier } from "@/types";
import {
  Building2,
  Check,
  X,
  ShieldAlert,
  Trash2,
  Eye,
  Search,
  ExternalLink,
  MapPin,
  Briefcase,
  AlertCircle,
  CheckCircle2,
  Filter,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  Phone,
  Mail,
  UserCheck,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { adminService, PaginatedResult } from "@/services/admin.service";
import { getCompanyLogoProxyUrl } from "@/lib/utils";
import {
  PLAN_TIER_DEFINITIONS,
  getPlanTierStyle,
  extractApiErrorMessage,
} from "@/lib/planEntitlements";

const KYC_DOC_TYPE_LABELS: Record<string, string> = {
  GST_CERTIFICATE: "GST Certificate",
  INCORPORATION_CERTIFICATE: "Incorporation Certificate",
  UDYAM_MSME: "Udyam / MSME",
  COMPANY_PAN: "Company PAN",
  SHOP_ESTABLISHMENT: "Shop & Establishment",
  OTHER: "Other Document",
};

function formatKycDocumentType(type?: string): string {
  if (!type) return "";
  return KYC_DOC_TYPE_LABELS[type] || type.replace(/_/g, " ");
}

export default function AdminHRClient({
  initialCompanies,
  initialData,
}: {
  initialCompanies?: Company[];
  initialData?: PaginatedResult<Company>;
}) {
  const initialList = initialData?.items || (Array.isArray(initialCompanies) ? initialCompanies : []);
  const [companies, setCompanies] = useState<Company[]>(initialList);
  const [tab, setTab] = useState<"Approved" | "Pending" | "Suspended" | "Rejected">("Approved");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(initialData?.page || 1);
  const [totalPages, setTotalPages] = useState(initialData?.totalPages || 1);
  const [totalCompanies, setTotalCompanies] = useState(initialData?.total || initialList.length);
  const [isLoading, setIsLoading] = useState(false);
  const [statusCounts, setStatusCounts] = useState<{
    Approved: number;
    Pending: number;
    Suspended: number;
    Rejected: number;
  }>({
    Approved: initialData?.total || 0,
    Pending: 0,
    Suspended: 0,
    Rejected: 0,
  });
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [rejectingCompanyId, setRejectingCompanyId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isSubmittingReject, setIsSubmittingReject] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [isLoadingKycDoc, setIsLoadingKycDoc] = useState(false);

  // Plan / Package upgrade modal state
  const [planModalCompany, setPlanModalCompany] = useState<Company | null>(null);
  const [planTierInput, setPlanTierInput] = useState<CompanyPlanTier>("QUICK_HIRE");
  const [planMaxJobsInput, setPlanMaxJobsInput] = useState<string>("3");
  const [planMaxCreditsInput, setPlanMaxCreditsInput] = useState<string>("75");
  const [planValidityDaysInput, setPlanValidityDaysInput] = useState<string>("30");
  const [planResetCycle, setPlanResetCycle] = useState<boolean>(true);
  const [isSavingPlan, setIsSavingPlan] = useState<boolean>(false);

  const openPlanModal = (comp: Company) => {
    setActionError("");
    const currentTier: CompanyPlanTier =
      (comp.planSummary?.planTier || comp.planTier || "FREE") as CompanyPlanTier;
    const defaultNextTier: CompanyPlanTier =
      currentTier === "FREE" ? "QUICK_HIRE" : currentTier;
    const def = PLAN_TIER_DEFINITIONS[defaultNextTier];

    setPlanModalCompany(comp);
    setPlanTierInput(defaultNextTier);
    setPlanMaxJobsInput(
      String(
        defaultNextTier === currentTier && comp.planSummary?.maxJobPosts
          ? comp.planSummary.maxJobPosts
          : def.maxJobPosts
      )
    );
    setPlanMaxCreditsInput(
      String(
        defaultNextTier === currentTier && comp.planSummary?.maxCandidateCredits
          ? comp.planSummary.maxCandidateCredits
          : def.maxCandidateCredits
      )
    );
    setPlanValidityDaysInput(
      String(
        defaultNextTier === currentTier && comp.planSummary?.validityDays
          ? comp.planSummary.validityDays
          : def.validityDays
      )
    );
    setPlanResetCycle(true);
  };

  const handleSelectPlanTierPreset = (tier: CompanyPlanTier) => {
    setPlanTierInput(tier);
    const def = PLAN_TIER_DEFINITIONS[tier];
    setPlanMaxJobsInput(String(def.maxJobPosts));
    setPlanMaxCreditsInput(String(def.maxCandidateCredits));
    setPlanValidityDaysInput(String(def.validityDays));
  };

  const handleSaveCompanyPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planModalCompany) return;
    setIsSavingPlan(true);
    setActionError("");
    try {
      const updated = await adminService.updateCompanyPlan(planModalCompany.id, {
        planTier: planTierInput,
        resetCycle: planResetCycle,
        maxJobPosts: Math.max(1, Number(planMaxJobsInput) || 1),
        maxCandidateCredits: Math.max(1, Number(planMaxCreditsInput) || 1),
        validityDays: Math.max(1, Number(planValidityDaysInput) || 1),
      });

      if (updated) {
        setCompanies((prev) =>
          prev.map((c) => (c.id === updated.id ? { ...c, ...updated } : c))
        );
        setSelectedCompany((prev) =>
          prev && prev.id === updated.id ? { ...prev, ...updated } : prev
        );
      }

      const planLabel = PLAN_TIER_DEFINITIONS[planTierInput].label;
      setActionSuccess(
        `Updated "${planModalCompany.name}" to ${planLabel} plan successfully.`
      );
      setPlanModalCompany(null);
      setTimeout(() => setActionSuccess(""), 4500);
    } catch (err: any) {
      setActionError(
        extractApiErrorMessage(err, "Failed to update company recruitment plan.")
      );
    } finally {
      setIsSavingPlan(false);
    }
  };

  const openCompanyReviewModal = async (comp: Company) => {
    setActionError("");
    setSelectedCompany(comp);
    const detailed = await adminService.getCompanyById(comp.id);
    if (detailed) {
      setSelectedCompany((prev) => (prev?.id === comp.id ? { ...comp, ...detailed } : prev));
    }
  };

  const handleViewKycDocument = async (companyId: string) => {
    setIsLoadingKycDoc(true);
    setActionError("");
    try {
      const res = await adminService.getCompanyKycDocumentUrl(companyId);
      if (res.downloadUrl) {
        window.open(res.downloadUrl, "_blank", "noopener,noreferrer");
      } else {
        setActionError("No KYC proof document uploaded by this company yet.");
      }
    } catch {
      setActionError("Failed to generate KYC document download link.");
    } finally {
      setIsLoadingKycDoc(false);
    }
  };

  const refreshStatusCounts = async () => {
    try {
      const [approvedRes, pendingRes, rejectedRes, suspendedRes] = await Promise.all([
        adminService.getCompanies({ status: "APPROVED", limit: 1 }),
        adminService.getCompanies({ status: "PENDING", limit: 1 }),
        adminService.getCompanies({ status: "REJECTED", limit: 1 }),
        adminService.getCompanies({ status: "SUSPENDED", limit: 1 }),
      ]);
      setStatusCounts({
        Approved: approvedRes?.total ?? 0,
        Pending: pendingRes?.total ?? 0,
        Rejected: rejectedRes?.total ?? 0,
        Suspended: suspendedRes?.total ?? 0,
      });
    } catch {
      // Keep existing on network failure
    }
  };

  const refreshCompanies = async (
    pageToFetch: number = page,
    statusToFetch: "Approved" | "Pending" | "Suspended" | "Rejected" = tab,
    search: string = searchQuery
  ) => {
    setIsLoading(true);
    try {
      const statusMap: Record<string, string> = {
        Pending: "PENDING",
        Approved: "APPROVED",
        Suspended: "SUSPENDED",
        Rejected: "REJECTED",
      };
      const res = await adminService.getCompanies({
        page: pageToFetch,
        limit: 10,
        status: statusMap[statusToFetch],
        search: search.trim() || undefined,
      });
      setCompanies(res.items);
      setTotalPages(res.totalPages);
      setTotalCompanies(res.total);
      setPage(res.page);
      setStatusCounts((prev) => ({
        ...prev,
        [statusToFetch]: res.total,
      }));
    } catch {
      // Keep existing on network failure
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshCompanies(page, tab, searchQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, tab]);

  useEffect(() => {
    refreshStatusCounts();
  }, []);

  // Debounce search so typing queries the whole database
  useEffect(() => {
    const timer = setTimeout(() => {
      refreshCompanies(1, tab, searchQuery);
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  const handleTabChange = (newTab: "Approved" | "Pending" | "Suspended" | "Rejected") => {
    if (tab === newTab) return;
    setTab(newTab);
    setPage(1);
  };

  const updateStatus = async (
    companyId: string,
    status: "Approved" | "Suspended" | "Pending" | "Reactivated"
  ) => {
    setActionError("");
    try {
      await adminService.updateCompanyStatus(companyId, status);
      await refreshCompanies();
      refreshStatusCounts();
      const nextUiStatus = status === "Reactivated" ? "Approved" : status;
      if (selectedCompany && selectedCompany.id === companyId) {
        setSelectedCompany({ ...selectedCompany, status: nextUiStatus });
      }
    } catch (err: any) {
      setActionError(err?.response?.data?.message || `Failed to update status to ${status}`);
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingCompanyId) return;
    if (!rejectionReason.trim() || rejectionReason.trim().length < 3) {
      setActionError("Rejection reason must be at least 3 characters.");
      return;
    }

    setIsSubmittingReject(true);
    setActionError("");
    try {
      await adminService.rejectCompany(rejectingCompanyId, rejectionReason.trim());
      await refreshCompanies();
      refreshStatusCounts();
      setRejectingCompanyId(null);
      setRejectionReason("");
      if (selectedCompany && selectedCompany.id === rejectingCompanyId) {
        setSelectedCompany({ ...selectedCompany, status: "Rejected", rejectionReason: rejectionReason.trim() });
      }
    } catch (err: any) {
      setActionError(err?.response?.data?.message || "Failed to reject company registration.");
    } finally {
      setIsSubmittingReject(false);
    }
  };

  const removeCompany = async (comp: Company) => {
    const isPending = comp.status === "Pending";
    const msg = isPending
      ? `Reject and remove "${comp.name}" from pending review?`
      : `Suspend "${comp.name}"? They will be moved to the Suspended tab.`;
    if (!confirm(msg)) return;

    setActionError("");
    try {
      if (isPending) {
        await adminService.rejectCompany(comp.id, "Removed by admin");
      } else {
        await adminService.updateCompanyStatus(comp.id, "Suspended");
      }
      await refreshCompanies();
      refreshStatusCounts();
      if (selectedCompany?.id === comp.id) setSelectedCompany(null);
    } catch (err: any) {
      setActionError(err?.response?.data?.message || "Failed to remove company.");
    }
  };

  const displayed = companies.filter((c) => {
    const statusMatches = !c.status || c.status.toLowerCase() === tab.toLowerCase();
    const q = searchQuery.toLowerCase().trim();
    if (!q) return statusMatches;
    return (
      statusMatches &&
      (c.name.toLowerCase().includes(q) ||
        c.industry?.toLowerCase().includes(q) ||
        c.location?.toLowerCase().includes(q) ||
        c.city?.toLowerCase().includes(q) ||
        c.state?.toLowerCase().includes(q) ||
        c.companyType?.toLowerCase().includes(q) ||
        c.gstNumber?.toLowerCase().includes(q) ||
        c.panNumber?.toLowerCase().includes(q) ||
        c.registrationNumber?.toLowerCase().includes(q) ||
        c.recruiterName?.toLowerCase().includes(q) ||
        c.hrDesignation?.toLowerCase().includes(q) ||
        c.hrEmail?.toLowerCase().includes(q) ||
        c.hrPhone?.toLowerCase().includes(q) ||
        c.hrWhatsapp?.toLowerCase().includes(q))
    );
  });

  return (
    <div className="p-4 sm:p-6 lg:p-7 space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-[14px] p-4 sm:p-7 border border-[#EEF1F7] shadow-[0_4px_14px_rgba(11,31,75,0.05)] bg-gradient-to-r from-[#FFF5EE] via-[#F4F8FF] to-[#E9F2FF] flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-[#0756A8] text-xs font-bold uppercase tracking-wider mb-2">
            <Building2 className="w-3.5 h-3.5" /> Corporate Partners Moderation
          </div>
          <h1 className="text-[20px] sm:text-[26px] font-bold text-[#0B1F4B] tracking-tight">
            HR & Company Management
          </h1>
          <p className="text-[12px] sm:text-[13px] text-[#6B7694] mt-1">
            Review partner registrations, verify official hiring credentials, approve corporate postings, and suspend accounts.
          </p>
        </div>

        {/* Responsive Counter Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full sm:w-auto p-2 bg-white rounded-xl border border-[#EEF1F7] shadow-sm shrink-0">
          <button
            type="button"
            onClick={() => handleTabChange("Approved")}
            className={`px-3 py-1.5 rounded-lg text-center transition cursor-pointer text-left sm:text-center ${
              tab === "Approved" ? "bg-emerald-100 ring-2 ring-[#22B573]" : "bg-emerald-50 hover:bg-emerald-100/70"
            } text-[#22B573]`}
          >
            <div className="text-base font-bold leading-none">{statusCounts.Approved}</div>
            <div className="text-[10px] font-semibold mt-0.5">Approved</div>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange("Pending")}
            className={`px-3 py-1.5 rounded-lg text-center transition cursor-pointer text-left sm:text-center ${
              tab === "Pending" ? "bg-amber-100 ring-2 ring-[#FF6B00]" : "bg-amber-50 hover:bg-amber-100/70"
            } text-[#FF6B00]`}
          >
            <div className="text-base font-bold leading-none">{statusCounts.Pending}</div>
            <div className="text-[10px] font-semibold mt-0.5">Pending</div>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange("Rejected")}
            className={`px-3 py-1.5 rounded-lg text-center transition cursor-pointer text-left sm:text-center ${
              tab === "Rejected" ? "bg-slate-200 ring-2 ring-slate-400" : "bg-slate-100 hover:bg-slate-200/70"
            } text-slate-700`}
          >
            <div className="text-base font-bold leading-none">{statusCounts.Rejected}</div>
            <div className="text-[10px] font-semibold mt-0.5">Rejected</div>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange("Suspended")}
            className={`px-3 py-1.5 rounded-lg text-center transition cursor-pointer text-left sm:text-center ${
              tab === "Suspended" ? "bg-rose-100 ring-2 ring-rose-500" : "bg-rose-50 hover:bg-rose-100/70"
            } text-rose-600`}
          >
            <div className="text-base font-bold leading-none">{statusCounts.Suspended}</div>
            <div className="text-[10px] font-semibold mt-0.5">Suspended</div>
          </button>
        </div>
      </div>

      {actionSuccess && (
        <div className="p-4 bg-emerald-50 text-emerald-800 text-xs font-semibold rounded-xl border border-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {actionError && (
        <div className="p-4 bg-rose-50 text-rose-700 text-xs font-medium rounded-xl border border-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Filter bar and Tabs */}
      <div className="bg-white rounded-[14px] border border-[#EEF1F7] shadow-[0_4px_14px_rgba(11,31,75,0.05)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Modern Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <button
            onClick={() => handleTabChange("Approved")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
              tab === "Approved"
                ? "bg-[#E3EEFF] text-[#1E5BE0] shadow-xs"
                : "text-[#6B7694] hover:bg-slate-50 hover:text-[#0B1F4B]"
            }`}
          >
            <span>Approved Partners</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-white font-black text-[#1E5BE0]">
              {statusCounts.Approved}
            </span>
          </button>
          <button
            onClick={() => handleTabChange("Pending")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
              tab === "Pending"
                ? "bg-[#FFE9D6] text-[#E8650A] shadow-xs"
                : "text-[#6B7694] hover:bg-slate-50 hover:text-[#0B1F4B]"
            }`}
          >
            <span>Pending Review</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-white font-black text-[#E8650A]">
              {statusCounts.Pending}
            </span>
          </button>
          <button
            onClick={() => handleTabChange("Rejected")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
              tab === "Rejected"
                ? "bg-slate-200 text-slate-800 shadow-xs"
                : "text-[#6B7694] hover:bg-slate-50 hover:text-[#0B1F4B]"
            }`}
          >
            <span>Rejected</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-white font-black text-slate-800">
              {statusCounts.Rejected}
            </span>
          </button>
          <button
            onClick={() => handleTabChange("Suspended")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
              tab === "Suspended"
                ? "bg-rose-100 text-rose-700 shadow-xs"
                : "text-[#6B7694] hover:bg-slate-50 hover:text-[#0B1F4B]"
            }`}
          >
            <span>Suspended</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-white font-black text-rose-700">
              {statusCounts.Suspended}
            </span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#6B7694] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search company, GSTIN, PAN, city, recruiter..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#F5F7FB] text-xs text-[#0B1F4B] placeholder-[#6B7694] pl-9 pr-3 py-2 rounded-xl border border-transparent focus:border-[#1E5BE0] focus:bg-white focus:outline-none transition-all"
          />
        </div>
      </div>

      {/* Styled Table Container (Responsive: Desktop Table + Mobile Cards) */}
      <div className="bg-white rounded-[14px] border border-[#EEF1F7] shadow-[0_4px_14px_rgba(11,31,75,0.05)] overflow-hidden">
        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F5F7FB] text-[12px] font-semibold text-[#6B7694] h-[48px]">
                <th className="px-5 py-3 rounded-l-lg">Company Profile</th>
                <th className="px-5 py-3">Recruiter Contact</th>
                <th className="px-5 py-3">Industry &amp; Location</th>
                <th className="px-5 py-3 text-center">Active Jobs</th>
                <th className="px-5 py-3 text-center">Compliance &amp; KYC</th>
                <th className="px-5 py-3 text-right rounded-r-lg">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1F7] text-[13px]">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#6B7694]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-7 h-7 border-2 border-[#1E5BE0] border-t-transparent rounded-full animate-spin" />
                      <span className="text-xs text-[#6B7694]">Loading companies...</span>
                    </div>
                  </td>
                </tr>
              ) : displayed.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#6B7694]">
                    <Building2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    No companies match your search or filter.
                  </td>
                </tr>
              ) : (
                displayed.map((comp) => (
                  <tr key={comp.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Profile */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0756A8] font-bold text-sm flex items-center justify-center shrink-0 border border-blue-100 shadow-2xs overflow-hidden">
                          {comp.id || comp.logo ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={comp.id ? getCompanyLogoProxyUrl(comp.id) : comp.logo}
                              alt={comp.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                const target = e.currentTarget as HTMLImageElement;
                                target.style.display = "none";
                                if (target.parentElement) {
                                  target.parentElement.innerText = comp.name.substring(0, 2).toUpperCase();
                                }
                              }}
                            />
                          ) : (
                            comp.name.substring(0, 2).toUpperCase()
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-[#0B1F4B] text-sm leading-snug">
                            {comp.name}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            {comp.companyType && (
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold">
                                {comp.companyType}
                              </span>
                            )}
                            {(comp.gstNumber || comp.panNumber || comp.registrationNumber || comp.hasKycDocument) && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-semibold border border-emerald-200/70">
                                <FileCheck2 className="w-3 h-3" />
                                KYC Submitted
                              </span>
                            )}
                          </div>
                          {comp.website && (
                            <a
                              href={comp.website}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] text-[#1E5BE0] hover:underline flex items-center gap-1 mt-0.5"
                            >
                              <span>{comp.website.replace("https://", "")}</span>
                              <ExternalLink className="w-3 h-3 text-[#1E5BE0]" />
                            </a>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Recruiter Contact */}
                    <td className="px-5 py-4 text-xs">
                      <div className="space-y-0.5 max-w-[220px]">
                        <div className="font-semibold text-[#0B1F4B] flex items-center gap-1.5 truncate">
                          <UserCheck className="w-3.5 h-3.5 text-[#1E5BE0] shrink-0" />
                          <span className="truncate">{comp.recruiterName || "Not specified"}</span>
                        </div>
                        {comp.hrDesignation && (
                          <div className="text-[11px] text-[#6B7694] truncate pl-5">
                            {comp.hrDesignation}
                          </div>
                        )}
                        {(comp.hrPhone || comp.hrWhatsapp) && (
                          <div className="text-[11px] text-[#0B1F4B] flex items-center gap-1.5 truncate pl-5">
                            <Phone className="w-3 h-3 text-emerald-600 shrink-0" />
                            <span className="truncate">
                              {comp.hrPhone || comp.hrWhatsapp}
                              {comp.hrPhone && comp.hrWhatsapp && comp.hrWhatsapp !== comp.hrPhone
                                ? ` • WA: ${comp.hrWhatsapp}`
                                : ""}
                            </span>
                          </div>
                        )}
                        {comp.hrEmail && (
                          <div className="text-[11px] text-[#6B7694] flex items-center gap-1.5 truncate pl-5">
                            <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{comp.hrEmail}</span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Industry & Location */}
                    <td className="px-5 py-4">
                      <div className="text-[#0B1F4B] font-medium">
                        {comp.industry || "Information Technology"}
                      </div>
                      <div className="text-xs text-[#6B7694] flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-[#6B7694] shrink-0" />
                        <span>
                          {[comp.city, comp.state].filter(Boolean).join(", ") || comp.location || "Pan-India"}
                        </span>
                      </div>
                    </td>

                    {/* Active Jobs */}
                    <td className="px-5 py-4 text-center font-bold text-[#0756A8]">
                      {comp.activeJobsCount ?? 0}
                    </td>

                    {/* Status */}
                    <td className="px-5 py-4 text-center">
                      <div className="inline-flex flex-col items-center gap-1">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-[11px] font-semibold ${
                            comp.status === "Approved"
                              ? "bg-[#D8F3E5] text-[#22B573]"
                              : comp.status === "Pending"
                              ? "bg-[#FFE9D6] text-[#E8650A]"
                              : "bg-[#FFE0E0] text-[#D93636]"
                          }`}
                        >
                          {comp.status}
                        </span>
                        {(() => {
                          const ps = comp.planSummary;
                          const pTier = (ps?.planTier || comp.planTier || "FREE") as CompanyPlanTier;
                          const pDef = PLAN_TIER_DEFINITIONS[pTier] || PLAN_TIER_DEFINITIONS.FREE;
                          const pStyle = getPlanTierStyle(pTier);
                          return (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${pStyle.badgeBg} ${pStyle.badgeText} ${pStyle.badgeBorder}`}
                              title="Active Recruitment Plan"
                            >
                              <ShieldCheck className="w-2.5 h-2.5 shrink-0" />
                              <span>{ps?.planLabel || pDef.label}</span>
                              {ps && (
                                <span className="opacity-75">
                                  ({ps.jobsUsed}/{ps.maxJobPosts})
                                </span>
                              )}
                            </span>
                          );
                        })()}
                        {comp.gstNumber && (
                          <span className="text-[10px] font-mono text-slate-500">
                            GST: {comp.gstNumber}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {comp.status === "Pending" && (
                          <>
                            <button
                              type="button"
                              onClick={() => updateStatus(comp.id, "Approved")}
                              className="bg-[#22B573] hover:bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition shadow-xs cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRejectingCompanyId(comp.id);
                                setRejectionReason("");
                                setActionError("");
                              }}
                              className="border border-rose-200 text-rose-600 hover:bg-rose-50 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          </>
                        )}

                        {comp.status === "Approved" && (
                          <button
                            type="button"
                            onClick={() => updateStatus(comp.id, "Suspended")}
                            className="border border-rose-200 text-rose-600 hover:bg-rose-50 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Suspend</span>
                          </button>
                        )}

                        {comp.status === "Suspended" && (
                          <button
                            type="button"
                            onClick={() => updateStatus(comp.id, "Reactivated")}
                            className="bg-[#1E5BE0] hover:bg-[#1548b8] text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                          >
                            <span>Re-activate</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => openPlanModal(comp)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-[#1E5BE0] text-[11px] font-bold transition cursor-pointer"
                          title="Upgrade or Change Recruitment Plan"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
                          <span>Plan</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openCompanyReviewModal(comp)}
                          className="p-1.5 text-slate-500 hover:text-[#1E5BE0] rounded-lg hover:bg-blue-50 transition cursor-pointer"
                          title="View Full Profile & KYC Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {(comp.status === "Pending" || comp.status === "Approved") && (
                          <button
                            type="button"
                            onClick={() => removeCompany(comp)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                            title={comp.status === "Pending" ? "Reject & Remove" : "Suspend Account"}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card List View (block md:hidden) */}
        <div className="block md:hidden divide-y divide-[#EEF1F7]">
          {isLoading ? (
            <div className="py-10 px-4 text-center">
              <div className="flex flex-col items-center justify-center gap-2">
                <div className="w-7 h-7 border-2 border-[#1E5BE0] border-t-transparent rounded-full animate-spin" />
                <span className="text-xs text-[#6B7694]">Loading companies...</span>
              </div>
            </div>
          ) : displayed.length === 0 ? (
            <div className="py-10 px-4 text-center text-[#6B7694]">
              <Building2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs">No companies match your search or filter.</p>
            </div>
          ) : (
            displayed.map((comp) => (
              <div key={comp.id} className="p-4 space-y-3">
                {/* Header: Logo, Name, Website, Status badge */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#0756A8] font-bold text-sm flex items-center justify-center shrink-0 border border-blue-100 shadow-2xs overflow-hidden">
                      {comp.id || comp.logo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={comp.id ? getCompanyLogoProxyUrl(comp.id) : comp.logo}
                          alt={comp.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            const target = e.currentTarget as HTMLImageElement;
                            target.style.display = "none";
                            if (target.parentElement) {
                              target.parentElement.innerText = comp.name.substring(0, 2).toUpperCase();
                            }
                          }}
                        />
                      ) : (
                        comp.name.substring(0, 2).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-[#0B1F4B] text-[15px] leading-snug truncate">
                        {comp.name}
                      </h4>
                      {comp.website && (
                        <a
                          href={comp.website}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] text-[#1E5BE0] hover:underline flex items-center gap-1 mt-0.5 truncate"
                        >
                          <span className="truncate">{comp.website.replace("https://", "")}</span>
                          <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                        </a>
                      )}
                    </div>
                  </div>

                  <span
                    className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${
                      comp.status === "Approved"
                        ? "bg-[#D8F3E5] text-[#22B573]"
                        : comp.status === "Pending"
                        ? "bg-[#FFE9D6] text-[#E8650A]"
                        : "bg-[#FFE0E0] text-[#D93636]"
                    }`}
                  >
                    {comp.status}
                  </span>
                </div>

                {/* Metadata Pills */}
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#6B7694]">
                  <span className="px-2 py-0.5 rounded-md bg-[#F1F4F9] text-[#0B1F4B] font-medium">
                    {comp.industry || "Information Technology"}
                  </span>
                  <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F1F4F9]">
                    <MapPin className="w-3 h-3 text-[#6B7694]" />
                    {comp.location || "Pan-India"}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#1E5BE0] font-semibold">
                    {comp.activeJobsCount ?? 0} Live Jobs
                  </span>
                  {(() => {
                    const ps = comp.planSummary;
                    const pTier = (ps?.planTier || comp.planTier || "FREE") as CompanyPlanTier;
                    const pDef = PLAN_TIER_DEFINITIONS[pTier] || PLAN_TIER_DEFINITIONS.FREE;
                    const pStyle = getPlanTierStyle(pTier);
                    return (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-bold ${pStyle.badgeBg} ${pStyle.badgeText} ${pStyle.badgeBorder}`}
                      >
                        <ShieldCheck className="w-3 h-3" />
                        {ps?.planLabel || pDef.label}
                        {ps ? ` (${ps.jobsUsed}/${ps.maxJobPosts})` : ""}
                      </span>
                    );
                  })()}
                  {comp.companyType && (
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                      {comp.companyType}
                    </span>
                  )}
                  {(comp.gstNumber || comp.panNumber || comp.registrationNumber || comp.hasKycDocument) && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold">
                      <FileCheck2 className="w-3 h-3" />
                      KYC Submitted
                    </span>
                  )}
                </div>

                {/* Recruiter Contact Summary (Mobile) */}
                {(comp.recruiterName || comp.hrPhone || comp.hrWhatsapp || comp.hrEmail) && (
                  <div className="p-2.5 rounded-xl bg-[#F8FAFD] border border-[#EEF1F7] text-[11px] space-y-1">
                    <div className="font-semibold text-[#0B1F4B] flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-[#1E5BE0] shrink-0" />
                      <span>
                        {comp.recruiterName || "Recruiter"}
                        {comp.hrDesignation ? ` • ${comp.hrDesignation}` : ""}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[#6B7694] pl-5">
                      {comp.hrPhone && <span>Mob: {comp.hrPhone}</span>}
                      {comp.hrWhatsapp && <span>WA: {comp.hrWhatsapp}</span>}
                      {comp.hrEmail && <span className="truncate">{comp.hrEmail}</span>}
                    </div>
                  </div>
                )}

                {/* Rejection Reason if any */}
                {comp.status === "Rejected" && comp.rejectionReason && (
                  <div className="p-2.5 bg-rose-50 rounded-lg text-[11px] text-rose-700 leading-snug border border-rose-100">
                    <span className="font-bold">Reason:</span> {comp.rejectionReason}
                  </div>
                )}

                {/* Actions row */}
                <div className="pt-2 border-t border-[#EEF1F7] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {comp.status === "Pending" && (
                      <>
                        <button
                          type="button"
                          onClick={() => updateStatus(comp.id, "Approved")}
                          className="bg-[#22B573] hover:bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition shadow-xs"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingCompanyId(comp.id);
                            setRejectionReason("");
                            setActionError("");
                          }}
                          className="border border-rose-200 text-rose-600 hover:bg-rose-50 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </>
                    )}

                    {comp.status === "Approved" && (
                      <button
                        type="button"
                        onClick={() => updateStatus(comp.id, "Suspended")}
                        className="border border-rose-200 text-rose-600 hover:bg-rose-50 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>Suspend</span>
                      </button>
                    )}

                    {comp.status === "Suspended" && (
                      <button
                        type="button"
                        onClick={() => updateStatus(comp.id, "Reactivated")}
                        className="bg-[#1E5BE0] hover:bg-[#1548b8] text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
                      >
                        <span>Re-activate</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1 ml-auto">
                    <button
                      type="button"
                      onClick={() => openPlanModal(comp)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50/70 text-[#1E5BE0] text-[11px] font-bold transition cursor-pointer"
                      title="Upgrade or Change Recruitment Plan"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
                      <span>Plan</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openCompanyReviewModal(comp)}
                      className="p-1.5 text-slate-500 hover:text-[#1E5BE0] rounded-lg hover:bg-blue-50 transition cursor-pointer"
                      title="View Full Profile & KYC Details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    {(comp.status === "Pending" || comp.status === "Approved") && (
                      <button
                        type="button"
                        onClick={() => removeCompany(comp)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                        title={comp.status === "Pending" ? "Reject & Remove" : "Suspend Account"}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Pagination Controls */}
        {totalCompanies > 0 && (
          <div className="p-4 sm:p-5 border-t border-[#EEF1F7] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-slate-50/50 rounded-b-xl">
            <span className="text-[#6B7694]">
              Showing <strong className="text-[#0B1F4B]">{(page - 1) * 10 + 1}</strong> to{" "}
              <strong className="text-[#0B1F4B]">{Math.min(page * 10, totalCompanies)}</strong> of{" "}
              <strong className="text-[#0B1F4B]">{totalCompanies}</strong> companies
            </span>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || isLoading}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E3E8F0] bg-white text-[#0B1F4B] font-medium hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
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
                    className={`w-7 h-7 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      page === pNum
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
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E3E8F0] bg-white text-[#0B1F4B] font-medium hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Full Company Profile Review Modal */}
      {selectedCompany && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
            <div className="sticky top-0 bg-white/95 backdrop-blur-md px-6 py-4 border-b border-slate-100 flex items-center justify-between z-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center font-bold text-[#0756A8] overflow-hidden">
                  {selectedCompany.id || selectedCompany.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedCompany.id ? getCompanyLogoProxyUrl(selectedCompany.id) : selectedCompany.logo}
                      alt={selectedCompany.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.currentTarget as HTMLImageElement;
                        target.style.display = "none";
                        if (target.parentElement) {
                          target.parentElement.innerText = selectedCompany.name.substring(0, 2).toUpperCase();
                        }
                      }}
                    />
                  ) : (
                    selectedCompany.name.slice(0, 2).toUpperCase()
                  )}
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#0B1F4B]">{selectedCompany.name}</h3>
                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full inline-block mt-0.5 ${
                    selectedCompany.status === "Approved"
                      ? "bg-emerald-100 text-emerald-700"
                      : selectedCompany.status === "Pending"
                      ? "bg-amber-100 text-amber-700"
                      : "bg-rose-100 text-rose-700"
                  }`}>
                    {selectedCompany.status}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCompany(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs text-slate-700">
              {selectedCompany.tagline && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 italic text-slate-600">
                  &ldquo;{selectedCompany.tagline}&rdquo;
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                <div className="p-3 bg-slate-50 rounded-xl">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Industry</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{selectedCompany.industry || "Information Technology"}</div>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Workforce Scale</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{selectedCompany.size || "100+ employees"}</div>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Location / HQ</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{selectedCompany.location || "Bengaluru, Karnataka"}</div>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Corporate Website</div>
                  <a
                    href={selectedCompany.website}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-[#1E5BE0] hover:underline mt-0.5 block truncate"
                  >
                    {selectedCompany.website || "N/A"}
                  </a>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">HR Desk Email</div>
                  <div className="font-semibold text-slate-900 mt-0.5 truncate">{selectedCompany.hrEmail || "recruitment@company.com"}</div>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Contact Phone</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{selectedCompany.hrPhone || "N/A"}</div>
                </div>
              </div>

              {/* Recruitment Package & Quota Status */}
              {(() => {
                const ps = selectedCompany.planSummary;
                const pTier = (ps?.planTier || selectedCompany.planTier || "FREE") as CompanyPlanTier;
                const pDef = PLAN_TIER_DEFINITIONS[pTier] || PLAN_TIER_DEFINITIONS.FREE;
                const pStyle = getPlanTierStyle(pTier);
                return (
                  <div className={`p-4 rounded-xl border ${pStyle.badgeBorder} bg-gradient-to-r ${pStyle.gradient} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Active Recruitment Package
                        </span>
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${pStyle.badgeBg} ${pStyle.badgeText} ${pStyle.badgeBorder}`}>
                          <ShieldCheck className="w-3 h-3" />
                          {ps?.planLabel || pDef.label}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-700 font-medium">
                        <span>
                          Jobs: <strong>{ps?.jobsUsed ?? 0} / {ps?.maxJobPosts ?? pDef.maxJobPosts}</strong>
                        </span>
                        <span>
                          Credits: <strong>{ps?.creditsUsed ?? 0} / {ps?.maxCandidateCredits ?? pDef.maxCandidateCredits}</strong>
                        </span>
                        <span>
                          Validity: <strong>{ps?.validityDays ?? pDef.validityDays} days/job</strong>
                        </span>
                        {ps?.planExpiresAt && (
                          <span>
                            {ps.isExpired ? "Expired:" : "Expires:"}{" "}
                            <strong>{new Date(ps.planExpiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</strong>
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openPlanModal(selectedCompany)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#e05e00] text-white text-xs font-bold shadow-xs transition cursor-pointer shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Upgrade / Change Plan</span>
                    </button>
                  </div>
                );
              })()}

              {/* Company KYC & Recruiter Verification Details */}
              <div className="p-4 rounded-xl border border-blue-100 bg-blue-50/40 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[11px] font-bold text-[#0B1F4B] uppercase tracking-wider">
                    Company KYC &amp; Legal Verification
                  </div>
                  {(selectedCompany.hasKycDocument || selectedCompany.kycDocumentName) && (
                    <button
                      type="button"
                      disabled={isLoadingKycDoc}
                      onClick={() => handleViewKycDocument(selectedCompany.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E5BE0] hover:bg-[#1548b8] text-white text-[11px] font-bold transition disabled:opacity-50 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {isLoadingKycDoc ? "Opening..." : "View / Download KYC Document"}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div className="p-2.5 bg-white rounded-lg border border-slate-100">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Company Type</div>
                    <div className="font-semibold text-slate-900 mt-0.5">{selectedCompany.companyType || "N/A"}</div>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-slate-100">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Recruiter &amp; Role</div>
                    <div className="font-semibold text-slate-900 mt-0.5 truncate">
                      {selectedCompany.recruiterName || "N/A"}
                      {selectedCompany.hrDesignation ? ` (${selectedCompany.hrDesignation})` : ""}
                    </div>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-slate-100">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">WhatsApp / Alt Phone</div>
                    <div className="font-semibold text-slate-900 mt-0.5 truncate">
                      {selectedCompany.hrWhatsapp || "N/A"}
                      {selectedCompany.hrAlternatePhone ? ` / ${selectedCompany.hrAlternatePhone}` : ""}
                    </div>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-slate-100">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">GSTIN</div>
                    <div className="font-semibold text-slate-900 mt-0.5">{selectedCompany.gstNumber || "Not provided"}</div>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-slate-100">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Company PAN</div>
                    <div className="font-semibold text-slate-900 mt-0.5">{selectedCompany.panNumber || "Not provided"}</div>
                  </div>
                  <div className="p-2.5 bg-white rounded-lg border border-slate-100">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">CIN / Udyam / Reg No.</div>
                    <div className="font-semibold text-slate-900 mt-0.5">{selectedCompany.registrationNumber || "Not provided"}</div>
                  </div>
                </div>

                {(selectedCompany.registeredAddress || selectedCompany.city || selectedCompany.state || selectedCompany.pincode) && (
                  <div className="p-2.5 bg-white rounded-lg border border-slate-100">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Registered Office Address</div>
                    <div className="font-medium text-slate-800 mt-0.5">
                      {[
                        selectedCompany.registeredAddress,
                        selectedCompany.city,
                        selectedCompany.state,
                        selectedCompany.pincode,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </div>
                  </div>
                )}

                {selectedCompany.kycDocumentName || selectedCompany.kycDocumentType ? (
                  <div className="text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-slate-100">
                    <span>
                      <strong className="text-slate-800">Proof Uploaded:</strong>{" "}
                      {selectedCompany.kycDocumentType
                        ? `[${formatKycDocumentType(selectedCompany.kycDocumentType)}] `
                        : ""}
                      {selectedCompany.kycDocumentName || "Uploaded Document"}
                    </span>
                    {selectedCompany.kycSubmittedAt && (
                      <span className="text-slate-400">
                        Submitted: {new Date(selectedCompany.kycSubmittedAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-500 bg-white px-3 py-2 rounded-lg border border-slate-100">
                    No KYC verification proof document uploaded yet.
                  </div>
                )}
              </div>

              <div>
                <div className="text-[11px] font-bold text-[#0B1F4B] uppercase tracking-wider mb-1.5">About Organization</div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 leading-relaxed text-slate-600">
                  {selectedCompany.about || selectedCompany.description || "No description provided."}
                </div>
              </div>

              {selectedCompany.culture && (
                <div>
                  <div className="text-[11px] font-bold text-[#0B1F4B] uppercase tracking-wider mb-1.5">Campus Work Culture & Fresher Onboarding</div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 leading-relaxed text-slate-600">
                    {selectedCompany.culture}
                  </div>
                </div>
              )}
            </div>

            <div className="sticky bottom-0 bg-slate-50 px-6 py-3.5 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] text-slate-500 font-medium">Joined: {selectedCompany.joinedDate}</span>
              <div className="flex items-center gap-2">
                {selectedCompany.status === "Pending" && (
                  <>
                    <button
                      type="button"
                      onClick={() => updateStatus(selectedCompany.id, "Approved")}
                      className="px-4 py-2 bg-[#22B573] hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
                    >
                      <Check className="w-3.5 h-3.5" /> Approve Registration
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRejectingCompanyId(selectedCompany.id);
                        setRejectionReason("");
                        setActionError("");
                      }}
                      className="px-4 py-2 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
                    >
                      <X className="w-3.5 h-3.5" /> Reject Registration
                    </button>
                  </>
                )}
                {selectedCompany.status === "Approved" && (
                  <button
                    type="button"
                    onClick={() => updateStatus(selectedCompany.id, "Suspended")}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" /> Suspend Account
                  </button>
                )}
                {selectedCompany.status === "Suspended" && (
                  <button
                    type="button"
                    onClick={() => updateStatus(selectedCompany.id, "Reactivated")}
                    className="px-4 py-2 bg-[#1E5BE0] hover:bg-[#1548b8] text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> Re-activate Account
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedCompany(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-100 rounded-xl text-xs font-semibold transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upgrade / Change Company Plan Modal */}
      {planModalCompany && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#FF6B00] flex items-center justify-center border border-orange-200 shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#0B1F4B]">
                    Upgrade / Assign Recruitment Plan
                  </h3>
                  <p className="text-xs text-[#6B7694] truncate max-w-[300px]">
                    {planModalCompany.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPlanModalCompany(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCompanyPlan} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#0B1F4B] mb-2">
                  Select Plan Tier
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(["FREE", "QUICK_HIRE", "PRO_HIRE", "ELITE_HIRE"] as CompanyPlanTier[]).map(
                    (tier) => {
                      const def = PLAN_TIER_DEFINITIONS[tier];
                      const selected = planTierInput === tier;
                      return (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => handleSelectPlanTierPreset(tier)}
                          className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                            selected
                              ? "border-[#FF6B00] bg-[#FFF5EE] ring-2 ring-[#FF6B00]/20"
                              : "border-slate-200 bg-white hover:border-blue-300"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-[#0B1F4B]">{def.label}</span>
                            <span className="text-[11px] font-bold text-[#FF6B00]">
                              {def.priceLabel}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#6B7694] mt-1 leading-snug">
                            {def.maxJobPosts} jobs &bull; {def.maxCandidateCredits} credits &bull; {def.validityDays}d
                          </p>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1">
                    Max Job Posts
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    required
                    value={planMaxJobsInput}
                    onChange={(e) => setPlanMaxJobsInput(e.target.value)}
                    className="w-full bg-[#F8FAFD] border border-slate-200 text-[#0B1F4B] px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1">
                    Candidate Credits
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50000}
                    required
                    value={planMaxCreditsInput}
                    onChange={(e) => setPlanMaxCreditsInput(e.target.value)}
                    className="w-full bg-[#F8FAFD] border border-slate-200 text-[#0B1F4B] px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1">
                    Validity (Days)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    required
                    value={planValidityDaysInput}
                    onChange={(e) => setPlanValidityDaysInput(e.target.value)}
                    className="w-full bg-[#F8FAFD] border border-slate-200 text-[#0B1F4B] px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={planResetCycle}
                  onChange={(e) => setPlanResetCycle(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-[#FF6B00] focus:ring-[#FF6B00]"
                />
                <span className="text-[11px] text-slate-700 leading-snug">
                  <strong className="block text-[#0B1F4B]">Reset usage counters for new cycle</strong>
                  Resets <code className="text-[10px]">jobsUsed</code> and{" "}
                  <code className="text-[10px]">creditsUsed</code> back to 0 starting today.
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPlanModalCompany(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-100 rounded-xl text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingPlan}
                  className="px-4 py-2 bg-[#FF6B00] hover:bg-[#e05e00] text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isSavingPlan ? "Activating..." : "Save & Activate Plan"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Confirmation & Reason Modal */}
      {rejectingCompanyId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 text-rose-600 mb-4">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center border border-rose-100 shrink-0">
                <ShieldAlert className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Reject Company Registration</h3>
                <p className="text-xs text-slate-500">Provide an official reason for company rejection</p>
              </div>
            </div>

            <form onSubmit={handleConfirmReject} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Rejection Reason *
                </label>
                <textarea
                  required
                  rows={4}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. Incomplete corporate verification documents or invalid official website..."
                  className="w-full bg-[#F8FAFD] border border-slate-200 text-slate-900 text-xs p-3 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 resize-none leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setRejectingCompanyId(null);
                    setRejectionReason("");
                  }}
                  className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-100 rounded-xl text-xs font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReject}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                >
                  {isSubmittingReject ? "Rejecting..." : "Confirm Rejection"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
