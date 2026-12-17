"use client";

import React, { useEffect, useRef, useState } from "react";
import { ShieldCheck, CheckCircle2, ArrowRight, ChevronDown, Loader2 } from "lucide-react";
import {
  CANDIDATE_PLANS_OVERVIEW,
  CANDIDATE_TERMS_META,
  CANDIDATE_TERMS_SECTIONS,
  EMPLOYER_PLANS_OVERVIEW,
  EMPLOYER_TERMS_META,
  EMPLOYER_TERMS_SECTIONS,
  USER_TERMS_VERSION,
} from "@/constants/recruitmentTerms";

interface UserTermsModalProps {
  isOpen: boolean;
  role: "STUDENT" | "HR";
  userId?: string;
  userName?: string;
  userEmail?: string;
  companyName?: string;
  onAccepted: () => void;
}

export const UserTermsModal: React.FC<UserTermsModalProps> = ({
  isOpen,
  role,
  userId,
  userName,
  userEmail,
  companyName,
  onAccepted,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isCandidate = role === "STUDENT";
  const meta = isCandidate ? CANDIDATE_TERMS_META : EMPLOYER_TERMS_META;
  const sections = isCandidate ? CANDIDATE_TERMS_SECTIONS : EMPLOYER_TERMS_SECTIONS;

  useEffect(() => {
    if (!isOpen) return;
    setAgreed(false);
    setHasScrolledToBottom(false);

    const el = scrollContainerRef.current;
    if (el && el.scrollHeight <= el.clientHeight + 24) {
      setHasScrolledToBottom(true);
    }
  }, [isOpen, role]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isOpen && e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    if (isOpen) window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [isOpen]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 36) {
      setHasScrolledToBottom(true);
    }
  };

  const scrollToBottom = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    setHasScrolledToBottom(true);
  };

  const handleAccept = async () => {
    if (!agreed || !hasScrolledToBottom || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const identityKey = (userId || userEmail || "guest").toLowerCase();
      if (typeof window !== "undefined") {
        localStorage.setItem(
          `wegrow_user_terms_accepted_${role}_${identityKey}`,
          JSON.stringify({
            version: USER_TERMS_VERSION,
            role,
            acceptedAt: new Date().toISOString(),
          })
        );
        if (userId) {
          localStorage.removeItem(`wegrow_pending_terms_${userId}`);
        }
      }

      if (role === "HR") {
        // Record employer audit entry on best-effort basis without blocking onboarding progression
        await fetch("/api/recruitment-packages/terms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: userId || "",
            userName: userName || "Recruiter Partner",
            userEmail: userEmail || "",
            companyName: companyName || "Employer Partner",
            termsVersion: USER_TERMS_VERSION,
          }),
        }).catch(() => {});
      }

      onAccepted();
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-[#0B1F4B]/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-terms-title"
    >
      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-[0_25px_60px_rgba(11,31,75,0.35)] border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0B2454] via-[#13387D] to-[#0B2454] text-white p-5 sm:p-6 border-b border-blue-900/40 shrink-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300 mb-1">
            <ShieldCheck className="w-4 h-4" />
            <span>{isCandidate ? "For Students & Job Seekers" : "For Employers & Recruiters"}</span>
          </div>
          <h2 id="onboarding-terms-title" className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {meta.title}
          </h2>
          <p className="text-xs text-slate-200 mt-1">{meta.subtitle}</p>
        </div>

        {/* Scrollable Content */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[#F7F9FD]"
        >
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium leading-relaxed">
            {meta.intro}
          </div>

          {/* Plans Overview */}
          {isCandidate ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CANDIDATE_PLANS_OVERVIEW.map((plan, idx) => (
                <div
                  key={plan.name}
                  className={`p-3.5 rounded-2xl border ${
                    idx === 1
                      ? "bg-[#0B2454] text-white border-[#0B2454]"
                      : "bg-white text-slate-800 border-emerald-200"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-sm font-bold">{plan.name}</span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        idx === 1
                          ? "bg-amber-400/20 text-amber-300"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {plan.price}
                    </span>
                  </div>
                  <ul className="space-y-1 text-[11px]">
                    {plan.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-1.5">
                        <CheckCircle2
                          className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                            idx === 1 ? "text-amber-300" : "text-emerald-600"
                          }`}
                        />
                        <span className={idx === 1 ? "text-slate-200" : "text-slate-600"}>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {EMPLOYER_PLANS_OVERVIEW.map((p) => (
                <div
                  key={p.name}
                  className="bg-white border border-slate-200 rounded-xl p-3 text-center shadow-2xs"
                >
                  <div className="text-xs font-bold text-[#0B2454]">{p.name}</div>
                  <div className="text-[11px] font-semibold text-[#1E5BE0] mt-0.5">{p.price}</div>
                </div>
              ))}
            </div>
          )}

          {/* Terms Clauses */}
          <div className="grid grid-cols-1 gap-3">
            {sections.map((section) => (
              <div
                key={section.number}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-1.5"
              >
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#1E5BE0] text-[11px] font-bold">
                    {section.number}
                  </span>
                  <h3 className="text-xs sm:text-sm font-bold text-[#0B1F4B]">{section.title}</h3>
                </div>
                <ul className="space-y-1 pl-1">
                  {section.points.map((pt, i) => (
                    <li key={i} className="text-xs text-slate-600 leading-relaxed flex items-start gap-2">
                      <span className="text-[#1E5BE0] font-bold">•</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-center text-slate-500 pt-1">{meta.footerNote}</p>
        </div>

        {/* Sticky Footer */}
        <div className="bg-white border-t border-slate-200 p-4 sm:p-5 space-y-3 shrink-0">
          {!hasScrolledToBottom && (
            <button
              type="button"
              onClick={scrollToBottom}
              className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl bg-blue-50 border border-blue-200 text-xs font-semibold text-[#1E40AF] hover:bg-blue-100 transition cursor-pointer"
            >
              <span>Please read all terms &amp; scroll to the bottom to continue</span>
              <ChevronDown className="w-4 h-4 shrink-0" />
            </button>
          )}

          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => {
                if (!hasScrolledToBottom) scrollToBottom();
                setAgreed(e.target.checked);
              }}
              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#1E5BE0] focus:ring-[#1E5BE0] cursor-pointer"
            />
            <span className="text-xs font-semibold text-slate-800 leading-snug">
              I have read and agree to the WeGrow JobZ {isCandidate ? "Candidate" : "Employer"} Terms &amp; Conditions.
            </span>
          </label>

          <button
            type="button"
            disabled={!agreed || !hasScrolledToBottom || isSubmitting}
            onClick={handleAccept}
            className="w-full h-11 rounded-xl bg-[#014E9C] hover:bg-[#013d7a] disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer shadow-sm"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>Accept &amp; Continue</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
