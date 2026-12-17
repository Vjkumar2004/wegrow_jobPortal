"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { AiAutofillAppOnlyTrigger } from "@/components/student/AiAutofillAppOnlyTrigger";
import {
  LayoutDashboard,
  Briefcase,
  FileCheck,
  Calendar,
  Bookmark,
  User,
  FileText,
  BarChart3,
  Bell,
  Settings,
  LogOut,
  Search,
  Headphones,
  ChevronDown,
  Menu,
  X,
  Sparkles,
  ArrowRight,
  TrendingUp,
  MapPin,
  Clock,
  IndianRupee,
  MoreVertical,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Building2,
  Share2,
  Eye,
} from "lucide-react";
import { ShareJobModal } from "@/components/common/ShareJobModal";
import { DailyJobDiscoveryModal } from "@/components/student/DailyJobDiscoveryModal";
import { useLanguage } from "@/context/LanguageContext";
import { formatApplyByDeadline } from "@/lib/i18n";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { authService } from "@/services/auth.service";
import { getCompanyLogoUrl, getCompanyLogoProxyUrl, getNameInitials, getAvatarUrl, formatSalary } from "@/lib/utils";

// Application status data for Donut Chart
const DONUT_DATA = [
  { name: "Under Review", value: 10, color: "#1E5BE0" },
  { name: "Shortlisted", value: 5, color: "#FF6B00" },
  { name: "Interview", value: 8, color: "#22B573" },
  { name: "Rejected", value: 1, color: "#8B5CF6" },
];

// Monthly trend data for Bar Chart
const TREND_DATA = [
  { month: "Apr", applications: 4 },
  { month: "May", applications: 8 },
  { month: "Jun", applications: 7 },
  { month: "Jul", applications: 10 },
  { month: "Aug", applications: 15 },
  { month: "Sep", applications: 19 },
];

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { StudentDashboardData, StudentProfile } from "@/types";
import { studentService } from "@/services/student.service";
import { jobsService } from "@/services/jobs.service";

interface StudentDashboardClientProps {
  initialData?: StudentDashboardData;
}

