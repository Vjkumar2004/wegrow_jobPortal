export function formatCompanySize(size?: string): string | undefined {
  if (!size) return undefined;
  const map: Record<string, string> = {
    SIZE_1_10: "1-10 Employees",
    SIZE_11_50: "11-50 Employees",
    SIZE_51_200: "51-200 Employees",
    SIZE_201_500: "201-500 Employees",
    SIZE_500_PLUS: "500+ Employees",
    SIZE_501_1000: "501-1,000 Employees",
    SIZE_1000_PLUS: "1,000+ Employees",
  };
  return map[size] || size.replace("SIZE_", "").replace("_", "-") + " Employees";
}

import apiClient from "./api";
import { Job, Company, JobType, WorkMode, HiringType } from "@/types";
import { BackendPublicJob } from "@/types/api";
import { getCompanyLogoUrl, formatSalary, normalizeCompanyNameKey } from "@/lib/utils";

export interface PartnerLogoItem {
  id: string;
  name: string;
  slug?: string;
  logoUrl: string;
  industry?: string;
  location?: string;
  jobsCount?: number;
}

export interface JobFilterParams {
  search?: string;
  location?: string;
  jobType?: string;
  experience?: string;
  workMode?: string;
  company?: string;
  sortBy?: "newest" | "salaryHigh" | "salaryLow" | "latest" | "deadline" | "salary";
  page?: number;
  limit?: number;
}

// Convert backend EmploymentType to frontend JobType
export function mapEmploymentTypeToJobType(type: string): JobType {
  switch (type) {
    case "FULL_TIME":
      return "Full Time";
    case "PART_TIME":
      return "Part Time";
    case "INTERNSHIP":
      return "Internship";
    case "CONTRACT":
      return "Contract";
    case "REMOTE":
      return "Remote";
    default:
      return "Full Time";
  }
}

// Convert backend WorkMode to frontend WorkMode
export function mapWorkModeToFrontend(mode: string): WorkMode {
  switch (mode) {
    case "ON_SITE":
      return "On-site";
    case "REMOTE":
      return "Remote";
    case "HYBRID":
      return "Hybrid";
    default:
      return "On-site";
  }
}

export function mapHiringTypeToFrontend(type?: string | null): HiringType | undefined {
  switch (type) {
    case "TELEPHONIC":
      return "Telephonic";
    case "ONLINE":
      return "Online";
    case "DIRECT_INTERVIEW":
      return "Direct Interview";
    default:
      return undefined;
  }
}

