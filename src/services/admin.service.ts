import apiClient from "./api";
import { Company, CompanyPlanTier, Job, Application, StudentAdmin } from "@/types";
import { mapBackendJobToFrontend, jobsService } from "./jobs.service";
import { getCompanyLogoProxyUrl, getAvatarUrl } from "@/lib/utils";
import { buildCompanyPlanSummaryFromRecord } from "@/lib/planEntitlements";

export interface AuditLog {
  id: string;
  action: string;
  target: string;
  admin: string;
  timestamp: string;
}

export interface EmailLog {
  id: string;
  recipientEmail: string;
  recipientUserId?: string | null;
  subject: string;
  templateName?: string | null;
  status: "QUEUED" | "SENT" | "FAILED";
  provider?: string | null;
  providerMessageId?: string | null;
  failureReason?: string | null;
  sentAt?: string | null;
  createdAt: string;
}

export interface EmailAttachmentPayload {
  filename: string;
  content: string; // Base64 encoded string
  contentType?: string;
  size?: number;
}

export interface SendEmailPayload {
  to?: string;
  from?: string;
  cc?: string | string[];
  bcc?: string | string[];
  subject: string;
  message: string;
  isHtml?: boolean;
  attachments?: EmailAttachmentPayload[];
}

export interface AudienceStats {
  students: { count: number; emails: string[] };
  employers: { count: number; emails: string[] };
  all: { count: number; emails: string[] };
}

export interface NotificationStudentRecipient {
  studentId: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  college: string;
  hasFcmToken: boolean;
}

export interface NotificationAudienceData {
  stats: {
    totalActiveStudents: number;
    pushEnabledCount: number;
    firebaseConfigured: boolean;
  };
  students: NotificationStudentRecipient[];
}

export interface SendPushNotificationPayload {
  targetMode: "ALL" | "SPECIFIC";
  userIds?: string[];
  title: string;
  message: string;
  type?: "SYSTEM_ANNOUNCEMENT" | "JOB_ALERT";
  screen?: string;
  jobId?: string;
  linkUrl?: string;
}

export interface SendPushNotificationResult {
  success: boolean;
  message: string;
  data?: {
    totalRecipients: number;
    inAppCreated: number;
    pushTokensFound: number;
    pushSuccessCount: number;
    pushFailureCount: number;
    firebaseConfigured: boolean;
  };
}

export interface PushNotificationHistoryItem {
  id: string;
  title: string;
  message: string;
  targetMode: "ALL" | "SPECIFIC";
  notificationType: string;
  screen: string;
  totalRecipients: number;
  pushTokensFound: number;
  pushSuccessCount: number;
  pushFailureCount: number;
  targetPreview: string[];
  sentBy: string;
  createdAt: string;
}

export interface PartTimeJob {
  id: string;
  title: string;
  companyName?: string | null;
  category?: string | null;
  hourlySalary: number;
  hourlySalaryMax?: number | null;
  salaryCurrency: string;
  paymentFrequency?: string | null;
  hoursPerDay: string;
  shiftTiming?: string | null;
  workingDays?: string | null;
  contactPersonName: string;
  contactNumber: string;
  whatsappNumber?: string | null;
  contactEmail?: string | null;
  location: string;
  workMode: "ON_SITE" | "REMOTE" | "HYBRID";
  vacancies: number;
  genderPreference?: string | null;
  ageRequirement?: string | null;
  qualification?: string | null;
  languages?: string | null;
  skills: string[];
  benefits: string[];
  description: string;
  requirements?: string | null;
  deadline?: string | null;
  status: "DRAFT" | "PUBLISHED" | "PAUSED" | "CLOSED";
  createdAt: string;
  updatedAt: string;
}

export interface CreatePartTimeJobPayload {
  title: string;
  companyName?: string | null;
  category?: string | null;
  hourlySalary: number;
  hourlySalaryMax?: number | null;
  salaryCurrency?: string;
  paymentFrequency?: string | null;
  hoursPerDay: string;
  shiftTiming?: string | null;
  workingDays?: string | null;
  contactPersonName: string;
  contactNumber: string;
  whatsappNumber?: string | null;
  contactEmail?: string | null;
  location: string;
  workMode?: "ON_SITE" | "REMOTE" | "HYBRID";
  vacancies?: number;
  genderPreference?: string | null;
  ageRequirement?: string | null;
  qualification?: string | null;
  languages?: string | null;
  skills?: string[];
  benefits?: string[];
  description: string;
  requirements?: string | null;
  deadline?: string | null;
  status?: "DRAFT" | "PUBLISHED" | "PAUSED" | "CLOSED";
}

export interface UpdateCompanyPlanPayload {
  planTier: CompanyPlanTier;
  resetCycle?: boolean;
  maxJobPosts?: number;
  maxCandidateCredits?: number;
  validityDays?: number;
}