export default function StudentDashboardClient({ initialData }: StudentDashboardClientProps) {
  const queryClient = useQueryClient();
  const pathname = usePathname();
  const router = useRouter();
  const { t, language } = useLanguage();

  const { data: dashboardData, isLoading: isLoadingData } = useQuery({
    queryKey: ["student-dashboard"],
    queryFn: () => {
      const cachedProfile = queryClient.getQueryData<StudentProfile>(["student-profile"]);
      return studentService.getDashboardData(cachedProfile ?? undefined);
    },
    initialData,
    staleTime: 0,
    refetchOnMount: "always",
    refetchInterval: 4000,
    refetchOnWindowFocus: true,
  });

  const { data: browseJobsData } = useQuery({
    queryKey: ["browse-jobs-top-companies"],
    queryFn: () => jobsService.getBrowseJobsPageData({ limit: 20 }),
    staleTime: 60_000,
  });
  const topRecruiters = browseJobsData?.topCompanies ?? [];

  // Dynamic state populated from dashboardData
  const student = dashboardData?.student || {
    id: "",
    name: "Student",
    email: "",
    course: "Candidate",
    college: "WeGrow Skill Campus",
  };

  const stats = dashboardData?.stats || {
    jobsApplied: 0,
    jobsAppliedTrend: "0 applied",
    interviews: 0,
    interviewsTrend: "0 rounds",
    shortlisted: 0,
    shortlistedTrend: "0 shortlisted",
    offers: 0,
    offersTrend: "0 offers",
    profileViews: 0,
    profileViewsTrend: "0 views",
  };

  const donutData = dashboardData?.applicationStatus || [];
  const trendData = dashboardData?.applicationTrends || [];
  const recommendedJobsList = React.useMemo(
    () => dashboardData?.recommendedJobs || [],
    [dashboardData?.recommendedJobs]
  );
  const recentApplicationsList = dashboardData?.recentApplications || [];
  const upcomingInterviewsList = dashboardData?.upcomingInterviews || [];
  const notificationsList = (dashboardData?.notifications || []).slice(0, 5);
  const profileCompletion = dashboardData?.profileCompletion || {
    percentage: 0,
    checklist: [],
  };

  // State for interactive elements
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [trendRange, setTrendRange] = useState("Last 6 Months");
  const [savedJobs, setSavedJobs] = useState<{ [id: string]: boolean }>({});
  const [isDailyDiscoveryVisible, setIsDailyDiscoveryVisible] = useState(false);
  const [dailyDiscoveryChecked, setDailyDiscoveryChecked] = useState(false);
  const [recSlideIndex, setRecSlideIndex] = useState(0);
  const recScrollRef = React.useRef<HTMLDivElement | null>(null);

  // Top 5 daily recommended jobs (personalized ranking, excluding already applied)
  const dailyTopJobs = React.useMemo(() => {
    const unapplied = recommendedJobsList.filter((j) => !j.hasApplied);
    return (unapplied.length > 0 ? unapplied : recommendedJobsList).slice(0, 5);
  }, [recommendedJobsList]);

  const scrollToRecSlide = (targetIdx: number) => {
    const clamped = Math.max(0, Math.min(Math.max(0, dailyTopJobs.length - 1), targetIdx));
    setRecSlideIndex(clamped);
    const container = recScrollRef.current;
    if (!container) return;
    const targetCard = container.children[clamped] as HTMLElement | undefined;
    if (targetCard) {
      container.scrollTo({ left: targetCard.offsetLeft, behavior: "smooth" });
    }
  };

  // Daily 1-time popup check: mirrors mobile app DailyJobDiscoveryModal behavior
  useEffect(() => {
    if (dailyDiscoveryChecked || isLoadingData || !dashboardData || dailyTopJobs.length === 0) {
      return;
    }
    if (!student.id || student.id === "stu-1") {
      return;
    }
    try {
      const todayStr = new Date().toISOString().split("T")[0];
      const storageKey = `DAILY_JOB_DISCOVERY_SHOWN_${student.id}`;
      const lastShown = typeof window !== "undefined" ? localStorage.getItem(storageKey) : null;
      setDailyDiscoveryChecked(true);
      if (lastShown !== todayStr) {
        const timer = setTimeout(() => {
          setIsDailyDiscoveryVisible(true);
          try {
            localStorage.setItem(storageKey, todayStr);
          } catch {}
        }, 800);
        return () => clearTimeout(timer);
      }
    } catch {
      setDailyDiscoveryChecked(true);
    }
  }, [dailyDiscoveryChecked, isLoadingData, dashboardData, dailyTopJobs.length, student.id]);

  useEffect(() => {
    const handleAvatarUpdate = (e: Event) => {
      const detail = (e as CustomEvent<{ avatarUrl?: string; avatar?: string; photoUrl?: string }>).detail;
      const newUrl = detail?.avatarUrl || detail?.avatar || detail?.photoUrl;
      if (newUrl) {
        setAvatarError(false);
        queryClient.setQueryData<StudentDashboardData>(["student-dashboard"], (prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            student: {
              ...prev.student,
              avatarUrl: newUrl,
            },
          };
        });
        queryClient.invalidateQueries({ queryKey: ["student-profile"] });
      }
    };
    window.addEventListener("avatarUpdated", handleAvatarUpdate);
    return () => window.removeEventListener("avatarUpdated", handleAvatarUpdate);
  }, [queryClient]);

  // Listen for instant real-time recruiter profile view events across tabs
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === "wegrow_profile_view_updated") {
        queryClient.invalidateQueries({ queryKey: ["student-dashboard"] });
        queryClient.invalidateQueries({ queryKey: ["student-reports"] });
      }
    };
    const handleCustomViewEvent = () => {
      queryClient.invalidateQueries({ queryKey: ["student-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["student-reports"] });
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener("profileViewRecorded", handleCustomViewEvent);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("profileViewRecorded", handleCustomViewEvent);
    };
  }, [queryClient]);

  // Hydrate saved jobs from backend on mount
  useEffect(() => {
    studentService.getSavedJobs().then((savedList) => {
      if (Array.isArray(savedList)) {
        const map: { [id: string]: boolean } = {};
        savedList.forEach((j) => { map[j.id] = true; });
        setSavedJobs(map);
      }
    }).catch(() => {});
  }, []);

  const [shareJobTarget, setShareJobTarget] = useState<any | null>(null);
  const savedJobIdsSet = React.useMemo(
    () => new Set(Object.keys(savedJobs).filter((id) => savedJobs[id])),
    [savedJobs]
  );

  const toggleSave = async (id: string) => {
    const isCurrentlySaved = !!savedJobs[id];
    setSavedJobs((prev) => ({ ...prev, [id]: !isCurrentlySaved }));
    try {
      if (isCurrentlySaved) {
        await studentService.removeSavedJob(id);
      } else {
        await studentService.saveJob(id);
      }
      queryClient.invalidateQueries({ queryKey: ["student-saved-jobs"] });
    } catch {
      setSavedJobs((prev) => ({ ...prev, [id]: isCurrentlySaved }));
    }
  };

  const handleLogout = async () => {
    await authService.logout();
    router.replace("/student/login");
  };

  const sidebarLinks = [
    { label: "Dashboard", href: "/student/dashboard", icon: LayoutDashboard },
    { label: "Browse Jobs", href: "/student/jobs", icon: Briefcase },
    { label: "My Applications", href: "/student/applications", icon: FileCheck },
    { label: "Interviews", href: "/student/interviews", icon: Calendar },
    { label: "Saved Jobs", href: "/student/saved-jobs", icon: Bookmark },
    { label: "Profile", href: "/student/profile", icon: User },
    { label: "Resume", href: "/student/resume", icon: FileText },
    { label: "Reports", href: "/student/reports", icon: BarChart3 },
    { label: "Notifications", href: "/student/notifications", icon: Bell },
    { label: "Settings", href: "/student/settings", icon: Settings },
  ];

  return (
    <>
      <div className="flex-1 flex flex-col xl:flex-row min-w-0 p-3 sm:p-5 lg:p-7 gap-3.5 sm:gap-5 overflow-hidden">
      {/* ================= ZONE 2: CENTER CONTENT (flexible, gap 14px-20px) ================= */}
          <main className="flex-1 min-w-0 space-y-4 sm:space-y-5">
            {/* 1. Welcome Banner: Soft peach-to-blue gradient card */}
            <div className="relative overflow-hidden rounded-2xl p-3 sm:p-5 lg:p-6 border border-[#EEF1F7] shadow-[0_4px_14px_rgba(11,31,75,0.05)] bg-gradient-to-r from-[#FFF5EE] via-[#F4F8FF] to-[#E9F2FF] flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                <Link href="/student/profile" className="relative group shrink-0" title="View profile">
                  <div className="w-11 h-11 sm:w-16 sm:h-16 rounded-full border-2 border-white shadow-md overflow-hidden bg-gradient-to-tr from-[#1E5BE0] to-[#3B82F6] flex items-center justify-center">
                    {student.avatarUrl && !avatarError ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={student.avatarUrl}
                        alt={student.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        onError={(e) => {
                          const fallbackUrl = student.id
                            ? getAvatarUrl(student.id)
                            : "";
                          if (fallbackUrl && e.currentTarget.src !== fallbackUrl) {
                            e.currentTarget.src = fallbackUrl;
                            return;
                          }
                          setAvatarError(true);
                        }}
                      />
                    ) : (
                      <span className="text-white font-extrabold text-sm sm:text-xl tracking-wider select-none">
                        {getNameInitials(student.name)}
                      </span>
                    )}
                  </div>
                </Link>
                <div className="min-w-0 flex-1">
                  <h1 className="text-[17px] sm:text-[22px] lg:text-[26px] font-bold text-[#0B1F4B] tracking-tight flex items-center gap-1.5 flex-wrap leading-snug">
                    {(() => { const h = new Date().getHours(); return h < 12 ? t("dashboard.goodMorning") : h < 17 ? t("dashboard.goodAfternoon") : t("dashboard.goodEvening"); })()}, {student.name.split(" ")[0]}! 👋
                  </h1>
                  <p className="text-[11px] sm:text-[14px] text-[#6B7694] mt-0.5 line-clamp-1">
                    {student.course} • {student.college}
                  </p>
                </div>
              </div>

              {/* White quote card with orange quote mark */}
              <div className="hidden lg:flex bg-white/90 backdrop-blur-xs rounded-xl p-2.5 sm:p-4 border border-[#EEF1F7] shadow-xs max-w-[280px] xl:max-w-sm items-start gap-2.5 shrink">
                <span className="text-[#FF6B00] text-2xl sm:text-3xl font-serif font-black leading-none shrink-0">
                  “
                </span>
                <p className="text-[11px] sm:text-[13px] text-[#0B1F4B] font-medium leading-snug italic">
                  Small steps everyday lead to big opportunities.
                </p>
              </div>
            </div>

            {/* 1.5. NATIVE APK QUICK ACTION HUB (4 Fast Touch Action Tiles) */}
            <div className="grid grid-cols-4 gap-2 sm:gap-3">
              <Link
                href="/student/jobs"
                className="flex flex-col items-center justify-center p-2 sm:p-3.5 rounded-2xl bg-white border border-[#EEF1F7] shadow-2xs hover:border-[#1E5BE0]/40 hover:shadow-xs active:scale-95 transition-all text-center group"
              >
                <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#E8F0FF] text-[#1E5BE0] flex items-center justify-center mb-1 sm:mb-1.5 group-hover:scale-105 transition-transform shadow-2xs">
                  <Briefcase className="w-4.5 h-4.5 sm:w-5 sm:h-5" strokeWidth={2} />
                </div>
                <span className="text-[10px] sm:text-[12px] font-bold text-[#0B1F4B] leading-tight">
                  {t("dashboard.browseJobs")}
                </span>
              </Link>
              <Link
                href="/student/applications"
                className="flex flex-col items-center justify-center p-2 sm:p-3.5 rounded-2xl bg-white border border-[#EEF1F7] shadow-2xs hover:border-[#22B573]/40 hover:shadow-xs active:scale-95 transition-all text-center group"
              >
                <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#E8F8F1] text-[#22B573] flex items-center justify-center mb-1 sm:mb-1.5 group-hover:scale-105 transition-transform shadow-2xs">
                  <FileCheck className="w-4.5 h-4.5 sm:w-5 sm:h-5" strokeWidth={2} />
                </div>
                <span className="text-[10px] sm:text-[12px] font-bold text-[#0B1F4B] leading-tight">
                  {t("tabs.applications")}
                </span>
              </Link>
              <Link
                href="/student/interviews"
                className="flex flex-col items-center justify-center p-2 sm:p-3.5 rounded-2xl bg-white border border-[#EEF1F7] shadow-2xs hover:border-[#FF6B00]/40 hover:shadow-xs active:scale-95 transition-all text-center group"
              >
                <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#FFF0E6] text-[#FF6B00] flex items-center justify-center mb-1 sm:mb-1.5 group-hover:scale-105 transition-transform shadow-2xs">
                  <Calendar className="w-4.5 h-4.5 sm:w-5 sm:h-5" strokeWidth={2} />
                </div>
                <span className="text-[10px] sm:text-[12px] font-bold text-[#0B1F4B] leading-tight">
                  {t("tabs.interviews")}
                </span>
              </Link>
              <Link
                href="/student/resume"
                className="flex flex-col items-center justify-center p-2 sm:p-3.5 rounded-2xl bg-white border border-[#EEF1F7] shadow-2xs hover:border-[#8B5CF6]/40 hover:shadow-xs active:scale-95 transition-all text-center group"
              >
                <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#F3EEFF] text-[#8B5CF6] flex items-center justify-center mb-1 sm:mb-1.5 group-hover:scale-105 transition-transform shadow-2xs">
                  <FileText className="w-4.5 h-4.5 sm:w-5 sm:h-5" strokeWidth={2} />
                </div>
                <span className="text-[10px] sm:text-[12px] font-bold text-[#0B1F4B] leading-tight">
                  ATS Resume
                </span>
              </Link>
            </div>

            {/* 1.75 DAILY TOP 5 JOB PICKS BANNER (Matches Mobile App) */}
            {dailyTopJobs.length > 0 && (
              <button
                type="button"
                onClick={() => setIsDailyDiscoveryVisible(true)}
                className="w-full rounded-2xl p-3.5 sm:p-4 bg-[#FFFBEB] hover:bg-[#FEF3C7]/70 border border-amber-200 shadow-2xs transition-all flex items-center justify-between gap-3 text-left group cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-amber-100 border border-amber-200 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5 text-amber-600" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm sm:text-[15px] font-extrabold text-amber-900">
                        {t("dashboard.dailyTopTitle")}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-amber-500 text-white text-[11px] font-extrabold">
                        {t("web.dailySlidesBadge", { count: dailyTopJobs.length })}
                      </span>
                    </div>
                    <p className="text-xs text-amber-700 font-medium mt-0.5 truncate">
                      {t("web.dailySlidesSwipeSub")}
                    </p>
                  </div>
                </div>
                <div className="w-8 h-8 rounded-full bg-amber-100 group-hover:bg-amber-200 flex items-center justify-center shrink-0 transition-colors">
                  <ChevronRight className="w-4.5 h-4.5 text-amber-700 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            )}

            {/* 2. Five Stat Cards in a row (Mobile optimized grid with Recruiter Views) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3.5">
              {/* Blue tint: Jobs Applied */}
              <div className="bg-white rounded-2xl p-2.5 sm:p-4 border border-[#EEF1F7] shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs flex items-center gap-2.5 sm:gap-3.5 bg-gradient-to-br from-blue-50/40 to-white">
                <div className="w-9 h-9 sm:w-[46px] sm:h-[46px] rounded-xl sm:rounded-2xl bg-[#E8F0FF] text-[#1E5BE0] flex items-center justify-center shrink-0">
                  <FileText className="w-4.5 h-4.5 sm:w-5 sm:h-5" strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <div className="text-[18px] sm:text-[22px] lg:text-[24px] font-bold text-[#0B1F4B] leading-none">{stats.jobsApplied}</div>
                  <div className="text-[10px] sm:text-[12px] text-[#6B7694] mt-0.5 sm:mt-1 font-medium truncate">Jobs Applied</div>
                  <div className="text-[9px] sm:text-[11px] font-semibold text-[#22B573] flex items-center gap-1 mt-0.5 truncate">
                    <TrendingUp className="w-2.5 h-2.5 sm:w-3 sm:h-3" /> {stats.jobsAppliedTrend}
                  </div>
                </div>
              </div>

              {/* Orange tint: Interviews */}
              <div className="bg-white rounded-2xl p-2.5 sm:p-4 border border-[#EEF1F7] shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs flex items-center gap-2.5 sm:gap-3.5 bg-gradient-to-br from-orange-50/40 to-white">
                <div className="w-9 h-9 sm:w-[46px] sm:h-[46px] rounded-xl sm:rounded-2xl bg-[#FFF0E6] text-[#FF6B00] flex items-center justify-center shrink-0">
                  <Calendar className="w-4.5 h-4.5 sm:w-5 sm:h-5" strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <div className="text-[18px] sm:text-[22px] lg:text-[24px] font-bold text-[#0B1F4B] leading-none">{stats.interviews}</div>
                  <div className="text-[10px] sm:text-[12px] text-[#6B7694] mt-0.5 sm:mt-1 font-medium truncate">Interviews</div>
                  <div className="text-[9px] sm:text-[11px] font-semibold text-[#22B573] flex items-center gap-1 mt-0.5 truncate">
                    <TrendingUp className="w-2.5 h-2.5 sm:w-3 sm:h-3" /> {stats.interviewsTrend}
                  </div>
                </div>
              </div>

              {/* Green tint: Shortlisted */}
              <div className="bg-white rounded-2xl p-2.5 sm:p-4 border border-[#EEF1F7] shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs flex items-center gap-2.5 sm:gap-3.5 bg-gradient-to-br from-emerald-50/40 to-white">
                <div className="w-9 h-9 sm:w-[46px] sm:h-[46px] rounded-xl sm:rounded-2xl bg-[#E8F8F1] text-[#22B573] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4.5 h-4.5 sm:w-5 sm:h-5" strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <div className="text-[18px] sm:text-[22px] lg:text-[24px] font-bold text-[#0B1F4B] leading-none">{stats.shortlisted}</div>
                  <div className="text-[10px] sm:text-[12px] text-[#6B7694] mt-0.5 sm:mt-1 font-medium truncate">Shortlisted</div>
                  <div className="text-[9px] sm:text-[11px] font-semibold text-[#22B573] flex items-center gap-1 mt-0.5 truncate">
                    <TrendingUp className="w-2.5 h-2.5 sm:w-3 sm:h-3" /> {stats.shortlistedTrend}
                  </div>
                </div>
              </div>

              {/* Purple tint: Offers */}
              <div className="bg-white rounded-2xl p-2.5 sm:p-4 border border-[#EEF1F7] shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs flex items-center gap-2.5 sm:gap-3.5 bg-gradient-to-br from-purple-50/40 to-white">
                <div className="w-9 h-9 sm:w-[46px] sm:h-[46px] rounded-xl sm:rounded-2xl bg-[#F3EEFF] text-[#8B5CF6] flex items-center justify-center shrink-0">
                  <Briefcase className="w-4.5 h-4.5 sm:w-5 sm:h-5" strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <div className="text-[18px] sm:text-[22px] lg:text-[24px] font-bold text-[#0B1F4B] leading-none">{stats.offers}</div>
                  <div className="text-[10px] sm:text-[12px] text-[#6B7694] mt-0.5 sm:mt-1 font-medium truncate">Offers</div>
                  <div className="text-[9px] sm:text-[11px] font-semibold text-[#22B573] flex items-center gap-1 mt-0.5 truncate">
                    <TrendingUp className="w-2.5 h-2.5 sm:w-3 sm:h-3" /> {stats.offersTrend}
                  </div>
                </div>
              </div>

              {/* Purple/Indigo Tint: Recruiter Profile Views (Directly in main row) */}
              <div className="col-span-2 sm:col-span-1 bg-white rounded-2xl p-2.5 sm:p-4 border border-purple-200/80 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs flex items-center gap-2.5 sm:gap-3.5 bg-gradient-to-br from-indigo-50/50 via-purple-50/30 to-white">
                <div className="w-9 h-9 sm:w-[46px] sm:h-[46px] rounded-xl sm:rounded-2xl bg-[#F3EEFF] text-[#8B5CF6] flex items-center justify-center shrink-0 shadow-2xs font-bold">
                  <Eye className="w-4.5 h-4.5 sm:w-5 sm:h-5" strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <div className="text-[18px] sm:text-[22px] lg:text-[24px] font-bold text-[#0B1F4B] leading-none">
                    {stats.profileViews ?? 0}
                  </div>
                  <div className="text-[10px] sm:text-[12px] text-[#6B7694] mt-0.5 sm:mt-1 font-medium truncate">
                    Profile Views
                  </div>
                  <div className="text-[9px] sm:text-[11px] font-semibold text-[#8B5CF6] flex items-center gap-1 mt-0.5 truncate">
                    <TrendingUp className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                    {stats.profileViews && stats.profileViews > 0
                      ? `${stats.profileViews} visit${stats.profileViews > 1 ? "s" : ""}`
                      : "0 visits"}
                  </div>
                </div>
              </div>
            </div>


            {/* 3. Two Cards Side by Side (Application Status Donut + Application Trend Bar Chart) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-5">
              {/* Card 1: Application Status (Donut Chart) */}
              <div className="bg-white rounded-[14px] p-3.5 sm:p-5 lg:p-6 border border-[#EEF1F7] shadow-[0_4px_14px_rgba(11,31,75,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between">
                <div>
                  <h3 className="text-[16px] font-bold text-[#0B1F4B]">Application Status</h3>
                  <p className="text-[12px] text-[#6B7694] mt-0.5">Track your journey so far</p>
                </div>

                <div className="my-4 flex flex-col sm:flex-row items-center justify-center gap-6">
                  {/* Donut Chart Container */}
                  <div className="relative w-[170px] h-[170px] shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats.jobsApplied === 0 ? [{ name: "No applications", value: 1, color: "#E2E8F0" }] : donutData}
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={75}
                          paddingAngle={stats.jobsApplied === 0 ? 0 : 3}
                          dataKey="value"
                        >
                          {(stats.jobsApplied === 0 ? [{ name: "No applications", value: 1, color: "#E2E8F0" }] : donutData).map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    {/* Donut Center Text */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                      <span className="text-[24px] font-bold text-[#0B1F4B] leading-none">
                        {stats.jobsApplied}
                      </span>
                      <span className="text-[10px] text-[#6B7694] font-medium leading-tight mt-1 max-w-[70px]">
                        {stats.jobsApplied === 0 ? "No Submissions" : "Total Applications"}
                      </span>
                    </div>
                  </div>

                  {/* Legend on the right */}
                  <div className="space-y-3 w-full sm:w-auto">
                    {donutData.map((item) => (
                      <div key={item.name} className="flex items-center justify-between sm:justify-start gap-4 text-[13px]">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: stats.jobsApplied === 0 ? "#CBD5E1" : item.color }}
                          />
                          <span className="text-[#6B7694]">{item.name}</span>
                        </div>
                        <span className="font-bold text-[#0B1F4B] ml-auto">{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EEF1F7] text-center text-[12px] text-[#6B7694]">
                  {stats.interviews > 0
                    ? `Activity: ${stats.interviews} interview rounds underway`
                    : "No active application reviews yet"}
                </div>
              </div>

              {/* Card 2: Application Trend (Vertical Bar Chart) */}
              <div className="bg-white rounded-[14px] p-3.5 sm:p-5 lg:p-6 border border-[#EEF1F7] shadow-[0_4px_14px_rgba(11,31,75,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-[16px] font-bold text-[#0B1F4B]">Application Trend</h3>
                    <p className="text-[12px] text-[#6B7694] mt-0.5">Monthly submission growth</p>
                  </div>
                  {/* Dropdown: Last 6 Months */}
                  <select
                    value={trendRange}
                    onChange={(e) => setTrendRange(e.target.value)}
                    className="text-[12px] font-medium text-[#0B1F4B] bg-[#F1F4F9] border-none rounded-lg px-2.5 py-1.5 focus:outline-none cursor-pointer"
                  >
                    <option value="Last 6 Months">Last 6 Months</option>
                    <option value="Last 3 Months">Last 3 Months</option>
                    <option value="Year 2026">Year 2026</option>
                  </select>
                </div>

                {/* Vertical Bar Chart or Gray Empty State */}
                <div className="h-[210px] w-full mt-4 flex items-center justify-center">
                  {trendData.length === 0 || stats.jobsApplied === 0 ? (
                    <div className="w-full h-full rounded-xl bg-[#F8FAFC] border border-dashed border-[#CBD5E1] flex flex-col items-center justify-center p-4 text-center">
                      <div className="w-10 h-10 rounded-full bg-[#EEF2F6] text-[#94A3B8] flex items-center justify-center mb-2">
                        <BarChart3 className="w-5 h-5" />
                      </div>
                      <p className="text-[13px] font-semibold text-[#64748B]">No Submission Trends Yet</p>
                      <p className="text-[11px] text-[#94A3B8] max-w-xs mt-0.5">
                        Apply to job openings to view your monthly submission activity and progress trends.
                      </p>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="barGradientLight" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#A9CCFF" />
                            <stop offset="100%" stopColor="#4D8FFF" />
                          </linearGradient>
                          <linearGradient id="barGradientBold" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#2F7BFF" />
                            <stop offset="100%" stopColor="#1E5BE0" />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEF1F7" />
                        <XAxis
                          dataKey="month"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: "#6B7694", fontSize: 12 }}
                        />
                        <YAxis
                          domain={[0, 20]}
                          ticks={[0, 5, 10, 15, 20]}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: "#6B7694", fontSize: 12 }}
                        />
                        <Tooltip
                          cursor={{ fill: "rgba(30, 91, 224, 0.05)" }}
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              return (
                                <div className="bg-[#0B1F4B] text-white text-[12px] py-1.5 px-3 rounded-lg shadow-lg">
                                  <span className="font-bold">{payload[0].value}</span> applications
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Bar
                          dataKey="applications"
                          radius={[6, 6, 0, 0]}
                          animationDuration={1200}
                        >
                          {trendData.map((entry, index) => (
                            <Cell
                              key={`bar-${index}`}
                              fill={index === trendData.length - 1 ? "url(#barGradientBold)" : "url(#barGradientLight)"}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>

                <div className="pt-3 border-t border-[#EEF1F7] flex items-center justify-between text-[12px] text-[#6B7694]">
                  <span>
                    {stats.jobsApplied > 0
                      ? `Total submissions: ${stats.jobsApplied}`
                      : "No application activity recorded"}
                  </span>
                  <span className="font-semibold text-[#1E5BE0]">
                    {stats.jobsApplied > 0 ? "Tracking Active" : "Empty Record"}
                  </span>
                </div>
              </div>
            </div>

            {/* 4. "Recommended Jobs for You" Card — Daily 5 Slides */}
            <div className="bg-white rounded-[14px] p-4 sm:p-6 border border-[#EEF1F7] shadow-[0_4px_14px_rgba(11,31,75,0.05)]">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-[16px] font-bold text-[#0B1F4B]">{t("dashboard.recommendedTitle")}</h3>
                    {dailyTopJobs.length > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-bold">
                        {t("web.dailySlidesBadge", { count: dailyTopJobs.length })}
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-[#6B7694] mt-0.5">{t("web.recommendedSubtitle")}</p>
                </div>
                <div className="flex items-center gap-2.5">
                  {dailyTopJobs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setIsDailyDiscoveryVisible(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-[12px] font-bold transition cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      {t("web.cardStackBtn")}
                    </button>
                  )}
                  {dailyTopJobs.length > 1 && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => scrollToRecSlide(recSlideIndex - 1)}
                        disabled={recSlideIndex === 0}
                        aria-label="Previous slide"
                        className="w-7 h-7 rounded-lg border border-[#EEF1F7] bg-[#F7F9FD] hover:bg-[#E8F0FF] disabled:opacity-40 flex items-center justify-center text-[#0B1F4B] transition cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollToRecSlide(recSlideIndex + 1)}
                        disabled={recSlideIndex >= dailyTopJobs.length - 1}
                        aria-label="Next slide"
                        className="w-7 h-7 rounded-lg border border-[#EEF1F7] bg-[#F7F9FD] hover:bg-[#E8F0FF] disabled:opacity-40 flex items-center justify-center text-[#0B1F4B] transition cursor-pointer disabled:cursor-not-allowed"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                  <Link
                    href="/student/jobs"
                    className="text-[13px] font-semibold text-[#1E5BE0] hover:underline flex items-center gap-1"
                  >
                    {t("common.viewAll")} →
                  </Link>
                </div>
              </div>

              {/* 5 Daily Recommended Job Slides */}
              {dailyTopJobs.length === 0 ? (
                <div className="py-10 text-center text-[#6B7694] bg-[#F7F9FD] rounded-xl border border-[#EEF1F7]">
                  <Briefcase className="w-8 h-8 text-[#1E5BE0] mx-auto mb-2 opacity-60" />
                  <p className="font-semibold text-[#0B1F4B]">{t("web.noRecommendedTitle")}</p>
                  <p className="text-xs text-[#6B7694] mt-0.5">{t("web.noRecommendedSub")}</p>
                </div>
              ) : (
                <>
                  <div
                    ref={recScrollRef}
                    onScroll={() => {
                      const container = recScrollRef.current;
                      if (!container) return;
                      const cards = Array.from(container.children) as HTMLElement[];
                      let closestIdx = 0;
                      let minDiff = Infinity;
                      cards.forEach((card, i) => {
                        const diff = Math.abs(card.offsetLeft - container.scrollLeft);
                        if (diff < minDiff) {
                          minDiff = diff;
                          closestIdx = i;
                        }
                      });
                      if (closestIdx !== recSlideIndex) setRecSlideIndex(closestIdx);
                    }}
                    className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  >
                      {dailyTopJobs.map((job, idx) => (
                        <div
                          key={job.id}
                          className="w-[88%] sm:w-[48%] lg:w-[calc(33.333%-11px)] snap-start shrink-0 rounded-[14px] border border-[#EEF1F7] p-5 hover:border-[#1E5BE0]/40 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between bg-white relative"
                        >
                          <div>
                            <div className="flex items-center justify-between mb-3">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F7F9FD] border border-[#EEF1F7] text-[10px] font-bold text-[#6B7694]">
                                Slide {idx + 1} / {dailyTopJobs.length}
                              </span>
                              {job.isFeatured && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-50 text-orange-600 text-[10px] font-bold">
                                  Hot Pick
                                </span>
                              )}
                            </div>

                            {/* Top company logo + job title + bookmark icon */}
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-11 h-11 rounded-xl bg-white p-1 flex items-center justify-center shrink-0 border border-[#EEF1F7] shadow-2xs overflow-hidden font-bold text-xs text-[#1E5BE0]">
                                  {getCompanyLogoUrl(job.company, job.company?.id) ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={getCompanyLogoUrl(job.company, job.company?.id)}
                                      alt={job.subCompanyName || job.company?.name || "Company"}
                                      className="w-full h-full object-contain p-0.5"
                                      onError={(e) => {
                                        const target = e.currentTarget as HTMLImageElement;
                                        const proxyUrl = job.company?.id ? getCompanyLogoProxyUrl(job.company.id) : "";
                                        if (proxyUrl && target.src !== proxyUrl) {
                                          target.src = proxyUrl;
                                          return;
                                        }
                                        target.style.display = "none";
                                        const parent = target.parentElement;
                                        if (parent && !parent.querySelector(".logo-fb")) {
                                          const fb = document.createElement("span");
                                          fb.textContent = (job.subCompanyName || job.company?.name || "Co").slice(0, 2).toUpperCase();
                                          fb.className = "font-bold text-xs text-[#1E5BE0] logo-fb";
                                          parent.appendChild(fb);
                                        }
                                      }}
                                    />
                                  ) : (
                                    <Building2 className="w-5 h-5 text-[#1E5BE0]" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <h4 className="font-semibold text-[14px] text-[#0B1F4B] leading-snug line-clamp-1">
                                    {job.title}
                                  </h4>
                                  <p className="text-[12px] text-[#6B7694] truncate">
                                    {job.subCompanyName?.trim() || job.company?.name || "Company"}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setShareJobTarget(job)}
                                  className="p-1.5 text-[#6B7694] hover:text-[#1E5BE0] hover:bg-slate-50 rounded-lg transition cursor-pointer"
                                  title="Share job"
                                >
                                  <Share2 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleSave(job.id)}
                                  className="p-1.5 text-[#6B7694] hover:text-[#1E5BE0] hover:bg-slate-50 rounded-lg transition cursor-pointer"
                                  title="Bookmark job"
                                >
                                  <Bookmark
                                    className={`w-4 h-4 ${
                                      savedJobs[job.id] ? "fill-[#1E5BE0] text-[#1E5BE0]" : ""
                                    }`}
                                  />
                                </button>
                              </div>
                            </div>

                            {/* Two Meta Rows with Icons */}
                            <div className="mt-4 space-y-1.5 text-[12px] text-[#6B7694]">
                              <div className="flex items-center gap-4">
                                <span className="flex items-center gap-1.5 truncate">
                                  <MapPin className="w-3.5 h-3.5 text-[#6B7694] shrink-0" /> {job.location}
                                </span>
                                <span className="flex items-center gap-1.5 shrink-0">
                                  <Briefcase className="w-3.5 h-3.5 text-[#6B7694]" /> {job.jobType}
                                </span>
                              </div>
                              <div className="flex items-center gap-4">
                                <span className="flex items-center gap-1.5 shrink-0">
                                  <Clock className="w-3.5 h-3.5 text-[#6B7694]" /> {job.experience}
                                </span>
                                <span className="flex items-center gap-1.5 font-semibold text-[#0B1F4B] truncate">
                                  <IndianRupee className="w-3.5 h-3.5 text-[#22B573] shrink-0" />{" "}
                                  {formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency || "₹", job.salaryPeriod)}
                                </span>
                              </div>
                            </div>

                            {/* Skill Chips */}
                            <div className="mt-4 flex flex-wrap gap-1.5">
                              {job.skills?.slice(0, 3).map((skill) => (
                                <span
                                  key={skill}
                                  className="bg-[#E8F0FF] text-[#1E5BE0] text-[11px] font-medium px-2.5 py-1 rounded-[6px]"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>

                          {/* Footer */}
                          <div className="mt-5 pt-4 border-t border-[#EEF1F7] flex items-center justify-between">
                            <div className="flex flex-col text-[11px]">
                              {job.deadline ? (
                                <span className="inline-flex items-center gap-1 font-semibold text-[#FF6B00]">
                                  <Clock className="w-3 h-3 text-[#FF6B00] shrink-0" />
                                  {formatApplyByDeadline(job.deadline, language)}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[#6B7694]">
                                  <Clock className="w-3 h-3" />
                                  {(job as any).postedAgo || (job.postedDate ? new Date(job.postedDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "Recently Posted")}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <Link
                                href={`/student/jobs/${job.id}`}
                                className="bg-[#1E5BE0] hover:bg-[#1548b8] text-white text-[13px] font-semibold px-4 py-2 rounded-[8px] transition-colors shadow-sm inline-block"
                              >
                                {t("common.applyNow")}
                              </Link>
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>

                  {/* 5-Slide Dot Indicators */}
                  {dailyTopJobs.length > 1 && (
                    <div className="mt-4 flex items-center justify-center gap-1.5">
                      {dailyTopJobs.map((job, idx) => (
                        <button
                          key={job.id}
                          type="button"
                          onClick={() => scrollToRecSlide(idx)}
                          aria-label={`View recommended slide ${idx + 1}`}
                          className={`h-2 rounded-full transition-all cursor-pointer ${
                            idx === recSlideIndex
                              ? "w-6 bg-[#1E5BE0]"
                              : "w-2 bg-slate-200 hover:bg-slate-300"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
            {/* 5. "Recent Applications" Card with Mobile Card Feed & Desktop Table */}
            <div className="bg-white rounded-2xl p-4 sm:p-6 border border-[#EEF1F7] shadow-[0_4px_14px_rgba(11,31,75,0.05)]">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-[15px] sm:text-[16px] font-bold text-[#0B1F4B]">{t("web.recentApplications")}</h3>
                  <p className="text-[11px] sm:text-[12px] text-[#6B7694] mt-0.5">Real-time status updates</p>
                </div>
                <Link
                  href="/student/applications"
                  className="text-[12px] sm:text-[13px] font-semibold text-[#1E5BE0] hover:underline flex items-center gap-1"
                >
                  <span>{t("common.viewAll")}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {/* A. MOBILE VIEW: Native APK Application Cards (Hidden on md+) */}
              <div className="md:hidden space-y-2.5">
                {recentApplicationsList.length === 0 ? (
                  <div className="py-8 text-center text-[#6B7694] text-xs">
                    No recent applications found. Start exploring and applying for jobs!
                  </div>
                ) : (
                  recentApplicationsList.map((app) => (
                    <div
                      key={app.id}
                      className="p-3.5 rounded-xl border border-[#EEF1F7] bg-[#F7F9FD]/60 hover:bg-white transition-all space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-white p-1 flex items-center justify-center border border-[#EEF1F7] shadow-2xs overflow-hidden font-bold text-xs text-[#1E5BE0] shrink-0">
                            {app.companyLogo ? (
                              <img
                                src={app.companyLogo}
                                alt={app.companyName || 'Company'}
                                className="w-full h-full object-contain p-0.5"
                                onError={(e) => {
                                  const target = e.currentTarget as HTMLImageElement;
                                  target.style.display = "none";
                                  const parent = target.parentElement;
                                  if (parent && !parent.querySelector(".logo-fb")) {
                                    const fb = document.createElement("span");
                                    fb.textContent = (app.companyName || "C").charAt(0).toUpperCase();
                                    fb.className = "font-bold text-xs text-[#1E5BE0] logo-fb";
                                    parent.appendChild(fb);
                                  }
                                }}
                              />
                            ) : (
                              (app.companyName || 'C').charAt(0).toUpperCase()
                            )}
                          </div>
                          <span className="font-semibold text-xs text-[#0B1F4B] truncate">
                            {app.companyName || 'Company'}
                          </span>
                        </div>
                        <span className="text-[10px] text-[#6B7694] shrink-0">
                          {app.appliedDate || 'Recent'}
                        </span>
                      </div>

                      <div className="font-semibold text-[13px] text-[#0B1F4B] leading-snug">
                        {app.jobTitle || (app as any).title || 'Position'}
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                            app.status === 'Shortlisted'
                              ? 'bg-[#DDF5E8] text-[#1E9E63]'
                              : app.status === 'Interview'
                              ? 'bg-[#FFE9D6] text-[#E8650A]'
                              : app.status === 'Rejected'
                              ? 'bg-[#FFE0E0] text-[#D93636]'
                              : app.status === 'Selected'
                              ? 'bg-[#DDF5E8] text-[#1E9E63]'
                              : 'bg-[#DCEBFF] text-[#1E5BE0]'
                          }`}
                        >
                          {app.status || 'Under Review'}
                        </span>

                        <Link
                          href="/student/applications"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E5BE0] bg-[#E8F0FF] hover:bg-[#1E5BE0] hover:text-white px-3 py-1 rounded-lg transition-colors cursor-pointer"
                        >
                          Track <ChevronRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* B. DESKTOP VIEW: Detailed Data Table (Hidden on mobile) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F5F7FB] text-[12px] font-semibold text-[#6B7694] h-[44px]">
                      <th className="px-4 py-2 rounded-l-lg">Company</th>
                      <th className="px-4 py-2">Job Title</th>
                      <th className="px-4 py-2">Applied Date</th>
                      <th className="px-4 py-2">Status</th>
                      <th className="px-4 py-2 text-right rounded-r-lg">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF1F7] text-[13px]">
                    {recentApplicationsList.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-[#6B7694]">
                          No recent applications found. Start exploring and applying for jobs!
                        </td>
                      </tr>
                    ) : (
                      recentApplicationsList.map((app) => (
                        <tr key={app.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-white p-1 flex items-center justify-center border border-[#EEF1F7] shadow-2xs overflow-hidden font-bold text-xs text-[#1E5BE0]">
                                {app.companyLogo ? (
                                  <img
                                    src={app.companyLogo}
                                    alt={app.companyName || 'Company'}
                                    className="w-full h-full object-contain p-0.5"
                                    onError={(e) => {
                                      const target = e.currentTarget as HTMLImageElement;
                                      target.style.display = "none";
                                      const parent = target.parentElement;
                                      if (parent && !parent.querySelector(".logo-fb")) {
                                        const fb = document.createElement("span");
                                        fb.textContent = (app.companyName || "C").charAt(0).toUpperCase();
                                        fb.className = "font-bold text-xs text-[#1E5BE0] logo-fb";
                                        parent.appendChild(fb);
                                      }
                                    }}
                                  />
                                ) : (
                                  (app.companyName || 'C').charAt(0).toUpperCase()
                                )}
                              </div>
                              <span className="font-semibold text-[#0B1F4B]">{app.companyName || 'Company'}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 font-medium text-[#0B1F4B]">{app.jobTitle || (app as any).title || 'Position'}</td>
                          <td className="px-4 py-3.5 text-[#6B7694]">{app.appliedDate || 'Recent'}</td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-block px-3 py-1 rounded-full text-[11px] font-semibold ${
                                app.status === 'Shortlisted'
                                  ? 'bg-[#DDF5E8] text-[#1E9E63]'
                                  : app.status === 'Interview'
                                  ? 'bg-[#FFE9D6] text-[#E8650A]'
                                  : app.status === 'Rejected'
                                  ? 'bg-[#FFE0E0] text-[#D93636]'
                                  : app.status === 'Selected'
                                  ? 'bg-[#DDF5E8] text-[#1E9E63]'
                                  : 'bg-[#DCEBFF] text-[#1E5BE0]'
                              }`}
                            >
                              {app.status || 'Under Review'}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="inline-flex items-center gap-2">
                              <Link
                                href="/student/applications"
                                className="border border-[#1E5BE0] text-[#1E5BE0] hover:bg-[#1E5BE0] hover:text-white px-3 py-1 rounded-md text-xs font-semibold transition cursor-pointer"
                              >
                                View
                              </Link>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}</tbody>
                </table>
              </div>
            </div>
          </main>

          {/* ================= ZONE 3: RIGHT PANEL (~320px stacked cards, gap 20px) ================= */}
          <aside className="w-full xl:w-[320px] shrink-0 space-y-5">
            {/* 1. Profile Completion Card */}
            <div className="bg-white rounded-[14px] p-3.5 sm:p-5 lg:p-6 border border-[#EEF1F7] shadow-[0_4px_14px_rgba(11,31,75,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-[15px] sm:text-[16px] font-bold text-[#0B1F4B]">Profile Completion</h3>
                <span className="text-[15px] sm:text-[16px] font-bold text-[#1E5BE0]">{profileCompletion.percentage}%</span>
              </div>
              <p className="text-[12px] text-[#6B7694] mb-3">
                Complete your details to boost candidate ranking
              </p>

              {/* Blue progress bar (8px, rounded, light track) */}
              <div className="w-full h-2 bg-[#F1F4F9] rounded-full overflow-hidden mb-5">
                <div
                  className="h-full bg-[#1E5BE0] rounded-full transition-all duration-700"
                  style={{ width: `${profileCompletion.percentage}%` }}
                />
              </div>

              {/* Checklist */}
              <div className="space-y-3 mb-6">
                {profileCompletion.checklist.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3 text-[13px]">
                    {item.done ? (
                      <div className="w-5 h-5 rounded-full bg-[#22B573] text-white flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      </div>
                    ) : (
                      <div className="w-5 h-5 rounded-full border-2 border-slate-300 shrink-0" />
                    )}
                    <span
                      className={`font-medium ${
                        item.done ? "text-[#0B1F4B]" : "text-[#6B7694]"
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>

              {/* Full-width solid blue button + AI Autofill App Only option */}
              <div className="space-y-2.5">
                <Link
                  href="/student/profile"
                  className="w-full min-h-[48px] py-2.5 px-4 bg-[#1E5BE0] hover:bg-[#1548b8] text-white text-[14px] font-semibold rounded-[10px] flex items-center justify-center text-center leading-snug transition-colors shadow-sm"
                >
                  Complete Your Profile →
                </Link>
                <AiAutofillAppOnlyTrigger variant="button" />
              </div>
            </div>

            {/* 1.5 Recruiter Profile Views Metric Card */}
            <div className="bg-gradient-to-br from-purple-50/70 via-white to-indigo-50/50 rounded-[14px] p-3.5 sm:p-5 border border-purple-200/80 shadow-[0_4px_14px_rgba(11,31,75,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#F3EEFF] text-[#8B5CF6] flex items-center justify-center shrink-0 shadow-2xs font-bold">
                    <Eye className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h3 className="text-[14px] sm:text-[15px] font-bold text-[#0B1F4B]">Profile Views</h3>
                    <p className="text-[11px] text-[#6B7694]">Recruiter profile inspections</p>
                  </div>
                </div>
                <span className="text-2xl sm:text-3xl font-black text-[#0B1F4B]">
                  {stats.profileViews ?? 0}
                </span>
              </div>
              <div className="pt-2.5 border-t border-purple-100 flex items-center justify-between text-[11px]">
                <span className="text-[#8B5CF6] font-semibold flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" />
                  {stats.profileViews && stats.profileViews > 0
                    ? `${stats.profileViews} recruiter visit${stats.profileViews > 1 ? "s" : ""}`
                    : "Increases when HR inspects your profile"}
                </span>
                <Link
                  href="/student/reports"
                  className="font-bold text-[#1E5BE0] hover:underline"
                >
                  Reports →
                </Link>
              </div>
            </div>

            {/* 2. Upcoming Interviews Card */}
            <div className="bg-white rounded-[14px] p-3.5 sm:p-5 lg:p-6 border border-[#EEF1F7] shadow-[0_4px_14px_rgba(11,31,75,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-[15px] sm:text-[16px] font-bold text-[#0B1F4B]">{t("web.upcomingInterviews")}</h3>
                <Link
                  href="/student/interviews"
                  className="text-[12px] sm:text-[13px] font-semibold text-[#1E5BE0] hover:underline"
                >
                  {t("common.viewAll")}
                </Link>
              </div>

              <div className="space-y-3.5">
                {upcomingInterviewsList.length === 0 ? (
                  <div className="p-4 rounded-[12px] border border-dashed border-[#EEF1F7] text-center text-xs text-[#6B7694]">
                    No upcoming interviews scheduled
                  </div>
                ) : (
                  upcomingInterviewsList.map((interview) => (
                    <div
                      key={interview.id}
                      className="p-3.5 rounded-[12px] border border-[#EEF1F7] bg-[#FDFDFE] hover:border-[#1E5BE0]/30 transition-all flex items-center justify-between gap-3 group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-white p-1 flex items-center justify-center shrink-0 border border-[#EEF1F7] shadow-2xs overflow-hidden font-bold text-xs text-[#1E5BE0]">
                          {interview.companyLogo ? (
                            <img
                              src={interview.companyLogo}
                              alt={interview.companyName || "Company"}
                              className="w-full h-full object-contain p-0.5"
                              onError={(e) => {
                                const target = e.currentTarget as HTMLImageElement;
                                const proxyUrl = interview.companyId ? getCompanyLogoProxyUrl(interview.companyId) : "";
                                if (proxyUrl && target.src !== proxyUrl) {
                                  target.src = proxyUrl;
                                  return;
                                }
                                target.style.display = "none";
                                const parent = target.parentElement;
                                if (parent && !parent.querySelector(".logo-fb")) {
                                  const fb = document.createElement("span");
                                  fb.textContent = (interview.companyName || "C").slice(0, 2).toUpperCase();
                                  fb.className = "font-bold text-xs text-[#1E5BE0] logo-fb";
                                  parent.appendChild(fb);
                                }
                              }}
                            />
                          ) : (
                            (interview.companyName || 'C').slice(0, 2).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[13px] text-[#0B1F4B] truncate">
                              {interview.jobTitle}
                            </span>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#DCEBFF] text-[#1E5BE0]">
                              {interview.type}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-[11px] text-[#6B7694] mt-1">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-[#6B7694]" /> {interview.date}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-[#6B7694]" /> {interview.time}
                            </span>
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#6B7694] group-hover:text-[#1E5BE0] shrink-0 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  ))
                )}</div>
            </div>

            {/* 3. Latest Notifications Card */}
            <div className="bg-white rounded-[14px] p-3.5 sm:p-5 lg:p-6 border border-[#EEF1F7] shadow-[0_4px_14px_rgba(11,31,75,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-[15px] sm:text-[16px] font-bold text-[#0B1F4B]">Latest Notifications</h3>
                <Link
                  href="/student/notifications"
                  className="text-[13px] font-semibold text-[#1E5BE0] hover:underline"
                >
                  View All
                </Link>
              </div>

              <div className="space-y-3.5">
                {notificationsList.length === 0 ? (
                  <div className="p-4 rounded-[12px] border border-dashed border-[#EEF1F7] text-center text-xs text-[#6B7694]">
                    No new notifications
                  </div>
                ) : (
                  notificationsList.slice(0, 5).map((notif: any) => (
                    <div key={notif.id} className="flex items-start justify-between gap-3 text-[13px]">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-white border border-[#EEF1F7] p-1 flex items-center justify-center shrink-0 shadow-2xs overflow-hidden font-bold text-xs text-[#1E5BE0]">
                          {notif.companyLogo ? (
                            <img
                              src={notif.companyLogo}
                              alt={notif.companyName || "Company"}
                              className="w-full h-full object-contain"
                              onError={(e) => {
                                const target = e.currentTarget as HTMLImageElement;
                                const proxyUrl = notif.companyId ? getCompanyLogoProxyUrl(notif.companyId) : "";
                                if (proxyUrl && target.src !== proxyUrl) {
                                  target.src = proxyUrl;
                                  return;
                                }
                                target.style.display = "none";
                                const parent = target.parentElement;
                                if (parent && !parent.querySelector(".logo-fb")) {
                                  const fb = document.createElement("span");
                                  fb.textContent = (notif.companyName || "Co").slice(0, 2).toUpperCase();
                                  fb.className = "font-bold text-xs text-[#1E5BE0] logo-fb";
                                  parent.appendChild(fb);
                                }
                              }}
                            />
                          ) : notif.companyName ? (
                            <span>{notif.companyName.slice(0, 2).toUpperCase()}</span>
                          ) : (
                            <Bell className="w-4 h-4 text-[#1E5BE0]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#0B1F4B] text-[13px] leading-tight">
                            {notif.title}
                          </p>
                          {notif.subtitle && (
                            <p className="text-[11px] font-semibold text-[#1E5BE0] mt-0.5">
                              {notif.subtitle}
                            </p>
                          )}
                          <p className="text-[12px] text-[#6B7694] mt-0.5 truncate">
                            {notif.message}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] text-[#6B7694] shrink-0">{notif.timeAgo || 'Recently'}</span>
                    </div>
                  ))
                )}</div>
            </div>

            {/* 4. Top Recruiters Card */}
            {topRecruiters.length > 0 && (
              <div className="bg-white rounded-[14px] p-3.5 sm:p-5 lg:p-6 border border-[#EEF1F7] shadow-[0_4px_14px_rgba(11,31,75,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-start justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2 min-w-0">
                    <Building2 className="w-4 h-4 text-[#1E5BE0] shrink-0" />
                    <h3 className="text-[15px] sm:text-[16px] font-bold text-[#0B1F4B] leading-snug">{t("web.topRecruiters")}</h3>
                  </div>
                  <Link
                    href="/student/jobs"
                    className="shrink-0 whitespace-nowrap text-[13px] font-semibold text-[#1E5BE0] hover:underline"
                  >
                    {t("common.viewAll")}
                  </Link>
                </div>

                <div className="space-y-3">
                  {topRecruiters.slice(0, 5).map((comp) => (
                    <Link
                      key={comp.id}
                      href={`/student/jobs?search=${encodeURIComponent(comp.name)}`}
                      className="flex items-center justify-between gap-3 p-2 -mx-2 rounded-xl hover:bg-[#F7F9FD] transition-colors group cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-white border border-[#EEF1F7] p-1 flex items-center justify-center shrink-0 shadow-2xs overflow-hidden font-bold text-xs text-[#1E5BE0]">
                          {comp.logo ? (
                            <img
                              src={comp.logo}
                              alt={comp.name}
                              className="w-full h-full object-contain"
                              onError={(e) => {
                                const target = e.currentTarget as HTMLImageElement;
                                target.style.display = "none";
                                const parent = target.parentElement;
                                if (parent && !parent.querySelector(".logo-fb")) {
                                  const fb = document.createElement("span");
                                  fb.textContent = comp.name.slice(0, 2).toUpperCase();
                                  fb.className = "font-bold text-xs text-[#1E5BE0] logo-fb";
                                  parent.appendChild(fb);
                                }
                              }}
                            />
                          ) : (
                            <span>{comp.name.slice(0, 2).toUpperCase()}</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#0B1F4B] text-[13px] truncate group-hover:text-[#1E5BE0] transition-colors">
                            {comp.name}
                          </p>
                          <p className="text-[11px] text-[#6B7694] truncate">
                            {comp.openings}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#FF6B00] group-hover:translate-x-0.5 transition-transform shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>

      {/* Share Job Modal Popup */}
      {shareJobTarget && (
        <ShareJobModal
          isOpen={Boolean(shareJobTarget)}
          onClose={() => setShareJobTarget(null)}
          jobTitle={shareJobTarget.title}
          companyName={shareJobTarget.company?.name || "Company"}
          jobUrl={typeof window !== "undefined" ? `${window.location.origin}/jobs/${shareJobTarget.id}` : undefined}
          location={shareJobTarget.location}
          jobType={shareJobTarget.jobType}
        />
      )}

      {/* Daily Top 5 Job Discovery Swipe Deck (Matches Mobile App) */}
      <DailyJobDiscoveryModal
        visible={isDailyDiscoveryVisible}
        onClose={() => setIsDailyDiscoveryVisible(false)}
        jobs={dailyTopJobs}
        savedJobIds={savedJobIdsSet}
        onSaveJob={(job) => {
          if (job?.id && !savedJobs[job.id]) {
            void toggleSave(job.id);
          }
        }}
        onViewJob={(job) => {
          router.push(`/student/jobs/${job.id}`);
        }}
        onExploreAllJobs={() => {
          router.push("/student/jobs");
        }}
        onViewSavedJobs={() => {
          router.push("/student/saved-jobs");
        }}
      />
    </>
  );
}
