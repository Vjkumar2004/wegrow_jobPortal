"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { AdminLayout } from "@/layouts/AdminLayout";
import {
  adminService,
  CompanySizeOption,
  SubCompanyJob,
  LegacySubCompanyJob,
  ExistingSubCompanyOption,
  CreateSubCompanyJobPayload,
  SubCompanyApplicationItem,
} from "@/services/admin.service";
import { HiringStage, HiringType } from "@/types";
import { formatDate, formatSalary, getCompanyLogoUrl, getCompanyLogoProxyUrl } from "@/lib/utils";
import HiringFlowSection, { HiringFlowMode } from "@/components/hr/HiringFlowSection";
import { HiringTypePill } from "@/components/jobs/HiringTypeBadge";
import Portal from "@/components/common/Portal";
import {
  JobCategoryToggle,
  isInternshipCategory,
} from "@/components/common/JobCategoryToggle";
import { BenefitsSelector } from "@/components/common/BenefitsSelector";
import {
  Building2,
  Plus,
  Search,
  Loader2,
  CheckCircle2,
  AlertCircle,
  MapPin,
  Users,
  Briefcase,
  IndianRupee,
  Pencil,
  Trash2,
  Pause,
  Play,
  Upload,
  X,
  FileText,
  Download,
  Mail,
  Phone,
  GraduationCap,
  Sparkles,
  Check,
  Calendar,
  ArrowRightLeft,
  ArrowLeft,
} from "lucide-react";

const EXPERIENCE_OPTIONS = [
  { label: "Fresher (0 - 1 yr)", value: "Fresher (0 - 1 yr)", min: 0, max: 1 },
  { label: "0 - 2 yrs", value: "0 - 2 yrs", min: 0, max: 2 },
  { label: "1 - 3 yrs", value: "1 - 3 yrs", min: 1, max: 3 },
  { label: "2 - 4 yrs", value: "2 - 4 yrs", min: 2, max: 4 },
  { label: "3 - 5 yrs", value: "3 - 5 yrs", min: 3, max: 5 },
  { label: "5+ yrs", value: "5+ yrs", min: 5, max: null },
  { label: "Internship Only", value: "Internship Only", min: 0, max: 0 },
];

const POPULAR_BENEFITS = [
  "Monthly Salary + Incentives",
  "PF & ESI / Insurance",
  "Paid Leave & Weekly Off",
  "Training Provided",
  "Performance Bonus",
  "Travel / Fuel Allowance",
];

const DEFAULT_STAGES: HiringStage[] = [
  { step: "01", title: "Apply Online", desc: "Profile & resume screening" },
  { step: "02", title: "Interview Round", desc: "HR & role fit evaluation" },
  { step: "03", title: "Offer & Joining", desc: "Final selection & onboarding" },
];

const COMPANY_SIZE_OPTIONS: Array<{ value: CompanySizeOption; label: string }> = [
  { value: "SIZE_1_10", label: "1-10 Employees" },
  { value: "SIZE_11_50", label: "11-50 Employees" },
  { value: "SIZE_51_200", label: "51-200 Employees" },
  { value: "SIZE_201_500", label: "201-500 Employees" },
  { value: "SIZE_500_PLUS", label: "500+ Employees" },
];

const APP_STATUS_OPTIONS: Array<{
  value: "UNDER_REVIEW" | "SHORTLISTED" | "INTERVIEW" | "SELECTED" | "REJECTED";
  label: string;
}> = [
  { value: "UNDER_REVIEW", label: "Under Review" },
  { value: "SHORTLISTED", label: "Shortlisted" },
  { value: "INTERVIEW", label: "Interview" },
  { value: "SELECTED", label: "Selected" },
  { value: "REJECTED", label: "Rejected" },
];

function resolveExpValue(min?: number, max?: number | null): string {
  const m = min ?? 0;
  if (m === 0 && max === 0) return "Internship Only";
  if (m === 0 && max === 1) return "Fresher (0 - 1 yr)";
  if (m === 0 && max === 2) return "0 - 2 yrs";
  if (m === 1 && max === 3) return "1 - 3 yrs";
  if (m === 2 && max === 4) return "2 - 4 yrs";
  if (m === 3 && max === 5) return "3 - 5 yrs";
  if (m >= 5) return "5+ yrs";
  return "Fresher (0 - 1 yr)";
}

function mapFrontendHiringType(raw?: "TELEPHONIC" | "ONLINE" | "DIRECT_INTERVIEW" | null): HiringType {
  if (raw === "TELEPHONIC") return "Telephonic";
  if (raw === "ONLINE") return "Online";
  return "Direct Interview";
}

function mapBackendHiringType(val: HiringType): "TELEPHONIC" | "ONLINE" | "DIRECT_INTERVIEW" {
  if (val === "Telephonic") return "TELEPHONIC";
  if (val === "Online") return "ONLINE";
  return "DIRECT_INTERVIEW";
}

