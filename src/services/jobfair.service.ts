import apiClient from "./api";

export interface EducationEntry {
  level: string; // "PG" | "UG" | "12th" | "10th"
  course: string;
  institution: string;
  yearOfPassing: string;
  percentage: string;
}

export interface JobFairRegistrationInput {
  fullName: string;
  phone: string;
  altPhone?: string;
  email: string;
  whatsapp: string;
  address: string;
  education: EducationEntry[];
  isWorking: boolean;
  currentCompany?: string;
  currentDesignation?: string;
  totalExperience?: string;
  currentSalary?: string;
  notWorkingReason?: string;
  interestedRoles: string[];
}

export interface JobFairRegistration extends JobFairRegistrationInput {
  id: string;
  registrationNo: string;
  status: "REGISTERED" | "SHORTLISTED" | "INTERVIEWED" | "SELECTED" | "REJECTED";
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface JobFairListResponse {
  items: JobFairRegistration[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: {
    totalRegistered: number;
    working: number;
    freshers: number;
    shortlisted: number;
  };
}

export const jobFairService = {
  // Public candidate registration
  async register(
    data: JobFairRegistrationInput
  ): Promise<{ success: boolean; message: string; data: JobFairRegistration }> {
    const response = await apiClient.post("/jobfair/register", data);
    return response.data;
  },

  // Admin: list registrations
  async getRegistrations(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    role?: string;
    isWorking?: boolean;
  }): Promise<JobFairListResponse> {
    const response = await apiClient.get("/admin/jobfair", { params });
    return response.data.data;
  },

  // Admin: get single
  async getRegistrationById(id: string): Promise<JobFairRegistration> {
    const response = await apiClient.get(`/admin/jobfair/${id}`);
    return response.data.data;
  },

  // Admin: update status / notes
  async updateRegistration(
    id: string,
    data: { status?: string; notes?: string }
  ): Promise<JobFairRegistration> {
    const response = await apiClient.patch(`/admin/jobfair/${id}`, data);
    return response.data.data;
  },

  // Admin: delete
  async deleteRegistration(id: string): Promise<void> {
    await apiClient.delete(`/admin/jobfair/${id}`);
  },

  // Admin: export all
  async exportRegistrations(): Promise<JobFairRegistration[]> {
    const response = await apiClient.get("/admin/jobfair/export");
    return response.data.data;
  },
};

