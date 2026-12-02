"use client";

import React, { useState, useEffect, useCallback } from "react";
import { AdminLayout } from "@/layouts/AdminLayout";
import { adminService, PartTimeJob, CreatePartTimeJobPayload } from "@/services/admin.service";
import { formatDate } from "@/lib/utils";
import {
  Clock,
  IndianRupee,
  MapPin,
  Phone,
  User,
  Briefcase,
  Building2,
  Plus,
  Search,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Pencil,
  Trash2,
  Pause,
  Play,
  Users,
  Calendar,
  Sparkles,
  Check,
  X,
} from "lucide-react";

const PART_TIME_CATEGORIES = [
  "Retail & Store",
  "Delivery & Logistics",
  "Food & Catering",
  "Event & Promotion",
  "Office & Data Entry",
  "Teaching & Tutoring",
  "Technician & Helper",
  "Hospitality",
  "Sales & Marketing",
  "Other",
];

const PAYMENT_FREQUENCIES = [
  "Daily Payout",
  "Weekly Payout",
  "Bi-Weekly Payout",
  "Monthly Payout",
];

const POPULAR_PART_TIME_BENEFITS = [
  "Daily / Weekly Payout",
  "Free Meals & Snacks",
  "Travel Allowance",
  "Flexible Shift Hours",
  "No Experience Needed",
  "Training Provided",
  "Performance Incentives",
];

const GENDER_OPTIONS = ["Any", "Male Only", "Female Only"];

interface FormState {
  title: string;
  companyName: string;
  category: string;
  hourlySalary: string;
  hourlySalaryMax: string;
  paymentFrequency: string;
  hoursPerDay: string;
  shiftTiming: string;
  workingDays: string;
  contactPersonName: string;
  contactNumber: string;
  whatsappNumber: string;
  contactEmail: string;
  location: string;
  workMode: "ON_SITE" | "REMOTE" | "HYBRID";
  vacancies: string;
  genderPreference: string;
  ageRequirement: string;
  qualification: string;
  languages: string;
  skillsText: string;
  benefits: string[];
  description: string;
  requirements: string;
  deadline: string;
  status: "PUBLISHED" | "DRAFT";
}

const INITIAL_FORM: FormState = {
  title: "",
  companyName: "",
  category: "Retail & Store",
  hourlySalary: "",
  hourlySalaryMax: "",
  paymentFrequency: "Weekly Payout",
  hoursPerDay: "",
  shiftTiming: "",
  workingDays: "Mon - Sat",
  contactPersonName: "",
  contactNumber: "",
  whatsappNumber: "",
  contactEmail: "",
  location: "",
  workMode: "ON_SITE",
  vacancies: "1",
  genderPreference: "Any",
  ageRequirement: "18 - 35 yrs",
  qualification: "Any / 10th / 12th / Degree",
  languages: "Tamil",
  skillsText: "",
  benefits: ["Weekly Payout"],
  description: "",
  requirements: "",
  deadline: "",
  status: "PUBLISHED",
};

function jobToFormState(job: PartTimeJob): FormState {
  return {
    title: job.title || "",
    companyName: job.companyName || "",
    category: job.category || "Retail & Store",
    hourlySalary: String(job.hourlySalary ?? ""),
    hourlySalaryMax: job.hourlySalaryMax != null ? String(job.hourlySalaryMax) : "",
    paymentFrequency: job.paymentFrequency || "Weekly Payout",
    hoursPerDay: job.hoursPerDay || "",
    shiftTiming: job.shiftTiming || "",
    workingDays: job.workingDays || "",
    contactPersonName: job.contactPersonName || "",
    contactNumber: job.contactNumber || "",
    whatsappNumber: job.whatsappNumber || "",
    contactEmail: job.contactEmail || "",
    location: job.location || "",
    workMode: job.workMode || "ON_SITE",
    vacancies: String(job.vacancies || 1),
    genderPreference: job.genderPreference || "Any",
    ageRequirement: job.ageRequirement || "",
    qualification: job.qualification || "",
    languages: job.languages || "",
    skillsText: (job.skills || []).join(", "),
    benefits: job.benefits || [],
    description: job.description || "",
    requirements: job.requirements || "",
    deadline: job.deadline ? new Date(job.deadline).toISOString().slice(0, 10) : "",
    status: job.status === "DRAFT" ? "DRAFT" : "PUBLISHED",
  };
}

