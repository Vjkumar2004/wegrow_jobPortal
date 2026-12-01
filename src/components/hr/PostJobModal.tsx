"use client";

import React, { useState, useEffect, useRef } from "react";
import Portal from "@/components/common/Portal";
import {
  Briefcase,
  X,
  CheckCircle2,
  Sparkles,
  MapPin,
  Users,
  Code,
  PlusCircle,
  Plus,
  Trash2,
  Layers,
  Gift,
  Check,
  Pencil,
  GraduationCap,
  Building2,
} from "lucide-react";
import { hrService } from "@/services/hr.service";
import { Job, HiringStage } from "@/types";

const POPULAR_BENEFITS = [
  "Health & Medical Insurance",
  "Flexible Working Hours",
  "Performance Bonus",
  "Free Meals & Snacks",
  "Remote / Hybrid Flexibility",
  "Upskilling & Certification Allowance",
  "PF & Gratuity",
  "Paid Time Off (PTO)",
  "Relocation Assistance",
];

const EXPERIENCE_OPTIONS = [
  { label: "Fresher (0 - 1 yr)", value: "Fresher (0 - 1 yr)" },
  { label: "0 - 2 yrs", value: "0 - 2 yrs" },
  { label: "1 - 3 yrs", value: "1 - 3 yrs" },
  { label: "2 - 4 yrs", value: "2 - 4 yrs" },
  { label: "3 - 5 yrs", value: "3 - 5 yrs" },
  { label: "5+ yrs", value: "5+ yrs" },
  { label: "Internship Only", value: "Internship" },
];

const DEFAULT_STAGES: HiringStage[] = [
  { step: "01", title: "Apply Online", desc: "Profile & credentials submitted" },
  { step: "02", title: "Shortlisting", desc: "Recruiter screening & assessment" },
  { step: "03", title: "Technical Interview", desc: "Technical problem solving & coding round" },
  { step: "04", title: "HR Discussion & Offer", desc: "Culture fit, compensation & onboarding" },
];

function toDateInputValue(dateStr?: string): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function resolveExperienceOption(job: Job): string {
  if (job.jobType === "Internship" || job.experience?.toLowerCase().includes("internship")) {
    return "Internship";
  }
  const min = job.minExperience ?? 0;
  const max = job.maxExperience;
  if (min === 0 && (max === 0 || max === 1)) return "Fresher (0 - 1 yr)";
  if (min === 0 && max === 2) return "0 - 2 yrs";
  if (min === 1 && max === 3) return "1 - 3 yrs";
  if (min === 2 && max === 4) return "2 - 4 yrs";
  if (min === 3 && max === 5) return "3 - 5 yrs";
  if (min >= 5 && (max === undefined || max === null)) return "5+ yrs";

  const matched = EXPERIENCE_OPTIONS.find(
    (opt) => opt.value.toLowerCase() === (job.experience || "").toLowerCase()
  );
  if (matched) return matched.value;
  return job.experience || "Fresher (0 - 1 yr)";
}

interface PostJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJobCreated?: (newJob: Job) => void;
  initialJob?: Job | null;
  onJobUpdated?: (updatedJob: Job) => void;
}