// Map backend job to frontend Job interface
export function mapBackendJobToFrontend(bj: BackendPublicJob): Job {
  const skills = bj.jobSkills && Array.isArray(bj.jobSkills)
    ? bj.jobSkills.map((js) => js.skill?.name).filter(Boolean)
    : [];

  return {
    id: bj.id,
    title: bj.title,
    subCompanyName: bj.subCompanyName || undefined,
    company: {
      id: bj.company?.id || bj.companyId,
      name: bj.company?.name || "Company",
      logo: getCompanyLogoUrl(bj.company, bj.company?.id || bj.companyId) || undefined,
      location: bj.company?.location || bj.location || "India",
      website: bj.company?.website || undefined,
      size: formatCompanySize(bj.company?.companySize || undefined),
      industry: bj.company?.industry || undefined,
      about: bj.company?.about || undefined,
      description: bj.company?.about || undefined,
    },
    location: bj.location,
    salaryMin: bj.isSalaryDisclosed && bj.salaryMin != null ? Number(bj.salaryMin) : undefined,
    salaryMax: bj.isSalaryDisclosed && bj.salaryMax != null ? Number(bj.salaryMax) : undefined,
    salaryPeriod: bj.salaryPeriod || "MONTHLY",
    salaryCurrency: bj.salaryCurrency || "INR",
    minExperience: bj.minExperience != null ? Number(bj.minExperience) : 0,
    maxExperience:
      bj.maxExperience != null && !isNaN(Number(bj.maxExperience))
        ? Number(bj.maxExperience)
        : undefined,
    eligibility: bj.eligibility || undefined,
    experience: (() => {
      const min = bj.minExperience != null ? Number(bj.minExperience) : 0;
      const max = bj.maxExperience != null && !isNaN(Number(bj.maxExperience)) ? Number(bj.maxExperience) : undefined;

      if (max != null && !isNaN(max) && max >= min) {
        if (min === 0 && max === 0) return bj.employmentType === "INTERNSHIP" ? "Internship" : "Fresher";
        if (min === 0 && max === 1) return "Fresher (0-1 yr)";
        if (min === 0) return `0-${max} yrs`;
        if (min === max) return `${min} yrs`;
        return `${min}-${max} yrs`;
      }
      if (min === 0) {
        if (bj.employmentType === "INTERNSHIP") return "Internship";
        return "Fresher";
      }
      return `${min}+ yrs`;
    })(),
    jobType: mapEmploymentTypeToJobType(bj.employmentType),
    workMode: mapWorkModeToFrontend(bj.workMode),
    skills: skills,
    description: bj.description || "",
    responsibilities: bj.responsibilities
      ? bj.responsibilities.split("\n").map((s) => s.trim()).filter(Boolean)
      : [],
    requirements: bj.requirements
      ? bj.requirements.split("\n").map((s) => s.trim()).filter(Boolean)
      : [],
    benefits: bj.benefits || [],
    postedDate: bj.publishedAt || bj.createdAt,
    deadline: bj.deadline || undefined,
    openings: bj.openings || 1,
    status: (() => {
      const raw = String(bj.status || "").toUpperCase().trim();
      if (raw === "CLOSED" || raw === "ARCHIVED" || raw === "EXPIRED") return "Closed";
      if (raw === "PAUSED" || raw === "HOLD" || raw === "ON_HOLD") return "Paused";
      if (raw === "DRAFT" || raw === "PENDING" || raw === "IN_REVIEW") return "Draft";
      if (raw === "PUBLISHED" || raw === "ACTIVE" || raw === "OPEN") {
        if (bj.deadline && !isNaN(Date.parse(bj.deadline)) && new Date(bj.deadline).getTime() < Date.now()) {
          return "Closed";
        }
        return "Published";
      }
      if (bj.deadline && !isNaN(Date.parse(bj.deadline)) && new Date(bj.deadline).getTime() < Date.now()) {
        return "Closed";
      }
      if (bj.publishedAt || bj.createdAt) {
        return "Published";
      }
      return "Published";
    })() as "Published" | "Draft" | "Paused" | "Closed",
    applicantsCount: (() => {
      const val =
        (bj as any).applicantsCount ??
        (bj as any).applicationsCount ??
        bj._count?.applications ??
        (Array.isArray((bj as any).applications) ? (bj as any).applications.length : undefined);
      return val != null && !isNaN(Number(val)) ? Number(val) : 0;
    })(),
    hasApplied: Boolean((bj as any).hasApplied),
    applicationId: (bj as any).applicationId || undefined,
    isFeatured: Boolean((bj as any).isFeatured),
    planTierSnapshot: (bj as any).planTierSnapshot || undefined,
    planExpiresAt: (bj as any).planExpiresAt || undefined,
    hiringType: mapHiringTypeToFrontend((bj as any).hiringType),
    hiringStages: Array.isArray((bj as any).hiringStages) ? (bj as any).hiringStages : undefined,
    isExternal: Boolean((bj as any).isExternal),
    externalApplyUrl: (bj as any).externalApplyUrl || undefined,
  };
}

