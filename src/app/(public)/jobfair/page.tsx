"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  User,
  Phone,
  Mail,
  MapPin,
  GraduationCap,
  Briefcase,
  CheckCircle2,
  AlertCircle,
  Code,
  Megaphone,
  Video,
  Palette,
  Users,
  Sparkles,
  Printer,
  ArrowRight,
  Send,
  Building2,
  FileCheck,
} from "lucide-react";
import { jobFairService, EducationEntry, JobFairRegistration } from "@/services/jobfair.service";

const ROLE_OPTIONS = [
  { id: "Junior Developer", label: "Junior Developer", icon: Code, color: "text-blue-600 bg-blue-50 border-blue-200" },
  { id: "Digital Marketing", label: "Digital Marketing", icon: Megaphone, color: "text-amber-600 bg-amber-50 border-amber-200" },
  { id: "Video Editor", label: "Video Editor", icon: Video, color: "text-purple-600 bg-purple-50 border-purple-200" },
  { id: "Graphic Designer", label: "Graphic Designer", icon: Palette, color: "text-rose-600 bg-rose-50 border-rose-200" },
  { id: "Trainer", label: "Trainer", icon: Users, color: "text-emerald-600 bg-emerald-50 border-emerald-200" },
];

const DEFAULT_EDUCATION: EducationEntry[] = [
  { level: "PG (Postgraduate)", course: "", institution: "", yearOfPassing: "", percentage: "" },
  { level: "UG (Undergraduate)", course: "", institution: "", yearOfPassing: "", percentage: "" },
  { level: "Higher Secondary (12th)", course: "", institution: "", yearOfPassing: "", percentage: "" },
  { level: "SSLC / 10th", course: "", institution: "", yearOfPassing: "", percentage: "" },
];

