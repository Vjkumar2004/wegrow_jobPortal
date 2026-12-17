"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  Lock,
  Phone,
  ShieldCheck,
  Sparkles,
  Users,
  Briefcase,
  Clock,
} from "lucide-react";
import { hrService } from "@/services/hr.service";
import { useLanguage } from "@/context/LanguageContext";
import { CompanyPlanSummary } from "@/types";
import {
  getPlanRestrictionState,
  getPlanTierStyle,
} from "@/lib/planEntitlements";

interface PlanQuotaBannerProps {
  compact?: boolean;
  hideWhenAllowed?: boolean;
  className?: string;
}

export const PlanQuotaBanner: React.FC<PlanQuotaBannerProps> = ({
  compact = false,
  hideWhenAllowed = false,
  className = "",
}) => {
  const { t } = useLanguage();

  const { data: company, isLoading } = useQuery({
    queryKey: ["hr-company"],
    queryFn: () => hrService.getCompanyProfile(),
    staleTime: 30_000,
  });

  const plan: CompanyPlanSummary | null | undefined = company?.planSummary;
  if (isLoading || !plan) return null;

  const restriction = getPlanRestrictionState(plan, t);
  if (hideWhenAllowed && !restriction.isBlocked) return null;

  const style = getPlanTierStyle(plan.planTier);
  const jobsPct =
    plan.maxJobPosts > 0
      ? Math.min(100, Math.round((plan.jobsUsed / plan.maxJobPosts) * 100))
      : 0;
  const creditsPct =
    plan.maxCandidateCredits > 0
      ? Math.min(
          100,
          Math.round((plan.creditsUsed / plan.maxCandidateCredits) * 100)
        )
      : 0;

  const jobsBarColor =
    plan.jobsRemaining <= 0
      ? "bg-rose-500"
      : jobsPct >= 75
        ? "bg-amber-500"
        : "bg-[#1E5BE0]";

  const creditsBarColor =
    plan.isCreditsExhausted || plan.creditsRemaining <= 0
      ? "bg-rose-500"
      : creditsPct >= 75
        ? "bg-amber-500"
        : "bg-[#22B573]";

  return (
    <div
      className={`rounded-2xl border p-3.5 sm:p-4 transition-all ${
        restriction.isBlocked
          ? restriction.severity === "warning"
            ? "border-amber-300 bg-amber-50/70"
            : "border-rose-300 bg-rose-50/75"
          : `border-[#E3E8F0] bg-gradient-to-r ${style.gradient}`
      } ${className}`}
    >
      {/* Top Row: Plan badge + Validity + Upgrade CTA */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${style.badgeBg} ${style.badgeText} ${style.badgeBorder}`}
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>
              {t("employer.packages.activePlanLabel")}: {plan.planLabel}
            </span>
          </span>

          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B7694] bg-white/80 px-2 py-0.5 rounded-md border border-[#E3E8F0]">
            <Clock className="w-3 h-3 text-[#FF6B00] shrink-0" />
            <span>
              {t("employer.packages.validityDays", { days: plan.validityDays })}
            </span>
          </span>

          {plan.planExpiresAt && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B1F4B] bg-white/80 px-2 py-0.5 rounded-md border border-[#E3E8F0]">
              <span>
                {plan.isExpired ? "Expired:" : "Valid till:"}{" "}
                {new Date(plan.planExpiresAt).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </span>
          )}

          {plan.isFeaturedPlan && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#FF6B00] bg-[#FFF0E6] px-2 py-0.5 rounded-md border border-[#FFE0CC]">
              <Sparkles className="w-3 h-3 shrink-0" />
              <span>Hot Jobs Promoted</span>
            </span>
          )}
        </div>

        <Link
          href="/hr/packages"
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition shadow-2xs shrink-0 ${
            restriction.isBlocked
              ? "bg-[#FF6B00] hover:bg-[#e05e00] text-white"
              : "bg-white hover:bg-[#F4F6FA] text-[#1E5BE0] border border-[#D5E1F8]"
          }`}
        >
          <span>{t("employer.packages.upgradeCta")}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Quota Progress Bars */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 gap-3 ${
          compact ? "mt-2.5" : "mt-3.5"
        }`}
      >
        {/* Job Posts Quota */}
        <div className="bg-white/85 rounded-xl p-2.5 border border-[#E6ECF5]">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#0B1F4B] mb-1.5">
            <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
              <Briefcase className="w-3.5 h-3.5 text-[#1E5BE0] shrink-0" />
              <span className="truncate">
                {t("employer.packages.jobsQuota", {
                  used: plan.jobsUsed,
                  max: plan.maxJobPosts,
                })}
              </span>
            </span>
            <span
              className={`shrink-0 text-[10px] font-bold ${
                plan.jobsRemaining <= 0 ? "text-rose-600" : "text-[#22B573]"
              }`}
            >
              {plan.jobsRemaining} left
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[#E8EDF5] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${jobsBarColor}`}
              style={{ width: `${jobsPct}%` }}
            />
          </div>
        </div>

        {/* Candidate Credits Quota */}
        <div className="bg-white/85 rounded-xl p-2.5 border border-[#E6ECF5]">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#0B1F4B] mb-1.5">
            <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
              <Users className="w-3.5 h-3.5 text-[#22B573] shrink-0" />
              <span className="truncate">
                {t("employer.packages.creditsQuota", {
                  used: plan.creditsUsed,
                  max: plan.maxCandidateCredits,
                })}
              </span>
            </span>
            <span
              className={`shrink-0 text-[10px] font-bold ${
                plan.isCreditsExhausted || plan.creditsRemaining <= 0
                  ? "text-rose-600"
                  : "text-[#1E5BE0]"
              }`}
            >
              {plan.creditsRemaining} left
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[#E8EDF5] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${creditsBarColor}`}
              style={{ width: `${creditsPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Restriction Warning Box */}
      {restriction.isBlocked && (
        <div
          className={`mt-3 rounded-xl p-3 border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
            restriction.severity === "warning"
              ? "bg-amber-100/80 border-amber-300 text-amber-950"
              : "bg-rose-100/80 border-rose-300 text-rose-900"
          }`}
        >
          <div className="flex items-start gap-2 min-w-0">
            {restriction.reason === "MANAGED_BY_WEGROW" ? (
              <Lock className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
            )}
            <div className="text-xs leading-relaxed">
              <strong className="font-bold block">{restriction.headline}</strong>
              <span>{restriction.message}</span>
            </div>
          </div>

          {restriction.reason === "MANAGED_BY_WEGROW" && (
            <a
              href="tel:+919344337332"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1F4B] hover:bg-[#1E5BE0] text-white text-[11px] font-bold transition shrink-0"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>{t("employer.packages.callTeam")}</span>
            </a>
          )}
        </div>
      )}
    </div>
  );
};
