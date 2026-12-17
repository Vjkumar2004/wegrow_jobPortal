"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Sparkles,
  X,
  Bookmark,
  Eye,
  MapPin,
  Briefcase,
  IndianRupee,
  Flame,
  CheckCircle2,
  Trophy,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Building2,
} from "lucide-react";
import type { Job } from "@/types";
import { formatSalary, getCompanyLogoProxyUrl, getCompanyLogoUrl } from "@/lib/utils";
import { useLanguage } from "@/context/LanguageContext";

interface DailyJobDiscoveryModalProps {
  visible: boolean;
  onClose: () => void;
  jobs: Job[];
  savedJobIds: Set<string>;
  onSaveJob: (job: Job) => void;
  onViewJob: (job: Job) => void;
  onExploreAllJobs: () => void;
  onViewSavedJobs: () => void;
}

const MAX_VISIBLE_STACK = 5;
const SWIPE_THRESHOLD = 95;

export function DailyJobDiscoveryModal({
  visible,
  onClose,
  jobs,
  savedJobIds,
  onSaveJob,
  onViewJob,
  onExploreAllJobs,
  onViewSavedJobs,
}: DailyJobDiscoveryModalProps) {
  const { t } = useLanguage();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [savedInSessionCount, setSavedInSessionCount] = useState(0);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [flyDirection, setFlyDirection] = useState<"left" | "right" | null>(null);

  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const animatingRef = useRef(false);

  // Reset deck state whenever modal opens
  useEffect(() => {
    if (visible) {
      setCurrentIndex(0);
      setSavedInSessionCount(0);
      setDragOffset({ x: 0, y: 0 });
      setIsDragging(false);
      setFlyDirection(null);
      animatingRef.current = false;
    }
  }, [visible]);

  const activeJob = jobs[currentIndex];
  const isCompleted = currentIndex >= jobs.length || jobs.length === 0;

  const triggerSwipe = useCallback(
    (direction: "left" | "right") => {
      if (animatingRef.current || !jobs[currentIndex]) return;
      animatingRef.current = true;
      setIsDragging(false);
      setFlyDirection(direction);

      const currentJob = jobs[currentIndex];
      if (direction === "right" && currentJob) {
        onSaveJob(currentJob);
        setSavedInSessionCount((prev) => prev + 1);
      }

      setTimeout(() => {
        setFlyDirection(null);
        setDragOffset({ x: 0, y: 0 });
        setCurrentIndex((prev) => prev + 1);
        animatingRef.current = false;
      }, 220);
    },
    [currentIndex, jobs, onSaveJob]
  );

  // Keyboard shortcuts (Left = Skip, Right = Save, Esc = Close)
  useEffect(() => {
    if (!visible) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (!isCompleted && activeJob) {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          triggerSwipe("left");
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          triggerSwipe("right");
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [visible, isCompleted, activeJob, onClose, triggerSwipe]);

  if (!visible) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (animatingRef.current || isCompleted) return;
    // Ignore button clicks inside the card if any
    if ((e.target as HTMLElement).closest("button, a")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current || animatingRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = (e.clientY - dragStartRef.current.y) * 0.3;
    setDragOffset({ x: dx, y: dy });
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    dragStartRef.current = null;
    if (dragOffset.x > SWIPE_THRESHOLD) {
      triggerSwipe("right");
    } else if (dragOffset.x < -SWIPE_THRESHOLD) {
      triggerSwipe("left");
    } else {
      setDragOffset({ x: 0, y: 0 });
    }
  };

  const visibleCards = jobs
    .slice(currentIndex, currentIndex + MAX_VISIBLE_STACK)
    .map((job, idx) => ({ job, offset: idx }))
    .reverse();

  const saveOpacity =
    flyDirection === "right"
      ? 1
      : Math.max(0, Math.min(1, dragOffset.x / SWIPE_THRESHOLD));
  const skipOpacity =
    flyDirection === "left"
      ? 1
      : Math.max(0, Math.min(1, -dragOffset.x / SWIPE_THRESHOLD));

  const renderCardBody = (job: Job, isTopCard: boolean) => {
    const compName = job.subCompanyName?.trim() || job.company?.name || "WeGrow Partner";
    const logoUrl = getCompanyLogoUrl(job.company, job.company?.id);
    const skillsList = (job.skills || []).filter(Boolean).slice(0, 4);

    return (
      <div className="relative h-full flex flex-col justify-between p-5 sm:p-6 select-none">
        {isTopCard && (
          <>
            {/* SAVE Stamp */}
            <div
              style={{ opacity: saveOpacity }}
              className="pointer-events-none absolute top-5 right-5 z-20 px-3 py-1 rounded-lg border-2 border-emerald-500 bg-emerald-50/95 text-emerald-600 font-black text-xs tracking-wider uppercase flex items-center gap-1 rotate-12 shadow-sm transition-opacity"
            >
              <Bookmark className="w-3.5 h-3.5 fill-emerald-600" />
              {t("dailyDiscovery.saveStamp")}
            </div>
            {/* SKIP Stamp */}
            <div
              style={{ opacity: skipOpacity }}
              className="pointer-events-none absolute top-5 left-5 z-20 px-3 py-1 rounded-lg border-2 border-rose-500 bg-rose-50/95 text-rose-600 font-black text-xs tracking-wider uppercase flex items-center gap-1 -rotate-12 shadow-sm transition-opacity"
            >
              <X className="w-3.5 h-3.5 stroke-[2.5]" />
              {t("dailyDiscovery.skipStamp")}
            </div>
          </>
        )}

        <div>
          {/* Company Header */}
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 p-1.5 flex items-center justify-center shrink-0 shadow-xs overflow-hidden">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt={compName}
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    const target = e.currentTarget as HTMLImageElement;
                    const proxy = job.company?.id ? getCompanyLogoProxyUrl(job.company.id) : "";
                    if (proxy && target.src !== proxy) {
                      target.src = proxy;
                      return;
                    }
                    target.style.display = "none";
                  }}
                />
              ) : (
                <Building2 className="w-5 h-5 text-[#1E5BE0]" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-[#0B1F4B] truncate">
                  {compName}
                </span>
                <CheckCircle2 className="w-4 h-4 text-[#1E5BE0] shrink-0" />
              </div>
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">
                  {job.location || "India"} • {job.workMode || "On-site"}
                </span>
              </p>
            </div>

            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-50 border border-orange-200/80 text-orange-600 text-[11px] font-bold shrink-0">
              <Flame className="w-3 h-3 fill-orange-500 text-orange-500" />
              {t("dailyDiscovery.hotPick")}
            </span>
          </div>

          {/* Job Title */}
          <h3 className="text-lg sm:text-xl font-extrabold text-[#0B1F4B] leading-snug line-clamp-2 mb-3">
            {job.title}
          </h3>

          {/* Salary & Type Pills */}
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200/60 text-emerald-700 text-xs font-bold">
              <IndianRupee className="w-3.5 h-3.5" />
              {formatSalary(
                job.salaryMin,
                job.salaryMax,
                job.salaryCurrency || "INR",
                job.salaryPeriod
              )}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
              <Briefcase className="w-3.5 h-3.5 text-slate-500" />
              {job.jobType || "Full Time"}
            </span>
            {job.experience && (
              <span className="inline-flex items-center px-2.5 py-1.5 rounded-lg bg-blue-50 text-[#1E5BE0] text-xs font-semibold">
                {job.experience}
              </span>
            )}
          </div>

          {/* Key Skills */}
          {skillsList.length > 0 && (
            <div className="mb-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                {t("dailyDiscovery.keySkills")}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {skillsList.map((skill, idx) => (
                  <span
                    key={`${skill}-${idx}`}
                    className="px-2.5 py-1 rounded-md bg-[#E8F0FF] text-[#1E5BE0] text-[11px] font-semibold"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Description */}
          <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed line-clamp-3">
            {job.description || t("dailyDiscovery.defaultDesc")}
          </p>
        </div>

        {/* Swipe Hint Footer */}
        <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold">
          <span className="flex items-center gap-1 text-slate-400">
            <ArrowLeft className="w-3.5 h-3.5" />
            {t("dailyDiscovery.swipeSkip")}
          </span>
          <span className="h-3 w-px bg-slate-200" />
          <span className="flex items-center gap-1 text-emerald-600">
            {t("dailyDiscovery.swipeSave")}
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Daily Top ${jobs.length} Picks`}
    >
      <div className="w-full max-w-[430px] flex flex-col justify-between gap-4">
        {/* Top Header */}
        <div className="flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
              <Sparkles className="w-4.5 h-4.5 text-amber-500" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold leading-tight">
                {t("dailyDiscovery.title", { count: jobs.length })}
              </h2>
              <p className="text-xs text-slate-300 font-medium">
                {isCompleted
                  ? t("dailyDiscovery.allCaughtUpToday")
                  : t("dailyDiscovery.cardOf", {
                      current: Math.min(currentIndex + 1, jobs.length),
                      total: jobs.length,
                    })}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close daily picks"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 5-Slide Progress Bar */}
        {jobs.length > 0 && !isCompleted && (
          <div className="flex items-center gap-1.5">
            {jobs.map((job, idx) => (
              <button
                key={job.id}
                type="button"
                aria-label={`Go to slide ${idx + 1}`}
                onClick={() => {
                  if (!animatingRef.current) setCurrentIndex(idx);
                }}
                className={`h-1.5 flex-1 rounded-full transition-all cursor-pointer ${
                  idx === currentIndex
                    ? "bg-amber-400"
                    : idx < currentIndex
                    ? "bg-emerald-400"
                    : "bg-white/25 hover:bg-white/40"
                }`}
              />
            ))}
          </div>
        )}

        {/* Layered 5-Card Deck / Completion Screen */}
        <div className="relative h-[430px] sm:h-[450px] w-full flex items-center justify-center">
          {isCompleted ? (
            <div className="w-full h-full bg-white rounded-3xl p-6 sm:p-8 flex flex-col items-center justify-center text-center shadow-2xl border border-slate-100">
              <div className="w-18 h-18 rounded-full bg-amber-100 flex items-center justify-center mb-4">
                <Trophy className="w-9 h-9 text-amber-500" />
              </div>

              <h3 className="text-xl font-extrabold text-[#0B1F4B] mb-1.5">
                {t("dailyDiscovery.allCaughtUpTitle")} 🎉
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 max-w-xs mb-6">
                {savedInSessionCount > 0
                  ? t("dailyDiscovery.savedSummary", { count: savedInSessionCount })
                  : t("dailyDiscovery.noSavedSummary")}
              </p>

              <div className="w-full space-y-2.5">
                {savedInSessionCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onViewSavedJobs();
                    }}
                    className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer shadow-sm"
                  >
                    <Bookmark className="w-4 h-4 fill-white" />
                    {t("dailyDiscovery.viewSavedJobs")}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onExploreAllJobs();
                  }}
                  className="w-full py-3 rounded-xl bg-[#E8F0FF] hover:bg-[#dce8ff] text-[#1E5BE0] text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Briefcase className="w-4 h-4" />
                  {t("dailyDiscovery.exploreAllJobs")}
                </button>

                <div className="flex items-center justify-center gap-4 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentIndex(0);
                      setSavedInSessionCount(0);
                    }}
                    className="text-xs font-semibold text-slate-500 hover:text-[#1E5BE0] flex items-center gap-1 transition cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {t("web.reviewAgain")}
                  </button>
                  <span className="text-slate-300">•</span>
                  <button
                    type="button"
                    onClick={onClose}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition cursor-pointer"
                  >
                    {t("web.backToDashboard")}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="relative w-full h-full">
              {visibleCards.map(({ job, offset }) => {
                const isTopCard = offset === 0;
                const scale = 1 - offset * 0.04;
                const translateY = offset * 14;
                const opacity = Math.max(0.55, 1 - offset * 0.12);

                const topCardTransform = flyDirection
                  ? `translate(${flyDirection === "right" ? 420 : -420}px, 24px) rotate(${
                      flyDirection === "right" ? 14 : -14
                    }deg)`
                  : `translate(${dragOffset.x}px, ${dragOffset.y}px) rotate(${Math.max(
                      -12,
                      Math.min(12, dragOffset.x / 18)
                    )}deg)`;

                return (
                  <div
                    key={job.id}
                    onPointerDown={isTopCard ? handlePointerDown : undefined}
                    onPointerMove={isTopCard ? handlePointerMove : undefined}
                    onPointerUp={isTopCard ? handlePointerUp : undefined}
                    onPointerCancel={isTopCard ? handlePointerUp : undefined}
                    style={{
                      zIndex: MAX_VISIBLE_STACK - offset + 10,
                      opacity: isTopCard ? (flyDirection ? 0 : 1) : opacity,
                      transform: isTopCard
                        ? topCardTransform
                        : `translateY(${translateY}px) scale(${scale})`,
                      transition: isTopCard
                        ? isDragging
                          ? "none"
                          : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease"
                        : "transform 220ms ease, opacity 220ms ease",
                      touchAction: isTopCard ? "none" : "auto",
                    }}
                    className={`absolute inset-0 bg-white rounded-3xl shadow-2xl border-2 overflow-hidden ${
                      isTopCard
                        ? dragOffset.x > 30
                          ? "border-emerald-300 cursor-grab active:cursor-grabbing"
                          : dragOffset.x < -30
                          ? "border-rose-300 cursor-grab active:cursor-grabbing"
                          : "border-slate-100 cursor-grab active:cursor-grabbing"
                        : "border-slate-200/80 pointer-events-none"
                    }`}
                  >
                    {renderCardBody(job, isTopCard)}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Action Controls */}
        {!isCompleted && activeJob && (
          <div className="flex items-center justify-center gap-4 pt-2">
            {/* Skip */}
            <button
              type="button"
              onClick={() => triggerSwipe("left")}
              aria-label="Skip job"
              className="w-13 h-13 rounded-full bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-600 shadow-lg flex items-center justify-center transition active:scale-95 cursor-pointer"
              title="Skip (Left Arrow)"
            >
              <X className="w-6 h-6 stroke-[2.25]" />
            </button>

            {/* View Details */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onViewJob(activeJob);
              }}
              className="px-5 py-3 rounded-full bg-white hover:bg-blue-50 text-[#1E5BE0] text-sm font-bold shadow-lg flex items-center gap-2 transition active:scale-95 cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              {t("common.viewDetails")}
            </button>

            {/* Save / Bookmark */}
            <button
              type="button"
              onClick={() => triggerSwipe("right")}
              aria-label="Save job"
              className={`w-13 h-13 rounded-full shadow-lg flex items-center justify-center text-white transition active:scale-95 cursor-pointer ${
                savedJobIds.has(activeJob.id)
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-[#1E5BE0] hover:bg-[#1548b8]"
              }`}
              title="Save (Right Arrow)"
            >
              <Bookmark
                className={`w-5.5 h-5.5 ${savedJobIds.has(activeJob.id) ? "fill-white" : ""}`}
              />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
