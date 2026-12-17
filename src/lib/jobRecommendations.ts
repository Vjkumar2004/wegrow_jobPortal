import type { Job, StudentProfile } from "@/types";

export interface PreferenceMatchResult {
  job: Job;
  score: number;
  matchPercentage: number | null;
  isPreferredMatch: boolean;
}

const STOP_ROLE_WORDS = new Set(["and", "the", "for", "job", "jobs", "with", "in"]);
const GENERIC_ROLE_WORDS = new Set([
  "developer",
  "engineer",
  "executive",
  "manager",
  "assistant",
  "associate",
  "specialist",
  "officer",
  "coordinator",
  "staff",
  "intern",
  "trainee",
  "senior",
  "junior",
]);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsWholeTerm(haystack: string, term: string): boolean {
  if (!haystack || !term) return false;
  const clean = term.trim().toLowerCase();
  if (!clean) return false;
  const pattern = new RegExp(
    `(?:^|[^a-z0-9+#])${escapeRegExp(clean)}(?=$|[^a-z0-9+#])`,
    "i"
  );
  return pattern.test(haystack);
}

function extractPreferenceDetails(rawProfile: any): {
  phraseTerms: string[];
  keywordPhraseTerms: string[];
  specificWordTerms: string[];
  genericWordTerms: string[];
  locationTerms: string[];
  userSkills: string[];
  qualificationTerms: string[];
} {
  const cp = rawProfile?.careerPreferences || {};
  const phraseSet = new Set<string>();
  const keywordPhraseSet = new Set<string>();
  const specificWordSet = new Set<string>();
  const genericWordSet = new Set<string>();

  const ingestRolePhrase = (raw: string, isPrimaryTitle: boolean) => {
    const seg = raw.trim().toLowerCase();
    if (!seg || seg.length < 2) return;
    if (isPrimaryTitle) {
      phraseSet.add(seg);
    } else if (!phraseSet.has(seg)) {
      keywordPhraseSet.add(seg);
    }
    for (const word of seg.split(/[\s&/(),.-]+/)) {
      if (word.length < 3 || STOP_ROLE_WORDS.has(word)) continue;
      if (GENERIC_ROLE_WORDS.has(word)) {
        genericWordSet.add(word);
      } else {
        specificWordSet.add(word);
      }
    }
  };

  if (typeof cp.preferredRoles === "string" && cp.preferredRoles.trim()) {
    for (const seg of cp.preferredRoles.split(",")) {
      ingestRolePhrase(seg, true);
    }
  }

  if (Array.isArray(cp.preferredRoleKeywords)) {
    for (const kw of cp.preferredRoleKeywords) {
      if (typeof kw === "string") ingestRolePhrase(kw, phraseSet.size === 0);
    }
  }

  const locationSet = new Set<string>();
  const locCandidates = [
    rawProfile?.location,
    rawProfile?.currentLocation,
    cp.preferredLocations,
  ].filter((v): v is string => typeof v === "string" && v.trim().length > 0);

  for (const loc of locCandidates) {
    for (const part of loc.split(/[\s,/()-]+/)) {
      const cleaned = part.trim().toLowerCase();
      if (cleaned.length >= 3 && !["india", "state", "district"].includes(cleaned)) {
        locationSet.add(cleaned);
      }
    }
  }

  const skillSet = new Set<string>();
  const rawSkills = [
    ...(Array.isArray(rawProfile?.studentSkills) ? rawProfile.studentSkills : []),
    ...(Array.isArray(rawProfile?.skills) ? rawProfile.skills : []),
  ];
  for (const item of rawSkills) {
    const name =
      typeof item === "string"
        ? item
        : item?.skill?.name || item?.name || "";
    if (typeof name === "string" && name.trim().length >= 2) {
      skillSet.add(name.trim().toLowerCase());
    }
  }

  const qualSet = new Set<string>();
  const firstEduDegree =
    Array.isArray(rawProfile?.educations) && rawProfile.educations[0]?.degree
      ? rawProfile.educations[0].degree
      : Array.isArray(rawProfile?.education) && rawProfile.education[0]?.degree
      ? rawProfile.education[0].degree
      : undefined;

  const qualCandidates = [
    cp.qualification,
    rawProfile?.degree,
    rawProfile?.degreeName,
    firstEduDegree,
  ].filter((v): v is string => typeof v === "string" && v.trim().length > 0);

  for (const q of qualCandidates) {
    for (const part of q.split(/[\s,/()-]+/)) {
      const cleaned = part.trim().toLowerCase().replace(/\./g, "");
      if (cleaned.length >= 2) qualSet.add(cleaned);
    }
  }

  return {
    phraseTerms: Array.from(phraseSet),
    keywordPhraseTerms: Array.from(keywordPhraseSet),
    specificWordTerms: Array.from(specificWordSet),
    genericWordTerms: Array.from(genericWordSet),
    locationTerms: Array.from(locationSet),
    userSkills: Array.from(skillSet),
    qualificationTerms: Array.from(qualSet),
  };
}