export const jobsService = {
  async getJobs(params?: JobFilterParams): Promise<Job[]> {
    try {
      const queryParams: Record<string, string | number> = {};
      if (params?.search) queryParams.search = params.search;
      if (params?.location && params.location !== "All") queryParams.location = params.location;
      if (params?.page) queryParams.page = Math.max(1, Number(params.page) || 1);
      queryParams.limit = Math.min(Number(params?.limit) || 50, 50);

      // Map workMode filter
      if (params?.workMode && params.workMode !== "All") {
        const wmUpper = params.workMode.toUpperCase().replace("-", "_").replace(" ", "_");
        if (["ON_SITE", "REMOTE", "HYBRID"].includes(wmUpper)) {
          queryParams.workMode = wmUpper;
        }
      }

      // Map employmentType filter
      if (params?.jobType && params.jobType !== "All") {
        const jtUpper = params.jobType.toUpperCase().replace(" ", "_");
        if (["FULL_TIME", "PART_TIME", "INTERNSHIP", "CONTRACT", "REMOTE"].includes(jtUpper)) {
          queryParams.employmentType = jtUpper;
        }
      }

      // Map sortBy
      if (params?.sortBy === "salaryHigh") {
        queryParams.sortBy = "salary";
        queryParams.sortOrder = "desc";
      } else if (params?.sortBy === "salaryLow") {
        queryParams.sortBy = "salary";
        queryParams.sortOrder = "asc";
      } else {
        queryParams.sortBy = "latest";
      }

      const response = await apiClient.get<any>("/jobs", { params: queryParams });

      const d = response.data?.data;
      // Try all known response shapes the backend may return
      const items: BackendPublicJob[] =
        (Array.isArray(d?.items) ? d.items : null) ??
        (Array.isArray(d?.jobs) ? d.jobs : null) ??
        (Array.isArray(d) ? d : null) ??
        [];

      if (typeof window !== "undefined") {
        console.log("[jobs.service] /jobs raw shape:", JSON.stringify(response.data)?.slice(0, 300), "| parsed count:", items.length);
      }

      return items.map(mapBackendJobToFrontend);
    } catch (err) {
      if (typeof window !== "undefined") {
        console.error("[jobs.service] getJobs error:", err);
      }
      return [];
    }
  },

  async getJobById(jobId: string): Promise<Job | null> {
    try {
      const response = await apiClient.get<{ success: boolean; data: BackendPublicJob }>(`/jobs/${jobId}`);
      if (response.data?.data) {
        return mapBackendJobToFrontend(response.data.data);
      }
      return null;
    } catch {
      return null;
    }
  },

  async getCompanies(): Promise<Company[]> {
    try {
      const response = await apiClient.get<{ success: boolean; data: { items: any[] } | any[] }>("/jobs?limit=50");
      const items = (response.data as any)?.data?.items || (response.data as any)?.data || [];
      const companyMap = new Map<string, Company>();

      if (Array.isArray(items)) {
        for (const item of items) {
          const comp = item.company;
          if (comp && comp.id && !companyMap.has(comp.id)) {
            companyMap.set(comp.id, {
              id: comp.id,
              name: comp.name || "Company",
              logo: getCompanyLogoUrl(comp, comp.id) || "",
              description: comp.about || comp.industry || "Hiring partner on WeGrow Skill Campus.",
              website: comp.website || "",
              industry: comp.industry || "Technology",
              location: comp.location || item.location || "India",
              size: comp.companySize || "50-200 employees",
              about: comp.about || "",
              status: "Approved",
              activeJobsCount: 1,
              joinedDate: item.createdAt || new Date().toISOString(),
            });
          } else if (comp && comp.id && companyMap.has(comp.id)) {
            const existing = companyMap.get(comp.id)!;
            existing.activeJobsCount += 1;
          }
        }
      }
      return Array.from(companyMap.values());
    } catch {
      return [];
    }
  },

  async getPartnerLogos(): Promise<PartnerLogoItem[]> {
    try {
      const response = await apiClient.get<{
        success: boolean;
        data?: { items?: PartnerLogoItem[] };
      }>("/jobs/companies");
      const items = response.data?.data?.items;
      if (Array.isArray(items) && items.length > 0) {
        return items.filter((item) => Boolean(item.name && item.logoUrl));
      }
    } catch {
      // Fallback to published jobs if /jobs/companies endpoint is unavailable
    }

    try {
      const [page1, page2] = await Promise.all([
        this.getJobs({ limit: 50, page: 1 }),
        this.getJobs({ limit: 50, page: 2 }),
      ]);
      const jobs = [...page1, ...page2];
      const unique: PartnerLogoItem[] = [];
      const seenNames = new Set<string>();
      const seenPaths = new Set<string>();

      for (const j of jobs) {
        if (j.isExternal) continue;
        const name = j.company?.name?.trim();
        const logoUrl = j.company?.logo?.trim();
        if (!name || !logoUrl) continue;
        // Require a real Cloudflare R2 / uploaded logo (skip local placeholder fallback)
        if (!logoUrl.includes("r2.cloudflarestorage.com") && !logoUrl.includes("/logos/")) {
          continue;
        }
        const normName = normalizeCompanyNameKey(name);
        const basePath = logoUrl.split("?")[0].toLowerCase();
        if (!normName || seenNames.has(normName) || seenPaths.has(basePath)) continue;
        seenNames.add(normName);
        seenPaths.add(basePath);
        unique.push({
          id: j.company.id,
          name,
          logoUrl,
          industry: j.company.industry,
          location: j.company.location,
        });
      }
      return unique;
    } catch {
      return [];
    }
  },

  async getBrowseJobsPageData(params?: JobFilterParams): Promise<import("@/types").StudentBrowseJobsPageData> {
    try {
      const jobs = await this.getJobs({ limit: 50, ...params });
      const studentBrowseItems = jobs.map((j) => ({
        id: j.id,
        title: j.title,
        subCompanyName: j.subCompanyName,
        company: {
          id: j.company.id,
          name: j.company.name,
          logo: j.company.logo,
          location: j.company.location,
          initials: j.company.name.slice(0, 3).toUpperCase(),
        },
        verified: true,
        location: j.location,
        jobType: j.jobType,
        workMode: j.workMode,
        hiringType: j.hiringType,
        experience: j.experience,
        salaryMin: j.salaryMin,
        salaryMax: j.salaryMax,
        salaryPeriod: j.salaryPeriod || "MONTHLY",
        salaryText:
          j.salaryPeriod === "ANNUAL" && j.salaryMin && j.salaryMin >= 100000
            ? j.salaryMax
              ? `₹${(j.salaryMin / 100000).toFixed(1).replace(/\.0$/, "")} - ₹${(j.salaryMax / 100000).toFixed(1).replace(/\.0$/, "")} LPA`
              : `₹${(j.salaryMin / 100000).toFixed(1).replace(/\.0$/, "")} LPA`
            : formatSalary(j.salaryMin, j.salaryMax, j.salaryCurrency || "₹", j.salaryPeriod || "MONTHLY"),
        skills: j.skills,
        overflowSkillsCount: Math.max(0, j.skills.length - 3),
        postedAgo: "Recently",
        deadline: j.deadline,
        isBookmarked: false,
        hasApplied: j.hasApplied,
        applicationId: j.applicationId,
      }));

      // Derive top companies dynamically from real job listings
      const companyCountMap = new Map<string, { id: string; name: string; logo?: string; openings: number }>();
      for (const j of jobs) {
        if (!companyCountMap.has(j.company.id)) {
          companyCountMap.set(j.company.id, {
            id: j.company.id,
            name: j.company.name,
            logo: j.company.logo,
            openings: 1,
          });
        } else {
          companyCountMap.get(j.company.id)!.openings += 1;
        }
      }

      const topCompanies = Array.from(companyCountMap.values()).map((c) => ({
        id: c.id,
        name: c.name,
        openings: `${c.openings} Opening${c.openings > 1 ? "s" : ""}`,
        logo: getCompanyLogoUrl(c, c.id) || undefined,
        logoColor: "bg-blue-50 text-[#1E5BE0]",
        initials: c.name.slice(0, 3).toUpperCase(),
      }));

      const latestJobs = jobs.slice(0, 5).map((j) => ({
        id: j.id,
        title: j.title,
        companyCity: `${j.company.name} - ${j.location}`,
        timeAgo: "Recently",
        logo: getCompanyLogoUrl(j.company, j.company.id) || undefined,
        initials: j.company.name.slice(0, 3).toUpperCase(),
      }));

      return {
        totalJobsCount: studentBrowseItems.length,
        jobs: studentBrowseItems,
        topCompanies,
        latestJobs,
        profileCompletion: {
          percentage: 0,
          checklist: [],
        },
      };
    } catch {
      return {
        totalJobsCount: 0,
        jobs: [],
        topCompanies: [],
        latestJobs: [],
        profileCompletion: {
          percentage: 0,
          checklist: [],
        },
      };
    }
  },
};

export default jobsService;
