"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { User, Building2, Menu, X } from "lucide-react";
import { LanguageButton } from "@/components/common/LanguageButton";
import { useLanguage } from "@/context/LanguageContext";

const NAV_LINKS = [
  { labelKey: "web.navHome", href: "/", hash: null },
  { labelKey: "web.navJobs", href: "/jobs", hash: null },
  { labelKey: "web.navAbout", href: "/about", hash: null },
  { labelKey: "web.navResources", href: "/resources", hash: null },
  { labelKey: "web.navCareerTips", href: "/career-tips", hash: null },
];

export const Header: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLanguage();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Smooth-scroll to a hash anchor; works both on homepage and when navigating from other pages
  const handleHashLink = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
      const hashIndex = href.indexOf("#");
      if (hashIndex === -1) return;

      const hash = href.slice(hashIndex + 1);
      const pagePath = href.slice(0, hashIndex) || "/";

      if (pathname === pagePath || pathname === "/") {
        e.preventDefault();
        const el = document.getElementById(hash);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      } else {
        e.preventDefault();
        router.push(href);
      }
    },
    [pathname, router]
  );

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash) {
      const hash = window.location.hash.slice(1);
      const tryScroll = () => {
        const el = document.getElementById(hash);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      };
      const t = setTimeout(tryScroll, 120);
      return () => clearTimeout(t);
    }
  }, [pathname]);

  const isLinkActive = (href: string, hash: string | null) => {
    if (hash) return false;
    if (href === "/jobs") {
      return pathname === "/jobs" || Boolean(pathname?.startsWith("/jobs/"));
    }
    return pathname === href;
  };

  return (
    <>
      <header
        className="sticky top-0 z-50 w-full bg-white border-b border-slate-200 h-[72px]"
        style={{ fontFamily: "'Poppins', sans-serif" }}
      >
        <div className="max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-4 sm:gap-6">
          {/* Left: WeGrow Jobz Logo */}
          <Link
            href="/"
            className="flex items-center shrink-0 transition-opacity duration-200 hover:opacity-90 focus:outline-none"
            aria-label="WeGrow Jobz Home"
          >
            <div className="relative w-[156px] sm:w-[168px] h-[44px]">
              <Image
                src="/wegrow-portal-logo.png"
                alt="WeGrow Jobz"
                fill
                className="object-contain object-left"
                priority
              />
            </div>
          </Link>

          {/* Center: Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-6 lg:gap-8" aria-label="Main Navigation">
            {NAV_LINKS.map((item) => {
              const isActive = isLinkActive(item.href, item.hash);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={(e) => (item.hash ? handleHashLink(e, item.href) : undefined)}
                  className={`relative py-1.5 text-[14px] whitespace-nowrap transition-colors duration-200 ${
                    isActive
                      ? "font-bold text-[#014E9C]"
                      : "font-medium text-[#0B1F4B] hover:text-[#014E9C]"
                  }`}
                >
                  <span>{t(item.labelKey)}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 w-full h-[2.5px] bg-[#014E9C] rounded-full"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right: Language Switcher + Candidate Login (outline) & HR Login (orange) */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <LanguageButton compact />

            <Link
              href="/student/login"
              className="inline-flex items-center gap-1.5 font-semibold text-[13px] text-[#014E9C] bg-white border-[1.5px] border-[#014E9C] rounded-[8px] px-4 py-2 whitespace-nowrap hover:bg-[#EEF4FD] transition-colors duration-200"
            >
              <User className="w-4 h-4" />
              <span>{t("web.candidateLogin")}</span>
            </Link>

            <Link
              href="/hr/login"
              className="inline-flex items-center gap-1.5 font-semibold text-[13px] text-white bg-[#F58220] border-[1.5px] border-[#F58220] rounded-[8px] px-4 py-2 whitespace-nowrap hover:bg-[#e07212] transition-colors duration-200"
            >
              <Building2 className="w-4 h-4" />
              <span>{t("web.hrLogin")}</span>
            </Link>
          </div>

          {/* Mobile: Quick Language Pill + Hamburger Button (< 768px) */}
          <div className="md:hidden flex items-center gap-2">
            <LanguageButton compact />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="flex items-center justify-center w-10 h-10 rounded-lg text-[#0B1F4B] hover:bg-slate-100 transition-colors border border-slate-200 cursor-pointer"
              aria-label="Toggle Menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5 text-[#F58220]" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Backdrop */}
      <div
        className={`fixed inset-0 bg-[#0B1F4B]/60 backdrop-blur-xs z-[99] md:hidden transition-opacity duration-300 ease-in-out ${
          mobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setMobileMenuOpen(false)}
      />

      {/* Mobile Navigation Drawer */}
      <aside
        className={`fixed top-0 left-0 bottom-0 z-[100] w-[290px] max-w-[85vw] bg-white shadow-2xl flex flex-col overflow-y-auto p-5 md:hidden transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{ fontFamily: "'Poppins', sans-serif" }}
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 shrink-0">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="inline-block"
            aria-label="WeGrow Jobz Home"
          >
            <div className="relative w-36 h-9">
              <Image
                src="/wegrow-portal-logo.png"
                alt="WeGrow Jobz"
                fill
                className="object-contain object-left"
              />
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="p-2 rounded-lg text-slate-500 hover:text-[#0B1F4B] hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex flex-col space-y-1 mt-4" aria-label="Mobile Navigation">
          {NAV_LINKS.map((item) => {
            const isActive = isLinkActive(item.href, item.hash);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  setMobileMenuOpen(false);
                  if (item.hash) handleHashLink(e, item.href);
                }}
                className={`flex items-center justify-between px-3.5 py-3 rounded-lg text-[14px] transition-colors cursor-pointer ${
                  isActive
                    ? "bg-[#EEF4FD] text-[#014E9C] font-bold"
                    : "text-[#0B1F4B] font-medium hover:bg-slate-50 hover:text-[#014E9C]"
                }`}
              >
                <span>{t(item.labelKey)}</span>
                {isActive && <span className="w-2 h-2 rounded-full bg-[#014E9C]" />}
              </Link>
            );
          })}
        </nav>

        <div className="pt-4 mt-4 border-t border-slate-200 space-y-2.5">
          <div className="flex items-center justify-between px-1 pb-1">
            <span className="text-xs font-semibold text-slate-500">{t("settings.languageRegionTitle")}</span>
            <LanguageButton compact />
          </div>

          <Link
            href="/student/login"
            onClick={() => setMobileMenuOpen(false)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border-[1.5px] border-[#014E9C] text-[#014E9C] font-semibold text-[13px] hover:bg-[#EEF4FD] transition-colors"
          >
            <User className="w-4 h-4" />
            <span>{t("web.candidateLogin")}</span>
          </Link>

          <Link
            href="/hr/login"
            onClick={() => setMobileMenuOpen(false)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#F58220] text-white font-semibold text-[13px] hover:bg-[#e07212] transition-colors"
          >
            <Building2 className="w-4 h-4" />
            <span>{t("web.hrLogin")}</span>
          </Link>
        </div>
      </aside>
    </>
  );
};

export default Header;
