"use client";

import React, { useEffect, useRef, useState } from "react";
import { Mail, ShieldCheck, ArrowRight, RotateCcw, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/common/Button";
import { authApi, type OtpVerifyResponseData } from "@/lib/api/auth.api";
import { useLanguage } from "@/context/LanguageContext";
import type { ApiResponse } from "@/types/api";

interface EmailOtpLoginProps {
  role?: "STUDENT" | "HR";
  onSuccess: (response: ApiResponse<OtpVerifyResponseData>) => void;
  onError: (message: string) => void;
}

const RESEND_COOLDOWN_SECONDS = 30;

function extractApiError(err: unknown, fallback: string): string {
  if (typeof err === "object" && err !== null && "response" in err) {
    const msg = (err as { response?: { data?: { message?: string } } }).response?.data?.message;
    if (typeof msg === "string" && msg.trim()) return msg;
  }
  if (err instanceof Error && err.message.trim()) return err.message;
  return fallback;
}

export function EmailOtpLogin({
  role = "STUDENT",
  onSuccess,
  onError,
}: EmailOtpLoginProps) {
  const { t } = useLanguage();
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [challengeToken, setChallengeToken] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const verifyingRef = useRef(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    onError("");
    setStatusMessage("");

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      onError("Please enter a valid email address.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await authApi.sendEmailLoginOtp(cleanEmail, role);
      const token = res.data?.challengeToken;
      if (!token) {
        onError(res.message || "Failed to send verification code. Please try again.");
        return;
      }
      setEmail(cleanEmail);
      setChallengeToken(token);
      setOtp("");
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setStep("otp");
      setStatusMessage(`A 6-digit verification code has been sent to ${cleanEmail}.`);
    } catch (err: unknown) {
      onError(extractApiError(err, "Failed to send verification code. Please try again."));
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyingRef.current) return;
    onError("");

    const cleanOtp = otp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      onError("Please enter the 6-digit verification code sent to your email.");
      return;
    }

    verifyingRef.current = true;
    setIsLoading(true);
    setStatusMessage("Verifying email code...");

    try {
      const res = await authApi.verifyEmailLoginOtp({
        email,
        otp: cleanOtp,
        challengeToken,
        role,
      });
      setStatusMessage("Email verified! Signing you in...");
      onSuccess(res);
    } catch (err: unknown) {
      setStatusMessage("");
      onError(extractApiError(err, "Invalid or expired verification code. Please try again."));
    } finally {
      verifyingRef.current = false;
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isLoading || !email) return;
    onError("");
    setIsLoading(true);
    try {
      const res = await authApi.sendEmailLoginOtp(email, role);
      const token = res.data?.challengeToken;
      if (!token) {
        onError(res.message || "Failed to resend verification code.");
        return;
      }
      setChallengeToken(token);
      setOtp("");
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setStatusMessage(`A new verification code has been sent to ${email}.`);
    } catch (err: unknown) {
      onError(extractApiError(err, "Failed to resend verification code."));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {statusMessage && (
        <div className="p-3 bg-emerald-50 text-emerald-700 text-xs rounded-xl font-medium border border-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {step === "email" ? (
        <form className="space-y-4" onSubmit={handleSendOtp}>
          <div>
            <label
              htmlFor="student-otp-email"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              {t("auth.emailLabel")}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Mail className="w-4 h-4" />
              </div>
              <input
                id="student-otp-email"
                type="email"
                required
                autoComplete="email"
                placeholder={t("auth.emailPlaceholder")}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  onError("");
                }}
                className="block w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-[#014E9C] focus:outline-none focus:ring-2 focus:ring-[#014E9C]/15"
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5">
              {t("auth.emailHelper")}
            </p>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full font-bold bg-[#014E9C] hover:bg-[#013d7a] text-white py-3 rounded-xl shadow-md shadow-[#014E9C]/20 flex items-center justify-center gap-2 group transition-all cursor-pointer"
            isLoading={isLoading}
          >
            <span>{t("auth.sendOtp")}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Button>
        </form>
      ) : (
        <form className="space-y-4" onSubmit={handleVerifyOtp}>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="student-email-otp-code"
                className="block text-xs font-semibold text-slate-700"
              >
                {t("auth.emailOtpLabel")}
              </label>
              <button
                type="button"
                onClick={() => {
                  setStep("email");
                  setOtp("");
                  setChallengeToken("");
                  setStatusMessage("");
                  setResendCooldown(0);
                  onError("");
                }}
                className="text-xs font-semibold text-[#014E9C] hover:text-[#F79400] transition cursor-pointer"
              >
                {t("auth.changeEmail")}
              </button>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <input
                id="student-email-otp-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                placeholder={t("auth.enter6DigitOtp")}
                value={otp}
                onChange={(e) => {
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                  onError("");
                }}
                className="block w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm tracking-widest text-slate-900 placeholder:text-slate-400 placeholder:tracking-normal transition-all focus:border-[#014E9C] focus:outline-none focus:ring-2 focus:ring-[#014E9C]/15"
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full font-bold bg-[#014E9C] hover:bg-[#013d7a] text-white py-3 rounded-xl shadow-md shadow-[#014E9C]/20 flex items-center justify-center gap-2 group transition-all cursor-pointer"
            isLoading={isLoading}
          >
            <span>{t("auth.verifySignIn")}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Button>

          <button
            type="button"
            onClick={handleResendOtp}
            disabled={isLoading || resendCooldown > 0}
            className="w-full text-xs font-semibold text-slate-600 hover:text-[#014E9C] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 py-1.5 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>
              {resendCooldown > 0
                ? t("auth.resendOtpIn", { seconds: resendCooldown })
                : t("auth.resendOtp")}
            </span>
          </button>
        </form>
      )}
    </div>
  );
}