export default function PostJobModal({
  isOpen,
  onClose,
  onJobCreated,
  initialJob = null,
  onJobUpdated,
}: PostJobModalProps) {
  const isEditMode = Boolean(initialJob?.id);
  const initializedKeyRef = useRef<string>("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Form states matching rich job portal standards
  const [title, setTitle] = useState("");
  const [subCompanyName, setSubCompanyName] = useState("");
  const [description, setDescription] = useState("");
  const [responsibilities, setResponsibilities] = useState("");
  const [requirements, setRequirements] = useState("");
  const [eligibility, setEligibility] = useState("");
  const [skills, setSkills] = useState("React, Node.js, TypeScript, SQL");
  const [location, setLocation] = useState("Bengaluru, Karnataka (Hybrid)");
  const [discloseSalary, setDiscloseSalary] = useState(true);
  const [salaryMin, setSalaryMin] = useState("650000");
  const [salaryMax, setSalaryMax] = useState("1200000");
  const [experience, setExperience] = useState("Fresher (0 - 1 yr)");
  const [jobType, setJobType] = useState("Full Time");
  const [workMode, setWorkMode] = useState("Hybrid");
  const [deadline, setDeadline] = useState("2026-12-30");
  const [openings, setOpenings] = useState("5");

  // Dynamic Hiring Stages / Interview Rounds
  const [hiringStages, setHiringStages] = useState<HiringStage[]>(DEFAULT_STAGES);

  // Benefits & Perks
  const [selectedBenefits, setSelectedBenefits] = useState<string[]>([
    "Health & Medical Insurance",
    "Flexible Working Hours",
    "Performance Bonus",
  ]);
  const [customBenefitInput, setCustomBenefitInput] = useState("");

  // Sync form fields once when modal opens for a given job (prevents async re-renders from wiping user input)
  useEffect(() => {
    if (!isOpen) {
      initializedKeyRef.current = "";
      return;
    }

    const currentKey = initialJob?.id ? `edit:${initialJob.id}` : "create";
    if (initializedKeyRef.current === currentKey) {
      return;
    }
    initializedKeyRef.current = currentKey;

    setErrorMessage("");
    setSuccessMessage("");

    if (initialJob) {
      setTitle(initialJob.title || "");
      setSubCompanyName(initialJob.subCompanyName || "");
      setDescription(initialJob.description || "");
      setResponsibilities((initialJob.responsibilities || []).join("\n"));
      setRequirements((initialJob.requirements || []).join("\n"));
      setEligibility(initialJob.eligibility || "");
      setSkills((initialJob.skills || []).join(", "));
      setLocation(initialJob.location || "");

      const hasDisclosedSalary =
        (initialJob.salaryMin != null && initialJob.salaryMin > 0) ||
        (initialJob.salaryMax != null && initialJob.salaryMax > 0);
      setDiscloseSalary(hasDisclosedSalary);
      setSalaryMin(initialJob.salaryMin != null ? String(initialJob.salaryMin) : "");
      setSalaryMax(initialJob.salaryMax != null ? String(initialJob.salaryMax) : "");

      setExperience(resolveExperienceOption(initialJob));
      setJobType(initialJob.jobType || "Full Time");
      setWorkMode(initialJob.workMode || "On-site");
      setDeadline(toDateInputValue(initialJob.deadline));
      setOpenings(String(initialJob.openings || 1));
      setSelectedBenefits(initialJob.benefits || []);
      setHiringStages(
        initialJob.hiringStages && initialJob.hiringStages.length > 0
          ? initialJob.hiringStages
          : DEFAULT_STAGES
      );
    } else {
      setTitle("");
      setSubCompanyName("");
      setDescription("");
      setResponsibilities("");
      setRequirements("");
      setEligibility("");
      setSkills("React, Node.js, TypeScript, SQL");
      setLocation("Bengaluru, Karnataka (Hybrid)");
      setDiscloseSalary(true);
      setSalaryMin("650000");
      setSalaryMax("1200000");
      setExperience("Fresher (0 - 1 yr)");
      setJobType("Full Time");
      setWorkMode("Hybrid");
      setDeadline("2026-12-30");
      setOpenings("5");
      setSelectedBenefits([
        "Health & Medical Insurance",
        "Flexible Working Hours",
        "Performance Bonus",
      ]);
      setHiringStages(DEFAULT_STAGES);
    }
  }, [isOpen, initialJob]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") onClose();
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        window.removeEventListener("keydown", handleKeyDown);
        document.body.style.overflow = "unset";
      };
    }
  }, [isOpen, onClose]);

  const handleAddStage = () => {
    const nextStepNum = String(hiringStages.length + 1).padStart(2, "0");
    setHiringStages([
      ...hiringStages,
      {
        step: nextStepNum,
        title: `Round ${hiringStages.length + 1}`,
        desc: "Evaluation focus for this round",
      },
    ]);
  };

  const handleRemoveStage = (index: number) => {
    const filtered = hiringStages.filter((_, idx) => idx !== index);
    const renumbered = filtered.map((stage, idx) => ({
      ...stage,
      step: String(idx + 1).padStart(2, "0"),
    }));
    setHiringStages(renumbered);
  };

  const handleStageChange = (index: number, field: "title" | "desc", value: string) => {
    const updated = [...hiringStages];
    updated[index] = { ...updated[index], [field]: value };
    setHiringStages(updated);
  };

  const handleToggleBenefit = (benefit: string) => {
    if (selectedBenefits.includes(benefit)) {
      setSelectedBenefits(selectedBenefits.filter((b) => b !== benefit));
    } else {
      setSelectedBenefits([...selectedBenefits, benefit]);
    }
  };

  const handleAddCustomBenefit = () => {
    const trimmed = customBenefitInput.trim();
    if (trimmed && !selectedBenefits.includes(trimmed)) {
      setSelectedBenefits([...selectedBenefits, trimmed]);
      setCustomBenefitInput("");
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");

    const parsedMin = discloseSalary && salaryMin.trim() !== "" ? Number(salaryMin) : null;
    const parsedMax = discloseSalary && salaryMax.trim() !== "" ? Number(salaryMax) : null;

    if (
      parsedMin !== null &&
      parsedMax !== null &&
      !isNaN(parsedMin) &&
      !isNaN(parsedMax) &&
      parsedMax < parsedMin
    ) {
      setErrorMessage("Max CTC cannot be less than Min CTC.");
      setIsSubmitting(false);
      return;
    }

    const parsedSkills = skills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const parsedResponsibilities = responsibilities
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const parsedRequirements = requirements
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      if (isEditMode && initialJob) {
        const updated = await hrService.updateJob(initialJob.id, {
          title: title.trim(),
          subCompanyName: subCompanyName.trim(),
          description: description.trim(),
          responsibilities: parsedResponsibilities,
          requirements: parsedRequirements,
          eligibility: eligibility.trim(),
          skills: parsedSkills,
          location: location.trim(),
          salaryMin: parsedMin ?? undefined,
          salaryMax: parsedMax ?? undefined,
          isSalaryDisclosed: discloseSalary && (parsedMin !== null || parsedMax !== null),
          experience,
          jobType: jobType as any,
          workMode: workMode as any,
          deadline: deadline ? deadline : (null as any),
          openings: Math.max(1, Number(openings) || 1),
          benefits: selectedBenefits,
          hiringStages,
        } as any);

        setSuccessMessage("Job opening updated successfully!");
        if (onJobUpdated) onJobUpdated(updated);
        setTimeout(() => {
          setSuccessMessage("");
          onClose();
        }, 1000);
      } else {
        const created = await hrService.createJob({
          title: title.trim(),
          subCompanyName: subCompanyName.trim() || undefined,
          description: description.trim(),
          responsibilities: parsedResponsibilities,
          requirements: parsedRequirements,
          eligibility: eligibility.trim(),
          skills: parsedSkills,
          location: location.trim(),
          salaryMin: parsedMin ?? undefined,
          salaryMax: parsedMax ?? undefined,
          isSalaryDisclosed: discloseSalary && (parsedMin !== null || parsedMax !== null),
          experience,
          jobType: jobType as any,
          workMode: workMode as any,
          deadline: deadline || undefined,
          openings: Math.max(1, Number(openings) || 1),
          benefits: selectedBenefits,
          hiringStages: hiringStages.length > 0 ? hiringStages : undefined,
        });

        // Auto-publish so it appears on the student jobs page immediately
        if (created?.id) {
          await hrService.publishJob(created.id);
          created.status = "Published";
        }

        setSuccessMessage("Job opening published successfully! Added to your dashboard.");
        if (onJobCreated) onJobCreated(created);
        setTimeout(() => {
          setSuccessMessage("");
          onClose();
        }, 1400);
      }
    } catch (err: any) {
      const apiErr = err?.response?.data;
      const details = Array.isArray(apiErr?.error?.details)
        ? apiErr.error.details
            .map((d: any) => (d?.field ? `${d.field}: ${d.message}` : d?.message))
            .filter(Boolean)
            .join(" | ")
        : "";
      const baseMsg =
        apiErr?.message ||
        err?.message ||
        (isEditMode ? "Failed to update job." : "Failed to post job.");
      setErrorMessage(details ? `${baseMsg} (${details})` : baseMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickTemplate = () => {
    setTitle("Graduate Software Engineer (Fresher 2026)");
    setLocation("Bengaluru / Chennai / Hyderabad (Hybrid)");
    setDiscloseSalary(true);
    setSalaryMin("650000");
    setSalaryMax("1200000");
    setExperience("Fresher (0 - 1 yr)");
    setJobType("Full Time");
    setWorkMode("Hybrid");
    setOpenings("8");
    setEligibility("B.E / B.Tech / MCA (2025 / 2026 Batch)");
    setSkills("React, Node.js, Java, Python, SQL, REST APIs, Git");
    setDescription(
      "We are hiring enthusiastic final year engineering graduates and recent pass-outs for our flagship core engineering team. You will build highly scalable cloud services and interactive digital interfaces for global enterprise users."
    );
    setResponsibilities(
      "Develop and maintain high performance React frontend applications.\nBuild resilient microservices using Node.js or Java Spring Boot.\nParticipate in code reviews, technical architecture sessions, and automated unit testing.\nCollaborate closely with product managers and UX designers."
    );
    setRequirements(
      "B.E / B.Tech / MCA in Computer Science, IT, or related technical disciplines.\nStrong conceptual understanding of data structures, algorithms, and OOP principles.\nHands-on experience with modern JavaScript, Git version control, and relational databases.\nExcellent analytical mindset and proactive communication skills."
    );
    setSelectedBenefits([
      "Health & Medical Insurance",
      "Flexible Working Hours",
      "Performance Bonus",
      "Free Meals & Snacks",
      "Learning & Upskilling Stipend",
    ]);
    setHiringStages([
      { step: "01", title: "Apply Online", desc: "Profile & credentials submitted" },
      { step: "02", title: "Technical Assessment", desc: "Online aptitude & coding round" },
      { step: "03", title: "Technical Interview", desc: "Live system design & coding discussion" },
      { step: "04", title: "HR Discussion & Offer", desc: "Culture fit & compensation discussion" },
    ]);
  };

  const hasCustomExperience =
    experience && !EXPERIENCE_OPTIONS.some((opt) => opt.value === experience);

  return (
    <Portal>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
        <div className="bg-white rounded-[20px] max-w-3xl w-full my-8 shadow-2xl border border-[#EEF1F7] overflow-hidden flex flex-col max-h-[92vh]">
          {/* Modal Header */}
          <div className="p-5 sm:p-6 border-b border-[#EEF1F7] flex items-center justify-between bg-gradient-to-r from-white via-white to-blue-50/50 shrink-0">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E5BE0] bg-[#E8F0FF] px-2.5 py-0.5 rounded-full mb-1">
                {isEditMode ? (
                  <>
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit Opening</span>
                  </>
                ) : (
                  <>
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>New Opening</span>
                  </>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B1F4B] tracking-tight">
                {isEditMode ? "Edit Campus Job Opening" : "Post New Campus Job Opening"}
              </h2>
              <p className="text-xs text-[#6B7694] mt-0.5">
                {isEditMode
                  ? "Update salary, expiry date, location, eligibility, skills, or hiring rounds."
                  : "Fill role requirements or load the standard engineering fresher template."}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {!isEditMode && (
                <button
                  type="button"
                  onClick={handleQuickTemplate}
                  className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#1E5BE0] bg-[#E8F0FF] hover:bg-[#d8e6ff] px-2.5 sm:px-3 py-1.5 rounded-lg transition cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
                  <span className="hidden sm:inline">Fill SDE Template</span>
                  <span className="sm:hidden">Auto-fill</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-[#6B7694] hover:bg-[#F1F4F9] hover:text-[#0B1F4B] transition cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Success Alert */}
          {successMessage && (
            <div className="mx-6 mt-4 p-3.5 bg-[#E8F8EF] text-[#22B573] text-xs font-semibold rounded-xl border border-[#C6F0D8] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Error Alert */}
          {errorMessage && (
            <div className="mx-6 mt-4 p-3.5 bg-rose-50 text-rose-700 text-xs font-semibold rounded-xl border border-rose-200 flex items-start gap-2">
              <X className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Scrollable Form Body */}
          <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs">
            {/* Mobile Fill Template Button */}
            {!isEditMode && (
              <div className="sm:hidden">
                <button
                  type="button"
                  onClick={handleQuickTemplate}
                  className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[#1E5BE0] bg-[#E8F0FF] py-2 rounded-lg"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
                  <span>Fill SDE Fresher Template</span>
                </button>
              </div>
            )}

            {/* Section 1: Role Overview */}
            <div className="space-y-3.5">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#1E5BE0] border-b border-[#EEF1F7] pb-1.5">
                1. Role Title &amp; Core Specs
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Job Opening Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    placeholder="e.g. Sales Executive / Software Engineer"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] placeholder-[#6B7694] text-xs px-3.5 py-2.5 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Sub Company <span className="text-[10px] font-normal text-[#6B7694]">(Optional hiring client)</span>
                  </label>
                  <div className="relative">
                    <Building2 className="w-3.5 h-3.5 text-[#6B7694] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      maxLength={150}
                      placeholder="e.g. Krishna Yamaha"
                      value={subCompanyName}
                      onChange={(e) => setSubCompanyName(e.target.value)}
                      className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] placeholder-[#6B7694] text-xs pl-9 pr-3 py-2.5 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Employment Type
                  </label>
                  <select
                    value={jobType}
                    onChange={(e) => setJobType(e.target.value)}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] text-xs px-3 py-2.5 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20 cursor-pointer"
                  >
                    <option value="Full Time">Full Time</option>
                    <option value="Internship">Internship</option>
                    <option value="Part Time">Part Time</option>
                    <option value="Contract">Contract</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Work Mode
                  </label>
                  <select
                    value={workMode}
                    onChange={(e) => setWorkMode(e.target.value)}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] text-xs px-3 py-2.5 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20 cursor-pointer"
                  >
                    <option value="Hybrid">Hybrid</option>
                    <option value="On-site">On-site (Office)</option>
                    <option value="Remote">100% Remote</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Experience
                  </label>
                  <select
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] text-xs px-3 py-2.5 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20 cursor-pointer"
                  >
                    {hasCustomExperience && (
                      <option value={experience}>{experience}</option>
                    )}
                    {EXPERIENCE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Location <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <MapPin className="w-3.5 h-3.5 text-[#6B7694] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Sivakasi / Bengaluru, Karnataka"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] text-xs pl-9 pr-3 py-2.5 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Number of Openings <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Users className="w-3.5 h-3.5 text-[#6B7694] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="number"
                      required
                      min="1"
                      value={openings}
                      onChange={(e) => setOpenings(e.target.value)}
                      className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] text-xs pl-9 pr-3 py-2.5 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Compensation & Expiry Date */}
            <div className="space-y-3.5 pt-3 border-t border-[#EEF1F7]">
              <div className="flex items-center justify-between border-b border-[#EEF1F7] pb-1.5">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#1E5BE0]">
                  2. Compensation &amp; Expiry Date
                </h4>
                <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#0B1F4B] cursor-pointer">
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
                  <span>Disclose Salary Package</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Min CTC (₹ / yr)
                  </label>
                  <input
                    type="number"
                    min="0"
                    disabled={!discloseSalary}
                    placeholder={discloseSalary ? "e.g. 300000" : "Not disclosed"}
                    value={discloseSalary ? salaryMin : ""}
                    onChange={(e) => setSalaryMin(e.target.value)}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] text-xs px-3 py-2.5 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20 disabled:opacity-50"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Max CTC (₹ / yr)
                  </label>
                  <input
                    type="number"
                    min="0"
                    disabled={!discloseSalary}
                    placeholder={discloseSalary ? "e.g. 600000" : "Not disclosed"}
                    value={discloseSalary ? salaryMax : ""}
                    onChange={(e) => setSalaryMax(e.target.value)}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] text-xs px-3 py-2.5 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20 disabled:opacity-50"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="font-semibold text-[#0B1F4B]">
                      Expiry Date / Deadline
                    </label>
                    {deadline && (
                      <button
                        type="button"
                        onClick={() => setDeadline("")}
                        className="text-[10px] font-semibold text-rose-600 hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <input
                    type="date"
                    required={!isEditMode}
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] text-xs px-3 py-2.5 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Eligibility, Skills & Descriptions */}
            <div className="space-y-3.5 pt-3 border-t border-[#EEF1F7]">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#1E5BE0] border-b border-[#EEF1F7] pb-1.5">
                3. Eligibility, Skills &amp; Job Description
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Qualification / Eligibility
                  </label>
                  <div className="relative">
                    <GraduationCap className="w-3.5 h-3.5 text-[#6B7694] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="e.g. BE / Any Degree / Diploma / ITI"
                      value={eligibility}
                      onChange={(e) => setEligibility(e.target.value)}
                      className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] text-xs pl-9 pr-3 py-2.5 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                    Skills (Comma separated) {!isEditMode && <span className="text-rose-500">*</span>}
                  </label>
                  <div className="relative">
                    <Code className="w-3.5 h-3.5 text-[#6B7694] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required={!isEditMode}
                      placeholder="e.g. React, Node.js, Sales, Communication"
                      value={skills}
                      onChange={(e) => setSkills(e.target.value)}
                      className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] text-xs pl-9 pr-3 py-2.5 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                  Role Description <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  placeholder="Overview of the vacancy and candidate responsibilities..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] text-xs p-3 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20 resize-none leading-relaxed"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                  Key Responsibilities (One per line)
                </label>
                <textarea
                  rows={2}
                  placeholder="Build modular React components&#10;Write unit tests..."
                  value={responsibilities}
                  onChange={(e) => setResponsibilities(e.target.value)}
                  className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] text-xs p-3 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20 resize-none font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#0B1F4B] mb-1.5">
                  Requirements &amp; Additional Criteria (One per line)
                </label>
                <textarea
                  rows={2}
                  placeholder="B.E/B.Tech Computer Science 2025/2026 Batch&#10;Minimum 7.0 CGPA..."
                  value={requirements}
                  onChange={(e) => setRequirements(e.target.value)}
                  className="w-full bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] text-xs p-3 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#1E5BE0]/20 resize-none font-mono"
                />
              </div>
            </div>

            {/* Section 4: Recruitment Workflow / Interview Rounds */}
            <div className="space-y-3.5 pt-3 border-t border-[#EEF1F7]">
              <div className="flex items-center justify-between border-b border-[#EEF1F7] pb-1.5">
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#1E5BE0] flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" />
                    4. Recruitment Workflow (Interview Rounds)
                  </h4>
                  <p className="text-[10px] text-[#6B7694]">
                    Define the evaluation rounds &amp; stages for this campus role
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddStage}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1E5BE0] bg-[#E8F0FF] hover:bg-[#d8e6ff] px-2.5 py-1 rounded-lg transition cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Round</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {hiringStages.map((stage, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-[#F8FAFD] border border-[#EEF1F7] flex items-start sm:items-center gap-2.5 hover:border-[#D0E2FF] transition-all"
                  >
                    <div className="w-7 h-7 rounded-lg bg-[#1E5BE0] text-white flex items-center justify-center text-[10px] font-black shrink-0">
                      {stage.step}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 flex-1 w-full">
                      <div className="sm:col-span-5">
                        <label className="block text-[9px] font-bold text-[#6B7694] uppercase tracking-wider mb-0.5">
                          Round / Stage Title
                        </label>
                        <input
                          type="text"
                          required
                          value={stage.title}
                          onChange={(e) => handleStageChange(idx, "title", e.target.value)}
                          placeholder="e.g. Technical Interview"
                          className="w-full bg-white border border-[#E3E8F0] text-[#0B1F4B] text-xs px-2.5 py-1.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#1E5BE0]"
                        />
                      </div>
                      <div className="sm:col-span-7">
                        <label className="block text-[9px] font-bold text-[#6B7694] uppercase tracking-wider mb-0.5">
                          Focus / Criteria Description
                        </label>
                        <input
                          type="text"
                          required
                          value={stage.desc}
                          onChange={(e) => handleStageChange(idx, "desc", e.target.value)}
                          placeholder="e.g. Problem solving & coding round"
                          className="w-full bg-white border border-[#E3E8F0] text-[#0B1F4B] text-xs px-2.5 py-1.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#1E5BE0]"
                        />
                      </div>
                    </div>

                    {hiringStages.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveStage(idx)}
                        className="p-1 text-[#8E9AAC] hover:text-rose-500 hover:bg-rose-50 rounded-lg transition cursor-pointer self-center"
                        title="Remove this round"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Section 5: Perks & Benefits */}
            <div className="space-y-3.5 pt-3 border-t border-[#EEF1F7]">
              <div className="border-b border-[#EEF1F7] pb-1.5">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#1E5BE0] flex items-center gap-1.5">
                  <Gift className="w-3.5 h-3.5" />
                  5. Perks &amp; Benefits
                </h4>
                <p className="text-[10px] text-[#6B7694]">
                  Highlight company benefits &amp; offerings to attract students
                </p>
              </div>

              <div>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_BENEFITS.map((benefit) => {
                    const isSelected = selectedBenefits.includes(benefit);
                    return (
                      <button
                        key={benefit}
                        type="button"
                        onClick={() => handleToggleBenefit(benefit)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                          isSelected
                            ? "bg-[#E8F0FF] text-[#1E5BE0] border border-[#1E5BE0]/30 shadow-2xs font-bold"
                            : "bg-[#F4F6FA] text-[#6B7694] border border-[#E3E8F0] hover:bg-[#EAEFF8] hover:text-[#0B1F4B]"
                        }`}
                      >
                        {isSelected ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                        <span>{benefit}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Add custom benefit (e.g. Free Cab, Gym)..."
                  value={customBenefitInput}
                  onChange={(e) => setCustomBenefitInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCustomBenefit();
                    }
                  }}
                  className="flex-1 bg-[#F4F6FA] border border-[#E3E8F0] text-[#0B1F4B] text-xs px-3 py-2 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#1E5BE0]"
                />
                <button
                  type="button"
                  onClick={handleAddCustomBenefit}
                  className="px-3 py-2 bg-[#1E5BE0] hover:bg-[#1546B0] text-white text-xs font-bold rounded-lg transition cursor-pointer shrink-0"
                >
                  Add
                </button>
              </div>

              {selectedBenefits.length > 0 && (
                <div className="p-2.5 rounded-lg bg-[#F8FAFD] border border-[#EEF1F7]">
                  <span className="text-[9px] font-bold text-[#8E9AAC] uppercase tracking-wider block mb-1.5">
                    Selected Benefits ({selectedBenefits.length}):
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {selectedBenefits.map((b) => (
                      <span
                        key={b}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#D0E2FF] text-[#1E5BE0] text-[11px] font-medium shadow-2xs"
                      >
                        <Check className="w-2.5 h-2.5 text-[#22B573]" />
                        <span>{b}</span>
                        <button
                          type="button"
                          onClick={() => handleToggleBenefit(b)}
                          className="text-[#8E9AAC] hover:text-rose-500 cursor-pointer ml-1"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Form Actions Footer */}
            <div className="pt-4 border-t border-[#EEF1F7] flex items-center justify-end gap-3 sticky bottom-0 bg-white">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-[10px] border border-[#E3E8F0] text-xs font-semibold text-[#6B7694] hover:bg-[#F1F4F9] transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2.5 rounded-[10px] bg-[#FF6B00] hover:bg-[#e05e00] text-white text-xs font-bold shadow-md shadow-[#FF6B00]/20 transition-all cursor-pointer flex items-center gap-2 disabled:opacity-60"
              >
                {isSubmitting ? (
                  <span>{isEditMode ? "Saving Changes..." : "Publishing Opening..."}</span>
                ) : (
                  <>
                    {isEditMode ? <Check className="w-4 h-4" /> : <Briefcase className="w-4 h-4" />}
                    <span>{isEditMode ? "Save Changes" : "Publish Job Immediately"}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
}
