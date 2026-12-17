"use client";

import React, { useEffect, useRef, useState } from "react";
import { Phone, ShieldCheck, ArrowRight, RotateCcw, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/common/Button";
import { authApi, type OtpVerifyResponseData } from "@/lib/api/auth.api";
import { useLanguage } from "@/context/LanguageContext";
import type { ApiResponse } from "@/types/api";

declare global {
  interface Window {
    initSendOTP?: (config: Record<string, unknown>) => void;
    sendOtp?: (
      identifier: string,
      success?: (data: unknown) => void,
      failure?: (error: unknown) => void
    ) => void;
    verifyOtp?: (
      otp: string | number,
      success?: (data: unknown) => void,
      failure?: (error: unknown) => void,
      reqId?: string
    ) => void;
    retryOtp?: (
      channel: string | number | null,
      success?: (data: unknown) => void,
      failure?: (error: unknown) => void,
      reqId?: string
    ) => void;
  }
}

interface Msg91OtpLoginProps {
  role?: "STUDENT" | "HR";
  onSuccess: (response: ApiResponse<OtpVerifyResponseData>) => void;
  onError: (message: string) => void;
}

const MSG91_WIDGET_SCRIPT_URLS = [
  "https://verify.msg91.com/otp-provider.js",
  "https://verify.phone91.com/otp-provider.js",
];

function extractAccessToken(data: unknown): string | null {
  if (typeof data === "string" && data.trim().length > 10) {
    return data.trim();
  }
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    const candidate = obj.message ?? obj.token ?? obj.accessToken ?? obj["access-token"];
    if (typeof candidate === "string" && candidate.trim().length > 10) {
      return candidate.trim();
    }
  }
  return null;
}

function extractMsg91ErrorMessage(err: unknown, fallback: string): string {
  if (typeof err === "string" && err.trim()) return err;
  if (err && typeof err === "object") {
    const obj = err as Record<string, unknown>;
    if (typeof obj.message === "string" && obj.message.trim()) return obj.message;
  }
  return fallback;
}