export default function AdminPartTimeJobsPage() {
  const [jobs, setJobs] = useState<PartTimeJob[]>([]);
  const [total, setTotal] = useState(0);
  const [publishedCount, setPublishedCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<"upload" | "list">("upload");
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [customBenefit, setCustomBenefit] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchJobs = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await adminService.listPartTimeJobs({
        search: searchTerm,
        status: statusFilter,
        limit: 50,
      });
      setJobs(res.items || []);
      setTotal(res.total || 0);
      setPublishedCount(res.publishedCount || 0);
    } catch {
      showToast("error", "Failed to load uploaded part-time jobs");
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchJobs();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchJobs]);

  const handleToggleBenefit = (benefit: string) => {
    setForm((prev) => ({
      ...prev,
      benefits: prev.benefits.includes(benefit)
        ? prev.benefits.filter((b) => b !== benefit)
        : [...prev.benefits, benefit],
    }));
  };

  const handleAddCustomBenefit = () => {
    const val = customBenefit.trim();
    if (!val) return;
    if (!form.benefits.includes(val)) {
      setForm((prev) => ({ ...prev, benefits: [...prev.benefits, val] }));
    }
    setCustomBenefit("");
  };

  const handleResetForm = () => {
    setEditingJobId(null);
    setForm(INITIAL_FORM);
    setCustomBenefit("");
  };

  const handleFillTestTemplate = () => {
    const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    setForm({
      title: "Evening Store Assistant & Billing Helper",
      companyName: "FreshMart Supermarket",
      category: "Retail & Store",
      hourlySalary: "150",
      hourlySalaryMax: "200",
      paymentFrequency: "Weekly Payout",
      hoursPerDay: "4 Hours / Day",
      shiftTiming: "5:00 PM - 9:00 PM",
      workingDays: "Mon - Sat",
      contactPersonName: "Karthik Raja",
      contactNumber: "+91 98765 43210",
      whatsappNumber: "+91 98765 43210",
      contactEmail: "hiring@freshmart.in",
      location: "Bypass Road, Near Bus Stand, Sivakasi",
      workMode: "ON_SITE",
      vacancies: "3",
      genderPreference: "Any",
      ageRequirement: "18 - 30 yrs",
      qualification: "12th / Any Degree / College Students",
      languages: "Tamil, Basic English",
      skillsText: "Customer Handling, Basic Billing, Stock Arrangement",
      benefits: ["Weekly Payout", "Free Meals & Snacks", "No Experience Needed", "Flexible Shift Hours"],
      description:
        "Part-time evening shift role ideal for college students and local job seekers. Responsibilities include assisting store customers, shelf restocking, and basic billing counter support.",
      requirements:
        "Bring Aadhaar card photocopy for verification.\nPunctual for evening shift (5 PM to 9 PM).",
      deadline: nextMonth,
      status: "PUBLISHED",
    });
    showToast("success", "Test template filled! Click 'Upload Part-Time Job' to test.");
  };

  const handleEditJob = (job: PartTimeJob) => {
    setEditingJobId(job.id);
    setForm(jobToFormState(job));
    setActiveTab("upload");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const minRate = Number(form.hourlySalary);
    const maxRate = form.hourlySalaryMax.trim() !== "" ? Number(form.hourlySalaryMax) : null;

    if (!form.title.trim()) {
      showToast("error", "Job title is required.");
      return;
    }
    if (isNaN(minRate) || minRate <= 0) {
      showToast("error", "Please enter a valid Hourly Salary (greater than 0).");
      return;
    }
    if (maxRate !== null && (isNaN(maxRate) || maxRate < minRate)) {
      showToast("error", "Max hourly salary cannot be less than hourly salary.");
      return;
    }
    if (!form.hoursPerDay.trim()) {
      showToast("error", "Please enter working hours (How Many Hours).");
      return;
    }
    if (!form.contactPersonName.trim() || !form.contactNumber.trim()) {
      showToast("error", "Contact person name and contact number are required.");
      return;
    }
    if (!form.location.trim()) {
      showToast("error", "Location is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: CreatePartTimeJobPayload = {
        title: form.title.trim(),
        companyName: form.companyName.trim() || null,
        category: form.category.trim() || null,
        hourlySalary: minRate,
        hourlySalaryMax: maxRate,
        salaryCurrency: "INR",
        paymentFrequency: form.paymentFrequency.trim() || null,
        hoursPerDay: form.hoursPerDay.trim(),
        shiftTiming: form.shiftTiming.trim() || null,
        workingDays: form.workingDays.trim() || null,
        contactPersonName: form.contactPersonName.trim(),
        contactNumber: form.contactNumber.trim(),
        whatsappNumber: form.whatsappNumber.trim() || null,
        contactEmail: form.contactEmail.trim() || null,
        location: form.location.trim(),
        workMode: form.workMode,
        vacancies: Math.max(1, Number(form.vacancies) || 1),
        genderPreference: form.genderPreference.trim() || null,
        ageRequirement: form.ageRequirement.trim() || null,
        qualification: form.qualification.trim() || null,
        languages: form.languages.trim() || null,
        skills: form.skillsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        benefits: form.benefits,
        description: form.description.trim(),
        requirements: form.requirements.trim() || null,
        deadline: form.deadline || null,
        status: form.status,
      };

      if (editingJobId) {
        await adminService.updatePartTimeJob(editingJobId, payload);
        showToast("success", "Part-time job updated successfully!");
      } else {
        await adminService.createPartTimeJob(payload);
        showToast("success", "Part-time job uploaded! Ready for mobile app.");
      }

      handleResetForm();
      await fetchJobs();
      setActiveTab("list");
    } catch (err: any) {
      const apiErr = err?.response?.data;
      const detailMsg = Array.isArray(apiErr?.error?.details)
        ? apiErr.error.details.map((d: any) => d?.message).filter(Boolean).join(" | ")
        : "";
      showToast(
        "error",
        detailMsg || apiErr?.message || err?.message || "Failed to upload part-time job"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (job: PartTimeJob) => {
    const nextStatus = job.status === "PUBLISHED" ? "PAUSED" : "PUBLISHED";
    setBusyId(job.id);
    try {
      await adminService.updatePartTimeJobStatus(job.id, nextStatus);
      showToast("success", `Job "${job.title}" is now ${nextStatus}.`);
      fetchJobs();
    } catch {
      showToast("error", "Failed to update job status.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (job: PartTimeJob) => {
    if (!confirm(`Delete part-time job "${job.title}" permanently?`)) return;
    setBusyId(job.id);
    try {
      await adminService.deletePartTimeJob(job.id);
      showToast("success", `Deleted "${job.title}".`);
      fetchJobs();
    } catch {
      showToast("error", "Failed to delete part-time job.");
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 text-[#FF6B00] text-[11px] font-bold border border-orange-200 mb-2">
              <Clock className="w-3.5 h-3.5" />
              <span>App Part-Time Recruitment Studio</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F4B]">
              Part-Time Job Posting
            </h1>
            <p className="text-xs sm:text-sm text-[#6B7694] mt-1">
              Upload hourly part-time openings with shift hours, direct contact details, and requirements for candidates on the mobile app.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto bg-white p-1.5 rounded-xl border border-[#EEF1F7] shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveTab("upload")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeTab === "upload"
                  ? "bg-[#1E5BE0] text-white shadow-xs"
                  : "text-[#6B7694] hover:text-[#0B1F4B]"
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{editingJobId ? "Edit Posting" : "Upload Part-Time Job"}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("list")}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeTab === "list"
                  ? "bg-[#1E5BE0] text-white shadow-xs"
                  : "text-[#6B7694] hover:text-[#0B1F4B]"
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>Uploaded Jobs ({total})</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-[#EEF1F7] p-4 flex items-center gap-3.5 shadow-2xs">
            <div className="w-11 h-11 rounded-xl bg-[#E8F0FF] text-[#1E5BE0] flex items-center justify-center shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#6B7694] uppercase tracking-wider">
                Total Part-Time Jobs
              </div>
              <div className="text-xl font-extrabold text-[#0B1F4B]">{total}</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EEF1F7] p-4 flex items-center gap-3.5 shadow-2xs">
            <div className="w-11 h-11 rounded-xl bg-[#E8F8EF] text-[#22B573] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#6B7694] uppercase tracking-wider">
                Live for Mobile App
              </div>
              <div className="text-xl font-extrabold text-[#22B573]">{publishedCount}</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EEF1F7] p-4 flex items-center gap-3.5 shadow-2xs">
            <div className="w-11 h-11 rounded-xl bg-[#FFF0E6] text-[#FF6B00] flex items-center justify-center shrink-0">
              <IndianRupee className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#6B7694] uppercase tracking-wider">
                API Endpoint Ready
              </div>
              <div className="text-xs font-bold text-[#0B1F4B] font-mono mt-0.5">
                GET /api/v1/part-time-jobs
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* TAB 1: UPLOAD / EDIT FORM                                      */}
        {/* ============================================================== */}
        {activeTab === "upload" ? (
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-[#EEF1F7] shadow-[0_4px_16px_rgba(11,31,75,0.04)] p-5 sm:p-7 space-y-6 text-xs"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#EEF1F7]">
              <div>
                <h2 className="text-base font-bold text-[#0B1F4B]">
                  {editingJobId ? "Update Part-Time Job Posting" : "Upload New Part-Time Job"}
                </h2>
                <p className="text-[11px] text-[#6B7694] mt-0.5">
                  Fill all recruitment details below. Published entries immediately become available via the Part-Time Jobs API.
                </p>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-auto">
                {!editingJobId && (
                  <button
                    type="button"
                    onClick={handleFillTestTemplate}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E5BE0] bg-[#E8F0FF] hover:bg-[#d8e6ff] border border-[#D0E2FF] px-3.5 py-2 rounded-xl transition cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Fill Test Template</span>
                  </button>
                )}
                {editingJobId && (
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-lg cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Cancel Edit</span>
                  </button>
                )}
              </div>
            </div>

            {/* 1. Core Role & Pay */}
            <div className="space-y-4">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#1E5BE0] flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5" />
                <span>1. Job Title, Hourly Salary &amp; Working Hours</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Job Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Evening Store Assistant / Delivery Partner"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Company / Shop / Store Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. FreshMart Supermarket / Wegrow Event Team"
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Job Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  >
                    {PART_TIME_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Hourly Salary (₹ / hr) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    placeholder="e.g. 120"
                    value={form.hourlySalary}
                    onChange={(e) => setForm({ ...form, hourlySalary: e.target.value })}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Max Hourly Salary (₹ / hr) <span className="text-[#6B7694] font-normal">(Optional)</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    placeholder="e.g. 180"
                    value={form.hourlySalaryMax}
                    onChange={(e) => setForm({ ...form, hourlySalaryMax: e.target.value })}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    How Many Hours <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 4 Hours / Day (or 24 hrs/week)"
                    value={form.hoursPerDay}
                    onChange={(e) => setForm({ ...form, hoursPerDay: e.target.value })}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Payout Schedule
                  </label>
                  <select
                    value={form.paymentFrequency}
                    onChange={(e) => setForm({ ...form, paymentFrequency: e.target.value })}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  >
                    {PAYMENT_FREQUENCIES.map((freq) => (
                      <option key={freq} value={freq}>
                        {freq}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Shift Timing
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 5:00 PM - 9:00 PM / Flexible"
                    value={form.shiftTiming}
                    onChange={(e) => setForm({ ...form, shiftTiming: e.target.value })}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Working Days
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Mon - Sat / Weekends Only"
                    value={form.workingDays}
                    onChange={(e) => setForm({ ...form, workingDays: e.target.value })}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Work Mode
                  </label>
                  <select
                    value={form.workMode}
                    onChange={(e) =>
                      setForm({ ...form, workMode: e.target.value as "ON_SITE" | "REMOTE" | "HYBRID" })
                    }
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  >
                    <option value="ON_SITE">On-site (In-Person)</option>
                    <option value="REMOTE">Remote (Work from Home)</option>
                    <option value="HYBRID">Hybrid</option>
                  </select>
                </div>
              </div>
            </div>

            {/* 2. Contact & Location */}
            <div className="space-y-4 pt-4 border-t border-[#EEF1F7]">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#1E5BE0] flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5" />
                <span>2. Contact Person &amp; Job Location</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Contact Person Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Karthik Raja"
                    value={form.contactPersonName}
                    onChange={(e) => setForm({ ...form, contactPersonName: e.target.value })}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Contact Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. +91 98765 43210"
                    value={form.contactNumber}
                    onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    WhatsApp Number <span className="text-[#6B7694] font-normal">(Optional)</span>
                  </label>
                  <input
                    type="tel"
                    placeholder="Same as contact or different"
                    value={form.whatsappNumber}
                    onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Contact Email <span className="text-[#6B7694] font-normal">(Optional)</span>
                  </label>
                  <input
                    type="email"
                    placeholder="e.g. hiring@store.in"
                    value={form.contactEmail}
                    onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Location / Work Address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Bypass Road, Near Bus Stand, Sivakasi"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Number of Vacancies
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.vacancies}
                    onChange={(e) => setForm({ ...form, vacancies: e.target.value })}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>
              </div>
            </div>

            {/* 3. Candidate Criteria & Recruitment Details */}
            <div className="space-y-4 pt-4 border-t border-[#EEF1F7]">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#1E5BE0] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                <span>3. Candidate Eligibility &amp; Recruitment Criteria</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Gender Preference
                  </label>
                  <select
                    value={form.genderPreference}
                    onChange={(e) => setForm({ ...form, genderPreference: e.target.value })}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  >
                    {GENDER_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Age Requirement
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 18 - 30 yrs"
                    value={form.ageRequirement}
                    onChange={(e) => setForm({ ...form, ageRequirement: e.target.value })}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Education / Qualification
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 10th / 12th / College Students / Any"
                    value={form.qualification}
                    onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Languages Known
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Tamil, Basic English"
                    value={form.languages}
                    onChange={(e) => setForm({ ...form, languages: e.target.value })}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Skills / Things Required (Comma Separated)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Two-Wheeler, Driving License, Customer Handling, Billing"
                    value={form.skillsText}
                    onChange={(e) => setForm({ ...form, skillsText: e.target.value })}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Last Date / Expiry Date <span className="text-[#6B7694] font-normal">(Optional)</span>
                  </label>
                  <input
                    type="date"
                    value={form.deadline}
                    onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3.5 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                  Job Description &amp; Responsibilities <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe daily duties, shop/work environment, training provided, etc..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] p-3.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20 resize-y"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                  Requirements / Documents Needed <span className="text-[#6B7694] font-normal">(Optional)</span>
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Aadhaar card photocopy, Smartphone with internet, Two-wheeler with RC..."
                  value={form.requirements}
                  onChange={(e) => setForm({ ...form, requirements: e.target.value })}
                  className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] p-3.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20 resize-y"
                />
              </div>
            </div>

            {/* 4. Perks, Benefits & Publish Status */}
            <div className="space-y-3 pt-4 border-t border-[#EEF1F7]">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#1E5BE0] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>4. Perks, Benefits &amp; Publishing</span>
              </h3>

              <div className="flex flex-wrap gap-2">
                {POPULAR_PART_TIME_BENEFITS.map((benefit) => {
                  const selected = form.benefits.includes(benefit);
                  return (
                    <button
                      key={benefit}
                      type="button"
                      onClick={() => handleToggleBenefit(benefit)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                        selected
                          ? "bg-[#1E5BE0] text-white border-[#1E5BE0]"
                          : "bg-[#F8FAFD] text-[#6B7694] border-[#E3E8F0] hover:border-[#1E5BE0]"
                      }`}
                    >
                      {selected && <Check className="w-3 h-3" />}
                      <span>{benefit}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 max-w-md">
                <input
                  type="text"
                  placeholder="Add custom perk (e.g. Uniform provided)"
                  value={customBenefit}
                  onChange={(e) => setCustomBenefit(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCustomBenefit();
                    }
                  }}
                  className="flex-1 bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] px-3 py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                />
                <button
                  type="button"
                  onClick={handleAddCustomBenefit}
                  className="px-3.5 py-2 rounded-xl bg-[#E8F0FF] text-[#1E5BE0] font-bold hover:bg-[#d8e6ff] transition cursor-pointer"
                >
                  Add
                </button>
              </div>

              {form.benefits.some((b) => !POPULAR_PART_TIME_BENEFITS.includes(b)) && (
                <div className="flex flex-wrap gap-1.5">
                  {form.benefits
                    .filter((b) => !POPULAR_PART_TIME_BENEFITS.includes(b))
                    .map((custom) => (
                      <span
                        key={custom}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold"
                      >
                        <span>{custom}</span>
                        <button
                          type="button"
                          onClick={() => handleToggleBenefit(custom)}
                          className="hover:text-rose-600 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                </div>
              )}

              <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#EEF1F7]">
                <div className="flex items-center gap-3">
                  <label className="font-bold text-[#0B1F4B]">Listing Status:</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as "PUBLISHED" | "DRAFT" })
                    }
                    className="bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] font-semibold px-3 py-2 rounded-xl focus:outline-none"
                  >
                    <option value="PUBLISHED">Publish Immediately (Show in App)</option>
                    <option value="DRAFT">Save as Draft</option>
                  </select>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="px-4 py-2.5 rounded-xl border border-[#E3E8F0] text-[#6B7694] font-semibold hover:bg-[#F4F6FA] transition cursor-pointer"
                  >
                    Reset
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#e86000] text-white font-bold shadow-sm transition cursor-pointer disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Uploading...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {editingJobId ? "Update Part-Time Job" : "Upload Part-Time Job"}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </form>
        ) : (
          /* ============================================================== */
          /* TAB 2: UPLOADED PART-TIME JOBS LIST                            */
          /* ============================================================== */
          <div className="bg-white rounded-2xl border border-[#EEF1F7] shadow-[0_4px_16px_rgba(11,31,75,0.04)] overflow-hidden">
            {/* Filters Bar */}
            <div className="p-4 sm:p-5 border-b border-[#EEF1F7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#6B7694] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search by job title, location, contact name or number..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-xs text-[#0B1F4B] pl-10 pr-4 py-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                />
              </div>

              <div className="flex items-center gap-2">
                {["ALL", "PUBLISHED", "PAUSED", "DRAFT"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                      statusFilter === st
                        ? "bg-[#1E5BE0] text-white"
                        : "bg-[#F4F6FA] text-[#6B7694] hover:text-[#0B1F4B]"
                    }`}
                  >
                    {st === "ALL" ? "All" : st.charAt(0) + st.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            {isLoading ? (
              <div className="py-16 flex flex-col items-center justify-center gap-2 text-[#6B7694]">
                <Loader2 className="w-7 h-7 animate-spin text-[#1E5BE0]" />
                <span className="text-xs font-medium">Loading part-time jobs...</span>
              </div>
            ) : jobs.length === 0 ? (
              <div className="py-14 px-4 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#E8F0FF] text-[#1E5BE0] flex items-center justify-center mx-auto">
                  <Clock className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-[#0B1F4B]">
                  No part-time jobs uploaded yet
                </h3>
                <p className="text-xs text-[#6B7694] max-w-sm mx-auto">
                  Click &ldquo;Upload Part-Time Job&rdquo; to post hourly shift openings for candidates.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("upload")}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Upload First Part-Time Job</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#EEF1F7]">
                {jobs.map((job) => (
                  <div
                    key={job.id}
                    className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAFBFD] transition"
                  >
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
                        {job.category && (
                          <span className="px-2 py-0.5 rounded-md bg-[#E8F0FF] text-[#1E5BE0] text-[10px] font-semibold">
                            {job.category}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B7694]">
                        {job.companyName && (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#0B1F4B]">
                            <Building2 className="w-3.5 h-3.5 text-[#1E5BE0]" />
                            {job.companyName}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 font-bold text-[#22B573]">
                          <IndianRupee className="w-3.5 h-3.5" />
                          ₹{job.hourlySalary}
                          {job.hourlySalaryMax ? ` - ₹${job.hourlySalaryMax}` : ""}/hr
                          {job.paymentFrequency ? ` (${job.paymentFrequency})` : ""}
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-[#0B1F4B]">
                          <Clock className="w-3.5 h-3.5 text-[#FF6B00]" />
                          {job.hoursPerDay}
                          {job.shiftTiming ? ` • ${job.shiftTiming}` : ""}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#1E5BE0]" />
                          {job.location}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#6B7694]">
                        <span className="inline-flex items-center gap-1">
                          <User className="w-3 h-3" />
                          Contact: <strong className="text-[#0B1F4B]">{job.contactPersonName}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3 text-[#22B573]" />
                          <strong className="text-[#0B1F4B]">{job.contactNumber}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {job.vacancies} {job.vacancies === 1 ? "Vacancy" : "Vacancies"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          Uploaded {formatDate(job.createdAt)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEditJob(job)}
                        disabled={busyId === job.id}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#E8F0FF] text-[#1E5BE0] hover:bg-[#d8e6ff] text-xs font-bold transition cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleStatus(job)}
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
                        onClick={() => handleDelete(job)}
                        disabled={busyId === job.id}
                        className="p-2 rounded-xl text-[#6B7694] hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        title="Delete part-time job"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