export default function JobFairRegistrationPage() {
  // Form State
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [altPhone, setAltPhone] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [sameAsPhone, setSameAsPhone] = useState(false);
  const [address, setAddress] = useState("");

  // Education State
  const [education, setEducation] = useState<EducationEntry[]>(DEFAULT_EDUCATION);

  // Working Status State
  const [isWorking, setIsWorking] = useState<boolean | null>(null);
  const [currentCompany, setCurrentCompany] = useState("");
  const [currentDesignation, setCurrentDesignation] = useState("");
  const [totalExperience, setTotalExperience] = useState("");
  const [currentSalary, setCurrentSalary] = useState("");
  const [notWorkingReason, setNotWorkingReason] = useState("");

  // Interested Roles State
  const [interestedRoles, setInterestedRoles] = useState<string[]>([]);
  const [otherRole, setOtherRole] = useState("");

  // Submission State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [registeredData, setRegisteredData] = useState<JobFairRegistration | null>(null);

  // Toggle role selection
  const toggleRole = (roleId: string) => {
    setInterestedRoles((prev) =>
      prev.includes(roleId) ? prev.filter((r) => r !== roleId) : [...prev, roleId]
    );
  };

  // Update education row
  const handleEduChange = (index: number, field: keyof EducationEntry, val: string) => {
    setEducation((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: val };
      return copy;
    });
  };

  // WhatsApp checkbox sync
  const handleSameAsPhone = (checked: boolean) => {
    setSameAsPhone(checked);
    if (checked) {
      setWhatsapp(phone);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !phone.trim() || !email.trim() || !whatsapp.trim() || !address.trim()) {
      setError("Please complete all required Personal Details fields.");
      window.scrollTo({ top: 100, behavior: "smooth" });
      return;
    }

    if (isWorking === null) {
      setError("Please select whether you are currently working or not.");
      return;
    }

    const finalRoles = [...interestedRoles];
    if (otherRole.trim()) {
      finalRoles.push(otherRole.trim());
    }

    if (finalRoles.length === 0) {
      setError("Please select at least one role you are interested in.");
      return;
    }

    // Filter education entries that have at least course or institution filled
    const filledEdu = education.filter(
      (e) => e.course.trim() || e.institution.trim() || e.yearOfPassing.trim() || e.percentage.trim()
    );

    setLoading(true);

    try {
      const result = await jobFairService.register({
        fullName: fullName.trim(),
        phone: phone.trim(),
        altPhone: altPhone.trim() || undefined,
        email: email.trim(),
        whatsapp: (sameAsPhone ? phone : whatsapp).trim(),
        address: address.trim(),
        education: filledEdu.length > 0 ? filledEdu : education,
        isWorking,
        currentCompany: isWorking ? currentCompany.trim() : undefined,
        currentDesignation: isWorking ? currentDesignation.trim() : undefined,
        totalExperience: isWorking ? totalExperience.trim() : undefined,
        currentSalary: isWorking ? currentSalary.trim() : undefined,
        notWorkingReason: !isWorking ? notWorkingReason.trim() : undefined,
        interestedRoles: finalRoles,
      });

      setRegisteredData(result.data);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to submit registration. Please check your inputs.");
    } finally {
      setLoading(false);
    }
  };

  // Success view
  if (registeredData) {
    return (
      <div className="min-h-screen bg-[#F4F7FC] py-10 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto bg-white rounded-3xl p-6 sm:p-10 shadow-lg border border-slate-200 space-y-6 text-center">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0052B4] bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
              Registration Confirmed
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F4B] pt-2">
              Thank you for your registration!
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Your candidate registration for the WeGrow Job Fair has been successfully submitted.
            </p>
          </div>

          {/* Registration Slip Card */}
          <div className="bg-gradient-to-br from-blue-50/70 to-orange-50/40 rounded-2xl p-5 border border-blue-100 text-left space-y-3">
            <div className="flex items-center justify-between border-b border-blue-200/60 pb-3">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Registration Number
                </span>
                <div className="text-xl sm:text-2xl font-black text-[#0052B4] tracking-tight">
                  {registeredData.registrationNo}
                </div>
              </div>
              <span className="px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-full">
                Active Slip
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
              <div>
                <span className="text-slate-400 block text-[11px]">Candidate Name</span>
                <span className="font-bold text-[#0B1F4B]">{registeredData.fullName}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Phone / WhatsApp</span>
                <span className="font-bold text-[#0B1F4B]">{registeredData.phone}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Email ID</span>
                <span className="font-bold text-[#0B1F4B]">{registeredData.email}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Working Status</span>
                <span className="font-bold text-[#0B1F4B]">
                  {registeredData.isWorking ? "Currently Working" : "Fresher / Not Working"}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-blue-200/60">
              <span className="text-slate-400 block text-[11px] mb-1">Interested Roles:</span>
              <div className="flex flex-wrap gap-1.5">
                {registeredData.interestedRoles.map((r, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-0.5 rounded-lg bg-white border border-blue-200 text-[#0052B4] font-semibold text-[11px]"
                  >
                    {r}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <Printer className="w-4 h-4" /> Print / Save Slip
            </button>
            <Link
              href="/"
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#0052B4] hover:bg-[#004090] text-white font-bold text-xs transition flex items-center justify-center gap-2 shadow-xs"
            >
              Back to Home <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="pt-4 border-t border-slate-100 text-xs text-slate-400">
            For support or enquiries: <span className="font-semibold text-slate-600">93443 37332</span> | wegrowcampus.in
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7FC] py-6 sm:py-10 px-3 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Printable/Visual Form Container */}
        <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
          {/* Form Header matching the flyer */}
          <div className="p-5 sm:p-8 bg-gradient-to-r from-blue-50/70 via-white to-orange-50/50 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-center gap-4 flex-wrap">
              <img
                src="/wegrow-jobz-logo.png"
                alt="WeGrow JobZ"
                className="h-10 sm:h-12 w-auto object-contain"
              />
              <div className="h-8 w-[1px] bg-slate-300 hidden sm:block" />
              <div>
                <div className="text-xs sm:text-sm font-black text-[#0052B4] tracking-tight">
                  WeGrow <span className="text-[#F58220]">Skill Campus</span>
                </div>
                <div className="text-[10px] text-slate-500 font-semibold">& Business School</div>
              </div>
            </div>

            <div className="text-left md:text-right">
              <div className="inline-flex items-center gap-2 bg-[#0052B4] text-white px-4 py-1.5 rounded-full text-xs font-bold shadow-xs">
                <Users className="w-3.5 h-3.5" />
                <span>Job Fair Registration</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-1 font-medium">
                Candidate Entry & Screening Form
              </div>
            </div>
          </div>

          {/* Subtitle Alert Note */}
          <div className="bg-[#FFF8F0] border-b border-[#FFE8CC] px-5 sm:px-8 py-2.5 flex items-center gap-2 text-xs font-semibold text-[#B45309]">
            <AlertCircle className="w-4 h-4 text-[#F58220] shrink-0" />
            <span>Please fill in your details clearly and completely.</span>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="m-5 sm:m-8 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Registration Form */}
          <form onSubmit={handleSubmit} className="p-5 sm:p-8 space-y-8">
            {/* SECTION 1: PERSONAL DETAILS */}
            <div className="border border-blue-200 rounded-2xl p-5 sm:p-6 relative bg-white shadow-2xs space-y-4">
              <div className="absolute -top-3.5 left-5 bg-[#0052B4] text-white px-3.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-xs">
                <User className="w-3.5 h-3.5" /> 1. Personal Details
              </div>

              <div className="pt-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Full Name */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-[#0B1F4B] mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name as in certificates"
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-[#0B1F4B] focus:border-[#0052B4] focus:bg-white focus:outline-none transition"
                  />
                </div>

                {/* Phone Number */}
                <div>
                  <label className="block text-xs font-bold text-[#0B1F4B] mb-1">
                    Phone Number <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (sameAsPhone) setWhatsapp(e.target.value);
                      }}
                      placeholder="e.g. 9876543210"
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-[#0B1F4B] focus:border-[#0052B4] focus:bg-white focus:outline-none transition"
                    />
                  </div>
                </div>

                {/* Alternative Phone */}
                <div>
                  <label className="block text-xs font-bold text-[#0B1F4B] mb-1">
                    Alternative Phone Number
                  </label>
                  <input
                    type="tel"
                    value={altPhone}
                    onChange={(e) => setAltPhone(e.target.value)}
                    placeholder="Secondary contact number"
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-[#0B1F4B] focus:border-[#0052B4] focus:bg-white focus:outline-none transition"
                  />
                </div>

                {/* Email ID */}
                <div>
                  <label className="block text-xs font-bold text-[#0B1F4B] mb-1">
                    Email ID <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="your.email@example.com"
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-[#0B1F4B] focus:border-[#0052B4] focus:bg-white focus:outline-none transition"
                    />
                  </div>
                </div>

                {/* WhatsApp Number */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-[#0B1F4B]">
                      WhatsApp Number <span className="text-rose-500">*</span>
                    </label>
                    <label className="flex items-center gap-1.5 text-[11px] text-slate-500 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sameAsPhone}
                        onChange={(e) => handleSameAsPhone(e.target.checked)}
                        className="rounded text-[#0052B4] focus:ring-0 cursor-pointer"
                      />
                      <span>Same as Phone</span>
                    </label>
                  </div>
                  <input
                    type="tel"
                    required
                    disabled={sameAsPhone}
                    value={sameAsPhone ? phone : whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="WhatsApp contact number"
                    className="w-full bg-[#F5F8FC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-[#0B1F4B] focus:border-[#0052B4] focus:bg-white focus:outline-none transition disabled:opacity-60"
                  />
                </div>

                {/* Address */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-[#0B1F4B] mb-1">
                    Address <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <textarea
                      rows={2}
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Complete residential address with city & pincode"
                      className="w-full bg-[#F5F8FC] border border-slate-200 rounded-xl pl-9 pr-3.5 py-2 text-xs text-[#0B1F4B] focus:border-[#0052B4] focus:bg-white focus:outline-none transition resize-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 2: EDUCATION DETAILS */}
            <div className="border border-blue-200 rounded-2xl p-5 sm:p-6 relative bg-white shadow-2xs space-y-4">
              <div className="absolute -top-3.5 left-5 bg-[#0052B4] text-white px-3.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-xs">
                <GraduationCap className="w-3.5 h-3.5" /> 2. Education Details
              </div>

              <div className="pt-2 overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[620px]">
                  <thead>
                    <tr className="bg-[#FFF4E8] text-[#0B1F4B] text-[11px] font-bold border border-orange-200">
                      <th className="p-2.5 w-36 border-r border-orange-200">Level</th>
                      <th className="p-2.5 border-r border-orange-200">Course / Degree (e.g., B.E., B.Sc, MBA)</th>
                      <th className="p-2.5 border-r border-orange-200">Institution / School</th>
                      <th className="p-2.5 w-24 border-r border-orange-200 text-center">Passing Year</th>
                      <th className="p-2.5 w-20 text-center">% / CGPA</th>
                    </tr>
                  </thead>
                  <tbody>
                    {education.map((item, idx) => (
                      <tr key={item.level} className="border border-slate-200 text-xs hover:bg-[#F8FAFD]">
                        <td className="p-2.5 font-bold text-slate-700 bg-slate-50 border-r border-slate-200">
                          {item.level}
                        </td>
                        <td className="p-1.5 border-r border-slate-200">
                          <input
                            type="text"
                            value={item.course}
                            onChange={(e) => handleEduChange(idx, "course", e.target.value)}
                            placeholder="e.g. B.E. CSE"
                            className="w-full px-2 py-1.5 bg-transparent rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0052B4]"
                          />
                        </td>
                        <td className="p-1.5 border-r border-slate-200">
                          <input
                            type="text"
                            value={item.institution}
                            onChange={(e) => handleEduChange(idx, "institution", e.target.value)}
                            placeholder="College / School name"
                            className="w-full px-2 py-1.5 bg-transparent rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0052B4]"
                          />
                        </td>
                        <td className="p-1.5 border-r border-slate-200 text-center">
                          <input
                            type="text"
                            value={item.yearOfPassing}
                            onChange={(e) => handleEduChange(idx, "yearOfPassing", e.target.value)}
                            placeholder="YYYY"
                            className="w-full text-center px-1 py-1.5 bg-transparent rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0052B4]"
                          />
                        </td>
                        <td className="p-1.5 text-center">
                          <input
                            type="text"
                            value={item.percentage}
                            onChange={(e) => handleEduChange(idx, "percentage", e.target.value)}
                            placeholder="%"
                            className="w-full text-center px-1 py-1.5 bg-transparent rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#0052B4]"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* BOTTOM 2-COLUMN GRID: SECTION 3 & SECTION 4 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* SECTION 3: CURRENT WORKING DETAILS */}
              <div className="border border-blue-200 rounded-2xl p-5 sm:p-6 relative bg-white shadow-2xs space-y-4">
                <div className="absolute -top-3.5 left-5 bg-[#0052B4] text-white px-3.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-xs">
                  <Briefcase className="w-3.5 h-3.5" /> 3. Current Working Details
                </div>

                <div className="pt-2 space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-[#0B1F4B] mb-2">
                      Are you currently working? <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex items-center gap-4">
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 bg-slate-50 px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100">
                        <input
                          type="radio"
                          name="workingStatus"
                          checked={isWorking === true}
                          onChange={() => setIsWorking(true)}
                          className="text-[#0052B4] focus:ring-0"
                        />
                        <span>Yes</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 bg-slate-50 px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100">
                        <input
                          type="radio"
                          name="workingStatus"
                          checked={isWorking === false}
                          onChange={() => setIsWorking(false)}
                          className="text-[#0052B4] focus:ring-0"
                        />
                        <span>No</span>
                      </label>
                    </div>
                  </div>

                  {/* If Yes Details */}
                  {isWorking === true && (
                    <div className="p-3.5 bg-blue-50/60 rounded-xl border border-blue-100 space-y-2.5 animate-fadeIn">
                      <div className="text-[11px] font-bold text-[#0052B4] uppercase tracking-wider">
                        Please provide company details:
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Current Company</label>
                        <input
                          type="text"
                          value={currentCompany}
                          onChange={(e) => setCurrentCompany(e.target.value)}
                          placeholder="Company name"
                          className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-[#0B1F4B] focus:border-[#0052B4] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Current Designation</label>
                        <input
                          type="text"
                          value={currentDesignation}
                          onChange={(e) => setCurrentDesignation(e.target.value)}
                          placeholder="Your current job title"
                          className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-[#0B1F4B] focus:border-[#0052B4] focus:outline-none"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Total Experience</label>
                          <input
                            type="text"
                            value={totalExperience}
                            onChange={(e) => setTotalExperience(e.target.value)}
                            placeholder="e.g. 1.5 Years"
                            className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-[#0B1F4B] focus:border-[#0052B4] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Current Salary (CTC)</label>
                          <input
                            type="text"
                            value={currentSalary}
                            onChange={(e) => setCurrentSalary(e.target.value)}
                            placeholder="e.g. 3.6 LPA"
                            className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-[#0B1F4B] focus:border-[#0052B4] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* If No Details */}
                  {isWorking === false && (
                    <div className="p-3.5 bg-orange-50/60 rounded-xl border border-orange-100 space-y-1.5 animate-fadeIn">
                      <label className="block text-[11px] font-bold text-[#B45309]">
                        If No, please mention the reason / status:
                      </label>
                      <input
                        type="text"
                        value={notWorkingReason}
                        onChange={(e) => setNotWorkingReason(e.target.value)}
                        placeholder="e.g. Fresher / Seeking first job / Career gap"
                        className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-[#0B1F4B] focus:border-[#F58220] focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* SECTION 4: INTERESTED ROLES */}
              <div className="border border-blue-200 rounded-2xl p-5 sm:p-6 relative bg-white shadow-2xs space-y-4">
                <div className="absolute -top-3.5 left-5 bg-[#0052B4] text-white px-3.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-xs">
                  <Sparkles className="w-3.5 h-3.5" /> 4. Interested Roles
                </div>

                <div className="pt-2 space-y-2.5">
                  <span className="block text-xs font-bold text-[#0B1F4B] mb-1">
                    Please select the roles you are interested in: <span className="text-rose-500">*</span>
                  </span>

                  <div className="space-y-2">
                    {ROLE_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const selected = interestedRoles.includes(opt.id);
                      return (
                        <label
                          key={opt.id}
                          className={`flex items-center gap-3 p-2.5 rounded-xl border transition cursor-pointer ${
                            selected
                              ? `${opt.color} shadow-xs font-bold`
                              : "border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleRole(opt.id)}
                            className="rounded text-[#0052B4] focus:ring-0 cursor-pointer"
                          />
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="text-xs">{opt.label}</span>
                        </label>
                      );
                    })}

                    {/* Other Custom Role */}
                    <div className="pt-1">
                      <input
                        type="text"
                        value={otherRole}
                        onChange={(e) => setOtherRole(e.target.value)}
                        placeholder="Other specific role (optional)..."
                        className="w-full bg-[#F5F8FC] border border-slate-200 rounded-xl px-3 py-2 text-xs text-[#0B1F4B] focus:border-[#0052B4] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-slate-500 font-medium text-center sm:text-left">
                📞 Help Desk: <span className="font-bold text-[#0B1F4B]">93443 37332</span> | wegrowcampus.in
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto bg-[#0052B4] hover:bg-[#004090] text-white px-8 py-3.5 rounded-2xl text-sm font-extrabold transition flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                {loading ? "Submitting Registration..." : "Submit Registration"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

