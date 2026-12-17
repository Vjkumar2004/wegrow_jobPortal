"use client";

import React, { useEffect, useState } from "react";
import {
  Sparkles,
  Smartphone,
  ExternalLink,
  X,
  CheckCircle2,
} from "lucide-react";
import Portal from "@/components/common/Portal";

export const PLAY_STORE_STUDENT_APP_URL =
  "https://play.google.com/store/apps/details?id=com.wegrow.student.app&hl=en";

interface AiAutofillAppOnlyTriggerProps {
  variant?: "banner" | "button" | "compact";
  className?: string;
}

export const AiAutofillAppOnlyTrigger: React.FC<
  AiAutofillAppOnlyTriggerProps
> = ({ variant = "button", className = "" }) => {
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (!modalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen]);

  return (
    <>
      {variant === "banner" ? (
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className={`w-full text-left rounded-2xl border border-[#D5E1F8] bg-gradient-to-r from-[#EEF4FF] via-white to-[#FFF4EB] p-4 sm:p-5 shadow-2xs hover:shadow-md hover:border-[#1E5BE0]/50 transition-all cursor-pointer group ${className}`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-[#1E5BE0] to-[#FF6B00] text-white flex items-center justify-center shrink-0 shadow-xs">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-0.5">
                  <span className="text-sm sm:text-base font-bold text-[#0B1F4B]">
                    AI Resume Autofill
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF0E6] text-[#FF6B00] border border-[#FFE0CC] text-[10px] font-bold uppercase tracking-wider">
                    <Smartphone className="w-3 h-3" />
                    App Exclusive
                  </span>
                </div>
                <p className="text-xs text-[#6B7694] leading-snug">
                  Scan your PDF resume once with AI to auto-fill education, skills, projects &amp; experience in seconds.
                </p>
              </div>
            </div>

            <span className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B1F4B] group-hover:bg-[#1E5BE0] text-white text-xs font-bold transition shadow-xs shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-[#F79400]" />
              <span>AI Autofill</span>
            </span>
          </div>
        </button>
      ) : variant === "compact" ? (
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className={`inline-flex items-center gap-1.5 border-[1.5px] border-[#FF6B00]/70 bg-[#FFF5EE] hover:bg-[#FF6B00] text-[#FF6B00] hover:text-white px-2.5 py-1 rounded-[8px] text-[11px] sm:text-[12px] font-bold transition cursor-pointer ${className}`}
          title="AI Resume Autofill (Available in Mobile App)"
        >
          <Sparkles className="w-3 h-3 shrink-0" />
          <span>AI Autofill</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className={`w-full py-2.5 px-4 rounded-[10px] border-[1.5px] border-[#FF6B00]/50 bg-gradient-to-r from-[#FFF5EE] to-[#EEF4FF] hover:from-[#FFE8D6] hover:to-[#E2ECFF] text-[#0B1F4B] text-[13px] font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs ${className}`}
        >
          <Sparkles className="w-4 h-4 text-[#FF6B00] shrink-0" />
          <span>AI Autofill with Resume</span>
          <span className="px-1.5 py-0.5 rounded-full bg-[#FF6B00] text-white text-[9px] font-extrabold uppercase tracking-wider">
            App
          </span>
        </button>
      )}

      {modalOpen && (
        <Portal>
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-[#0B1F4B]/60 backdrop-blur-sm animate-in fade-in duration-150"
            onClick={() => setModalOpen(false)}
          >
            <div
              className="relative bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-[#EEF1F7]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Top accent bar */}
              <div className="h-1.5 w-full bg-gradient-to-r from-[#1E5BE0] via-[#6366F1] to-[#FF6B00]" />

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="p-6 sm:p-7 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#1E5BE0] to-[#FF6B00] text-white flex items-center justify-center mx-auto shadow-lg shadow-blue-500/20">
                  <Smartphone className="w-7 h-7" />
                </div>

                <div>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFF0E6] text-[#FF6B00] text-[11px] font-bold uppercase tracking-wider border border-[#FFE0CC] mb-2">
                    <Sparkles className="w-3 h-3" />
                    <span>App Only Feature</span>
                  </span>
                  <h3 className="text-xl font-extrabold text-[#0B1F4B] tracking-tight">
                    This feature is only in our App
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#6B7694] mt-2 leading-relaxed">
                    <strong>AI Resume Autofill</strong> scans your PDF resume and fills your profile details automatically inside the <strong>WeGrow Jobz Android App</strong>.
                  </p>
                </div>

                <div className="bg-[#F8FAFD] rounded-2xl p-3.5 border border-[#EEF1F7] text-left space-y-2 text-xs text-[#0B1F4B]">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#22B573] shrink-0" />
                    <span>One-tap AI extraction for Education, Skills &amp; Projects</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#22B573] shrink-0" />
                    <span>Instant mobile interview &amp; job alert notifications</span>
                  </div>
                </div>

                <div className="pt-1 space-y-2.5">
                  <a
                    href={PLAY_STORE_STUDENT_APP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-[#1E5BE0] to-[#014E9C] hover:from-[#1548b8] hover:to-[#013d7a] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md shadow-[#1E5BE0]/25 transition"
                  >
                    <span>Get WeGrow Jobz on Google Play</span>
                    <ExternalLink className="w-4 h-4 shrink-0" />
                  </a>

                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="w-full py-2 text-xs font-semibold text-[#6B7694] hover:text-[#0B1F4B] transition cursor-pointer"
                  >
                    Continue on Website
                  </button>
                </div>
              </div>
            </div>
          </div>
        </Portal>
      )}
    </>
  );
};
