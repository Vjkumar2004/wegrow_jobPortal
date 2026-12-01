"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Bell,
  Send,
  Users,
  UserCheck,
  Smartphone,
  Search,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  Clock,
  Sparkles,
  Check,
  Briefcase,
  ShieldCheck,
} from "lucide-react";
import {
  adminService,
  NotificationStudentRecipient,
  PushNotificationHistoryItem,
} from "@/services/admin.service";
import { jobsService } from "@/services/jobs.service";
import { Job } from "@/types";

const PRESET_TEMPLATES = [
  {
    label: "New Job Alert",
    type: "JOB_ALERT" as const,
    title: "New Verified Jobs Open Now!",
    message: "Fresh vacancies have just been posted on WeGrow Jobz. Open the app and apply early!",
    screen: "/(student)/jobs",
  },
  {
    label: "Job Fair Drive",
    type: "SYSTEM_ANNOUNCEMENT" as const,
    title: "WeGrow Mega Job Fair 2026",
    message: "Don't miss top recruiters hiring freshers & experienced candidates. Check details now!",
    screen: "/notifications",
  },
  {
    label: "Profile Reminder",
    type: "SYSTEM_ANNOUNCEMENT" as const,
    title: "Complete Your Profile for 3x Interviews",
    message: "Upload your latest resume and skills to get shortlisted faster by top HR recruiters.",
    screen: "/(student)/profile",
  },
];

const SCREEN_OPTIONS = [
  { label: "Notifications Inbox", value: "/notifications" },
  { label: "Browse All Jobs", value: "/(student)/jobs" },
  { label: "Specific Job Opening", value: "SPECIFIC_JOB" },
  { label: "My Applications", value: "/(student)/applications" },
  { label: "Upcoming Interviews", value: "/(student)/interviews" },
  { label: "My Profile", value: "/(student)/profile" },
];