export function calculateJobMatchPercentage(job: Job, rawProfile: any): number | null {
  if (!job || !rawProfile) return null;

  const {
    phraseTerms,
    keywordPhraseTerms,
    specificWordTerms,
    genericWordTerms,
    locationTerms,
    userSkills,
    qualificationTerms,
  } = extractPreferenceDetails(rawProfile);

  const hasRolePref = phraseTerms.length > 0 || keywordPhraseTerms.length > 0;
  const hasLocationPref = locationTerms.length > 0;
  const hasQualPref = qualificationTerms.length > 0;

  const jobSkillList = (Array.isArray(job.skills) ? job.skills : []).map((s) =>
    String(s).trim().toLowerCase()
  );
  const hasSkillOverlapPool = userSkills.length > 0 && jobSkillList.length > 0;

  if (!hasRolePref && !hasLocationPref && !hasSkillOverlapPool && !hasQualPref) {
    return null;
  }

  const titleLower = (job.title || "").toLowerCase();
  const descLower = `${job.description || ""} ${(job.requirements || []).join(" ")}`.toLowerCase();
  const skillsLower = jobSkillList.join(" ");
  const jobLocLower = (job.location || "").toLowerCase();
  const workModeUpper = String(job.workMode || "").toUpperCase();

  let earned = 0;
  let possible = 0;

  if (hasRolePref) {
    possible += 50;
    if (phraseTerms.some((p) => containsWholeTerm(titleLower, p))) {
      earned += 50;
    } else if (
      specificWordTerms.some((w) => containsWholeTerm(titleLower, w)) ||
      keywordPhraseTerms.some((kw) => containsWholeTerm(titleLower, kw))
    ) {
      earned += 40;
    } else if (
      phraseTerms.some(
        (p) => containsWholeTerm(skillsLower, p) || containsWholeTerm(descLower, p)
      ) ||
      keywordPhraseTerms.some(
        (kw) => containsWholeTerm(skillsLower, kw) || containsWholeTerm(descLower, kw)
      ) ||
      specificWordTerms.some(
        (w) => containsWholeTerm(skillsLower, w) || containsWholeTerm(descLower, w)
      )
    ) {
      earned += 26;
    } else if (genericWordTerms.some((w) => containsWholeTerm(titleLower, w))) {
      earned += 18;
    }
  }

  if (hasLocationPref) {
    possible += 25;
    if (workModeUpper === "REMOTE") {
      earned += 25;
    } else if (locationTerms.some((loc) => containsWholeTerm(jobLocLower, loc))) {
      earned += 25;
    } else if (workModeUpper === "HYBRID") {
      earned += 12;
    }
  }

  if (hasSkillOverlapPool) {
    possible += 15;
    const matchedSkills = jobSkillList.filter((js) =>
      userSkills.some((us) => containsWholeTerm(js, us) || containsWholeTerm(us, js))
    ).length;
    if (matchedSkills > 0) {
      const ratio = Math.min(1, matchedSkills / Math.min(jobSkillList.length, 3));
      earned += Math.round(7 + ratio * 8);
    }
  }

  if (hasQualPref) {
    possible += 10;
    const qualBlob = `${titleLower} ${descLower} ${job.eligibility || ""}`.replace(/\./g, "");
    const openSignals = ["any degree", "any graduate", "all graduates", "fresher", "freshers"];
    if (
      qualificationTerms.some((q) => containsWholeTerm(qualBlob, q)) ||
      openSignals.some((sig) => containsWholeTerm(qualBlob, sig))
    ) {
      earned += 10;
    }
  }

  if (possible <= 0) return null;

  const rawPct = Math.round((earned / possible) * 100);
  return Math.max(18, Math.min(98, rawPct));
}

export function rankJobsByPreferences(
  jobs: Job[],
  rawProfile: StudentProfile | Record<string, any> | null | undefined,
  appliedJobIds: Set<string>,
  withdrawnJobIds: Set<string> = new Set()
): PreferenceMatchResult[] {
  const details = extractPreferenceDetails(rawProfile);
  const roleTerms = Array.from(
    new Set([
      ...details.phraseTerms,
      ...details.keywordPhraseTerms,
      ...details.specificWordTerms,
      ...details.genericWordTerms,
    ])
  );

  return jobs
    .map((job) => {
      const titleLower = (job.title || "").toLowerCase();
      const descLower = `${job.description || ""} ${(job.requirements || []).join(" ")}`.toLowerCase();
      const skillsLower = (job.skills || []).map((s) => s.toLowerCase()).join(" ");

      const matchPct = calculateJobMatchPercentage(job, rawProfile);
      const hasRoleHit = roleTerms.some(
        (term) =>
          containsWholeTerm(titleLower, term) ||
          containsWholeTerm(skillsLower, term) ||
          containsWholeTerm(descLower, term)
      );

      const isApplied = Boolean(
        appliedJobIds.has(job.id) || (job.hasApplied && !withdrawnJobIds.has(job.id))
      );

      return {
        job,
        matchPercentage: matchPct,
        score: (matchPct ?? 0) + (job.isFeatured ? 15 : 0) - (isApplied ? 1000 : 0),
        isPreferredMatch: hasRoleHit || (matchPct ?? 0) >= 75,
      };
    })
    .sort((a, b) => {
      const aFeatured = a.job.isFeatured ? 1 : 0;
      const bFeatured = b.job.isFeatured ? 1 : 0;
      if (b.score !== a.score) return b.score - a.score;
      if (bFeatured !== aFeatured) return bFeatured - aFeatured;
      return new Date(b.job.postedDate || 0).getTime() - new Date(a.job.postedDate || 0).getTime();
    });
}
