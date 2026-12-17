"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Briefcase,
  PlusCircle,
  Users,
  Calendar,
  Building,
  BarChart3,
  Bell,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Headphones,
  Sparkles,
  Languages,
  ShieldCheck,
} from "lucide-react";
import { authService } from "@/services/auth.service";
import { hrService } from "@/services/hr.service";
import { getHRAvatarUrl } from "@/lib/utils";
import { getPlanTierStyle } from "@/lib/planEntitlements";
import { CompanyPlanSummary } from "@/types";
import { LanguageButton } from "@/components/common/LanguageButton";
import { useLanguage } from "@/context/LanguageContext";

import { useQuery } from "@tanstack/react-query";

interface SidebarItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  badge?: string;
  actionKey?: "post-job" | "company-profile";
}

const HRShellContext = React.createContext<boolean>(false);

import { AuthGuard } from "@/components/common/AuthGuard";

export const HRLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isInsideShell = React.useContext(HRShellContext);
  const pathname = usePathname();
  const router = useRouter();
  const { t, currentLangMeta, openLanguageModal } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hrUserId, setHrUserId] = useState<string>("");
  const [hrUserName, setHrUserName] = useState("");
  const [hrCompanyName, setHrCompanyName] = useState("");
  const [hrCompanyLogoUrl, setHrCompanyLogoUrl] = useState<string | null>(null);
  const [hrAvatarUrl, setHrAvatarUrl] = useState<string | null>(null);
  const [showBottomNav, setShowBottomNav] = useState(true);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [hrInquiries, setHrInquiries] = useState<any[]>([]);
  const isAuthPage = pathname.includes("/login") || pathname.includes("/register");
  const lastScrollYRef = React.useRef(0);

  React.useEffect(() => {
    let isMounted = true;
    const loadHrInquiries = async () => {
      // 1. Fetch from Next.js server route (shared across all browsers/sessions)
      try {
        const res = await fetch("/api/inquiries", { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          if (isMounted && Array.isArray(json.inquiries)) {
            setHrInquiries(json.inquiries);
            return;
          }
        }
      } catch {}

      // 2. Fallback to localStorage
      if (typeof window !== "undefined") {
        try {
          const stored = localStorage.getItem("wegrow_hr_inquiries");
          if (stored && isMounted) {
            setHrInquiries(JSON.parse(stored));
          }
        } catch {}
      }
    };

    loadHrInquiries();
    window.addEventListener("notificationsUpdated", loadHrInquiries);
    // Real-time polling so candidate inquiries appear automatically
    const interval = setInterval(loadHrInquiries, 4000);

    return () => {
      isMounted = false;
      window.removeEventListener("notificationsUpdated", loadHrInquiries);
      clearInterval(interval);
    };
  }, []);

  // Auto-hide bottom navbar on scroll down, show on scroll up (native app pattern)
  React.useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY;
          const prevScrollY = lastScrollYRef.current;
          const diff = currentScrollY - prevScrollY;

          // Always visible at the top of the page
          if (currentScrollY <= 20) {
            setShowBottomNav(true);
          } else if (diff > 8) {
            // Scrolling DOWN -> Hide bottom nav
            setShowBottomNav(false);
          } else if (diff < -8) {
            // Scrolling UP -> Show bottom nav
            setShowBottomNav(true);
          }

          lastScrollYRef.current = Math.max(0, currentScrollY);
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  React.useEffect(() => {
    setShowBottomNav(true);
  }, [pathname]);

  const { data: compProfile } = useQuery({
    queryKey: ["hr-company"],
    queryFn: () => hrService.getCompanyProfile(),
    staleTime: 60_000,
    enabled: !isAuthPage && !isInsideShell,
  });

  React.useEffect(() => {
    if (isInsideShell || isAuthPage) return;

    const localUser = authService.getCurrentUser();
    if (localUser) {
      if (localUser.id) setHrUserId(localUser.id);
      const name = localUser.name || localUser.fullName || (localUser as any).hrProfile?.fullName || "Recruiter";
      setHrUserName(name);
      const company = (localUser as any).hrProfile?.company;
      if (company?.name) setHrCompanyName(company.name);
      if (company?.logoUrl) setHrCompanyLogoUrl(company.logoUrl);

      const avatar =
        (localUser as any).avatarUrl ||
        (localUser as any).avatar ||
        (localUser as any).hrProfile?.avatarUrl ||
        (localUser as any).hrProfile?.avatar ||
        (typeof window !== "undefined"
          ? localStorage.getItem(`wegrow_hr_avatar_${localUser.id}`) || localStorage.getItem("wegrow_hr_avatar")
          : null);
      if (avatar) setHrAvatarUrl(avatar);
    }

    // Always fetch fresh profile on mount to hydrate cross-browser sessions
    authService.getMe().then((res) => {
      const user = res?.data?.user;
      if (user) {
        if (user.id) setHrUserId(user.id);
        const name = user.name || user.fullName || (user as any).hrProfile?.fullName;
        if (name) setHrUserName(name);
        const company = (user as any).hrProfile?.company;
        if (company?.name) setHrCompanyName(company.name);
        if (company?.logoUrl) setHrCompanyLogoUrl(company.logoUrl);
        const avatar =
          (user as any).avatarUrl ||
          (user as any).avatar ||
          (user as any).hrProfile?.avatarUrl ||
          (user as any).hrProfile?.avatar;
        if (avatar) {
          setHrAvatarUrl(avatar);
        } else if (user.id) {
          setHrAvatarUrl(getHRAvatarUrl(user.id));
        }
      }
    }).catch(() => {});

    const onAvatarUpdate = (e: any) => {
      const newAvatar = e.detail?.avatarUrl ?? null;
      setHrAvatarUrl(newAvatar);
    };

    window.addEventListener("hr-avatar-updated", onAvatarUpdate);
    return () => {
      window.removeEventListener("hr-avatar-updated", onAvatarUpdate);
    };
  }, [isInsideShell, isAuthPage]);

  React.useEffect(() => {
    if (compProfile?.name) setHrCompanyName(compProfile.name);
    if (compProfile?.logoUrl) setHrCompanyLogoUrl(compProfile.logoUrl);
  }, [compProfile]);

  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const profileDropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        profileDropdownRef.current &&
        !profileDropdownRef.current.contains(event.target as Node)
      ) {
        setProfileDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  React.useEffect(() => {
    setMobileMenuOpen(false);
    setProfileDropdownOpen(false);
  }, [pathname]);

  // If already inside the shell, only render children
  if (isInsideShell) {
    return <>{children}</>;
  }

  // If this is login or register page, do not render recruiter app shell
  if (isAuthPage) {
    return <>{children}</>;
  }

  const handleLogout = async () => {
    await authService.logout();
    router.replace("/hr/login");
  };

  const activePlan: CompanyPlanSummary | null | undefined = compProfile?.planSummary;
  const planStyle = getPlanTierStyle(activePlan?.planTier);

  const sidebarLinks: SidebarItem[] = [
    { label: t("employer.tabDashboard"), href: "/hr/dashboard", icon: LayoutDashboard },
    { label: t("employer.tabJobs"), href: "/hr/jobs", icon: Briefcase },
    { label: t("employer.tabPostJob"), href: "/hr/dashboard?action=post-job", icon: PlusCircle, actionKey: "post-job" },
    { label: t("employer.tabApplicants"), href: "/hr/applicants", icon: Users },
    { label: t("employer.tabInterviews"), href: "/hr/interviews", icon: Calendar },
    { label: "Recruitment Packages", href: "/hr/packages", icon: Sparkles },
    { label: t("employer.companyProfile"), href: "/hr/dashboard?tab=company", icon: Building, actionKey: "company-profile" },
    { label: t("web.reports"), href: "/hr/reports", icon: BarChart3 },
  ];

  // 5 core native tabs for recruiter mobile APK dock
  const bottomNavLinks = [
    { label: t("tabs.home"), href: "/hr/dashboard", icon: LayoutDashboard },
    { label: t("tabs.jobs"), href: "/hr/jobs", icon: Briefcase },
    { label: t("employer.tabPostJob"), href: "/hr/dashboard?action=post-job", icon: PlusCircle, isAction: true },
    { label: t("employer.tabApplicants"), href: "/hr/applicants", icon: Users },
    { label: t("employer.tabInterviews"), href: "/hr/interviews", icon: Calendar },
  ];

  return (
    <AuthGuard allowedRoles={["HR"]} loginRoute="/hr/login">
      <HRShellContext.Provider value={true}>
        <div className="min-h-screen bg-[#F7F9FD] text-[#0B1F4B] font-['Poppins',sans-serif] flex flex-col selection:bg-[#FF6B00] selection:text-white">
          {/* ============================================================== */}
          {/* 1. TOP APP BAR (Native Mobile App Header on mobile, desktop navbar on lg) */}
          {/* ============================================================== */}
          <header className="h-[52px] sm:h-[66px] bg-white/95 backdrop-blur-md border-b border-[#EEF1F7] sticky top-0 z-40 px-2.5 sm:px-6 flex items-center justify-between gap-2 sm:gap-3 shadow-2xs">
            {/* Left: Mobile Drawer Trigger + Brand Logo */}
            <div className="flex items-center gap-2 sm:gap-3 w-auto lg:w-[240px] shrink-0">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-1.5 rounded-xl text-[#0B1F4B] hover:bg-[#F1F4F9] active:scale-95 transition-all cursor-pointer focus:outline-none"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>

              <Link href="/hr/dashboard" className="inline-flex items-center gap-2" aria-label="WeGrow Skill Campus Home">
                <div className="relative w-28 sm:w-40 h-7 sm:h-10">
                  <Image
                    src="/wegrow-portal-logo.png"
                    alt="WeGrow Skill Campus"
                    fill
                    className="object-contain object-left"
                    priority
                  />
                </div>
              </Link>
            </div>

            {/* Right: Language Switcher, Active Plan Pill, Recruiter Badge, Notification, Profile Capsule */}
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              {activePlan && (
                <Link
                  href="/hr/packages"
                  title="View active recruitment package & quotas"
                  className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition hover:shadow-xs whitespace-nowrap ${planStyle.badgeBg} ${planStyle.badgeText} ${planStyle.badgeBorder}`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{activePlan.planLabel}</span>
                  <span className="opacity-70 text-[10px] font-semibold">
                    ({activePlan.jobsUsed}/{activePlan.maxJobPosts})
                  </span>
                </Link>
              )}

              <LanguageButton compact />

              <span className="hidden md:inline-block px-2.5 py-1 rounded-full bg-[#FFF0E6] text-[#FF6B00] text-[11px] font-bold tracking-wide uppercase border border-[#FFE0CC] whitespace-nowrap">
                {t("employer.employerPortal")}
              </span>

              {/* Quick Post Job button on mobile header */}
              <button
                type="button"
                onClick={() => {
                  if (pathname === "/hr/dashboard") {
                    window.dispatchEvent(new CustomEvent("open-post-job"));
                  } else {
                    router.push("/hr/dashboard?action=post-job");
                  }
                }}
                className="lg:hidden flex items-center gap-1 bg-[#FF6B00] text-white text-[11px] font-bold px-2.5 py-1 rounded-lg active:scale-95 transition-all shadow-2xs"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Post</span>
              </button>

              {/* Bell Icon & Inquiries Notification Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotificationsOpen((prev) => !prev)}
                  className="relative p-1.5 sm:p-2 rounded-xl text-[#0B1F4B] hover:bg-[#F1F4F9] active:scale-95 transition-all cursor-pointer focus:outline-none"
                  aria-label="View notifications"
                >
                  <Bell className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-[#0B1F4B]" strokeWidth={1.75} />
                  {hrInquiries.length > 0 && (
                    <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-[#FF6B00] rounded-full ring-2 ring-white animate-pulse" />
                  )}
                </button>

                {notificationsOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40 bg-transparent"
                      onClick={() => setNotificationsOpen(false)}
                    />
                    <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-[#EEF1F7] p-4 z-50 animate-in fade-in zoom-in-95 duration-150">
                      <div className="flex items-center justify-between pb-3 border-b border-[#EEF1F7]">
                        <h4 className="font-bold text-sm text-[#0B1F4B] flex items-center gap-2">
                          <span>Candidate Follow-ups</span>
                          {hrInquiries.length > 0 && (
                            <span className="bg-[#E8F0FF] text-[#1E5BE0] text-[10px] font-bold px-2 py-0.5 rounded-full">
                              {hrInquiries.length} New
                            </span>
                          )}
                        </h4>
                        <Link
                          href="/hr/applicants"
                          onClick={() => setNotificationsOpen(false)}
                          className="text-xs font-semibold text-[#1E5BE0] hover:underline"
                        >
                          View Candidates →
                        </Link>
                      </div>

                      <div className="mt-3 max-h-72 overflow-y-auto space-y-2.5">
                        {hrInquiries.length === 0 ? (
                          <div className="py-6 text-center text-xs text-[#6B7694]">
                            No candidate inquiries at this moment.
                          </div>
                        ) : (
                          hrInquiries.map((inq) => (
                            <Link
                              key={inq.id}
                              href={`/hr/applicants?inquiryId=${encodeURIComponent(inq.id)}`}
                              onClick={() => setNotificationsOpen(false)}
                              className="block p-3 rounded-xl bg-[#F8FAFC] hover:bg-blue-50/50 border border-slate-100 hover:border-blue-200 transition-colors"
                            >
                              <div className="flex items-center justify-between gap-1 mb-1">
                                <span className="text-[10px] font-bold bg-[#E8F0FF] text-[#1E5BE0] px-2 py-0.5 rounded">
                                  {inq.topic}
                                </span>
                                <span className="text-[10px] text-[#6B7694]">{inq.sentAtText || "Recent"}</span>
                              </div>
                              <p className="font-bold text-xs text-[#0B1F4B] truncate">{inq.subject}</p>
                              <p className="text-[11px] text-[#6B7694] line-clamp-2 mt-0.5">{inq.message}</p>
                            </Link>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Recruiter profile capsule with dropdown */}
              <div className="relative" ref={profileDropdownRef}>
                <button
                  type="button"
                  onClick={() => setProfileDropdownOpen((prev) => !prev)}
                  aria-expanded={profileDropdownOpen}
                  aria-label="Toggle user profile menu"
                  className="flex items-center gap-1.5 sm:gap-3 pl-1 sm:pl-3 border-l border-[#EEF1F7] hover:opacity-90 active:scale-98 transition select-none cursor-pointer py-1 focus:outline-none"
                >
                  <div className="relative w-7 h-7 sm:w-10 sm:h-10 rounded-full overflow-hidden bg-gradient-to-tr from-[#FF6B00] to-amber-400 text-white font-bold text-xs sm:text-sm flex items-center justify-center shadow-xs shrink-0 ring-2 ring-white">
                    {hrAvatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={hrAvatarUrl}
                        alt={hrUserName || "Recruiter"}
                        className="w-full h-full object-cover"
                        onError={() => {
                          if (hrUserId && hrAvatarUrl !== getHRAvatarUrl(hrUserId)) {
                            setHrAvatarUrl(getHRAvatarUrl(hrUserId));
                          } else {
                            setHrAvatarUrl(null);
                          }
                        }}
                      />
                    ) : hrCompanyLogoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={hrCompanyLogoUrl}
                        alt="Company Logo"
                        className="w-full h-full object-cover"
                        onError={() => setHrCompanyLogoUrl(null)}
                      />
                    ) : (
                      hrUserName ? hrUserName.slice(0, 2).toUpperCase() : "HR"
                    )}
                    {/* Online dot */}
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full" />
                  </div>
                  <div className="hidden sm:block text-left">
                    <div className="text-[13px] sm:text-[14px] font-semibold text-[#0B1F4B] leading-snug truncate max-w-[140px]">
                      {hrUserName || "Recruiter"}
                    </div>
                    <div className="text-[11px] sm:text-[12px] text-[#6B7694] leading-none truncate max-w-[140px]">
                      {hrCompanyName || "WeGrow Partner"}
                    </div>
                  </div>
                  <ChevronDown
                    className={`hidden sm:block w-4 h-4 text-[#6B7694] transition-transform duration-200 ${
                      profileDropdownOpen ? "rotate-180 text-[#FF6B00]" : ""
                    }`}
                  />
                </button>

                {/* Profile Dropdown Menu */}
                {profileDropdownOpen && (
                  <div
                    className="absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-xl border border-[#EEF1F7] py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
                    style={{ filter: "drop-shadow(0 10px 25px rgba(11, 31, 75, 0.08))" }}
                  >
                    {/* Header info */}
                    <div className="px-4 py-3 border-b border-[#EEF1F7]">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-tr from-[#FF6B00] to-amber-400 text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-xs">
                          {hrAvatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={hrAvatarUrl}
                              alt={hrUserName || "Recruiter"}
                              className="w-full h-full object-cover"
                            />
                          ) : hrCompanyLogoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={hrCompanyLogoUrl}
                              alt="Company Logo"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            hrUserName ? hrUserName.slice(0, 2).toUpperCase() : "HR"
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-[#0B1F4B] truncate leading-tight">
                            {hrUserName || "Recruiter"}
                          </p>
                          <p className="text-xs text-[#6B7694] truncate mt-0.5">
                            {hrCompanyName || "WeGrow Partner"}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <span className="inline-block text-[10px] font-semibold text-[#FF6B00] bg-[#FFF0E6] px-2 py-0.5 rounded-full">
                              HR Recruiter Portal
                            </span>
                            {activePlan && (
                              <span
                                className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${planStyle.badgeBg} ${planStyle.badgeText} ${planStyle.badgeBorder}`}
                              >
                                {activePlan.planLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Navigation Links */}
                    <div className="py-1">
                      <Link
                        href="/hr/company"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#0B1F4B] hover:bg-[#F1F4F9] transition"
                      >
                        <Building className="w-4 h-4 text-[#FF6B00]" />
                        <span>Company Profile</span>
                      </Link>

                      <Link
                        href="/hr/jobs"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#0B1F4B] hover:bg-[#F1F4F9] transition"
                      >
                        <Briefcase className="w-4 h-4 text-[#1E5BE0]" />
                        <span>Manage Jobs</span>
                      </Link>

                      <Link
                        href="/hr/applicants"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#0B1F4B] hover:bg-[#F1F4F9] transition"
                      >
                        <Users className="w-4 h-4 text-[#22B573]" />
                        <span>Candidate Applicants</span>
                      </Link>

                      <Link
                        href="/hr/packages"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#0B1F4B] hover:bg-[#F1F4F9] transition"
                      >
                        <Sparkles className="w-4 h-4 text-[#FF6B00]" />
                        <span>Recruitment Packages</span>
                      </Link>

                      <Link
                        href="/hr/interviews"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#0B1F4B] hover:bg-[#F1F4F9] transition"
                      >
                        <Calendar className="w-4 h-4 text-[#8B5CF6]" />
                        <span>Scheduled Interviews</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          openLanguageModal();
                        }}
                        className="w-full flex items-center justify-between gap-2 px-4 py-2 text-xs font-semibold text-[#0B1F4B] hover:bg-[#F1F4F9] transition cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <Languages className="w-4 h-4 text-[#014E9C]" />
                          <span>{t("settings.languageRegionTitle")}</span>
                        </span>
                        <span data-no-translate className="text-[11px] font-bold text-[#FF6B00]">
                          {currentLangMeta.nativeName}
                        </span>
                      </button>

                      <a
                        href="mailto:wegrowjobz@gmail.com?subject=Recruiter%20Support%20Request"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#6B7694] hover:bg-[#F1F4F9] transition"
                      >
                        <Headphones className="w-4 h-4 text-[#6B7694]" />
                        <span>Help & Support</span>
                      </a>
                    </div>

                    {/* Sign Out */}
                    <div className="pt-1 border-t border-[#EEF1F7]">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          handleLogout();
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* ============================================================== */}
          {/* 2. BODY LAYOUT: DESKTOP SIDEBAR + APK MOBILE DRAWER + CONTENT */}
          {/* ============================================================== */}
          <div className="flex flex-1 relative">
            {/* Mobile backdrop */}
            <div
              className={`fixed inset-0 bg-[#0B1F4B]/60 backdrop-blur-xs z-[90] lg:hidden transition-opacity duration-300 ease-in-out ${
                mobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
              }`}
              onClick={() => setMobileMenuOpen(false)}
            />

            {/* ================= NATIVE APK MOBILE DRAWER + DESKTOP SIDEBAR ================= */}
            <aside
              style={{ backgroundColor: "#ffffff" }}
              className={`fixed lg:sticky top-0 lg:top-[66px] left-0 z-[100] lg:z-30 h-full lg:h-[calc(100vh-66px)] w-[82vw] max-w-[320px] lg:w-[240px] bg-white border-r border-[#EEF1F7] flex flex-col justify-between overflow-y-auto transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform shadow-2xl lg:shadow-none shrink-0 ${
                mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
              }`}
            >
              {/* ── APK MOBILE APP HEADER BANNER (Mobile Drawer Only) ── */}
              <div className="lg:hidden p-4 bg-gradient-to-br from-[#0B1F4B] via-[#0E2963] to-[#FF6B00] text-white">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-semibold tracking-wider uppercase text-amber-200 bg-white/10 px-2 py-0.5 rounded-full">
                    Recruiter APK
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    aria-label="Close menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Profile Card in Drawer */}
                <div className="flex items-center gap-3">
                  <div className="relative w-12 h-12 rounded-full overflow-hidden ring-2 ring-white/60 bg-white/20 flex items-center justify-center font-bold text-white text-base shrink-0 shadow-md">
                    {hrAvatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={hrAvatarUrl}
                        alt={hrUserName || "Recruiter"}
                        className="w-full h-full object-cover"
                        onError={() => {
                          if (hrUserId && hrAvatarUrl !== getHRAvatarUrl(hrUserId)) {
                            setHrAvatarUrl(getHRAvatarUrl(hrUserId));
                          } else {
                            setHrAvatarUrl(null);
                          }
                        }}
                      />
                    ) : hrCompanyLogoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={hrCompanyLogoUrl}
                        alt="Company Logo"
                        className="w-full h-full object-cover"
                        onError={() => setHrCompanyLogoUrl(null)}
                      />
                    ) : (
                      hrUserName ? hrUserName.slice(0, 2).toUpperCase() : "HR"
                    )}
                    <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-400 border-2 border-white rounded-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-white text-[15px] truncate leading-tight">
                      {hrUserName || "Recruiter"}
                    </h3>
                    <p className="text-amber-100 text-[12px] truncate mt-0.5 opacity-90">
                      {hrCompanyName || "WeGrow Partner"}
                    </p>
                    <Link
                      href="/hr/company"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex items-center gap-1 text-[11px] text-amber-200 hover:text-white font-medium mt-1 transition-colors"
                    >
                      Company profile <ChevronDown className="w-3 h-3 -rotate-90" />
                    </Link>
                  </div>
                </div>

                {/* Quick Post Job Button inside Mobile Drawer */}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    if (pathname === "/hr/dashboard") {
                      window.dispatchEvent(new CustomEvent("open-post-job"));
                    } else {
                      router.push("/hr/dashboard?action=post-job");
                    }
                  }}
                  className="mt-3.5 w-full bg-white text-[#FF6B00] hover:bg-amber-50 font-bold text-xs py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-98"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>+ Post New Job Opening</span>
                </button>
              </div>

              {/* ── DESKTOP BRAND HEADER ── */}
              <div className="hidden lg:flex items-center justify-between p-4 pb-2 border-b border-[#EEF1F7]/60">
                <span className="text-[11px] font-bold text-[#6B7694] uppercase tracking-wider">
                  Recruiter Menu
                </span>
              </div>

              {/* Menu items list */}
              <div className="p-3 sm:p-4 flex-1">
                <nav className="space-y-1">
                  {sidebarLinks.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      item.href === "/hr/dashboard"
                        ? pathname === "/hr/dashboard"
                        : pathname.startsWith(item.href);

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={(e) => {
                          setMobileMenuOpen(false);
                          if (item.actionKey === "post-job") {
                            if (pathname === "/hr/dashboard") {
                              e.preventDefault();
                              window.dispatchEvent(new CustomEvent("open-post-job"));
                            }
                          }
                          if (item.actionKey === "company-profile") {
                            if (pathname === "/hr/dashboard") {
                              e.preventDefault();
                              window.dispatchEvent(new CustomEvent("open-company-profile"));
                            }
                          }
                        }}
                        className={`flex items-center justify-between gap-2 px-3.5 min-h-[44px] py-2 rounded-xl text-[13.5px] font-medium transition-all ${
                          isActive
                            ? "bg-[#FFF0E6] text-[#FF6B00] font-semibold border-l-4 border-[#FF6B00] shadow-xs"
                            : "text-[#6B7694] hover:bg-[#F7F9FD] hover:text-[#0B1F4B]"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Icon
                            className={`w-5 h-5 shrink-0 transition-transform ${
                              isActive ? "text-[#FF6B00] scale-105" : "text-[#6B7694]"
                            }`}
                            strokeWidth={isActive ? 2.2 : 1.75}
                          />
                          <span className="leading-snug truncate">{item.label}</span>
                        </div>
                        {item.badge && (
                          <span className="bg-[#EF4444] text-white text-[11px] font-bold px-2 py-0.5 rounded-full leading-none shadow-xs">
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </nav>

                {/* Active Plan Summary Card */}
                {activePlan && (
                  <div className="mt-4 pt-3.5 border-t border-[#EEF1F7]">
                    <Link
                      href="/hr/packages"
                      onClick={() => setMobileMenuOpen(false)}
                      className={`block rounded-2xl p-3 border transition hover:shadow-xs ${planStyle.badgeBorder} bg-gradient-to-br ${planStyle.gradient}`}
                    >
                      <div className="flex items-center justify-between gap-1.5 mb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B7694]">
                          {t("employer.packages.activePlanLabel")}
                        </span>
                        <ShieldCheck className={`w-3.5 h-3.5 ${planStyle.accentText}`} />
                      </div>
                      <div className={`text-[13px] font-extrabold ${planStyle.accentText} leading-tight`}>
                        {activePlan.planLabel}
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] font-semibold text-[#6B7694]">
                        <span>{activePlan.jobsUsed}/{activePlan.maxJobPosts} Jobs</span>
                        <span>{activePlan.creditsUsed}/{activePlan.maxCandidateCredits} Credits</span>
                      </div>
                      <span className="mt-2 inline-block text-[11px] font-bold text-[#1E5BE0]">
                        {t("employer.packages.upgradeCta")} →
                      </span>
                    </Link>
                  </div>
                )}

                {/* Bottom "Need Support?" card */}
                <div className="mt-4 pt-4 border-t border-[#EEF1F7]">
                  <div className="bg-[#FFF0E6]/50 rounded-2xl p-3.5 text-center border border-[#FFE0CC]">
                    <div className="w-9 h-9 rounded-full bg-white shadow-xs flex items-center justify-center mx-auto mb-2 text-[#FF6B00]">
                      <Headphones className="w-4 h-4" strokeWidth={1.75} />
                    </div>
                    <h4 className="font-bold text-[13px] text-[#0B1F4B]">Campus Hiring Desk</h4>
                    <p className="text-[11px] text-[#6B7694] mt-0.5 leading-snug">
                      Customized drive assistance
                    </p>
                    <a
                      href="mailto:wegrowjobz@gmail.com?subject=Campus%20Hiring%20Drive%20Inquiry"
                      className="mt-2.5 w-full border-[1.5px] border-[#FF6B00] text-[#FF6B00] hover:bg-[#FF6B00] hover:text-white transition-colors text-[11px] font-semibold py-1.5 px-3 rounded-lg cursor-pointer active:scale-98 block text-center"
                    >
                      Contact Desk →
                    </a>
                  </div>

                  <button
                    onClick={handleLogout}
                    className="mt-3 w-full flex items-center justify-center gap-2 text-xs font-semibold text-[#EF4444] hover:bg-rose-50 py-2.5 rounded-xl transition-colors cursor-pointer active:scale-98"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={1.75} />
                    <span>{t("web.signOut")}</span>
                  </button>
                </div>
              </div>

              {/* Mobile Drawer Footer with App Info */}
              <div className="lg:hidden px-4 py-3 bg-[#F7F9FD] border-t border-[#EEF1F7] text-center">
                <p className="text-[10px] text-[#9BA5BB] font-medium">
                  WeGrow Recruiter • Android APK v2.4
                </p>
              </div>
            </aside>

            {/* ================= RIGHT SIDE CONTENT AREA (with clearance for bottom nav on mobile) ================= */}
            <div className="flex-1 flex flex-col min-w-0 min-h-[calc(100vh-52px)] sm:min-h-[calc(100vh-66px)] overflow-x-hidden pb-20 lg:pb-0">
              {children}
            </div>
          </div>

          {/* ============================================================== */}
          {/* 3. NATIVE APK MOBILE BOTTOM NAVIGATION (Home, Jobs, +Post, Candidates, Interviews) */}
          {/* ============================================================== */}
          <nav
            aria-label="Recruiter Mobile App Navigation"
            className={`lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-[#EEF1F7] px-2 pt-1.5 shadow-[0_-8px_30px_rgba(11,31,75,0.08)] pb-[max(0.6rem,env(safe-area-inset-bottom))] transition-transform duration-300 ease-in-out will-change-transform ${
              showBottomNav ? "translate-y-0" : "translate-y-[120%] pointer-events-none"
            }`}
          >
            <div className="grid grid-cols-5 max-w-md mx-auto items-center">
              {bottomNavLinks.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/hr/dashboard"
                    ? pathname === "/hr/dashboard"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={(e) => {
                      if (item.isAction) {
                        if (pathname === "/hr/dashboard") {
                          e.preventDefault();
                          window.dispatchEvent(new CustomEvent("open-post-job"));
                        }
                      }
                    }}
                    className={`flex flex-col items-center justify-center py-1 px-1 rounded-2xl transition-all duration-200 group relative active:scale-90 ${
                      item.isAction
                        ? "text-[#FF6B00]"
                        : isActive
                        ? "text-[#FF6B00]"
                        : "text-[#6B7694] hover:text-[#0B1F4B]"
                    }`}
                  >
                    <div
                      className={`relative w-11 h-8 flex items-center justify-center rounded-xl transition-all duration-200 ${
                        item.isAction
                          ? "bg-gradient-to-tr from-[#FF6B00] to-amber-500 text-white shadow-sm shadow-[#FF6B00]/30"
                          : isActive
                          ? "bg-[#FFF0E6] text-[#FF6B00] shadow-2xs"
                          : "group-hover:bg-[#F7F9FD]"
                      }`}
                    >
                      <Icon
                        className={`w-5 h-5 transition-transform duration-200 ${
                          isActive && !item.isAction ? "scale-105" : ""
                        }`}
                        strokeWidth={item.isAction ? 2.5 : isActive ? 2.3 : 1.75}
                      />
                      {/* Active pill dot */}
                      {isActive && !item.isAction && (
                        <span className="absolute -bottom-0.5 w-1.5 h-1.5 rounded-full bg-[#FF6B00]" />
                      )}
                    </div>
                    <span
                      className={`text-[10px] mt-0.5 tracking-tight transition-all duration-200 truncate max-w-full ${
                        item.isAction
                          ? "font-bold text-[#FF6B00]"
                          : isActive
                          ? "font-bold text-[#FF6B00]"
                          : "font-medium text-[#6B7694]"
                      }`}
                    >
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          </nav>
        </div>
      </HRShellContext.Provider>
    </AuthGuard>
  );
};