function getAppStatusBadgeStyle(status: string): string {
  switch (status) {
    case "SHORTLISTED":
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
    case "INTERVIEW":
      return "bg-blue-50 text-[#1E5BE0] border-blue-200";
    case "SELECTED":
      return "bg-[#E8F8EF] text-[#22B573] border-[#C6F0D8]";
    case "REJECTED":
      return "bg-rose-50 text-rose-600 border-rose-200";
    case "UNDER_REVIEW":
      return "bg-amber-50 text-amber-700 border-amber-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

function AdminSubCompanyJobsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState<"jobs" | "legacy" | "applications">(() => {
    const t = searchParams?.get("tab");
    if (t === "legacy" || t === "applications" || t === "jobs") return t;
    return "jobs";
  });

  // Jobs state
  const [jobs, setJobs] = useState<SubCompanyJob[]>([]);
  const [totalJobs, setTotalJobs] = useState(0);
  const [publishedJobs, setPublishedJobs] = useState(0);
  const [totalAppsCount, setTotalAppsCount] = useState(0);
  const [legacyCount, setLegacyCount] = useState(0);
  const [isLoadingJobs, setIsLoadingJobs] = useState(true);
  const [jobSearch, setJobSearch] = useState("");
  const [jobStatusFilter, setJobStatusFilter] = useState("ALL");

  // Legacy HR Sub-Company jobs state (can be edited & moved to Admin Sub-Company Jobs)
  const [legacyJobs, setLegacyJobs] = useState<LegacySubCompanyJob[]>([]);
  const [isLoadingLegacy, setIsLoadingLegacy] = useState(false);
  const [legacySearch, setLegacySearch] = useState("");
  const [isConvertingLegacy, setIsConvertingLegacy] = useState(false);
  const [applyToAllSameSubCompany, setApplyToAllSameSubCompany] = useState(true);

  // Separate Candidate Applications state
  const [applications, setApplications] = useState<SubCompanyApplicationItem[]>([]);
  const [appStats, setAppStats] = useState({ total: 0, shortlisted: 0, interview: 0, selected: 0 });
  const [isLoadingApps, setIsLoadingApps] = useState(false);
  const [appSearch, setAppSearch] = useState("");
  const [appStatusFilter, setAppStatusFilter] = useState("ALL");
  const [selectedJobFilter, setSelectedJobFilter] = useState(() => searchParams?.get("jobId") || "");

  // Keep activeTab & jobId synced with browser URL history so browser Back returns to previous Sub-Company tab
  useEffect(() => {
    const urlTab = searchParams?.get("tab");
    const nextTab: "jobs" | "legacy" | "applications" =
      urlTab === "legacy" || urlTab === "applications" ? urlTab : "jobs";
    const nextJobId = searchParams?.get("jobId") || "";
    setActiveTab(nextTab);
    setSelectedJobFilter(nextJobId);
  }, [searchParams]);

  const navigateToTab = useCallback(
    (tab: "jobs" | "legacy" | "applications", jobId: string = "") => {
      setActiveTab(tab);
      setSelectedJobFilter(jobId);

      const params = new URLSearchParams();
      if (tab !== "jobs") params.set("tab", tab);
      if (tab === "applications" && jobId) params.set("jobId", jobId);

      const qs = params.toString();
      const targetUrl = qs ? `${pathname}?${qs}` : pathname;
      router.push(targetUrl, { scroll: false });
    },
    [pathname, router]
  );

  // Existing DB Sub-Companies list (for picking without re-uploading logo)
  const [existingCompanies, setExistingCompanies] = useState<ExistingSubCompanyOption[]>([]);
  const [selectedExistingCompanyId, setSelectedExistingCompanyId] = useState("");
  const [isUsingSavedLogo, setIsUsingSavedLogo] = useState(false);

  // Add/Edit Modal Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<SubCompanyJob | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [companyName, setCompanyName] = useState("");
  const [companyLogoStorageKey, setCompanyLogoStorageKey] = useState<string | null>(null);
  const [companyLogoPreview, setCompanyLogoPreview] = useState<string>("");
  const [companyIndustry, setCompanyIndustry] = useState("");
  const [companySize, setCompanySize] = useState<CompanySizeOption | "">("");
  const [companyWebsite, setCompanyWebsite] = useState("");
  const [companyAbout, setCompanyAbout] = useState("");

  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [workMode, setWorkMode] = useState<"ON_SITE" | "REMOTE" | "HYBRID">("ON_SITE");
  const [employmentType, setEmploymentType] = useState<
    "FULL_TIME" | "PART_TIME" | "INTERNSHIP" | "CONTRACT"
  >("FULL_TIME");
  const [experienceLabel, setExperienceLabel] = useState("Fresher (0 - 1 yr)");
  const [openings, setOpenings] = useState("1");
  const [discloseSalary, setDiscloseSalary] = useState(true);
  const [salaryMin, setSalaryMin] = useState("15000");
  const [salaryMax, setSalaryMax] = useState("25000");
  const [deadline, setDeadline] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [eligibility, setEligibility] = useState("");
  const [description, setDescription] = useState("");
  const [responsibilities, setResponsibilities] = useState("");
  const [requirements, setRequirements] = useState("");
  const [selectedBenefits, setSelectedBenefits] = useState<string[]>([
    "Monthly Salary + Incentives",
  ]);
  const [status, setStatus] = useState<"PUBLISHED" | "DRAFT">("PUBLISHED");

  // Hiring Flow / Interview Type
  const [hiringFlowMode, setHiringFlowMode] = useState<HiringFlowMode>("hiringType");
  const [hiringType, setHiringType] = useState<HiringType>("Direct Interview");
  const [hiringStages, setHiringStages] = useState<HiringStage[]>(DEFAULT_STAGES);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchJobs = useCallback(async () => {
    setIsLoadingJobs(true);
    try {
      const res = await adminService.listSubCompanyJobs({
        search: jobSearch,
        status: jobStatusFilter,
        limit: 50,
      });
      setJobs(res.items || []);
      setTotalJobs(res.total || 0);
      setPublishedJobs(res.publishedCount || 0);
      setTotalAppsCount(res.totalApplicationsCount || 0);
      if (typeof res.legacyCount === "number") {
        setLegacyCount(res.legacyCount);
      }
    } catch {
      showToast("error", "Failed to load sub-company jobs.");
    } finally {
      setIsLoadingJobs(false);
    }
  }, [jobSearch, jobStatusFilter]);

  const fetchLegacyJobs = useCallback(async () => {
    setIsLoadingLegacy(true);
    try {
      const res = await adminService.listLegacySubCompanyJobs(legacySearch);
      setLegacyJobs(res.items || []);
      if (!legacySearch.trim()) {
        setLegacyCount(res.total || 0);
      }
    } catch {
      showToast("error", "Failed to load existing HR sub-company jobs.");
    } finally {
      setIsLoadingLegacy(false);
    }
  }, [legacySearch]);

  const fetchApplications = useCallback(async () => {
    setIsLoadingApps(true);
    try {
      const res = await adminService.listSubCompanyApplications({
        search: appSearch,
        status: appStatusFilter,
        jobId: selectedJobFilter || undefined,
        limit: 50,
      });
      setApplications(res.items || []);
      setAppStats(res.stats || { total: 0, shortlisted: 0, interview: 0, selected: 0 });
    } catch {
      showToast("error", "Failed to load sub-company candidate applications.");
    } finally {
      setIsLoadingApps(false);
    }
  }, [appSearch, appStatusFilter, selectedJobFilter]);

  const fetchExistingCompanies = useCallback(async () => {
    try {
      const items = await adminService.listExistingSubCompanies();
      setExistingCompanies(items);
    } catch {
      // ignore background list fetch failure
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchJobs();
    }, 200);
    return () => clearTimeout(t);
  }, [fetchJobs]);

  useEffect(() => {
    fetchExistingCompanies();
  }, [fetchExistingCompanies]);

  useEffect(() => {
    if (activeTab === "applications") {
      const t = setTimeout(() => {
        fetchApplications();
      }, 200);
      return () => clearTimeout(t);
    }
    if (activeTab === "legacy") {
      const t = setTimeout(() => {
        fetchLegacyJobs();
      }, 200);
      return () => clearTimeout(t);
    }
  }, [activeTab, fetchApplications, fetchLegacyJobs]);

  const resetModalForm = () => {
    setEditingJob(null);
    setIsConvertingLegacy(false);
    setApplyToAllSameSubCompany(true);
    setSelectedExistingCompanyId("");
    setIsUsingSavedLogo(false);
    setCompanyName("");
    setCompanyLogoStorageKey(null);
    setCompanyLogoPreview("");
    setCompanyIndustry("");
    setCompanySize("");
    setCompanyWebsite("");
    setCompanyAbout("");
    setTitle("");
    setLocation("");
    setWorkMode("ON_SITE");
    setEmploymentType("FULL_TIME");
    setExperienceLabel("Fresher (0 - 1 yr)");
    setOpenings("1");
    setDiscloseSalary(true);
    setSalaryMin("15000");
    setSalaryMax("25000");
    setDeadline("");
    setSkillsText("");
    setEligibility("");
    setDescription("");
    setResponsibilities("");
    setRequirements("");
    setSelectedBenefits(["Monthly Salary + Incentives"]);
    setStatus("PUBLISHED");
    setHiringFlowMode("hiringType");
    setHiringType("Direct Interview");
    setHiringStages(DEFAULT_STAGES);
  };

  const applyExistingCompany = (comp: ExistingSubCompanyOption) => {
    setSelectedExistingCompanyId(comp.id);
    setCompanyName(comp.name);
    setCompanyLogoStorageKey(comp.logoStorageKey || null);
    setCompanyLogoPreview(comp.logoUrl || "");
    setIsUsingSavedLogo(Boolean(comp.logoStorageKey || comp.logoUrl));
    setCompanyIndustry(comp.industry || "");
    setCompanySize(comp.companySize || "");
    setCompanyWebsite(comp.website || "");
    setCompanyAbout(comp.about || "");
    if (!location.trim() && comp.location) {
      setLocation(comp.location);
    }
  };

  const handleCompanyNameInputChange = (nextName: string) => {
    setCompanyName(nextName);
    const trimmed = nextName.trim().toLowerCase();
    const match = trimmed
      ? existingCompanies.find((c) => c.name.trim().toLowerCase() === trimmed)
      : undefined;

    if (match) {
      setSelectedExistingCompanyId(match.id);
      if (!companyLogoStorageKey && !companyLogoPreview && (match.logoStorageKey || match.logoUrl)) {
        setCompanyLogoStorageKey(match.logoStorageKey || null);
        setCompanyLogoPreview(match.logoUrl || "");
        setIsUsingSavedLogo(true);
      }
      if (!companyIndustry.trim() && match.industry) setCompanyIndustry(match.industry);
      if (!companySize && match.companySize) setCompanySize(match.companySize);
      if (!companyWebsite.trim() && match.website) setCompanyWebsite(match.website);
      if (!companyAbout.trim() && match.about) setCompanyAbout(match.about);
    } else if (selectedExistingCompanyId) {
      setSelectedExistingCompanyId("");
      setIsUsingSavedLogo(false);
    }
  };

  const openCreateModal = () => {
    resetModalForm();
    fetchExistingCompanies();
    setIsModalOpen(true);
  };

  const openEditModal = (job: SubCompanyJob) => {
    setIsConvertingLegacy(false);
    setEditingJob(job);
    setSelectedExistingCompanyId(job.company?.id || "");
    setIsUsingSavedLogo(Boolean(job.company?.logoStorageKey || job.company?.logoUrl));
    setCompanyName(job.company?.name || "");
    setCompanyLogoStorageKey(job.company?.logoStorageKey || null);
    setCompanyLogoPreview(
      job.company?.logoUrl || getCompanyLogoUrl(job.company, job.company?.id) || ""
    );
    setCompanyIndustry(job.company?.industry || "");
    setCompanySize(job.company?.companySize || "");
    setCompanyWebsite(job.company?.website || "");
    setCompanyAbout(job.company?.about || "");
    setTitle(job.title || "");
    setLocation(job.location || "");
    setWorkMode(job.workMode || "ON_SITE");
    setEmploymentType((job.employmentType as any) || "FULL_TIME");
    setExperienceLabel(resolveExpValue(job.minExperience, job.maxExperience));
    setOpenings(String(job.openings || 1));

    const hasSal = Boolean(job.isSalaryDisclosed && (job.salaryMin != null || job.salaryMax != null));
    setDiscloseSalary(hasSal);
    setSalaryMin(job.salaryMin != null ? String(job.salaryMin) : "");
    setSalaryMax(job.salaryMax != null ? String(job.salaryMax) : "");
    setDeadline(job.deadline ? new Date(job.deadline).toISOString().slice(0, 10) : "");
    setSkillsText((job.jobSkills || []).map((s) => s.skill.name).join(", "));
    setEligibility(job.eligibility || "");
    setDescription(job.description || "");
    setResponsibilities(job.responsibilities || "");
    setRequirements(job.requirements || "");
    setSelectedBenefits(job.benefits || []);
    setStatus(job.status === "DRAFT" ? "DRAFT" : "PUBLISHED");

    if (job.hiringType) {
      setHiringFlowMode("hiringType");
      setHiringType(mapFrontendHiringType(job.hiringType));
      setHiringStages(DEFAULT_STAGES);
    } else if (Array.isArray(job.hiringStages) && job.hiringStages.length > 0) {
      setHiringFlowMode("stages");
      setHiringStages(
        job.hiringStages.map((s, idx) => ({
          step: s.step || String(idx + 1).padStart(2, "0"),
          title: s.title,
          desc: s.desc || "",
        }))
      );
    } else {
      setHiringFlowMode("hiringType");
      setHiringType("Direct Interview");
      setHiringStages(DEFAULT_STAGES);
    }

    setIsModalOpen(true);
  };

  const openConvertLegacyModal = (job: LegacySubCompanyJob) => {
    setIsConvertingLegacy(true);
    setApplyToAllSameSubCompany(true);
    setEditingJob(job);
    setSelectedExistingCompanyId("");
    setIsUsingSavedLogo(
      Boolean(job.matchedSubCompany?.logoStorageKey || job.matchedSubCompany?.logoUrl)
    );
    setCompanyName(job.subCompanyName || "");
    setCompanyLogoStorageKey(job.matchedSubCompany?.logoStorageKey || null);
    setCompanyLogoPreview(job.matchedSubCompany?.logoUrl || "");
    setCompanyIndustry(job.matchedSubCompany?.industry || "");
    setCompanySize(job.matchedSubCompany?.companySize || "");
    setCompanyWebsite(job.matchedSubCompany?.website || "");
    setCompanyAbout(job.matchedSubCompany?.about || "");
    setTitle(job.title || "");
    setLocation(job.location || "");
    setWorkMode(job.workMode || "ON_SITE");
    setEmploymentType((job.employmentType as any) || "FULL_TIME");
    setExperienceLabel(resolveExpValue(job.minExperience, job.maxExperience));
    setOpenings(String(job.openings || 1));

    const hasSal = Boolean(
      job.isSalaryDisclosed &&
        ((job.salaryMin != null && job.salaryMin > 0) ||
          (job.salaryMax != null && job.salaryMax > 0))
    );
    setDiscloseSalary(hasSal);
    setSalaryMin(job.salaryMin != null && job.salaryMin > 0 ? String(job.salaryMin) : "");
    setSalaryMax(job.salaryMax != null && job.salaryMax > 0 ? String(job.salaryMax) : "");
    setDeadline(job.deadline ? new Date(job.deadline).toISOString().slice(0, 10) : "");
    setSkillsText((job.jobSkills || []).map((s) => s.skill.name).join(", "));
    setEligibility(job.eligibility || "");
    setDescription(job.description || "");
    setResponsibilities(job.responsibilities || "");
    setRequirements(job.requirements || "");
    setSelectedBenefits(job.benefits || []);
    setStatus(job.status === "DRAFT" ? "DRAFT" : "PUBLISHED");

    if (job.hiringType) {
      setHiringFlowMode("hiringType");
      setHiringType(mapFrontendHiringType(job.hiringType));
      setHiringStages(DEFAULT_STAGES);
    } else if (Array.isArray(job.hiringStages) && job.hiringStages.length > 0) {
      setHiringFlowMode("stages");
      setHiringStages(
        job.hiringStages.map((s, idx) => ({
          step: s.step || String(idx + 1).padStart(2, "0"),
          title: s.title,
          desc: s.desc || "",
        }))
      );
    } else {
      setHiringFlowMode("hiringType");
      setHiringType("Direct Interview");
      setHiringStages(DEFAULT_STAGES);
    }

    setIsModalOpen(true);
  };

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingLogo(true);
    try {
      const res = await adminService.uploadSubCompanyLogo(file);
      setCompanyLogoStorageKey(res.logoStorageKey);
      setCompanyLogoPreview(res.previewUrl);
      showToast("success", "Company logo uploaded!");
    } catch (err: any) {
      showToast(
        "error",
        err?.response?.data?.message || err?.message || "Failed to upload logo image."
      );
    } finally {
      setIsUploadingLogo(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    setIsUsingSavedLogo(false);
    }
  };

  const handleFillSampleTemplate = () => {
    const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    setCompanyName("Krishna Motors");
    setCompanyIndustry("Automobile & Dealership");
    setCompanySize("SIZE_11_50");
    setCompanyAbout("Authorized two-wheeler and four-wheeler dealership & service center.");
    setTitle("Service Advisor (சர்வீஸ் அட்வைசர்)");
    setLocation("Sivakasi, Tamil Nadu");
    setWorkMode("ON_SITE");
    setEmploymentType("FULL_TIME");
    setExperienceLabel("Fresher (0 - 1 yr)");
    setOpenings("2");
    setDiscloseSalary(true);
    setSalaryMin("15000");
    setSalaryMax("22000");
    setDeadline(nextMonth);
    setSkillsText("Customer Handling, Service Billing, Basic Computer Knowledge");
    setEligibility("Any Degree / Diploma with good communication skills");
    setDescription(
      "We are hiring Service Advisors for Krishna Motors Sivakasi branch. Handle customer vehicle intake, job card preparation, and service delivery coordination."
    );
    setResponsibilities(
      "Greet customers and inspect vehicle service needs\nPrepare job cards and service cost estimates\nCoordinate with technicians for timely delivery"
    );
    setRequirements(
      "Two-wheeler driving license preferred\nGood Tamil & basic English communication"
    );
    setHiringFlowMode("hiringType");
    setHiringType("Direct Interview");
    showToast("success", "Sample template filled! Upload a logo if needed and submit.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsedMin = discloseSalary && salaryMin.trim() !== "" ? Number(salaryMin) : null;
    const parsedMax = discloseSalary && salaryMax.trim() !== "" ? Number(salaryMax) : null;

    if (parsedMin !== null && parsedMax !== null && parsedMax < parsedMin) {
      showToast("error", "Max Monthly Salary cannot be less than Min Monthly Salary.");
      return;
    }

    const expConfig =
      EXPERIENCE_OPTIONS.find((opt) => opt.value === experienceLabel) || EXPERIENCE_OPTIONS[0];

    const payload: CreateSubCompanyJobPayload = {
      companyName: companyName.trim(),
      companyLogoStorageKey: companyLogoStorageKey || null,
      companyLogoUrl:
        !companyLogoStorageKey && companyLogoPreview && /^https?:\/\//i.test(companyLogoPreview)
          ? companyLogoPreview
          : null,
      companyIndustry: companyIndustry.trim() || null,
      companySize: companySize || null,
      companyWebsite: companyWebsite.trim() || null,
      companyAbout: companyAbout.trim() || null,
      title: title.trim(),
      location: location.trim(),
      workMode,
      employmentType,
      openings: Math.max(1, Number(openings) || 1),
      minExperience: expConfig.min,
      maxExperience: expConfig.max,
      salaryMin: parsedMin,
      salaryMax: parsedMax,
      isSalaryDisclosed: discloseSalary && (parsedMin !== null || parsedMax !== null),
      deadline: deadline || null,
      skills: skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      eligibility: eligibility.trim() || null,
      description: description.trim(),
      responsibilities: responsibilities.trim() || null,
      requirements: requirements.trim() || null,
      benefits: selectedBenefits,
      hiringType:
        hiringFlowMode === "hiringType" ? mapBackendHiringType(hiringType) : null,
      hiringStages:
        hiringFlowMode === "stages"
          ? hiringStages.map((s) => ({ step: s.step, title: s.title, desc: s.desc }))
          : null,
      status,
    };

    setIsSubmitting(true);
    try {
      if (editingJob) {
        await adminService.updateSubCompanyJob(editingJob.id, {
          ...payload,
          ...(isConvertingLegacy ? { applyToAllSameSubCompany } : {}),
        });
        showToast(
          "success",
          isConvertingLegacy
            ? applyToAllSameSubCompany
              ? "Moved this & all matching sub-company jobs to Admin Sub-Company Jobs!"
              : "Moved to Admin Sub-Company Jobs & updated!"
            : "Sub-company job updated successfully!"
        );
      } else {
        await adminService.createSubCompanyJob(payload);
        showToast("success", "Sub-company job uploaded! Company name & logo are now live.");
      }
      setIsModalOpen(false);
      resetModalForm();
      fetchJobs();
      fetchExistingCompanies();
      if (isConvertingLegacy) {
        fetchLegacyJobs();
      }
    } catch (err: any) {
      const apiErr = err?.response?.data;
      const details = Array.isArray(apiErr?.error?.details)
        ? apiErr.error.details.map((d: any) => d?.message).filter(Boolean).join(" | ")
        : "";
      showToast(
        "error",
        details || apiErr?.message || err?.message || "Failed to save sub-company job."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleJobStatus = async (job: SubCompanyJob) => {
    const nextStatus = job.status === "PUBLISHED" ? "PAUSED" : "PUBLISHED";
    setBusyId(job.id);
    try {
      await adminService.updateSubCompanyJobStatus(job.id, nextStatus);
      showToast("success", `"${job.title}" is now ${nextStatus}.`);
      fetchJobs();
    } catch {
      showToast("error", "Failed to update job status.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteJob = async (job: SubCompanyJob) => {
    if (!confirm(`Delete sub-company job "${job.title}" (${job.company.name})?`)) return;
    setBusyId(job.id);
    try {
      await adminService.deleteSubCompanyJob(job.id);
      showToast("success", `Deleted "${job.title}".`);
      fetchJobs();
    } catch (err: any) {
      showToast(
        "error",
        err?.response?.data?.message || "Could not delete job (close or pause it if candidates applied)."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenApplicantsForJob = (jobId: string) => {
    navigateToTab("applications", jobId);
  };

  const handleApplicationStatusChange = async (
    applicationId: string,
    newStatus: "UNDER_REVIEW" | "SHORTLISTED" | "INTERVIEW" | "SELECTED" | "REJECTED"
  ) => {
    setBusyId(applicationId);
    try {
      await adminService.updateSubCompanyApplicationStatus(applicationId, newStatus);
      showToast("success", "Candidate application status updated!");
      fetchApplications();
    } catch {
      showToast("error", "Failed to update application status.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadResume = async (resumeId: string) => {
    setBusyId(resumeId);
    try {
      const res = await adminService.getSubCompanyCandidateResumeDownloadUrl(resumeId);
      if (res?.downloadUrl) {
        window.open(res.downloadUrl, "_blank", "noopener,noreferrer");
      }
    } catch {
      showToast("error", "Failed to open candidate resume.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminLayout>
      <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">
        {/* Toast Alert */}
        {toast && (
          <div
            className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl shadow-xl border text-xs font-semibold flex items-center gap-2.5 ${
              toast.type === "success"
                ? "bg-[#0B1F4B] text-white border-emerald-400/30"
                : "bg-rose-600 text-white border-rose-400/30"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-[#22B573] shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-white shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-[#1E5BE0] text-[11px] font-bold border border-blue-200 mb-2">
              <Building2 className="w-3.5 h-3.5" />
              <span>Sub-Company Recruitment &amp; Applicant Studio</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F4B]">
              Sub-Company Jobs &amp; Candidate Applications
            </h1>
            <p className="text-xs sm:text-sm text-[#6B7694] mt-1">
              Add sub-companies with their own company logo, monthly salary &amp; interview type, and review all candidate applications separately here.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#e55f00] text-white text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer self-start md:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Add Sub Company</span>
          </button>
        </div>

        {/* KPI Cards + Section Switcher */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-3 bg-white rounded-2xl border border-[#EEF1F7] p-4 flex items-center gap-3.5 shadow-2xs">
            <div className="w-11 h-11 rounded-xl bg-[#E8F0FF] text-[#1E5BE0] flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#6B7694] uppercase tracking-wider">
                Sub-Company Postings
              </div>
              <div className="text-xl font-extrabold text-[#0B1F4B]">
                {totalJobs}{" "}
                <span className="text-xs font-semibold text-[#22B573]">
                  ({publishedJobs} Live)
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigateToTab("applications")}
            className="lg:col-span-3 bg-white rounded-2xl border border-[#EEF1F7] hover:border-[#1E5BE0] p-4 flex items-center gap-3.5 shadow-2xs text-left transition cursor-pointer"
          >
            <div className="w-11 h-11 rounded-xl bg-[#FFF0E6] text-[#FF6B00] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#6B7694] uppercase tracking-wider">
                Candidate Applications
              </div>
              <div className="text-xl font-extrabold text-[#0B1F4B]">
                {totalAppsCount}
              </div>
            </div>
          </button>

          <div className="lg:col-span-6 bg-white rounded-2xl border border-[#EEF1F7] p-2 flex flex-wrap sm:flex-nowrap items-center gap-1.5 shadow-2xs">
            <button
              type="button"
              onClick={() => navigateToTab("jobs")}
              className={`flex-1 h-full py-2.5 px-3 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                activeTab === "jobs"
                  ? "bg-[#1E5BE0] text-white shadow-xs"
                  : "text-[#6B7694] hover:bg-[#F7F9FD]"
              }`}
            >
              <Briefcase className="w-3.5 h-3.5 shrink-0" />
              <span>Sub-Company Jobs</span>
            </button>
            <button
              type="button"
              onClick={() => navigateToTab("legacy")}
              className={`flex-1 h-full py-2.5 px-3 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                activeTab === "legacy"
                  ? "bg-[#FF6B00] text-white shadow-xs"
                  : "text-[#6B7694] hover:bg-[#F7F9FD]"
              }`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Existing HR Sub-Company ({legacyCount})</span>
            </button>
            <button
              type="button"
              onClick={() => navigateToTab("applications")}
              className={`flex-1 h-full py-2.5 px-3 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                activeTab === "applications"
                  ? "bg-[#1E5BE0] text-white shadow-xs"
                  : "text-[#6B7694] hover:bg-[#F7F9FD]"
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>Applications ({totalAppsCount})</span>
            </button>
          </div>
        </div>

        {/* ============================================================== */}
        {/* TAB 1: SUB-COMPANY JOB POSTINGS                                */}
        {/* ============================================================== */}
        {activeTab === "jobs" ? (
          <div className="bg-white rounded-2xl border border-[#EEF1F7] shadow-[0_4px_16px_rgba(11,31,75,0.04)] overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#EEF1F7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#6B7694] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search by sub-company name, job title, or location..."
                  value={jobSearch}
                  onChange={(e) => setJobSearch(e.target.value)}
                  className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-xs text-[#0B1F4B] pl-10 pr-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                />
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {["ALL", "PUBLISHED", "PAUSED", "DRAFT"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setJobStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                      jobStatusFilter === st
                        ? "bg-[#1E5BE0] text-white"
                        : "bg-[#F4F6FA] text-[#6B7694] hover:text-[#0B1F4B]"
                    }`}
                  >
                    {st === "ALL" ? "All" : st.charAt(0) + st.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            {isLoadingJobs ? (
              <div className="py-16 flex flex-col items-center justify-center gap-2 text-[#6B7694]">
                <Loader2 className="w-7 h-7 animate-spin text-[#1E5BE0]" />
                <span className="text-xs font-medium">Loading sub-company jobs...</span>
              </div>
            ) : jobs.length === 0 ? (
              <div className="py-14 px-4 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#E8F0FF] text-[#1E5BE0] flex items-center justify-center mx-auto">
                  <Building2 className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-[#0B1F4B]">
                  No sub-company jobs posted yet
                </h3>
                <p className="text-xs text-[#6B7694] max-w-sm mx-auto">
                  Click &ldquo;Add Sub Company&rdquo; to upload a job with that company&apos;s own name and logo.
                </p>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Sub Company Job</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#EEF1F7]">
                {jobs.map((job) => {
                  const logoSrc =
                    job.company?.logoUrl || getCompanyLogoProxyUrl(job.company?.id || "");
                  const frontendHiring = job.hiringType
                    ? mapFrontendHiringType(job.hiringType)
                    : null;

                  return (
                    <div
                      key={job.id}
                      className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAFBFD] transition"
                    >
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <div className="w-12 h-12 rounded-xl bg-white border border-[#E3E8F0] p-1 flex items-center justify-center shrink-0 overflow-hidden">
                          {logoSrc ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={logoSrc}
                              alt={job.company.name}
                              className="w-full h-full object-contain rounded-lg"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).style.display = "none";
                              }}
                            />
                          ) : (
                            <Building2 className="w-6 h-6 text-[#6B7694]" />
                          )}
                        </div>

                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-[#0B1F4B]">{job.title}</h3>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                job.status === "PUBLISHED"
                                  ? "bg-[#E8F8EF] text-[#22B573] border border-[#C6F0D8]"
                                  : job.status === "PAUSED"
                                  ? "bg-[#FFF0E6] text-[#FF6B00] border border-[#FFE0CC]"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {job.status}
                            </span>
                            {frontendHiring && (
                              <HiringTypePill hiringType={frontendHiring} variant="soft" />
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B7694]">
                            <span className="font-bold text-[#1E5BE0] inline-flex items-center gap-1">
                              <Building2 className="w-3.5 h-3.5" />
                              {job.company.name}
                            </span>
                            <span className="inline-flex items-center gap-1 font-bold text-[#22B573]">
                              <IndianRupee className="w-3.5 h-3.5" />
                              {job.isSalaryDisclosed
                                ? formatSalary(
                                    job.salaryMin ?? undefined,
                                    job.salaryMax ?? undefined,
                                    job.salaryCurrency,
                                    job.salaryPeriod
                                  )
                                : "Not disclosed"}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-[#FF6B00]" />
                              {job.location}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {formatDate(job.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenApplicantsForJob(job.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#E8F0FF] text-[#1E5BE0] hover:bg-[#d8e6ff] text-xs font-bold transition cursor-pointer"
                          title="View candidates who applied for this sub-company job"
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>{job.applicantsCount || 0} Applied</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditModal(job)}
                          disabled={busyId === job.id}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#F4F6FA] text-[#0B1F4B] hover:bg-[#E8F0FF] text-xs font-bold transition cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleJobStatus(job)}
                          disabled={busyId === job.id}
                          className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                            job.status === "PUBLISHED"
                              ? "bg-[#FFF0E6] text-[#FF6B00] hover:bg-[#ffe2cc]"
                              : "bg-[#E8F8EF] text-[#22B573] hover:bg-[#d4f2e0]"
                          }`}
                        >
                          {job.status === "PUBLISHED" ? (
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
                          onClick={() => handleDeleteJob(job)}
                          disabled={busyId === job.id}
                          className="p-2 rounded-xl text-[#6B7694] hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          title="Delete sub-company job"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : activeTab === "legacy" ? (
          /* ============================================================== */
          /* TAB 2: EXISTING HR-POSTED SUB-COMPANY JOBS (CONVERT TO ADMIN)  */
          /* ============================================================== */
          <div className="bg-white rounded-2xl border border-[#EEF1F7] shadow-[0_4px_16px_rgba(11,31,75,0.04)] overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#EEF1F7] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FFFBF7]">
              <div>
                <h2 className="text-sm font-bold text-[#0B1F4B] flex items-center gap-2">
                  <ArrowRightLeft className="w-4 h-4 text-[#FF6B00]" />
                  <span>Existing HR Sub-Company Postings ({legacyJobs.length})</span>
                </h2>
                <p className="text-[11px] text-[#6B7694] mt-0.5">
                  Jobs earlier posted via HR Portal with a Sub Company name. Edit any job to upload that company&apos;s own logo, Monthly Salary &amp; Interview Type and transfer it to Admin Sub-Company Jobs.
                </p>
              </div>

              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-[#6B7694] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search sub-company, job title, location..."
                  value={legacySearch}
                  onChange={(e) => setLegacySearch(e.target.value)}
                  className="w-full bg-white border border-[#E3E8F0] text-xs text-[#0B1F4B] pl-10 pr-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/20"
                />
              </div>
            </div>

            {isLoadingLegacy ? (
              <div className="py-16 flex flex-col items-center justify-center gap-2 text-[#6B7694]">
                <Loader2 className="w-7 h-7 animate-spin text-[#FF6B00]" />
                <span className="text-xs font-medium">Loading existing HR sub-company jobs...</span>
              </div>
            ) : legacyJobs.length === 0 ? (
              <div className="py-14 px-4 text-center space-y-2.5">
                <div className="w-12 h-12 rounded-2xl bg-[#E8F8EF] text-[#22B573] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-[#0B1F4B]">
                  No legacy HR sub-company jobs pending
                </h3>
                <p className="text-xs text-[#6B7694] max-w-md mx-auto">
                  All existing sub-company postings have been migrated to Admin Sub-Company Jobs (or none match your search).
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#EEF1F7]">
                {legacyJobs.map((job) => {
                  const matchedLogo = job.matchedSubCompany?.logoUrl || "";
                  const frontendHiring = job.hiringType
                    ? mapFrontendHiringType(job.hiringType)
                    : null;

                  return (
                    <div
                      key={job.id}
                      className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAFBFD] transition"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        {matchedLogo ? (
                          <img
                            src={matchedLogo}
                            alt={job.subCompanyName}
                            className="w-12 h-12 rounded-xl object-contain bg-white border border-[#E3E8F0] p-1 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-[#FFF0E6] text-[#FF6B00] border border-[#ffd8bd] flex items-center justify-center shrink-0 font-extrabold text-sm">
                            {(job.subCompanyName || "S").charAt(0).toUpperCase()}
                          </div>
                        )}

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-[#0B1F4B]">
                              {job.title}
                            </h3>
                            <span className="px-2 py-0.5 rounded-full bg-[#FFF0E6] text-[#FF6B00] text-[10px] font-bold">
                              Sub Company: {job.subCompanyName}
                            </span>
                            {job.matchedSubCompany && (
                              <span className="px-2 py-0.5 rounded-full bg-[#E8F8EF] text-[#22B573] text-[10px] font-bold">
                                Matched Company Logo Found
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B7694]">
                            <span className="font-semibold text-[#0B1F4B]">
                              Currently under: {job.company?.name || "HR Company"}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-[#1E5BE0]" />
                              {job.location}
                            </span>
                            <span className="inline-flex items-center gap-1 font-semibold text-[#0B1F4B]">
                              <IndianRupee className="w-3.5 h-3.5 text-[#22B573]" />
                              {job.isSalaryDisclosed
                                ? formatSalary(
                                    job.salaryMin ?? undefined,
                                    job.salaryMax ?? undefined,
                                    job.salaryCurrency,
                                    job.salaryPeriod
                                  )
                                : "Not disclosed"}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Users className="w-3.5 h-3.5 text-[#FF6B00]" />
                              {job.applicantsCount || 0} applicants
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            {frontendHiring && (
                              <HiringTypePill hiringType={frontendHiring} variant="soft" />
                            )}
                            <span className="text-[11px] text-[#6B7694]">
                              Status: <strong className="text-[#0B1F4B]">{job.status}</strong> • Posted {formatDate(job.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openConvertLegacyModal(job)}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#e55f00] text-white text-xs font-bold shadow-xs transition cursor-pointer"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                          <span>Edit &amp; Move to Sub-Company</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* ============================================================== */
          /* TAB 3: DEDICATED SUB-COMPANY CANDIDATE APPLICATIONS SECTION    */
          /* ============================================================== */
          <div className="space-y-4">
            {/* In-page Back Navigation Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => navigateToTab("jobs")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#E3E8F0] hover:border-[#1E5BE0] text-xs font-bold text-[#0B1F4B] hover:text-[#1E5BE0] shadow-2xs transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sub-Company Jobs</span>
              </button>

              {selectedJobFilter && (
                <button
                  type="button"
                  onClick={() => navigateToTab("applications", "")}
                  className="text-xs font-semibold text-[#1E5BE0] hover:underline cursor-pointer"
                >
                  Show All Sub-Company Applications
                </button>
              )}
            </div>

            {/* Applicant Mini Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Total Applicants", value: appStats.total, color: "text-[#0B1F4B]" },
                { label: "Shortlisted", value: appStats.shortlisted, color: "text-indigo-600" },
                { label: "In Interview", value: appStats.interview, color: "text-[#1E5BE0]" },
                { label: "Selected", value: appStats.selected, color: "text-[#22B573]" },
              ].map((st) => (
                <div
                  key={st.label}
                  className="bg-white rounded-xl border border-[#EEF1F7] p-3.5 shadow-2xs"
                >
                  <div className="text-[11px] font-semibold text-[#6B7694]">{st.label}</div>
                  <div className={`text-lg font-extrabold mt-0.5 ${st.color}`}>{st.value}</div>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-2xl border border-[#EEF1F7] shadow-[0_4px_16px_rgba(11,31,75,0.04)] overflow-hidden">
              {/* Filters */}
              <div className="p-4 sm:p-5 border-b border-[#EEF1F7] grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#6B7694] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search candidate, email, phone, company..."
                    value={appSearch}
                    onChange={(e) => setAppSearch(e.target.value)}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-xs text-[#0B1F4B] pl-10 pr-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>

                <select
                  value={selectedJobFilter}
                  onChange={(e) => setSelectedJobFilter(e.target.value)}
                  className="bg-[#F4F6FA] border border-[#E3E8F0] text-xs text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none"
                >
                  <option value="">All Sub-Company Jobs</option>
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.company.name} — {j.title}
                    </option>
                  ))}
                </select>

                <select
                  value={appStatusFilter}
                  onChange={(e) => setAppStatusFilter(e.target.value)}
                  className="bg-[#F4F6FA] border border-[#E3E8F0] text-xs text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="APPLIED">Applied</option>
                  <option value="UNDER_REVIEW">Under Review</option>
                  <option value="SHORTLISTED">Shortlisted</option>
                  <option value="INTERVIEW">Interview</option>
                  <option value="SELECTED">Selected</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              </div>

              {isLoadingApps ? (
                <div className="py-16 flex flex-col items-center justify-center gap-2 text-[#6B7694]">
                  <Loader2 className="w-7 h-7 animate-spin text-[#1E5BE0]" />
                  <span className="text-xs font-medium">
                    Loading sub-company candidate applications...
                  </span>
                </div>
              ) : applications.length === 0 ? (
                <div className="py-14 px-4 text-center space-y-2">
                  <Users className="w-8 h-8 text-[#9BA5BB] mx-auto" />
                  <h3 className="text-sm font-bold text-[#0B1F4B]">
                    No candidate applications found
                  </h3>
                  <p className="text-xs text-[#6B7694]">
                    Candidates applying to sub-company jobs on the web or mobile app will appear right here.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#EEF1F7]">
                  {applications.map((app) => (
                    <div
                      key={app.id}
                      className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAFBFD] transition"
                    >
                      <div className="space-y-2 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-[#0B1F4B]">
                            {app.applicantName}
                          </h3>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getAppStatusBadgeStyle(
                              app.status
                            )}`}
                          >
                            {app.statusLabel}
                          </span>
                          <span className="text-[11px] font-semibold text-[#1E5BE0] bg-[#E8F0FF] px-2.5 py-0.5 rounded-full">
                            {app.companyName} • {app.jobTitle}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B7694]">
                          <span className="inline-flex items-center gap-1">
                            <Mail className="w-3.5 h-3.5 text-[#1E5BE0]" />
                            {app.applicantEmail}
                          </span>
                          {app.applicantPhone && (
                            <span className="inline-flex items-center gap-1 font-medium text-[#0B1F4B]">
                              <Phone className="w-3.5 h-3.5 text-[#22B573]" />
                              {app.applicantPhone}
                            </span>
                          )}
                          {(app.college || app.degree) && (
                            <span className="inline-flex items-center gap-1">
                              <GraduationCap className="w-3.5 h-3.5 text-[#8B5CF6]" />
                              {[app.degree, app.branch, app.college].filter(Boolean).join(" • ")}
                              {app.cgpa ? ` (CGPA ${app.cgpa})` : ""}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            Applied {formatDate(app.appliedAt)}
                          </span>
                        </div>

                        {app.coverLetter && (
                          <p className="text-xs text-[#475569] bg-[#F8FAFD] border border-[#EEF1F7] rounded-lg px-3 py-2 line-clamp-2">
                            {app.coverLetter}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleDownloadResume(app.resumeId)}
                          disabled={busyId === app.resumeId}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F4F6FA] hover:bg-[#E8F0FF] text-[#0B1F4B] hover:text-[#1E5BE0] text-xs font-bold transition cursor-pointer"
                          title={app.resumeFileName}
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Resume</span>
                        </button>

                        <select
                          value={app.status === "APPLIED" ? "" : app.status}
                          disabled={busyId === app.id}
                          onChange={(e) => {
                            const val = e.target.value as any;
                            if (val) handleApplicationStatusChange(app.id, val);
                          }}
                          className="bg-white border border-[#D0E2FF] text-[#0B1F4B] text-xs font-bold px-3 py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20 cursor-pointer"
                        >
                          <option value="" disabled>
                            Update Status...
                          </option>
                          {APP_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* ADD / EDIT SUB-COMPANY MODAL FORM                              */}
        {/* ============================================================== */}
        {isModalOpen && (
          <Portal>
            <div className="fixed inset-0 z-[120] bg-[#0B1F4B]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
              <div className="bg-white w-full max-w-4xl max-h-[92vh] rounded-2xl shadow-2xl border border-[#EEF1F7] flex flex-col overflow-hidden">
                {/* Modal Header */}
                <div className="px-5 py-4 border-b border-[#EEF1F7] bg-[#F8FAFD] flex items-center justify-between gap-3 shrink-0">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-[#0B1F4B] flex items-center gap-2">
                      <Building2 className="w-5 h-5 text-[#1E5BE0]" />
                      <span>
                        {isConvertingLegacy
                          ? "Edit & Move to Sub-Company Jobs"
                          : editingJob
                          ? "Edit Sub-Company Job"
                          : "Add Sub-Company & Post Job"}
                      </span>
                    </h2>
                    <p className="text-[11px] text-[#6B7694]">
                      {isConvertingLegacy
                        ? "Confirm sub-company name, upload their logo, set monthly salary & interview type to transfer this job out of HR postings."
                        : "Uploaded job will display this sub-company's own name & logo to all candidates."}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {!editingJob && (
                      <button
                        type="button"
                        onClick={handleFillSampleTemplate}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8F0FF] hover:bg-[#d8e6ff] text-[#1E5BE0] text-xs font-bold transition cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Fill Sample</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="p-1.5 rounded-lg text-[#6B7694] hover:text-[#0B1F4B] hover:bg-[#EEF1F7] cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Modal Form Body */}
                <form
                  onSubmit={handleSubmit}
                  className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs flex-1"
                >
                  {/* Section 1: Sub-Company Profile & Logo */}
                  <div className="space-y-4">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#1E5BE0] border-b border-[#EEF1F7] pb-1.5 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5" />
                      <span>1. Sub-Company Name &amp; Logo</span>
                    </h3>

                    {/* Quick Pick from Existing DB Sub-Companies */}
                    {existingCompanies.length > 0 && (
                      <div className="bg-[#F8FAFD] border border-[#E3E8F0] rounded-xl p-3.5 space-y-2.5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="font-bold text-[#0B1F4B] text-xs">
                              Already in Database? Pick an Existing Company ({existingCompanies.length})
                            </div>
                            <p className="text-[11px] text-[#6B7694]">
                              Select pannale company name, saved logo &amp; details automatic-a fill aagum — again logo upload panna thevai illa.
                            </p>
                          </div>
                          {selectedExistingCompanyId && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedExistingCompanyId("");
                                setIsUsingSavedLogo(false);
                                setCompanyName("");
                                setCompanyLogoStorageKey(null);
                                setCompanyLogoPreview("");
                                setCompanyIndustry("");
                                setCompanyWebsite("");
                                setCompanyAbout("");
                              }}
                              className="text-[11px] font-bold text-[#1E5BE0] hover:underline shrink-0 cursor-pointer"
                            >
                              + Enter New Company
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                          <div className="sm:col-span-12">
                            <select
                              value={selectedExistingCompanyId}
                              onChange={(e) => {
                                const found = existingCompanies.find((c) => c.id === e.target.value);
                                if (found) applyExistingCompany(found);
                                else {
                                  setSelectedExistingCompanyId("");
                                  setIsUsingSavedLogo(false);
                                }
                              }}
                              className="w-full bg-white border border-[#D8E0EE] text-[#0B1F4B] font-semibold text-xs px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20 cursor-pointer"
                            >
                              <option value="">
                                -- Choose existing company from DB (or type a new company below) --
                              </option>
                              {existingCompanies.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                  {c.isSubCompany ? " [Sub-Company]" : ""}
                                  {c.logoUrl || c.logoStorageKey ? " • Logo Saved" : " • No Logo"}
                                  {c.jobsCount > 0 ? ` (${c.jobsCount} jobs)` : ""}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {existingCompanies.filter((c) => c.isSubCompany).length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {existingCompanies
                              .filter((c) => c.isSubCompany)
                              .slice(0, 8)
                              .map((comp) => {
                                const active = selectedExistingCompanyId === comp.id;
                                return (
                                  <button
                                    key={comp.id}
                                    type="button"
                                    onClick={() => applyExistingCompany(comp)}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition cursor-pointer ${
                                      active
                                        ? "bg-[#1E5BE0] text-white border-[#1E5BE0] shadow-xs"
                                        : "bg-white text-[#0B1F4B] border-[#E3E8F0] hover:border-[#1E5BE0]"
                                    }`}
                                  >
                                    {comp.logoUrl ? (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img
                                        src={comp.logoUrl}
                                        alt={comp.name}
                                        className="w-4 h-4 rounded object-contain bg-white"
                                      />
                                    ) : (
                                      <Building2 className="w-3.5 h-3.5 opacity-70" />
                                    )}
                                    <span>{comp.name}</span>
                                  </button>
                                );
                              })}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                      {/* Logo Upload Box */}
                      <div className="sm:col-span-4">
                        <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                          Company Logo
                        </label>
                        <div className="flex items-center gap-3">
                          <div className="w-16 h-16 rounded-2xl bg-[#F4F6FA] border border-[#E3E8F0] flex items-center justify-center overflow-hidden shrink-0 p-1">
                            {companyLogoPreview ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={companyLogoPreview}
                                alt="Sub-company logo preview"
                                className="w-full h-full object-contain rounded-xl"
                              />
                            ) : (
                              <Building2 className="w-7 h-7 text-[#9BA5BB]" />
                            )}
                          </div>

                          <div className="space-y-1.5">
                            <input
                              ref={fileInputRef}
                              type="file"
                              accept="image/png,image/jpeg,image/webp,image/svg+xml"
                              onChange={handleLogoFileChange}
                              className="hidden"
                            />
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              disabled={isUploadingLogo}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8F0FF] hover:bg-[#d8e6ff] text-[#1E5BE0] font-bold transition cursor-pointer disabled:opacity-60"
                            >
                              {isUploadingLogo ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Upload className="w-3.5 h-3.5" />
                              )}
                              <span>
                                {isUploadingLogo
                                  ? "Uploading..."
                                  : isUsingSavedLogo
                                  ? "Change Logo"
                                  : "Upload Logo"}
                              </span>
                            </button>
                            {isUsingSavedLogo ? (
                              <p className="text-[10px] font-semibold text-[#22B573]">
                                Using saved DB logo
                              </p>
                            ) : (
                              <p className="text-[10px] text-[#6B7694]">PNG, JPG, WEBP up to 5 MB</p>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="sm:col-span-4">
                        <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                          Sub-Company Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Krishna Motors"
                          value={companyName}
                          onChange={(e) => handleCompanyNameInputChange(e.target.value)}
                          className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                        />
                      </div>

                      <div className="sm:col-span-4">
                        <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                          Industry / Sector
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Automobile / Retail / IT"
                          value={companyIndustry}
                          onChange={(e) => setCompanyIndustry(e.target.value)}
                          className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                          Company Size <span className="text-[#6B7694] font-normal">(Optional)</span>
                        </label>
                        <select
                          value={companySize}
                          onChange={(e) => setCompanySize(e.target.value as CompanySizeOption | "")}
                          className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                        >
                          <option value="">Select Company Size...</option>
                          {COMPANY_SIZE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                          About Sub-Company <span className="text-[#6B7694] font-normal">(Optional)</span>
                        </label>
                        <input
                          type="text"
                          placeholder="Brief 1-line summary about the sub-company..."
                          value={companyAbout}
                          onChange={(e) => setCompanyAbout(e.target.value)}
                          className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                          Company Website <span className="text-[#6B7694] font-normal">(Optional)</span>
                        </label>
                        <input
                          type="text"
                          placeholder="https://..."
                          value={companyWebsite}
                          onChange={(e) => setCompanyWebsite(e.target.value)}
                          className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Role, Location & Monthly Salary */}
                  <div className="space-y-4 pt-3 border-t border-[#EEF1F7]">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#1E5BE0] border-b border-[#EEF1F7] pb-1.5 flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5" />
                      <span>2. Category, Role &amp; Monthly Compensation</span>
                    </h3>

                    <JobCategoryToggle
                      mode="enum"
                      value={employmentType}
                      onChange={(nextType) => {
                        setEmploymentType(nextType as any);
                        if (isInternshipCategory(nextType)) {
                          setExperienceLabel("Internship Only");
                        } else if (experienceLabel === "Internship Only") {
                          setExperienceLabel("Fresher (0 - 1 yr)");
                        }
                      }}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div>
                        <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                          {isInternshipCategory(employmentType) ? "Internship Title" : "Job Title"}{" "}
                          <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder={
                            isInternshipCategory(employmentType)
                              ? "e.g. Digital Marketing Intern"
                              : "e.g. Service Advisor"
                          }
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                          Location <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Sivakasi, Tamil Nadu"
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                          Vacancies (Openings)
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={openings}
                          onChange={(e) => setOpenings(e.target.value)}
                          className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                          Experience
                        </label>
                        <select
                          value={experienceLabel}
                          onChange={(e) => setExperienceLabel(e.target.value)}
                          className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none"
                        >
                          {EXPERIENCE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                          Work Mode
                        </label>
                        <select
                          value={workMode}
                          onChange={(e) => setWorkMode(e.target.value as any)}
                          className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none"
                        >
                          <option value="ON_SITE">On-site</option>
                          <option value="HYBRID">Hybrid</option>
                          <option value="REMOTE">Remote</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="font-semibold text-[#0B1F4B]">
                        {isInternshipCategory(employmentType)
                          ? "Monthly Stipend & Expiry Date"
                          : "Monthly Salary & Expiry Date"}
                      </span>
                      <label className="inline-flex items-center gap-2 font-semibold text-[#0B1F4B] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={discloseSalary}
                          onChange={(e) => {
                            setDiscloseSalary(e.target.checked);
                            if (!e.target.checked) {
                              setSalaryMin("");
                              setSalaryMax("");
                            }
                          }}
                          className="rounded accent-[#1E5BE0]"
                        />
                        <span>
                          {isInternshipCategory(employmentType)
                            ? "Disclose Monthly Stipend"
                            : "Disclose Monthly Salary"}
                        </span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div>
                        <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                          {isInternshipCategory(employmentType)
                            ? "Min Monthly Stipend (₹)"
                            : "Min Monthly Salary (₹)"}
                        </label>
                        <input
                          type="number"
                          min="0"
                          disabled={!discloseSalary}
                          placeholder={discloseSalary ? "e.g. 15000" : "Not disclosed"}
                          value={discloseSalary ? salaryMin : ""}
                          onChange={(e) => setSalaryMin(e.target.value)}
                          className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none disabled:opacity-50"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                          {isInternshipCategory(employmentType)
                            ? "Max Monthly Stipend (₹)"
                            : "Max Monthly Salary (₹)"}
                        </label>
                        <input
                          type="number"
                          min="0"
                          disabled={!discloseSalary}
                          placeholder={discloseSalary ? "e.g. 25000" : "Not disclosed"}
                          value={discloseSalary ? salaryMax : ""}
                          onChange={(e) => setSalaryMax(e.target.value)}
                          className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none disabled:opacity-50"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                          Expiry Date / Deadline
                        </label>
                        <input
                          type="date"
                          value={deadline}
                          onChange={(e) => setDeadline(e.target.value)}
                          className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Description, Eligibility & Skills */}
                  <div className="space-y-3.5 pt-3 border-t border-[#EEF1F7]">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#1E5BE0] border-b border-[#EEF1F7] pb-1.5 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      <span>3. Description, Eligibility &amp; Skills</span>
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                          Qualification / Eligibility
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Any Degree / ITI / Diploma"
                          value={eligibility}
                          onChange={(e) => setEligibility(e.target.value)}
                          className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                          Key Skills (Comma Separated)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Communication, MS Excel, Driving"
                          value={skillsText}
                          onChange={(e) => setSkillsText(e.target.value)}
                          className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                        Job Description <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        rows={3}
                        required
                        placeholder="Describe role responsibilities, daily work, and expectations..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] p-3 rounded-xl focus:outline-none resize-y"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                          Responsibilities (One per line)
                        </label>
                        <textarea
                          rows={2}
                          placeholder="Lead customer support&#10;Handle daily sales reports..."
                          value={responsibilities}
                          onChange={(e) => setResponsibilities(e.target.value)}
                          className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] p-3 rounded-xl focus:outline-none resize-none"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                          Requirements (One per line)
                        </label>
                        <textarea
                          rows={2}
                          placeholder="Two-wheeler license required&#10;Basic computer knowledge..."
                          value={requirements}
                          onChange={(e) => setRequirements(e.target.value)}
                          className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] p-3 rounded-xl focus:outline-none resize-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 4: Interview Type / Hiring Flow */}
                  <HiringFlowSection
                    sectionNumber="4"
                    flowMode={hiringFlowMode}
                    onFlowModeChange={setHiringFlowMode}
                    hiringType={hiringType}
                    onHiringTypeChange={setHiringType}
                    hiringStages={hiringStages}
                    onHiringStagesChange={setHiringStages}
                  />

                  {/* Section 5: Perks & Publish */}
                  <div className="space-y-3 pt-3 border-t border-[#EEF1F7]">
                    <BenefitsSelector
                      selectedBenefits={selectedBenefits}
                      onChange={setSelectedBenefits}
                      presets={POPULAR_BENEFITS}
                      title="Perks & Custom Benefits"
                      subtitle="Select preset perks or type your own custom benefits (comma-separated supported)."
                    />

                    {isConvertingLegacy && (editingJob as LegacySubCompanyJob | null)?.subCompanyName && (
                      <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FFFBF7] border border-[#ffd8bd] text-xs text-[#0B1F4B] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={applyToAllSameSubCompany}
                          onChange={(e) => setApplyToAllSameSubCompany(e.target.checked)}
                          className="mt-0.5 rounded accent-[#FF6B00]"
                        />
                        <span>
                          <strong>Apply this company &amp; logo to all pending jobs</strong> for{" "}
                          <span className="text-[#FF6B00] font-bold">
                            &ldquo;{(editingJob as LegacySubCompanyJob).subCompanyName}&rdquo;
                          </span>{" "}
                          (all matching jobs will move &amp; show the new logo immediately).
                        </span>
                      </label>
                    )}

                    <div className="pt-3 border-t border-[#EEF1F7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <label className="font-bold text-[#0B1F4B]">Publish Status:</label>
                        <select
                          value={status}
                          onChange={(e) => setStatus(e.target.value as "PUBLISHED" | "DRAFT")}
                          className="bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] font-semibold px-3 py-2 rounded-xl"
                        >
                          <option value="PUBLISHED">Publish Now (Live on Web &amp; App)</option>
                          <option value="DRAFT">Save as Draft</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setIsModalOpen(false)}
                          className="px-4 py-2.5 rounded-xl border border-[#E3E8F0] text-[#6B7694] font-semibold hover:bg-[#F4F6FA] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={isSubmitting || isUploadingLogo}
                          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#e55f00] text-white font-bold shadow-sm transition cursor-pointer disabled:opacity-60"
                        >
                          {isSubmitting ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Saving...</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-4 h-4" />
                              <span>
                                {isConvertingLegacy
                                  ? "Save & Move to Sub-Company"
                                  : editingJob
                                  ? "Update Sub-Company Job"
                                  : "Publish Sub-Company Job"}
                              </span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </Portal>
        )}
      </div>
    </AdminLayout>
  );
}

export default function AdminSubCompanyJobsPage() {
  return (
    <React.Suspense
      fallback={
        <AdminLayout>
          <div className="p-8 flex items-center justify-center min-h-[50vh] text-xs font-semibold text-[#6B7694] gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-[#1E5BE0]" />
            <span>Loading Sub-Company Studio...</span>
          </div>
        </AdminLayout>
      }
    >
      <AdminSubCompanyJobsContent />
    </React.Suspense>
  );
}