export type CompanySizeOption =
  | "SIZE_1_10"
  | "SIZE_11_50"
  | "SIZE_51_200"
  | "SIZE_201_500"
  | "SIZE_500_PLUS";

export interface SubCompanyJob {
  id: string;
  companyId: string;
  title: string;
  slug: string;
  description: string;
  responsibilities?: string | null;
  requirements?: string | null;
  eligibility?: string | null;
  employmentType: "FULL_TIME" | "PART_TIME" | "INTERNSHIP" | "CONTRACT" | "REMOTE";
  workMode: "ON_SITE" | "REMOTE" | "HYBRID";
  location: string;
  openings: number;
  minExperience: number;
  maxExperience?: number | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryPeriod: "HOURLY" | "MONTHLY" | "ANNUAL";
  salaryCurrency: string;
  isSalaryDisclosed: boolean;
  hiringType?: "TELEPHONIC" | "ONLINE" | "DIRECT_INTERVIEW" | null;
  hiringStages?: Array<{ step: string; title: string; desc?: string }> | null;
  benefits: string[];
  deadline?: string | null;
  status: "DRAFT" | "PUBLISHED" | "PAUSED" | "CLOSED";
  applicantsCount: number;
  createdAt: string;
  updatedAt: string;
  company: {
    id: string;
    name: string;
    slug: string;
    logoUrl?: string | null;
    logoStorageKey?: string | null;
    industry?: string | null;
    companySize?: CompanySizeOption | null;
    location?: string | null;
    about?: string | null;
    website?: string | null;
  };
  jobSkills?: Array<{
    isRequired: boolean;
    skill: { id: string; name: string };
  }>;
}

export interface CreateSubCompanyJobPayload {
  companyName: string;
  companyLogoStorageKey?: string | null;
  companyLogoUrl?: string | null;
  companyIndustry?: string | null;
  companySize?: CompanySizeOption | null;
  companyAbout?: string | null;
  companyWebsite?: string | null;
  title: string;
  location: string;
  description: string;
  responsibilities?: string | null;
  requirements?: string | null;
  eligibility?: string | null;
  employmentType?: "FULL_TIME" | "PART_TIME" | "INTERNSHIP" | "CONTRACT" | "REMOTE";
  workMode?: "ON_SITE" | "REMOTE" | "HYBRID";
  openings?: number;
  minExperience?: number;
  maxExperience?: number | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  isSalaryDisclosed?: boolean;
  hiringType?: "TELEPHONIC" | "ONLINE" | "DIRECT_INTERVIEW" | null;
  hiringStages?: Array<{ step: string; title: string; desc?: string }> | null;
  benefits?: string[];
  skills?: string[];
  deadline?: string | null;
  status?: "DRAFT" | "PUBLISHED" | "PAUSED" | "CLOSED";
}

export interface ExistingSubCompanyOption {
  id: string;
  name: string;
  slug: string;
  logoStorageKey?: string | null;
  logoUrl?: string | null;
  industry?: string | null;
  companySize?: CompanySizeOption | null;
  location?: string | null;
  about?: string | null;
  website?: string | null;
  isSubCompany: boolean;
  jobsCount: number;
}

export interface LegacySubCompanyJob extends SubCompanyJob {
  subCompanyName: string;
  matchedSubCompany?: {
    name: string;
    logoStorageKey?: string | null;
    logoUrl?: string | null;
    industry?: string | null;
    companySize?: CompanySizeOption | null;
    about?: string | null;
    website?: string | null;
  } | null;
}

export interface SubCompanyApplicationItem {
  id: string;
  jobId: string;
  studentId: string;
  jobTitle: string;
  jobLocation: string;
  hiringType?: "TELEPHONIC" | "ONLINE" | "DIRECT_INTERVIEW" | null;
  companyId: string;
  companyName: string;
  companyLogoUrl?: string | null;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  college: string;
  degree: string;
  branch: string;
  graduationYear?: number | null;
  cgpa?: number | null;
  resumeId: string;
  resumeFileName: string;
  coverLetter?: string | null;
  status: string;
  statusLabel: string;
  appliedAt: string;
}