function formatDateTime(dateStr?: string) {
  if (!dateStr) return "—";
  try {
    return new Date(dateStr).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}

export default function AdminNotificationsPage() {
  // Audience & Stats
  const [stats, setStats] = useState({
    totalActiveStudents: 0,
    pushEnabledCount: 0,
    firebaseConfigured: true,
  });
  const [students, setStudents] = useState<NotificationStudentRecipient[]>([]);
  const [loadingAudience, setLoadingAudience] = useState(true);
  const [studentSearch, setStudentSearch] = useState("");
  const [onlyPushReady, setOnlyPushReady] = useState(false);

  // Target selection
  const [targetMode, setTargetMode] = useState<"ALL" | "SPECIFIC">("ALL");
  const [selectedUsers, setSelectedUsers] = useState<NotificationStudentRecipient[]>([]);

  // Composer fields
  const [notificationType, setNotificationType] = useState<
    "SYSTEM_ANNOUNCEMENT" | "JOB_ALERT"
  >("SYSTEM_ANNOUNCEMENT");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [screenOption, setScreenOption] = useState("/notifications");
  const [selectedJobId, setSelectedJobId] = useState("");
  const [jobs, setJobs] = useState<Job[]>([]);

  // History & Status
  const [history, setHistory] = useState<PushNotificationHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: "success" | "error";
    text: string;
    details?: string;
  } | null>(null);

  const loadAudience = useCallback(async (searchQuery?: string) => {
    setLoadingAudience(true);
    try {
      const data = await adminService.getNotificationAudience(searchQuery);
      setStats(data.stats);
      setStudents(data.students);
    } finally {
      setLoadingAudience(false);
    }
  }, []);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const items = await adminService.getPushNotificationHistory();
      setHistory(items);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    loadAudience();
    loadHistory();
    jobsService
      .getJobs({ limit: 50 })
      .then((list) => setJobs(list))
      .catch(() => {});
  }, [loadAudience, loadHistory]);

  // Debounced server search when searching particular users
  useEffect(() => {
    if (targetMode !== "SPECIFIC") return;
    const t = setTimeout(() => {
      loadAudience(studentSearch);
    }, 300);
    return () => clearTimeout(t);
  }, [studentSearch, targetMode, loadAudience]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return students.filter((s) => {
      if (onlyPushReady && !s.hasFcmToken) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.phone || "").toLowerCase().includes(q)
      );
    });
  }, [students, studentSearch, onlyPushReady]);

  const toggleSelectUser = (student: NotificationStudentRecipient) => {
    setSelectedUsers((prev) => {
      const exists = prev.some((u) => u.userId === student.userId);
      if (exists) {
        return prev.filter((u) => u.userId !== student.userId);
      }
      return [...prev, student];
    });
  };

  const applyPreset = (preset: (typeof PRESET_TEMPLATES)[number]) => {
    setNotificationType(preset.type);
    setTitle(preset.title);
    setMessage(preset.message);
    setScreenOption(preset.screen);
    setSelectedJobId("");
  };

  const handleSend = async () => {
    setStatusBanner(null);

    if (!title.trim()) {
      setStatusBanner({ type: "error", text: "Please enter a notification title." });
      return;
    }
    if (!message.trim()) {
      setStatusBanner({ type: "error", text: "Please enter a notification message." });
      return;
    }
    if (targetMode === "SPECIFIC" && selectedUsers.length === 0) {
      setStatusBanner({
        type: "error",
        text: "Please select at least one particular user from the student list.",
      });
      return;
    }
    if (screenOption === "SPECIFIC_JOB" && !selectedJobId) {
      setStatusBanner({
        type: "error",
        text: "Please select which Job Opening should open when the user taps the notification.",
      });
      return;
    }

    if (targetMode === "ALL") {
      const confirmed = window.confirm(
        `Send push notification "${title.trim()}" to ALL ${stats.totalActiveStudents} active students (${stats.pushEnabledCount} mobile devices)?`
      );
      if (!confirmed) return;
    }

    setSending(true);
    try {
      const resolvedScreen =
        screenOption === "SPECIFIC_JOB"
          ? `/(student)/jobs/${selectedJobId}`
          : screenOption;

      const res = await adminService.sendPushNotification({
        targetMode,
        userIds: targetMode === "SPECIFIC" ? selectedUsers.map((u) => u.userId) : undefined,
        title: title.trim(),
        message: message.trim(),
        type: notificationType,
        screen: resolvedScreen,
        jobId: screenOption === "SPECIFIC_JOB" ? selectedJobId : undefined,
      });

      const d = res.data;
      setStatusBanner({
        type: "success",
        text: res.message || "Notification dispatched successfully!",
        details: d
          ? `In-App Saved: ${d.inAppCreated} | Mobile Push Tokens: ${d.pushTokensFound} | Delivered: ${d.pushSuccessCount} | Failed: ${d.pushFailureCount}`
          : undefined,
      });

      setTitle("");
      setMessage("");
      if (targetMode === "SPECIFIC") {
        setSelectedUsers([]);
      }
      loadHistory();
    } catch (err: any) {
      setStatusBanner({
        type: "error",
        text:
          err?.response?.data?.message ||
          "Failed to send push notification. Please check backend connection.",
      });
    } finally {
      setSending(false);
    }
  };

  const selectedPushReadyCount = useMemo(
    () => selectedUsers.filter((u) => u.hasFcmToken).length,
    [selectedUsers]
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-[#014E9C] text-[11px] font-bold uppercase tracking-wider mb-2 border border-blue-100">
            <Bell className="w-3.5 h-3.5" />
            <span>Mobile Push &amp; In-App Broadcast</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F4B] tracking-tight">
            Push Notifications Studio
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Send real-time Firebase mobile notifications and in-app alerts to all students or particular users.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            loadAudience(studentSearch);
            loadHistory();
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-[#0B1F4B] hover:border-[#014E9C] transition cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingAudience ? "animate-spin" : ""}`} />
          <span>Refresh Stats</span>
        </button>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-center gap-4 shadow-2xs">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#014E9C] flex items-center justify-center shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Active Students
            </p>
            <p className="text-2xl font-extrabold text-[#0B1F4B]">
              {loadingAudience && stats.totalActiveStudents === 0 ? "..." : stats.totalActiveStudents}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-center gap-4 shadow-2xs">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Smartphone className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Mobile Push Ready
            </p>
            <p className="text-2xl font-extrabold text-[#0B1F4B]">
              {loadingAudience && stats.pushEnabledCount === 0 ? "..." : stats.pushEnabledCount}
            </p>
            <p className="text-[11px] text-emerald-600 font-medium">
              Devices with active FCM token
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex items-center gap-4 shadow-2xs">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
              stats.firebaseConfigured
                ? "bg-orange-50 text-[#F58220]"
                : "bg-rose-50 text-rose-600"
            }`}
          >
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Firebase FCM Engine
            </p>
            <p className="text-base font-extrabold text-[#0B1F4B] mt-0.5">
              {stats.firebaseConfigured ? "Connected & Ready" : "Not Configured"}
            </p>
            <p className="text-[11px] text-slate-500 font-medium">
              Android High Priority Channel
            </p>
          </div>
        </div>
      </div>

      {/* Status Alert Banner */}
      {statusBanner && (
        <div
          className={`p-4 rounded-2xl border flex items-start gap-3 ${
            statusBanner.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {statusBanner.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold">{statusBanner.text}</p>
            {statusBanner.details && (
              <p className="text-xs mt-1 font-medium opacity-90">{statusBanner.details}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Grid: Composer (8 cols) + Live Mobile Preview (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Notification Composer */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-7 space-y-6 shadow-2xs">
          {/* 1. Target Audience Selector */}
          <div>
            <label className="block text-xs font-bold text-[#0B1F4B] uppercase tracking-wider mb-3">
              1. Select Target Audience
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTargetMode("ALL")}
                className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer flex items-start gap-3 ${
                  targetMode === "ALL"
                    ? "border-[#014E9C] bg-blue-50/50"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                    targetMode === "ALL"
                      ? "bg-[#014E9C] text-white"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#0B1F4B]">All Mobile Users</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Send to all {stats.totalActiveStudents} students ({stats.pushEnabledCount} push devices)
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTargetMode("SPECIFIC")}
                className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer flex items-start gap-3 ${
                  targetMode === "SPECIFIC"
                    ? "border-[#F58220] bg-orange-50/50"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                    targetMode === "SPECIFIC"
                      ? "bg-[#F58220] text-white"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#0B1F4B]">Particular User(s)</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Search &amp; pick specific student(s) by name, email, or phone
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Particular User Picker Drawer/Box */}
          {targetMode === "SPECIFIC" && (
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0B1F4B]">
                  Choose Particular Student(s) ({selectedUsers.length} selected &bull;{" "}
                  {selectedPushReadyCount} push-ready)
                </span>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyPushReady}
                    onChange={(e) => setOnlyPushReady(e.target.checked)}
                    className="rounded accent-[#014E9C]"
                  />
                  <span>Show only Mobile Push Ready</span>
                </label>
              </div>

              {/* Selected User Chips */}
              {selectedUsers.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedUsers.map((u) => (
                    <span
                      key={u.userId}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#014E9C] text-white text-xs font-semibold"
                    >
                      <span>{u.name || u.email}</span>
                      {u.hasFcmToken && (
                        <Smartphone className="w-3 h-3 text-emerald-300" aria-label="Mobile Push Ready" />
                      )}
                      <button
                        type="button"
                        onClick={() => toggleSelectUser(u)}
                        className="hover:text-amber-300 cursor-pointer"
                        aria-label={`Remove ${u.name}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Search Input */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Search student by name, email, or phone number..."
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-[#0B1F4B] outline-none focus:border-[#014E9C]"
                />
              </div>

              {/* Student Checklist */}
              <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 bg-white rounded-lg border border-slate-200">
                {loadingAudience ? (
                  <p className="p-4 text-xs text-slate-400 text-center">Loading students...</p>
                ) : filteredStudents.length === 0 ? (
                  <p className="p-4 text-xs text-slate-400 text-center">
                    No matching students found.
                  </p>
                ) : (
                  filteredStudents.map((s) => {
                    const isSelected = selectedUsers.some((u) => u.userId === s.userId);
                    return (
                      <button
                        key={s.userId}
                        type="button"
                        onClick={() => toggleSelectUser(s)}
                        className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-blue-50/40 transition cursor-pointer ${
                          isSelected ? "bg-blue-50/70" : ""
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                              isSelected
                                ? "bg-[#014E9C] border-[#014E9C] text-white"
                                : "border-slate-300 bg-white"
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#0B1F4B] truncate">
                              {s.name || "Unnamed Student"}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {s.email} {s.phone ? `• ${s.phone}` : ""}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                            s.hasFcmToken
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {s.hasFcmToken ? "Mobile Push Ready" : "In-App Only"}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Quick Presets */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-3.5 h-3.5 text-[#F58220]" />
              <span className="text-xs font-bold text-slate-600">Quick Templates:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {PRESET_TEMPLATES.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-[#014E9C] text-xs font-semibold text-slate-700 transition cursor-pointer border border-transparent hover:border-blue-200"
                >
                  + {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Notification Type & Content */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#0B1F4B] mb-1.5">
                  Notification Category
                </label>
                <select
                  value={notificationType}
                  onChange={(e) =>
                    setNotificationType(
                      e.target.value as "SYSTEM_ANNOUNCEMENT" | "JOB_ALERT"
                    )
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#0B1F4B] bg-white outline-none focus:border-[#014E9C]"
                >
                  <option value="SYSTEM_ANNOUNCEMENT">System Announcement</option>
                  <option value="JOB_ALERT">Job Alert / Drive Update</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0B1F4B] mb-1.5">
                  On-Tap Mobile Action (Open Screen)
                </label>
                <select
                  value={screenOption}
                  onChange={(e) => setScreenOption(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#0B1F4B] bg-white outline-none focus:border-[#014E9C]"
                >
                  {SCREEN_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {screenOption === "SPECIFIC_JOB" && (
              <div>
                <label className="block text-xs font-bold text-[#0B1F4B] mb-1.5">
                  Select Target Job Opening
                </label>
                <div className="relative">
                  <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={selectedJobId}
                    onChange={(e) => setSelectedJobId(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#0B1F4B] bg-white outline-none focus:border-[#014E9C]"
                  >
                    <option value="">-- Choose Published Job --</option>
                    {jobs.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.title} — {j.company.name} ({j.location})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-[#0B1F4B]">
                  Notification Title *
                </label>
                <span className="text-[11px] text-slate-400">{title.length}/80</span>
              </div>
              <input
                type="text"
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Mega Walk-In Interview in Sivakasi Tomorrow!"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-[#0B1F4B] outline-none focus:border-[#014E9C] focus:ring-2 focus:ring-[#014E9C]/10"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-[#0B1F4B]">
                  Notification Message *
                </label>
                <span className="text-[11px] text-slate-400">{message.length}/240</span>
              </div>
              <textarea
                rows={4}
                maxLength={240}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a short, clear message that appears on the student's mobile lock screen..."
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-[#0B1F4B] outline-none focus:border-[#014E9C] focus:ring-2 focus:ring-[#014E9C]/10 resize-none"
              />
            </div>
          </div>

          {/* Send Action */}
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              {targetMode === "ALL"
                ? `Will notify ${stats.totalActiveStudents} students (${stats.pushEnabledCount} mobile devices)`
                : `Will notify ${selectedUsers.length} selected student(s) (${selectedPushReadyCount} mobile devices)`}
            </p>
            <button
              type="button"
              onClick={handleSend}
              disabled={sending}
              className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-[#014E9C] hover:bg-[#013C78] text-white text-sm font-bold transition shadow-md disabled:opacity-60 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{sending ? "Sending Push..." : "Send Notification"}</span>
            </button>
          </div>
        </div>

        {/* RIGHT: Live Mobile Preview */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
            <h3 className="text-sm font-bold text-[#0B1F4B] mb-1">
              Mobile Notification Preview
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              How it appears on the user’s phone notification tray:
            </p>

            {/* Simulated Android Phone Lock Screen Card */}
            <div className="rounded-2xl bg-gradient-to-br from-[#0B1F4B] via-[#132F6B] to-[#014E9C] p-4 shadow-inner">
              <div className="text-center text-white/80 text-[11px] font-medium mb-3">
                11:45 AM &bull; Lock Screen
              </div>

              <div className="bg-white/95 backdrop-blur-md rounded-2xl p-3.5 shadow-lg space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <div className="flex items-center gap-1.5 font-bold text-[#014E9C]">
                    <span className="w-4 h-4 rounded-full bg-[#014E9C] text-white flex items-center justify-center text-[9px] font-extrabold">
                      W
                    </span>
                    <span>WeGrow Jobz</span>
                  </div>
                  <span>now</span>
                </div>

                <p className="text-[13px] font-bold text-[#0B1F4B] leading-snug break-words">
                  {title.trim() || "Your notification title will appear here"}
                </p>
                <p className="text-[12px] text-slate-600 leading-snug break-words">
                  {message.trim() ||
                    "Your message body appears here on the candidate's Android device."}
                </p>
              </div>
            </div>

            <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200/70 text-[11px] text-amber-900 leading-relaxed">
              <strong>Note:</strong> Push notifications arrive on devices with the{" "}
              <strong>WeGrow Jobz Android App (APK / Play Store build)</strong> installed &amp; logged in. Every sent notification is also saved in the student’s in-app Notification Inbox.
            </div>
          </div>
        </div>
      </div>

      {/* Sent Push History Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#014E9C]" />
            <h2 className="text-base font-bold text-[#0B1F4B]">
              Recent Push Notification History
            </h2>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Last {history.length} dispatches
          </span>
        </div>

        {loadingHistory ? (
          <p className="text-xs text-slate-400 py-8 text-center">Loading history...</p>
        ) : history.length === 0 ? (
          <p className="text-xs text-slate-400 py-8 text-center">
            No manual push notifications have been dispatched yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                  <th className="py-3 px-3 font-bold">Title &amp; Message</th>
                  <th className="py-3 px-3 font-bold">Audience</th>
                  <th className="py-3 px-3 font-bold">Mobile Delivery</th>
                  <th className="py-3 px-3 font-bold">Sent At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {history.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3 max-w-md">
                      <p className="font-bold text-[#0B1F4B]">{item.title}</p>
                      <p className="text-slate-500 line-clamp-2 mt-0.5">{item.message}</p>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          item.targetMode === "ALL"
                            ? "bg-blue-50 text-[#014E9C]"
                            : "bg-orange-50 text-[#F58220]"
                        }`}
                      >
                        {item.targetMode === "ALL"
                          ? `All Students (${item.totalRecipients})`
                          : `Particular (${item.totalRecipients})`}
                      </span>
                      {item.targetMode === "SPECIFIC" && item.targetPreview.length > 0 && (
                        <p className="text-[11px] text-slate-500 mt-1 truncate max-w-[200px]">
                          {item.targetPreview.join(", ")}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2 font-semibold">
                        <span className="text-emerald-600">
                          {item.pushSuccessCount} delivered
                        </span>
                        <span className="text-slate-300">/</span>
                        <span className="text-slate-500">
                          {item.pushTokensFound} tokens
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                      {formatDateTime(item.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
