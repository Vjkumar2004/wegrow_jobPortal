import { CompanyPlanSummary, CompanyPlanTier } from "@/types";

export interface PlanTierDefinition {
  tier: CompanyPlanTier;
  label: string;
  tagline: string;
  priceLabel: string;
  maxJobPosts: number;
  maxCandidateCredits: number;
  validityDays: number;
  isFeatured: boolean;
  isSelfService: boolean;
}

export const PLAN_TIER_DEFINITIONS: Record<CompanyPlanTier, PlanTierDefinition> = {
  FREE: {
    tier: "FREE",
    label: "Free Access",
    tagline: "1 job opening, 10 candidate credits, 10 days validity (self-service).",
    priceLabel: "₹0",
    maxJobPosts: 1,
    maxCandidateCredits: 10,
    validityDays: 10,
    isFeatured: false,
    isSelfService: true,
  },
  QUICK_HIRE: {
    tier: "QUICK_HIRE",
    label: "Quick Hire",
    tagline: "3 promoted job openings, 75 candidate credits, 30 days validity (self-service).",
    priceLabel: "₹2,999+",
    maxJobPosts: 3,
    maxCandidateCredits: 75,
    validityDays: 30,
    isFeatured: true,
    isSelfService: true,
  },
  PRO_HIRE: {
    tier: "PRO_HIRE",
    label: "Pro Hire",
    tagline: "10 job slots, 500 candidate credits, 60 days validity (WeGrow managed).",
    priceLabel: "₹5,999+",
    maxJobPosts: 10,
    maxCandidateCredits: 500,
    validityDays: 60,
    isFeatured: true,
    isSelfService: false,
  },
  ELITE_HIRE: {
    tier: "ELITE_HIRE",
    label: "Elite Hire",
    tagline: "20 job slots, 1000 candidate credits, 100 days validity (priority managed).",
    priceLabel: "₹9,999+",
    maxJobPosts: 20,
    maxCandidateCredits: 1000,
    validityDays: 100,
    isFeatured: true,
    isSelfService: false,
  },
};

export function buildCompanyPlanSummaryFromRecord(c: any): CompanyPlanSummary | undefined {
  if (!c) return undefined;
  if (c.planSummary) return c.planSummary as CompanyPlanSummary;
  if (!c.planTier) return undefined;

  const tier = (c.planTier as CompanyPlanTier) || "FREE";
  const def = PLAN_TIER_DEFINITIONS[tier] || PLAN_TIER_DEFINITIONS.FREE;
  const maxJobPosts = Number(c.maxJobPosts ?? def.maxJobPosts);
  const jobsUsed = Number(c.planJobsUsed ?? 0);
  const maxCandidateCredits = Number(c.maxCandidateCredits ?? def.maxCandidateCredits);
  const creditsUsed = Number(c.creditsUsed ?? 0);
  const validityDays = Number(c.planJobValidityDays ?? def.validityDays);
  const planExpiresAt = c.planExpiresAt ?? null;
  const isExpired = Boolean(planExpiresAt && new Date(planExpiresAt).getTime() <= Date.now());
  const isCreditsExhausted = creditsUsed >= maxCandidateCredits;

  return {
    planTier: tier,
    planLabel: def.label,
    maxJobPosts,
    jobsUsed,
    jobsRemaining: Math.max(0, maxJobPosts - jobsUsed),
    maxCandidateCredits,
    creditsUsed,
    creditsRemaining: Math.max(0, maxCandidateCredits - creditsUsed),
    validityDays,
    planStartsAt: c.planStartsAt ?? null,
    planExpiresAt,
    isFeaturedPlan: def.isFeatured,
    isSelfService: def.isSelfService,
    isExpired,
    isCreditsExhausted,
  };
}

export type PlanRestrictionReason =
  | "MANAGED_BY_WEGROW"
  | "EXPIRED"
  | "CREDITS_EXHAUSTED"
  | "JOB_LIMIT_REACHED"
  | null;

export interface PlanRestrictionState {
  isBlocked: boolean;
  reason: PlanRestrictionReason;
  headline: string;
  message: string;
  severity: "info" | "warning" | "danger";
}

type TranslateFn = (key: string, vars?: Record<string, string | number>) => string;