export function Msg91OtpLogin({
  role = "STUDENT",
  onSuccess,
  onError,
}: Msg91OtpLoginProps) {
  const { t } = useLanguage();
  const widgetId = process.env.NEXT_PUBLIC_MSG91_WIDGET_ID || "";
  const tokenAuth = process.env.NEXT_PUBLIC_MSG91_TOKEN_AUTH || "";

  const [sdkReady, setSdkReady] = useState(false);
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [reqId, setReqId] = useState<string | undefined>(undefined);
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

  const handleVerifiedToken = async (accessToken: string) => {
    if (verifyingRef.current) return;
    verifyingRef.current = true;
    setIsLoading(true);
    setStatusMessage("Verifying OTP with server...");
    onError("");

    try {
      const res = await authApi.verifyMsg91Otp({ accessToken, role });
      setStatusMessage("Mobile number verified! Signing you in...");
      onSuccess(res);
    } catch (err: unknown) {
      const msg =
        typeof err === "object" && err !== null && "response" in err
          ? (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
            "Backend OTP verification failed. Please try again."
          : "Backend OTP verification failed. Please try again.";
      setStatusMessage("");
      onError(msg);
    } finally {
      verifyingRef.current = false;
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!widgetId) return;

    const initWidget = () => {
      if (typeof window.initSendOTP !== "function") return;
      const configuration: Record<string, unknown> = {
        widgetId,
        ...(tokenAuth ? { tokenAuth } : {}),
        exposeMethods: true,
        success: (data: unknown) => {
          const token = extractAccessToken(data);
          if (token) {
            void handleVerifiedToken(token);
          }
        },
        failure: (err: unknown) => {
          setIsLoading(false);
          onError(extractMsg91ErrorMessage(err, "OTP verification failed. Please try again."));
        },
      };
      window.initSendOTP(configuration);
      setSdkReady(true);
    };

    if (typeof window.initSendOTP === "function") {
      initWidget();
      return;
    }

    const existingScript = MSG91_WIDGET_SCRIPT_URLS.map((url) =>
      document.querySelector(`script[src="${url}"]`)
    ).find(Boolean) as HTMLScriptElement | null;

    if (existingScript) {
      existingScript.addEventListener("load", initWidget);
      return () => existingScript.removeEventListener("load", initWidget);
    }

    let cancelled = false;
    let attemptIndex = 0;

    const loadAttempt = () => {
      if (cancelled || attemptIndex >= MSG91_WIDGET_SCRIPT_URLS.length) return;
      const script = document.createElement("script");
      script.src = MSG91_WIDGET_SCRIPT_URLS[attemptIndex];
      script.async = true;
      script.onload = () => {
        if (!cancelled) initWidget();
      };
      script.onerror = () => {
        attemptIndex += 1;
        if (attemptIndex < MSG91_WIDGET_SCRIPT_URLS.length) {
          loadAttempt();
        } else if (!cancelled) {
          onError("Failed to load MSG91 OTP widget. Please check your network connection.");
        }
      };
      document.head.appendChild(script);
    };

    loadAttempt();
    return () => {
      cancelled = true;
    };
  }, [widgetId, tokenAuth]);

  const formatIdentifier = (rawPhone: string): string => {
    const digits = rawPhone.replace(/\D/g, "");
    if (digits.length === 10) return `91${digits}`;
    return digits;
  };

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    onError("");
    setStatusMessage("");

    if (!widgetId || !tokenAuth) {
      onError(
        "MSG91 widget is not configured. Set NEXT_PUBLIC_MSG91_WIDGET_ID and NEXT_PUBLIC_MSG91_TOKEN_AUTH in .env.local."
      );
      return;
    }

    const identifier = formatIdentifier(phone);
    if (identifier.length < 10) {
      onError("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (typeof window.sendOtp !== "function") {
      onError("OTP widget is still initializing. Please wait a moment and try again.");
      return;
    }

    setIsLoading(true);
    window.sendOtp(
      identifier,
      (data: unknown) => {
        setIsLoading(false);
        if (data && typeof data === "object" && "message" in data) {
          const msg = (data as { message?: unknown }).message;
          if (typeof msg === "string" && msg.trim()) {
            setReqId(msg.trim());
          }
        }
        setStep("otp");
        setResendCooldown(30);
        setStatusMessage("OTP sent to your mobile number.");
      },
      (err: unknown) => {
        setIsLoading(false);
        onError(extractMsg91ErrorMessage(err, "Failed to send OTP. Please try again."));
      }
    );
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    onError("");

    const cleanOtp = otp.trim();
    if (!/^\d{4,8}$/.test(cleanOtp)) {
      onError("Please enter the OTP sent to your mobile number.");
      return;
    }

    if (typeof window.verifyOtp !== "function") {
      onError("OTP widget is not ready. Please refresh the page.");
      return;
    }

    setIsLoading(true);
    window.verifyOtp(
      cleanOtp,
      (data: unknown) => {
        const token = extractAccessToken(data);
        if (token) {
          void handleVerifiedToken(token);
        } else {
          setIsLoading(false);
          onError("OTP verified, but no access token was returned by the widget.");
        }
      },
      (err: unknown) => {
        setIsLoading(false);
        onError(extractMsg91ErrorMessage(err, "Invalid or expired OTP. Please try again."));
      },
      reqId
    );
  };

  const handleRetryOtp = () => {
    if (resendCooldown > 0 || isLoading) return;
    onError("");
    if (typeof window.retryOtp !== "function") return;
    setIsLoading(true);
    window.retryOtp(
      "11",
      () => {
        setIsLoading(false);
        setResendCooldown(30);
        setStatusMessage("A new OTP has been sent to your mobile number.");
      },
      (err: unknown) => {
        setIsLoading(false);
        onError(extractMsg91ErrorMessage(err, "Failed to resend OTP."));
      },
      reqId
    );
  };

  return (
    <div className="space-y-4">
      {statusMessage && (
        <div className="p-3 bg-emerald-50 text-emerald-700 text-xs rounded-xl font-medium border border-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {step === "phone" ? (
        <form className="space-y-4" onSubmit={handleSendOtp}>
          <div>
            <label
              htmlFor="student-otp-phone"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              {t("auth.mobileLabel")}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Phone className="w-4 h-4" />
              </div>
              <input
                id="student-otp-phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                required
                placeholder={t("auth.mobilePlaceholder")}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                className="block w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-[#014E9C] focus:outline-none focus:ring-2 focus:ring-[#014E9C]/15"
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5">
              {t("auth.mobileHelper")}
            </p>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full font-bold bg-[#014E9C] hover:bg-[#013d7a] text-white py-3 rounded-xl shadow-md shadow-[#014E9C]/20 flex items-center justify-center gap-2 group transition-all cursor-pointer"
            isLoading={isLoading}
            disabled={!sdkReady && Boolean(widgetId && tokenAuth)}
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
                htmlFor="student-otp-code"
                className="block text-xs font-semibold text-slate-700"
              >
                {t("auth.otpLabel")}
              </label>
              <button
                type="button"
                onClick={() => {
                  setStep("phone");
                  setOtp("");
                  setStatusMessage("");
                  setResendCooldown(0);
                  onError("");
                }}
                className="text-xs font-semibold text-[#014E9C] hover:text-[#F79400] transition cursor-pointer"
              >
                {t("auth.changeNumber")}
              </button>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <input
                id="student-otp-code"
                type="text"
                inputMode="numeric"
                maxLength={8}
                required
                placeholder={t("auth.enter6DigitOtp")}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 8))}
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
            onClick={handleRetryOtp}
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
