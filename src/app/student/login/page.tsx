"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mail,
  Phone,
  User,
  MapPin,
  GraduationCap,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  TrendingUp,
  Building2,
  Award,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/common/Button";
import { authApi, type OtpVerifyResponseData } from "@/lib/api/auth.api";
import { PageLoader } from "@/components/common/PageLoader";
import { getAvatarUrl } from "@/lib/utils";
import { Msg91OtpLogin } from "@/components/auth/Msg91OtpLogin";
import { EmailOtpLogin } from "@/components/auth/EmailOtpLogin";
import { LanguageButton } from "@/components/common/LanguageButton";
import { UserTermsModal } from "@/components/common/UserTermsModal";
import { useLanguage } from "@/context/LanguageContext";
import type { ApiResponse, LoginResponseData } from "@/types/api";

type OtpLoginTab = "mobile" | "email";

function StudentLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useLanguage();
  const redirectUrl = searchParams.get("redirect") || "/student/dashboard";
  const initialTab: OtpLoginTab = searchParams.get("tab") === "email" ? "email" : "mobile";

  const [otpTab, setOtpTab] = useState<OtpLoginTab>(initialTab);
  const [error, setError] = useState(
    searchParams.get("error") === "suspended"
      ? "Your account has been suspended. Please contact platform support."
      : ""
  );

  // Quick onboarding state if a brand-new candidate verifies via OTP
  const [onboardingToken, setOnboardingToken] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [location, setLocation] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [degree, setDegree] = useState("");
  const [isOnboardingSubmitting, setIsOnboardingSubmitting] = useState(false);
  const [pendingTermsSession, setPendingTermsSession] = useState<ApiResponse<
    LoginResponseData | OtpVerifyResponseData
  > | null>(null);

  const completeRedirectForSession = (res: ApiResponse<LoginResponseData | OtpVerifyResponseData>) => {
    const loggedUser = res.data?.user;
    if (!loggedUser) return;

    const studentProf = loggedUser.studentProfile;
    const resolvedAvatar =
      loggedUser.avatarUrl ||
      loggedUser.avatar ||
      studentProf?.avatarUrl ||
      studentProf?.avatar ||
      studentProf?.photoUrl ||
      (studentProf?.id ? getAvatarUrl(studentProf.id) : undefined);

    if (resolvedAvatar && typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("avatarUpdated", {
          detail: { avatarUrl: resolvedAvatar },
        })
      );
    }

    const userRole = loggedUser.role;
    if (userRole === "ADMIN") {
      router.push("/admin/dashboard");
    } else if (userRole === "HR") {
      router.push("/hr/dashboard");
    } else {
      router.push(redirectUrl);
    }
  };

  const handleOtpSuccess = (res: ApiResponse<OtpVerifyResponseData>) => {
    const data = res.data;
    if (data?.requiresRoleSelection && data?.onboardingToken) {
      setError("");
      setOnboardingToken(data.onboardingToken);
      setContactEmail(data.verifiedEmail || "");
      setContactPhone(data.verifiedPhone || "");
      return;
    }

    completeRedirectForSession(res);
  };

  const handleCompleteOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onboardingToken) return;
    setError("");

    if (fullName.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (location.trim().length < 2) {
      setError("Please enter your city or location.");
      return;
    }

    setIsOnboardingSubmitting(true);
    try {
      const res = await authApi.completeSeekerOnboarding({
        onboardingToken,
        fullName: fullName.trim(),
        location: location.trim(),
        ...(contactEmail.trim() ? { email: contactEmail.trim().toLowerCase() } : {}),
        ...(contactPhone.trim() ? { phone: contactPhone.trim() } : {}),
        ...(degree.trim() ? { degree: degree.trim() } : {}),
      });
      const createdUserId = res.data?.user?.id;
      if (createdUserId && typeof window !== "undefined") {
        localStorage.setItem(`wegrow_pending_terms_${createdUserId}`, "1");
      }
      setPendingTermsSession(res);
    } catch (err: unknown) {
      const message =
        typeof err === "object" && err !== null && "response" in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
          : undefined;
      setError(message || "Failed to complete candidate setup. Please try again.");
    } finally {
      setIsOnboardingSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex">
      {/* ================= DESKTOP LEFT SIDE: CLASSIC VISUAL BRAND SHOWCASE ================= */}
      <div className="hidden lg:relative lg:flex lg:w-1/2 flex-col justify-between overflow-hidden bg-[#0A1A2F] text-white p-12 xl:p-16">
        {/* Background Image with layered gradient overlays */}
        <div className="absolute inset-0">
          <Image
            src="/student-login-bg.webp"
            alt="Student Career Success"
            fill
            priority
            className="object-cover object-center opacity-45 transform scale-105 transition-transform duration-1000 ease-out hover:scale-100"
          />
          {/* Subtle gradient scrim for readability */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#051124] via-[#014E9C]/60 to-[#051329]/80" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(247,148,0,0.18),transparent_50%)]" />
        </div>

        {/* Top Header / Branding */}
        <div className="relative z-10 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-2xl shadow-lg border border-white/40 group focus:outline-none transition-transform duration-200 hover:scale-[1.03]"
            aria-label="WeGrow Skill Campus Home"
          >
            <div className="relative w-36 sm:w-40 h-9 sm:h-10">
              <Image
                src="/wegrow-portal-logo.png"
                alt="WeGrow Skill Campus"
                fill
                className="object-contain object-left"
                priority
              />
            </div>
          </Link>

          <Link
            href="/"
            className="text-xs font-semibold text-white/80 hover:text-white bg-white/10 backdrop-blur-sm border border-white/15 px-3.5 py-1.5 rounded-full transition-all hover:bg-white/20"
          >
            ← Back to Home
          </Link>
        </div>

        {/* Center Content / Highlights */}
        <div className="relative z-10 my-auto py-8 max-w-lg">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[#F79400] text-xs font-semibold uppercase tracking-wider mb-6">
            <Sparkles className="w-3.5 h-3.5 text-[#F79400]" /> Empowering 50,000+ Students
          </div>

          <h1 className="text-3xl xl:text-4xl font-extrabold text-white leading-tight tracking-tight mb-4">
            Accelerate your career with verified opportunities.
          </h1>

          <p className="text-sm xl:text-base text-slate-200/90 leading-relaxed mb-8">
            Access exclusive campus hiring drives, verified internships, direct company evaluations, and live interview schedules designed for students.
          </p>

          {/* Value props */}
          <div className="space-y-3.5">
            <div className="flex items-center gap-3 text-sm text-slate-200">
              <div className="w-6 h-6 rounded-full bg-[#F79400]/20 text-[#F79400] flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <span>Exclusive verified campus placement opportunities</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-200">
              <div className="w-6 h-6 rounded-full bg-[#F79400]/20 text-[#F79400] flex items-center justify-center flex-shrink-0">
                <TrendingUp className="w-4 h-4" />
              </div>
              <span>Real-time application status & screening updates</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-200">
              <div className="w-6 h-6 rounded-full bg-[#F79400]/20 text-[#F79400] flex items-center justify-center flex-shrink-0">
                <Award className="w-4 h-4" />
              </div>
              <span>Direct interview schedules with top corporate recruiters</span>
            </div>
          </div>
        </div>

        {/* Bottom Testimonial Banner */}
        <div className="relative z-10 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#F79400] to-amber-300 text-slate-900 font-bold text-xs flex items-center justify-center shrink-0">
              AS
            </div>
            <div>
              <div className="text-xs font-bold text-white">Ananya Sharma</div>
              <div className="text-[11px] text-slate-300">Software Engineer Intern • Placed 2026</div>
            </div>
            <div className="ml-auto flex items-center gap-1 text-[#F79400] text-xs font-semibold">
              <Award className="w-4 h-4" />
              <span>Campus Placed</span>
            </div>
          </div>
          <p className="text-xs text-slate-200/90 mt-2.5 italic">
            &ldquo;WeGrow helped me land my dream internship in tech within 2 weeks of applying through our college placement drive.&rdquo;
          </p>
        </div>
      </div>

      {/* ================= RIGHT SIDE: SEAMLESS OPEN PREMIUM WORKSPACE ================= */}
      <div className="relative w-full lg:w-1/2 flex flex-col justify-between py-8 sm:py-10 px-4 sm:px-12 xl:px-20 overflow-y-auto bg-gradient-to-br from-white via-[#FCFBF9] to-[#F4F7FC]">
        {/* Subtle ambient accent */}
        <div className="pointer-events-none absolute -top-28 -right-28 w-80 h-80 rounded-full bg-[#1E5BE0]/5 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 -left-28 w-80 h-80 rounded-full bg-[#FF6B00]/5 blur-3xl" />
        {/* --- MOBILE-ONLY TOP HEADER (Brand Logo + Home Link) --- */}
        <div className="flex lg:hidden items-center justify-between pb-4 border-b border-slate-200/80 mb-6">
          <Link href="/" className="inline-block focus:outline-none" aria-label="WeGrow Skill Campus Home">
            <div className="relative w-36 h-9">
              <Image
                src="/wegrow-portal-logo.png"
                alt="WeGrow Skill Campus"
                fill
                className="object-contain object-left"
                priority
              />
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <LanguageButton compact />
            <Link
              href="/"
              className="text-xs font-semibold text-slate-500 hover:text-[#014E9C]"
            >
              ← Home
            </Link>
          </div>
        </div>

        {/* --- FORM WRAPPER: Seamless Open Layout on Desktop, Card on Mobile --- */}
        <div className="relative z-10 max-w-md w-full mx-auto my-auto py-2 lg:py-4">
          {/* MOBILE ONLY: Role Switcher Pill */}
          <div className="lg:hidden bg-slate-200/70 p-1 rounded-xl mb-5 flex items-center">
            <button
              type="button"
              className="flex-1 py-2 px-3 text-xs font-bold rounded-lg bg-white text-[#014E9C] shadow-sm flex items-center justify-center gap-1.5"
            >
              <GraduationCap className="w-4 h-4 text-[#014E9C]" />
              <span>Candidate Login</span>
            </button>
            <Link
              href="/hr/login"
              className="flex-1 py-2 px-3 text-xs font-semibold rounded-lg text-slate-600 hover:text-slate-900 flex items-center justify-center gap-1.5"
            >
              <Building2 className="w-4 h-4 text-slate-400" />
              <span>Recruiter / HR</span>
            </Link>
          </div>

          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(1,78,156,0.06)] border border-slate-100 lg:bg-transparent lg:rounded-none lg:p-0 lg:shadow-none lg:border-none">
            {/* --- DESKTOP HEADER --- */}
            <div className="hidden lg:block mb-7">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50/90 border border-blue-100 text-[#014E9C] text-[11px] font-bold uppercase tracking-wider">
                  <GraduationCap className="w-3.5 h-3.5 text-[#014E9C]" />
                  <span>{t("web.candidateLogin")}</span>
                </div>
                <LanguageButton compact />
              </div>
              <h2 className="text-[28px] xl:text-[32px] font-extrabold text-[#0B1F4B] tracking-tight leading-tight">
                {otpTab === "email"
                  ? "Sign In with Email"
                  : t("auth.welcomeMobileTitle")}
              </h2>
              <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
                {otpTab === "email"
                  ? "Instant 6-digit verification code sent to your email."
                  : t("auth.welcomeMobileSub")}
              </p>
            </div>

            {/* --- MOBILE HEADER (Centered with Emoji) --- */}
            <div className="lg:hidden mb-6 text-center">
              <h2 className="text-2xl font-bold text-[#0B1F4B] tracking-tight">
                Welcome back 👋
              </h2>
              <p className="text-xs text-[#6B7694] mt-1.5 leading-relaxed max-w-xs mx-auto">
                Verify with Mobile or Email OTP to access jobs and interviews.
              </p>
            </div>

            {/* Error Alert */}
            {error && (
              <div className="mb-5 p-3.5 bg-rose-50 text-rose-700 text-xs rounded-xl font-medium border border-rose-200 flex items-start gap-2.5">
                <span className="font-bold">Error:</span>
                <span>{error}</span>
              </div>
            )}

            {onboardingToken ? (
              <form className="space-y-4" onSubmit={handleCompleteOnboarding}>
                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-100">
                  <h3 className="text-sm font-bold text-[#0B1F4B]">Complete Your Candidate Profile</h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Your OTP is verified! Add a few quick details to create your candidate account.
                  </p>
                </div>

                <div>
                  <label htmlFor="onboard-fullname" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      id="onboard-fullname"
                      type="text"
                      required
                      placeholder="Enter your full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="block w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#014E9C] focus:outline-none focus:ring-2 focus:ring-[#014E9C]/15"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="onboard-location" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    City / Location <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <input
                      id="onboard-location"
                      type="text"
                      required
                      placeholder="e.g. Sivakasi, Chennai, Bengaluru"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="block w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#014E9C] focus:outline-none focus:ring-2 focus:ring-[#014E9C]/15"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="onboard-degree" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Qualification / Degree (Optional)
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <GraduationCap className="w-4 h-4" />
                    </div>
                    <input
                      id="onboard-degree"
                      type="text"
                      placeholder="e.g. B.E. CSE, B.Com, Diploma"
                      value={degree}
                      onChange={(e) => setDegree(e.target.value)}
                      className="block w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#014E9C] focus:outline-none focus:ring-2 focus:ring-[#014E9C]/15"
                    />
                  </div>
                </div>

                {!contactEmail && (
                  <div>
                    <label htmlFor="onboard-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Email Address (Optional)
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Mail className="w-4 h-4" />
                      </div>
                      <input
                        id="onboard-email"
                        type="email"
                        placeholder="you@example.com"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        className="block w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#014E9C] focus:outline-none focus:ring-2 focus:ring-[#014E9C]/15"
                      />
                    </div>
                  </div>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full font-bold bg-[#014E9C] hover:bg-[#013d7a] text-white py-3 rounded-xl shadow-md shadow-[#014E9C]/20 flex items-center justify-center gap-2 group transition-all cursor-pointer"
                  isLoading={isOnboardingSubmitting}
                >
                  <span>Complete Setup &amp; Continue</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </Button>

                <button
                  type="button"
                  onClick={() => {
                    setOnboardingToken(null);
                    setError("");
                  }}
                  className="w-full text-xs font-semibold text-slate-500 hover:text-[#014E9C] py-1 transition cursor-pointer"
                >
                  ← Back to OTP Login
                </button>
              </form>
            ) : (
              <>
                {/* Clean Architectural Underline OTP Switcher */}
                <div className="border-b border-slate-200 mb-6 flex items-center gap-6" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={otpTab === "mobile"}
                    onClick={() => {
                      setOtpTab("mobile");
                      setError("");
                    }}
                    className={`pb-3 text-xs sm:text-[13px] font-bold transition-all cursor-pointer flex items-center gap-2 border-b-2 -mb-px ${
                      otpTab === "mobile"
                        ? "border-[#014E9C] text-[#014E9C]"
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{t("auth.mobileOtpTab")}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={otpTab === "email"}
                    onClick={() => {
                      setOtpTab("email");
                      setError("");
                    }}
                    className={`pb-3 text-xs sm:text-[13px] font-bold transition-all cursor-pointer flex items-center gap-2 border-b-2 -mb-px ${
                      otpTab === "email"
                        ? "border-[#014E9C] text-[#014E9C]"
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>{t("auth.emailOtpTab")}</span>
                  </button>
                </div>

                {otpTab === "mobile" ? (
                  <Msg91OtpLogin
                    role="STUDENT"
                    onSuccess={handleOtpSuccess}
                    onError={setError}
                  />
                ) : (
                  <EmailOtpLogin
                    role="STUDENT"
                    onSuccess={handleOtpSuccess}
                    onError={setError}
                  />
                )}
              </>
            )}

            {/* Alternate Role Redirection */}
            <div className="mt-8 pt-6 border-t border-slate-200/80 space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Don&apos;t have a candidate account?</span>
                <Link
                  href="/student/register"
                  className="font-bold text-[#FF6B00] hover:text-[#e05e00] hover:underline transition"
                >
                  Register Free →
                </Link>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  <span>Are you an Employer or HR?</span>
                </span>
                <Link
                  href="/hr/login"
                  className="font-bold text-[#014E9C] hover:underline transition"
                >
                  Recruiter Login →
                </Link>
              </div>

              {/* Subtle inline trust line */}
              <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-slate-400">
                <span className="inline-flex items-center gap-1 text-emerald-600">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified Recruiters
                </span>
                <span>•</span>
                <span>Instant OTP Login</span>
                <span>•</span>
                <span>100% Free Forever</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer / Copyright & Legal Links */}
        <div className="pt-6 text-center text-xs text-slate-400 space-y-2">
          <p>© {new Date().getFullYear()} WeGrow Skill Campus. All rights reserved.</p>
          <div className="flex items-center justify-center gap-3 text-[11px] text-slate-500">
            <Link href="/privacy-policy" className="hover:text-[#014E9C] hover:underline transition">
              Privacy Policy
            </Link>
            <span>•</span>
            <Link href="/terms" className="hover:text-[#014E9C] hover:underline transition">
              Terms &amp; Conditions
            </Link>
            <span>•</span>
            <Link href="/contact" className="hover:text-[#014E9C] hover:underline transition">
              Contact Support
            </Link>
          </div>
        </div>
      </div>

      <UserTermsModal
        isOpen={Boolean(pendingTermsSession)}
        role="STUDENT"
        userId={pendingTermsSession?.data?.user?.id}
        userName={fullName.trim() || pendingTermsSession?.data?.user?.name}
        userEmail={contactEmail.trim() || pendingTermsSession?.data?.user?.email}
        onAccepted={() => {
          const session = pendingTermsSession;
          setPendingTermsSession(null);
          if (session) {
            completeRedirectForSession(session);
          }
        }}
      />
    </div>
  );
}

export default function StudentLoginPage() {
  return (
    <React.Suspense
      fallback={
        <PageLoader
          label="WeGrow Skill Campus"
          subLabel="Loading student portal..."
          fullScreen={true}
        />
      }
    >
      <StudentLoginContent />
    </React.Suspense>
  );
}