/**
 * Evaluates backend `CompanyPlanSummary` quotas using the exact same rules
 * enforced by the backend `job.service.ts` and the mobile HR app:
 * 1. `!isSelfService` -> Managed end-to-end by WeGrow Team
 * 2. `isExpired` -> Plan validity ended
 * 3. `isCreditsExhausted` -> Candidate credits exhausted
 * 4. `jobsRemaining <= 0` -> Job post quota reached
 */
export function getPlanRestrictionState(
  plan?: CompanyPlanSummary | null,
  t?: TranslateFn
): PlanRestrictionState {
  if (!plan) {
    return {
      isBlocked: false,
      reason: null,
      headline: "",
      message: "",
      severity: "info",
    };
  }

  if (!plan.isSelfService) {
    return {
      isBlocked: true,
      reason: "MANAGED_BY_WEGROW",
      headline: "End-to-End Managed Plan",
      message: t
        ? t("employer.packages.teamManagedBanner")
        : "Your current plan is managed end-to-end by the WeGrow Recruitment Team. Contact +91 93443 37332 for new openings.",
      severity: "warning",
    };
  }

  if (plan.isExpired) {
    return {
      isBlocked: true,
      reason: "EXPIRED",
      headline: "Plan Validity Ended",
      message:
        "Your current recruitment plan validity has ended. Renew or upgrade your plan to post or publish jobs.",
      severity: "danger",
    };
  }

  if (plan.isCreditsExhausted || plan.creditsRemaining <= 0) {
    return {
      isBlocked: true,
      reason: "CREDITS_EXHAUSTED",
      headline: "Candidate Credits Exhausted",
      message: t
        ? t("employer.packages.creditsExhaustedMsg")
        : "Candidate credits exhausted. Upgrade your plan to hire more.",
      severity: "danger",
    };
  }

  if (plan.jobsRemaining <= 0 || plan.jobsUsed >= plan.maxJobPosts) {
    return {
      isBlocked: true,
      reason: "JOB_LIMIT_REACHED",
      headline: "Job Posting Limit Reached",
      message: t
        ? t("employer.packages.jobLimitReachedMsg")
        : "Job posting limit reached for your current plan. Upgrade to Quick Hire for 3 promoted jobs.",
      severity: "danger",
    };
  }

  return {
    isBlocked: false,
    reason: null,
    headline: "",
    message: "",
    severity: "info",
  };
}

export function getPlanTierStyle(tier?: CompanyPlanTier | null) {
  switch (tier) {
    case "QUICK_HIRE":
      return {
        badgeBg: "bg-blue-50",
        badgeText: "text-[#1E5BE0]",
        badgeBorder: "border-blue-200",
        accentText: "text-[#1E5BE0]",
        gradient: "from-[#EEF4FF] via-white to-[#F7FAFF]",
      };
    case "PRO_HIRE":
      return {
        badgeBg: "bg-orange-50",
        badgeText: "text-[#FF6B00]",
        badgeBorder: "border-orange-200",
        accentText: "text-[#FF6B00]",
        gradient: "from-[#FFF4EB] via-white to-[#FFFBF7]",
      };
    case "ELITE_HIRE":
      return {
        badgeBg: "bg-violet-50",
        badgeText: "text-violet-700",
        badgeBorder: "border-violet-200",
        accentText: "text-violet-700",
        gradient: "from-[#F5F0FF] via-white to-[#FAF8FF]",
      };
    case "FREE":
    default:
      return {
        badgeBg: "bg-slate-100",
        badgeText: "text-[#0B1F4B]",
        badgeBorder: "border-slate-200",
        accentText: "text-[#0B1F4B]",
        gradient: "from-[#F7F9FC] via-white to-[#F2F6FF]",
      };
  }
}

export function extractApiErrorMessage(err: any, fallback: string): string {
  const apiErr = err?.response?.data;
  const details = Array.isArray(apiErr?.error?.details)
    ? apiErr.error.details
        .map((d: any) => (d?.field ? `${d.field}: ${d.message}` : d?.message))
        .filter(Boolean)
        .join(" | ")
    : "";
  const baseMsg = apiErr?.message || err?.message || fallback;
  return details ? `${baseMsg} (${details})` : baseMsg;
}