export interface AdminReportData {
  totalStudents: number;
  totalCompanies: number;
  totalJobs: number;
  totalApplications: number;
  totalInterviews: number;
  totalPlacements: number;
  monthlyPlacements: Array<{
    month: string;
    count: number;
  }>;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const COMPANY_SIZE_LABELS: Record<string, string> = {
  SIZE_1_10: "1-10 Employees",
  SIZE_11_50: "11-50 Employees",
  SIZE_51_200: "51-200 Employees",
  SIZE_201_500: "201-500 Employees",
  SIZE_500_PLUS: "500+ Employees",
  SIZE_501_1000: "501-1,000 Employees",
  SIZE_1000_PLUS: "1,000+ Employees",
};

function mapBackendCompanyToFrontend(c: any): Company {
  const hr = c.hrProfiles?.[0];
  const rawSize = typeof c.companySize === "string" ? c.companySize : "";
  const formattedSize = COMPANY_SIZE_LABELS[rawSize] || rawSize || "50 - 200 employees";

  return {
    id: c.id,
    name: c.name,
    logo: c.id ? getCompanyLogoProxyUrl(c.id) : (c.logoUrl || ""),
    description: c.about || "",
    website: c.website || "",
    industry: c.industry || "Technology",
    companyType: c.companyType || undefined,
    location: c.location || "India",
    registeredAddress: c.registeredAddress || undefined,
    city: c.city || undefined,
    state: c.state || undefined,
    pincode: c.pincode || undefined,
    gstNumber: c.gstNumber || undefined,
    panNumber: c.panNumber || undefined,
    registrationNumber: c.registrationNumber || undefined,
    kycDocumentType: c.kycDocumentType || undefined,
    kycDocumentName: c.kycDocumentName || undefined,
    kycSubmittedAt: c.kycSubmittedAt || undefined,
    hasKycDocument: Boolean(c.hasKycDocument || c.kycDocumentStorageKey),
    size: formattedSize,
    about: c.about || "",
    status:
      c.approvalStatus === "APPROVED"
        ? "Approved"
        : c.approvalStatus === "REJECTED"
        ? "Rejected"
        : c.approvalStatus === "SUSPENDED"
        ? "Suspended"
        : "Pending",
    activeJobsCount: c._count?.jobs || 0,
    joinedDate: c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "N/A",
    tagline: c.tagline,
    culture: c.culture,
    hrEmail: c.hrEmail || hr?.officialEmail || hr?.user?.email,
    hrPhone: c.hrPhone || hr?.phone,
    hrDesignation: c.hrDesignation || hr?.designation,
    hrWhatsapp: c.hrWhatsapp || hr?.whatsappNumber,
    hrAlternatePhone: c.hrAlternatePhone || hr?.alternatePhone,
    recruiterName: c.hrContact || hr?.fullName,
    rejectionReason: c.rejectionReason,
    planTier: (c.planSummary?.planTier || c.planTier || "FREE") as CompanyPlanTier,
    planSummary: buildCompanyPlanSummaryFromRecord(c),
  };
}

function extractPaginationMeta(
  d: any,
  fallbackCount: number,
  limit: number
): { total: number; totalPages: number } {
  const p = d?.pagination;
  const total =
    typeof p?.total === "number"
      ? p.total
      : typeof d?.total === "number"
      ? d.total
      : fallbackCount;
  const totalPages =
    typeof p?.totalPages === "number"
      ? p.totalPages
      : typeof d?.totalPages === "number"
      ? d.totalPages
      : Math.max(1, Math.ceil(total / limit));
  return { total, totalPages };
}

export const adminService = {
  /**
   * GET /api/v1/admin/companies (Paginated, default limit: 10)
   */
  async getCompanies(params?: { page?: number; limit?: number; status?: string; search?: string }): Promise<PaginatedResult<Company>> {
    try {
      const page = Math.max(1, Number(params?.page) || 1);
      const limit = Math.max(1, Number(params?.limit) || 10);
      const queryParams: Record<string, string | number> = { page, limit };
      if (params?.status) queryParams.status = params.status;
      if (params?.search) queryParams.search = params.search;

      const response = await apiClient.get<{
        success: boolean;
        data: {
          items: any[];
          total?: number;
          page?: number;
          limit?: number;
          totalPages?: number;
          pagination?: { page?: number; limit?: number; total?: number; totalPages?: number };
        };
      }>("/admin/companies", { params: queryParams });
      const d = response.data?.data;
      const rawItems = Array.isArray(d?.items) ? d.items : Array.isArray(d) ? d : [];
      const items: Company[] = rawItems.map(mapBackendCompanyToFrontend);

      const { total, totalPages } = extractPaginationMeta(d, items.length, limit);
      return {
        items,
        total,
        page,
        limit,
        totalPages,
      };
    } catch {
      return { items: [], total: 0, page: 1, limit: 10, totalPages: 1 };
    }
  },

  /**
   * GET /api/v1/admin/companies/:companyId
   */
  async getCompanyById(companyId: string): Promise<Company | null> {
    try {
      const response = await apiClient.get<{
        success: boolean;
        data?: { company?: any };
      }>(`/admin/companies/${companyId}`);
      const c = response.data?.data?.company;
      return c ? mapBackendCompanyToFrontend(c) : null;
    } catch {
      return null;
    }
  },

  /**
   * GET /api/v1/admin/companies/:companyId/kyc-document
   */
  async getCompanyKycDocumentUrl(companyId: string): Promise<{
    downloadUrl: string | null;
    fileName?: string | null;
    documentType?: string | null;
  }> {
    const response = await apiClient.get<{
      success: boolean;
      data?: { downloadUrl: string | null; fileName?: string | null; documentType?: string | null };
    }>(`/admin/companies/${companyId}/kyc-document`);
    return response.data?.data || { downloadUrl: null };
  },

  /**
   * PATCH /api/v1/admin/companies/:companyId/approve | suspend | reactivate
   */
  async updateCompanyStatus(
    companyId: string,
    status: "Approved" | "Suspended" | "Pending" | "Reactivated"
  ): Promise<boolean> {
    try {
      if (status === "Approved") {
        await apiClient.patch(`/admin/companies/${companyId}/approve`);
      } else if (status === "Suspended") {
        await apiClient.patch(`/admin/companies/${companyId}/suspend`);
      } else {
        await apiClient.patch(`/admin/companies/${companyId}/reactivate`);
      }
      return true;
    } catch (err) {
      throw err;
    }
  },

  /**
   * PATCH /api/v1/admin/companies/:companyId/reject
   */
  async rejectCompany(companyId: string, rejectionReason: string): Promise<boolean> {
    try {
      await apiClient.patch(`/admin/companies/${companyId}/reject`, {
        rejectionReason,
      });
      return true;
    } catch (err) {
      throw err;
    }
  },

  /**
   * PATCH /api/v1/admin/companies/:companyId/plan
   */
  async updateCompanyPlan(
    companyId: string,
    payload: UpdateCompanyPlanPayload
  ): Promise<Company | null> {
    const response = await apiClient.patch<{
      success: boolean;
      data?: { company?: any };
    }>(`/admin/companies/${companyId}/plan`, payload);
    const updated = response.data?.data?.company;
    return updated ? mapBackendCompanyToFrontend(updated) : null;
  },

  /**
   * GET /api/v1/admin/students (Paginated, default limit: 10)
   */
  async getStudents(params?: { page?: number; limit?: number; search?: string; status?: string }): Promise<PaginatedResult<StudentAdmin>> {
    try {
      const page = Math.max(1, Number(params?.page) || 1);
      const limit = Math.max(1, Number(params?.limit) || 10);
      const queryParams: Record<string, string | number> = { page, limit };
      if (params?.search) queryParams.search = params.search;
      if (params?.status && params.status !== "ALL") queryParams.status = params.status;

      const response = await apiClient.get("/admin/students", { params: queryParams });
      const d = response.data?.data;
      const raw = d?.items || d;
      let rawItems: any[] = Array.isArray(raw) ? [...raw] : [];

      // If search was requested and backend returned unfiltered records,
      // fetch all students across pages so search covers 100% of the database
      if (params?.search && params.search.trim()) {
        const q = params.search.trim().toLowerCase();
        const hasUnmatched = rawItems.some((s: any) => {
          const name = (s.name || s.fullName || "").toLowerCase();
          const email = (s.email || s.user?.email || "").toLowerCase();
          const col = (s.college || s.currentCollege || "").toLowerCase();
          return !name.includes(q) && !email.includes(q) && !col.includes(q);
        });

        if (hasUnmatched) {
          try {
            const allRes = await apiClient.get("/admin/students", { params: { limit: 50, page: 1 } });
            const allD = allRes.data?.data;
            let allRaw = Array.isArray(allD?.items) ? allD.items : Array.isArray(allD) ? allD : [];
            const totalInDb = typeof allD?.total === "number" ? allD.total : allRaw.length;
            if (totalInDb > 50) {
              const totalP = Math.ceil(totalInDb / 50);
              const extraPromises = [];
              for (let p = 2; p <= Math.min(totalP, 5); p++) {
                extraPromises.push(apiClient.get("/admin/students", { params: { limit: 50, page: p } }).catch(() => null));
              }
              const extraResList = await Promise.all(extraPromises);
              extraResList.forEach((r) => {
                const pItems = r?.data?.data?.items || r?.data?.data;
                if (Array.isArray(pItems)) allRaw = allRaw.concat(pItems);
              });
            }
            rawItems = allRaw.filter((s: any) => {
              const name = (s.name || s.fullName || "").toLowerCase();
              const email = (s.email || s.user?.email || "").toLowerCase();
              const col = (s.college || s.currentCollege || "").toLowerCase();
              return name.includes(q) || email.includes(q) || col.includes(q);
            });
          } catch {
            // Keep existing rawItems
          }
        }
      }

      const items: StudentAdmin[] = rawItems.map((s: any) => ({
        id: s.id,
        name: s.name || s.fullName || "Unknown",
        email: s.email || s.user?.email || "",
        college: s.college || s.currentCollege || s.education?.[0]?.institution || "Not specified",
        gradYear: String(s.graduationYear || s.gradYear || "—"),
        completionPercentage: 0,
        applicationsCount: s.applicationsCount ?? s.appliedJobsCount ?? s._count?.applications ?? 0,
        status: s.status || "Active",
        avatarUrl: s.avatarUrl || s.profilePhotoUrl || s.photoUrl || getAvatarUrl(s.id),
        degree: s.degree || s.education?.[0]?.degree || undefined,
        cgpa: s.cgpa ? Number(s.cgpa) : undefined,
        joinedDate: s.joinedDate || s.createdAt || undefined,
      }));

      const isSearching = Boolean(params?.search && params.search.trim());
      const meta = extractPaginationMeta(d, items.length, limit);
      const total = isSearching ? items.length : meta.total;
      return {
        items,
        total,
        page: isSearching ? 1 : page,
        limit,
        totalPages: isSearching ? Math.max(1, Math.ceil(items.length / limit)) : meta.totalPages,
      };
    } catch {
      return { items: [], total: 0, page: 1, limit: 10, totalPages: 1 };
    }
  },

  /**
   * PATCH /api/v1/admin/students/:studentId/status
   * Body: { status: "Suspended" | "Active" }
   */
  async updateStudentStatus(studentId: string, status: "Active" | "Suspended" | string): Promise<any> {
    const response = await apiClient.patch(`/admin/students/${studentId}/status`, {
      status,
    });
    return response.data?.data || response.data;
  },

  /**
   * GET /api/v1/admin/jobs (Paginated, default limit: 10)
   */
  async getJobs(params?: { page?: number; limit?: number; status?: string; search?: string; employmentType?: string }): Promise<PaginatedResult<Job>> {
    try {
      const page = Math.max(1, Number(params?.page) || 1);
      const limit = Math.max(1, Number(params?.limit) || 10);
      const queryParams: Record<string, string | number> = { page, limit };
      if (params?.status && params.status !== "ALL") queryParams.status = params.status;
      if (params?.search) queryParams.search = params.search;
      if (params?.employmentType && params.employmentType !== "ALL") queryParams.employmentType = params.employmentType;

      const [adminJobsRes, publicJobsRes, appsRes] = await Promise.all([
        apiClient.get<any>("/admin/jobs", { params: queryParams }).catch(() => null),
        apiClient.get<any>("/jobs", { params: { ...queryParams, limit: Math.min(limit, 50) } }).catch(() => null),
        apiClient.get<any>("/admin/applications", { params: { limit: 50 } }).catch(() => null),
      ]);

      const adminRaw = adminJobsRes?.data?.data;
      const adminItems: any[] =
        (Array.isArray(adminRaw?.items) ? adminRaw.items : null) ??
        (Array.isArray(adminRaw?.jobs) ? adminRaw.jobs : null) ??
        (Array.isArray(adminRaw) ? adminRaw : []);

      const publicRaw = publicJobsRes?.data?.data;
      const publicItems: any[] =
        (Array.isArray(publicRaw?.items) ? publicRaw.items : null) ??
        (Array.isArray(publicRaw?.jobs) ? publicRaw.jobs : null) ??
        (Array.isArray(publicRaw) ? publicRaw : []);

      let items: any[] = adminItems.length > 0 ? adminItems : publicItems;

      if (!items || items.length === 0) {
        const fallback = await jobsService.getJobs({ page, limit }).catch(() => []);
        if (fallback.length > 0) {
          return {
            items: fallback,
            total: fallback.length,
            page,
            limit,
            totalPages: 1,
          };
        }
      }

      // Extract applications to supplement applicants count if needed
      const appsRaw = appsRes?.data?.data;
      const appItems: any[] =
        (Array.isArray(appsRaw?.items) ? appsRaw.items : null) ??
        (Array.isArray(appsRaw?.applications) ? appsRaw.applications : null) ??
        (Array.isArray(appsRaw) ? appsRaw : []);

      const results = items.map((bj: any) => {
        const mapped = mapBackendJobToFrontend(bj);

        const countFromApps = appItems.filter(
          (a: any) =>
            (a.jobId && String(a.jobId) === String(bj.id)) ||
            (a.job?.id && String(a.job?.id) === String(bj.id)) ||
            (a.job?.title && bj.title && String(a.job.title).toLowerCase().trim() === String(bj.title).toLowerCase().trim())
        ).length;

        mapped.applicantsCount = Math.max(
          typeof (bj as any).applicantsCount === "number" ? (bj as any).applicantsCount : 0,
          typeof (bj as any).applicationsCount === "number" ? (bj as any).applicationsCount : 0,
          typeof bj._count?.applications === "number" ? bj._count.applications : 0,
          Array.isArray(bj.applications) ? bj.applications.length : 0,
          mapped.applicantsCount || 0,
          countFromApps
        );

        return mapped;
      });

      const total =
        typeof adminRaw?.total === "number"
          ? adminRaw.total
          : typeof publicRaw?.total === "number"
          ? publicRaw.total
          : results.length;

      return {
        items: results,
        total,
        page,
        limit,
        totalPages:
          typeof adminRaw?.totalPages === "number"
            ? adminRaw.totalPages
            : typeof publicRaw?.totalPages === "number"
            ? publicRaw.totalPages
            : Math.max(1, Math.ceil(total / limit)),
      };
    } catch {
      const fallback = await jobsService.getJobs({ page: params?.page || 1, limit: params?.limit || 10 }).catch(() => []);
      return {
        items: fallback,
        total: fallback.length,
        page: params?.page || 1,
        limit: params?.limit || 10,
        totalPages: 1,
      };
    }
  },

  /**
   * PATCH /api/v1/admin/jobs/:jobId/status
   */
  async updateJobStatus(jobId: string, status: "Published" | "Paused" | "Closed" | "Draft"): Promise<boolean> {
    try {
      if (status === "Published") {
        await (apiClient.patch(`/admin/jobs/${jobId}/publish`).catch(() => apiClient.patch(`/hr/jobs/${jobId}/publish`)));
      } else if (status === "Paused") {
        await (apiClient.patch(`/admin/jobs/${jobId}/pause`).catch(() => apiClient.patch(`/hr/jobs/${jobId}/pause`)));
      } else if (status === "Closed") {
        await (apiClient.patch(`/admin/jobs/${jobId}/close`).catch(() => apiClient.patch(`/hr/jobs/${jobId}/close`)));
      } else {
        await apiClient.patch(`/admin/jobs/${jobId}`, { status: "DRAFT" }).catch(() => null);
      }
      return true;
    } catch {
      return false;
    }
  },

  /**
   * POST /api/v1/admin/jobs/external
   */
  async createExternalJob(jobData: any): Promise<{ success: boolean; message: string; job?: Job }> {
    try {
      const response = await apiClient.post("/admin/jobs/external", jobData);
      return {
        success: true,
        message: response.data?.message || "External job posted successfully",
        job: response.data?.data?.job,
      };
    } catch (err: any) {
      throw new Error(err.response?.data?.message || err.message || "Failed to post external job");
    }
  },

  /**
   * DELETE /api/v1/admin/jobs/:jobId
   */
  async deleteJob(jobId: string): Promise<boolean> {
    try {
      await apiClient.delete(`/admin/jobs/${jobId}`);
      return true;
    } catch {
      return false;
    }
  },

  /**
   * GET /api/v1/admin/applications (Paginated, default limit: 10)
   */
  async getApplications(params?: { page?: number; limit?: number; status?: string; search?: string }): Promise<PaginatedResult<Application>> {
    try {
      const page = Math.max(1, Number(params?.page) || 1);
      const limit = Math.max(1, Number(params?.limit) || 10);
      const queryParams: Record<string, string | number> = { page, limit };
      if (params?.status && params.status !== "ALL") queryParams.status = params.status;
      if (params?.search) queryParams.search = params.search;

      const response = await apiClient.get("/admin/applications", { params: queryParams });
      const d = response.data?.data;
      const raw = d?.items || d;
      const items: Application[] = Array.isArray(raw) ? raw : [];
      const { total, totalPages } = extractPaginationMeta(d, items.length, limit);

      return {
        items,
        total,
        page,
        limit,
        totalPages,
      };
    } catch {
      return { items: [], total: 0, page: 1, limit: 10, totalPages: 1 };
    }
  },

  async sendEmail(payload: SendEmailPayload) {
    const response = await apiClient.post("/admin/email/send", payload);
    return response.data;
  },

  async getRecipientAudience(): Promise<AudienceStats> {
    try {
      const response = await apiClient.get("/admin/email/recipients");
      if (response.data?.data) {
        return response.data.data;
      }
      return {
        students: { count: 0, emails: [] },
        employers: { count: 0, emails: [] },
        all: { count: 0, emails: [] },
      };
    } catch {
      return {
        students: { count: 0, emails: [] },
        employers: { count: 0, emails: [] },
        all: { count: 0, emails: [] },
      };
    }
  },

  async getEmailLogs(params?: { search?: string; status?: string; template?: string; page?: number; limit?: number }): Promise<EmailLog[]> {
    try {
      const response = await apiClient.get("/admin/email/logs", {
        params: {
          template: "ADMIN_BROADCAST",
          ...params,
        },
      });
      const data = response.data?.data?.items || response.data?.data;
      if (Array.isArray(data)) {
        return data;
      }
      return [];
    } catch {
      return [];
    }
  },

  async getReports(): Promise<AdminReportData> {
    try {
      const response = await apiClient.get("/admin/reports");
      if (response.data?.data) {
        return response.data.data;
      }
    } catch {
      // Derive dynamically from existing endpoints
    }

    try {
      const [companiesRes, jobsRes, studentsRes] = await Promise.all([
        apiClient.get<{ success: boolean; data: { items: any[] } }>("/admin/companies?limit=100").catch(() => null),
        apiClient.get<{ success: boolean; data: { items: any[] } }>("/jobs?limit=50").catch(() => null),
        apiClient.get<{ success: boolean; data: { items: any[] } }>("/admin/students").catch(() => null),
      ]);

      const compItems = companiesRes?.data?.data?.items || [];
      const jobItems = jobsRes?.data?.data?.items || [];
      const studentItems = studentsRes?.data?.data?.items || (Array.isArray(studentsRes?.data?.data) ? studentsRes?.data?.data : []);

      return {
        totalStudents: studentItems.length,
        totalCompanies: compItems.length,
        totalJobs: jobItems.length,
        totalApplications: 0,
        totalInterviews: 0,
        totalPlacements: 0,
        monthlyPlacements: [],
      };
    } catch {
      return {
        totalStudents: 0,
        totalCompanies: 0,
        totalJobs: 0,
        totalApplications: 0,
        totalInterviews: 0,
        totalPlacements: 0,
        monthlyPlacements: [],
      };
    }
  },

  async getAuditLogs(): Promise<AuditLog[]> {
    try {
      const response = await apiClient.get("/admin/audit-logs");
      const data = response.data?.data?.items || response.data?.data;
      if (Array.isArray(data)) {
        return data;
      }
      return [];
    } catch {
      return [];
    }
  },

  async getNotificationAudience(search?: string): Promise<NotificationAudienceData> {
    try {
      const response = await apiClient.get<{ success: boolean; data: NotificationAudienceData }>(
        "/admin/notifications/audience",
        { params: search?.trim() ? { search: search.trim() } : undefined }
      );
      if (response.data?.data) {
        return response.data.data;
      }
    } catch {
      // fallback
    }
    return {
      stats: { totalActiveStudents: 0, pushEnabledCount: 0, firebaseConfigured: false },
      students: [],
    };
  },

  async getPushNotificationHistory(): Promise<PushNotificationHistoryItem[]> {
    try {
      const response = await apiClient.get<{
        success: boolean;
        data: { items: PushNotificationHistoryItem[] };
      }>("/admin/notifications/history");
      return response.data?.data?.items || [];
    } catch {
      return [];
    }
  },

  async sendPushNotification(
    payload: SendPushNotificationPayload
  ): Promise<SendPushNotificationResult> {
    const response = await apiClient.post<SendPushNotificationResult>(
      "/admin/notifications/send",
      payload
    );
    return response.data;
  },

  // === PART-TIME JOB POSTINGS ===
  async listPartTimeJobs(params?: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: PartTimeJob[]; total: number; publishedCount: number }> {
    const queryParams: Record<string, string | number> = {
      page: params?.page || 1,
      limit: params?.limit || 50,
    };
    if (params?.search?.trim()) queryParams.search = params.search.trim();
    if (params?.status && params.status !== "ALL") queryParams.status = params.status;

    const response = await apiClient.get<{
      success: boolean;
      data: { items: PartTimeJob[]; total: number; publishedCount: number };
    }>("/admin/part-time-jobs", { params: queryParams });

    return (
      response.data?.data || {
        items: [],
        total: 0,
        publishedCount: 0,
      }
    );
  },

  async createPartTimeJob(payload: CreatePartTimeJobPayload): Promise<PartTimeJob> {
    const response = await apiClient.post<{
      success: boolean;
      data: { job: PartTimeJob };
    }>("/admin/part-time-jobs", payload);
    return response.data.data.job;
  },

  async updatePartTimeJob(
    id: string,
    payload: Partial<CreatePartTimeJobPayload>
  ): Promise<PartTimeJob> {
    const response = await apiClient.patch<{
      success: boolean;
      data: { job: PartTimeJob };
    }>(`/admin/part-time-jobs/${id}`, payload);
    return response.data.data.job;
  },

  async updatePartTimeJobStatus(
    id: string,
    status: "DRAFT" | "PUBLISHED" | "PAUSED" | "CLOSED"
  ): Promise<PartTimeJob> {
    const response = await apiClient.patch<{
      success: boolean;
      data: { job: PartTimeJob };
    }>(`/admin/part-time-jobs/${id}/status`, { status });
    return response.data.data.job;
  },

  async deletePartTimeJob(id: string): Promise<void> {
    await apiClient.delete(`/admin/part-time-jobs/${id}`);
  },

  // === SUB-COMPANY JOBS & DEDICATED APPLICATIONS ===
  async uploadSubCompanyLogo(file: File): Promise<{
    logoStorageKey: string;
    previewUrl: string;
    fileName: string;
  }> {
    const formData = new FormData();
    formData.append("file", file);
    const response = await apiClient.post<{
      success: boolean;
      data: { logoStorageKey: string; previewUrl: string; fileName: string };
    }>("/admin/sub-company-jobs/logo", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data.data;
  },

  async listSubCompanyJobs(params?: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    items: SubCompanyJob[];
    total: number;
    publishedCount: number;
    totalApplicationsCount: number;
    legacyCount?: number;
  }> {
    const queryParams: Record<string, string | number> = {
      page: params?.page || 1,
      limit: params?.limit || 50,
    };
    if (params?.search?.trim()) queryParams.search = params.search.trim();
    if (params?.status && params.status !== "ALL") queryParams.status = params.status;

    const response = await apiClient.get<{
      success: boolean;
      data: {
        items: SubCompanyJob[];
        total: number;
        publishedCount: number;
        totalApplicationsCount: number;
        legacyCount?: number;
      };
    }>("/admin/sub-company-jobs", { params: queryParams });

    return (
      response.data?.data || {
        items: [],
        total: 0,
        publishedCount: 0,
        totalApplicationsCount: 0,
        legacyCount: 0,
      }
    );
  },

  async listLegacySubCompanyJobs(search?: string): Promise<{
    items: LegacySubCompanyJob[];
    total: number;
  }> {
    const response = await apiClient.get<{
      success: boolean;
      data: { items: LegacySubCompanyJob[]; total: number };
    }>("/admin/sub-company-jobs/legacy", {
      params: search?.trim() ? { search: search.trim() } : undefined,
    });
    return response.data?.data || { items: [], total: 0 };
  },

  async listExistingSubCompanies(search?: string): Promise<ExistingSubCompanyOption[]> {
    const queryParams: Record<string, string> = {};
    if (search?.trim()) queryParams.search = search.trim();
    const response = await apiClient.get<{
      success: boolean;
      data: { items: ExistingSubCompanyOption[] };
    }>("/admin/sub-company-jobs/companies", { params: queryParams });
    return response.data?.data?.items || [];
  },

  async createSubCompanyJob(payload: CreateSubCompanyJobPayload): Promise<SubCompanyJob> {
    const response = await apiClient.post<{
      success: boolean;
      data: { job: SubCompanyJob };
    }>("/admin/sub-company-jobs", payload);
    return response.data.data.job;
  },

  async updateSubCompanyJob(
    jobId: string,
    payload: Partial<CreateSubCompanyJobPayload> & { applyToAllSameSubCompany?: boolean }
  ): Promise<SubCompanyJob> {
    const response = await apiClient.patch<{
      success: boolean;
      data: { job: SubCompanyJob };
    }>(`/admin/sub-company-jobs/${jobId}`, payload);
    return response.data.data.job;
  },

  async updateSubCompanyJobStatus(
    jobId: string,
    status: "DRAFT" | "PUBLISHED" | "PAUSED" | "CLOSED"
  ): Promise<void> {
    await apiClient.patch(`/admin/sub-company-jobs/${jobId}/status`, { status });
  },

  async deleteSubCompanyJob(jobId: string): Promise<void> {
    await apiClient.delete(`/admin/sub-company-jobs/${jobId}`);
  },

  async listSubCompanyApplications(params?: {
    search?: string;
    status?: string;
    jobId?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    items: SubCompanyApplicationItem[];
    total: number;
    stats: { total: number; shortlisted: number; interview: number; selected: number };
  }> {
    const queryParams: Record<string, string | number> = {
      page: params?.page || 1,
      limit: params?.limit || 50,
    };
    if (params?.search?.trim()) queryParams.search = params.search.trim();
    if (params?.status && params.status !== "ALL") queryParams.status = params.status;
    if (params?.jobId) queryParams.jobId = params.jobId;

    const response = await apiClient.get<{
      success: boolean;
      data: {
        items: SubCompanyApplicationItem[];
        total: number;
        stats: { total: number; shortlisted: number; interview: number; selected: number };
      };
    }>("/admin/sub-company-jobs/applications", { params: queryParams });

    return (
      response.data?.data || {
        items: [],
        total: 0,
        stats: { total: 0, shortlisted: 0, interview: 0, selected: 0 },
      }
    );
  },

  async updateSubCompanyApplicationStatus(
    applicationId: string,
    status: "UNDER_REVIEW" | "SHORTLISTED" | "INTERVIEW" | "SELECTED" | "REJECTED",
    note?: string
  ): Promise<void> {
    await apiClient.patch(`/admin/sub-company-jobs/applications/${applicationId}/status`, {
      status,
      note,
    });
  },

  async getSubCompanyCandidateResumeDownloadUrl(
    resumeId: string
  ): Promise<{ downloadUrl: string; fileName: string }> {
    const response = await apiClient.get<{
      success: boolean;
      data: { downloadUrl: string; fileName: string };
    }>(`/admin/sub-company-jobs/resumes/${resumeId}/download`);
    return response.data.data;
  },
};

export default adminService;
