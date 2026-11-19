"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AdminLayout } from "@/layouts/AdminLayout";
import {
  Send,
  Paperclip,
  Trash2,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  RotateCcw,
  RotateCw,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Quote,
  Eraser,
  Link2,
  FileText,
  X,
  Plus,
  Users,
  GraduationCap,
  Building2,
  Eye,
  Edit3,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Maximize2,
  Minimize2,
  Palette,
  ChevronDown,
  Smile,
  Type,
  Sparkles,
} from "lucide-react";
import {
  adminService,
  AudienceStats,
  EmailAttachmentPayload,
} from "@/services/admin.service";

const SENDER_OPTIONS = [
  { label: "hr@wegrowjobz.com (WeGrow HR Desk)", value: "hr@wegrowjobz.com", name: "WeGrow HR Desk" },
  { label: "update@wegrowjobz.com (WeGrow Updates)", value: "update@wegrowjobz.com", name: "WeGrow Updates" },
  { label: "info@wegrowjobz.com (WeGrow Info)", value: "info@wegrowjobz.com", name: "WeGrow Info" },
];

const TEXT_COLORS = [
  { label: "Default Dark", value: "#0B1F4B" },
  { label: "WeGrow Blue", value: "#0052B4" },
  { label: "WeGrow Orange", value: "#F58220" },
  { label: "Emerald Green", value: "#16A34A" },
  { label: "Rose Red", value: "#DC2626" },
  { label: "Purple", value: "#7C3AED" },
  { label: "Muted Slate", value: "#64748B" },
];

const HIGHLIGHT_COLORS = [
  { label: "None", value: "transparent" },
  { label: "Light Yellow", value: "#FEF08A" },
  { label: "Light Blue", value: "#BAE6FD" },
  { label: "Light Green", value: "#BBF7D0" },
  { label: "Light Orange", value: "#FED7AA" },
  { label: "Light Gray", value: "#F1F5F9" },
];

const POPULAR_EMOJIS = ["🎉", "🚀", "📢", "✨", "💼", "🎓", "📋", "📅", "🤝", "🔥", "⭐", "✅"];

function formatBytes(bytes?: number) {
  if (!bytes) return "0 B";
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function extractEmails(text: string): string[] {
  const matches = text.split(/[\s,;\n\r]+/);
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return Array.from(
    new Set(
      matches
        .map((m) => m.trim().toLowerCase().replace(/^<|>$/g, ""))
        .filter((m) => emailRegex.test(m))
    )
  );
}

export default function AdminEmailComposePage() {
  const router = useRouter();

  // Form Fields
  const [from, setFrom] = useState<string>("hr@wegrowjobz.com");
  const [to, setTo] = useState<string>("");
  const [cc, setCc] = useState<string>("");
  const [bccList, setBccList] = useState<string[]>([]);
  const [bccInput, setBccInput] = useState<string>("");
  const [subject, setSubject] = useState<string>("");

  // Toggles & Views
  const [showCc, setShowCc] = useState<boolean>(false);
  const [showBcc, setShowBcc] = useState<boolean>(true); // default true for bulk broadcasts
  const [showFormatting, setShowFormatting] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<"edit" | "preview">("edit");
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Dropdowns / Popovers
  const [showColorPicker, setShowColorPicker] = useState<boolean>(false);
  const [showHighlightPicker, setShowHighlightPicker] = useState<boolean>(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState<boolean>(false);
  const [showLinkModal, setShowLinkModal] = useState<boolean>(false);
  const [linkUrl, setLinkUrl] = useState<string>("");
  const [linkText, setLinkText] = useState<string>("");

  // Attachments
  const [attachments, setAttachments] = useState<EmailAttachmentPayload[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Editor Ref
  const editorRef = useRef<HTMLDivElement | null>(null);

  // Audience Data
  const [audience, setAudience] = useState<AudienceStats>({
    students: { count: 0, emails: [] },
    employers: { count: 0, emails: [] },
    all: { count: 0, emails: [] },
  });
  const [loadingAudience, setLoadingAudience] = useState<boolean>(true);

  // Status
  const [sending, setSending] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Load audience counts and emails on mount
  useEffect(() => {
    async function loadAudience() {
      try {
        const data = await adminService.getRecipientAudience();
        setAudience(data);
      } catch (err) {
        console.error("Failed to load audience:", err);
      } finally {
        setLoadingAudience(false);
      }
    }
    loadAudience();
  }, []);

  // Format Command Executer
  const execCmd = (command: string, value: string | undefined = undefined) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, value);
  };

  // Add BCC emails from raw text/chips
  const addBccEmails = (emails: string[]) => {
    if (emails.length === 0) return;
    setBccList((prev) => Array.from(new Set([...prev, ...emails])));
  };

  const handleBccKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === "," || e.key === "Tab") {
      e.preventDefault();
      const extracted = extractEmails(bccInput);
      if (extracted.length > 0) {
        addBccEmails(extracted);
        setBccInput("");
      }
    }
  };

  const handleBccPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasteData = e.clipboardData.getData("text");
    const extracted = extractEmails(pasteData);
    if (extracted.length > 0) {
      e.preventDefault();
      addBccEmails(extracted);
      setBccInput("");
    }
  };

  const removeBccEmail = (emailToRemove: string) => {
    setBccList((prev) => prev.filter((e) => e !== emailToRemove));
  };

  const clearAllBcc = () => {
    setBccList([]);
  };

  // Audience 1-click select
  const addAudienceGroup = (group: "students" | "employers" | "all") => {
    const list = audience[group]?.emails || [];
    if (list.length > 0) {
      addBccEmails(list);
      setShowBcc(true);
    }
  };

  // File Upload Handlers
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      if (file.size > 15 * 1024 * 1024) {
        alert(`File "${file.name}" exceeds the 15MB limit.`);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result as string;
        setAttachments((prev) => [
          ...prev,
          {
            filename: file.name,
            content: base64,
            contentType: file.type || "application/octet-stream",
            size: file.size,
          },
        ]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  // Insert Link
  const applyLink = () => {
    if (!linkUrl) return;
    const finalUrl = linkUrl.startsWith("http") ? linkUrl : `https://${linkUrl}`;
    if (linkText) {
      execCmd("insertHTML", `<a href="${finalUrl}" target="_blank" rel="noopener noreferrer">${linkText}</a>`);
    } else {
      execCmd("createLink", finalUrl);
    }
    setShowLinkModal(false);
    setLinkUrl("");
    setLinkText("");
  };

  // Insert Emoji
  const insertEmoji = (emoji: string) => {
    execCmd("insertText", emoji);
    setShowEmojiPicker(false);
  };

  // Dispatch Email
  const handleSend = async () => {
    const contentHtml = editorRef.current?.innerHTML || "";
    const cleanText = editorRef.current?.innerText?.trim() || "";

    if (!cleanText && !contentHtml.trim()) {
      setStatusMessage({ type: "error", text: "Please enter a message body before sending." });
      return;
    }
    if (!subject.trim()) {
      setStatusMessage({ type: "error", text: "Please provide an email subject line." });
      return;
    }
    if (!to.trim() && bccList.length === 0) {
      setStatusMessage({
        type: "error",
        text: "Please specify at least one recipient in 'To' or 'BCC'.",
      });
      return;
    }

    setSending(true);
    setStatusMessage(null);

    try {
      const response = await adminService.sendEmail({
        from,
        to: to.trim() || undefined,
        cc: showCc && cc.trim() ? cc.trim() : undefined,
        bcc: bccList.length > 0 ? bccList : undefined,
        subject: subject.trim(),
        message: contentHtml,
        isHtml: true,
        attachments: attachments.length > 0 ? attachments : undefined,
      });

      setStatusMessage({
        type: "success",
        text: response.message || "Bulk broadcast successfully dispatched!",
      });

      // Clear editor and reset
      if (editorRef.current) {
        editorRef.current.innerHTML = "";
      }
      setSubject("");
      setTo("");
      setCc("");
      setBccList([]);
      setAttachments([]);

      // Auto-redirect back to email log list after 2.5 seconds
      setTimeout(() => {
        router.push("/admin/email");
      }, 2500);
    } catch (err: any) {
      setStatusMessage({
        type: "error",
        text: err?.response?.data?.message || "Failed to dispatch email. Please verify settings.",
      });
    } finally {
      setSending(false);
    }
  };

  // Clear / Discard Draft
  const handleDiscard = () => {
    if (confirm("Are you sure you want to discard this draft? All inputs will be cleared.")) {
      if (editorRef.current) editorRef.current.innerHTML = "";
      setSubject("");
      setTo("");
      setCc("");
      setBccList([]);
      setAttachments([]);
      setStatusMessage(null);
    }
  };

  return (
    <AdminLayout>
      <div className={`p-4 sm:p-6 lg:p-7 space-y-4 max-w-7xl mx-auto ${isFullscreen ? "fixed inset-0 z-50 bg-[#F4F7FC] p-4 sm:p-6 overflow-y-auto max-w-none" : ""}`}>
        {/* Top Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border border-[#E5EBF5] shadow-xs">
          <div className="flex items-center gap-3">
            <Link
              href="/admin/email"
              className="p-2 rounded-xl text-slate-500 hover:text-[#0052B4] hover:bg-blue-50 transition border border-slate-200"
              title="Back to Email Dispatcher"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0052B4] bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                  Bulk Email Studio
                </span>
                <span className="text-xs text-slate-400">Gmail Experience</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F4B] tracking-tight">
                Compose Mass Broadcast
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsFullscreen((prev) => !prev)}
              className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Mode"}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleDiscard}
              className="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" /> Discard
            </button>
            <button
              type="button"
              onClick={handleSend}
              disabled={sending}
              className="bg-[#0052B4] hover:bg-[#004090] text-white px-5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {sending ? "Dispatching..." : "Send Broadcast"}
            </button>
          </div>
        </div>

        {/* Status Alert */}
        {statusMessage && (
          <div
            className={`p-4 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-3 transition-all ${
              statusMessage.type === "success"
                ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                : "bg-rose-50 border border-rose-200 text-rose-700"
            }`}
          >
            {statusMessage.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <span className="flex-1">{statusMessage.text}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Audience 1-Click Quick Select Pill Bar */}
        <div className="bg-gradient-to-r from-blue-50 via-indigo-50/50 to-orange-50/40 border border-blue-100 rounded-2xl p-3 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#0052B4]" />
            <span className="text-xs font-bold text-[#0B1F4B]">
              Quick BCC Audience from Database:
            </span>
            <span className="text-[11px] text-slate-500 hidden sm:inline">
              (Auto-adds registered user emails into BCC safely)
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => addAudienceGroup("students")}
              disabled={loadingAudience || audience.students.count === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-blue-200 text-[#0052B4] hover:bg-blue-50 text-xs font-bold transition shadow-2xs cursor-pointer disabled:opacity-50"
            >
              <GraduationCap className="w-3.5 h-3.5 text-[#0052B4]" />
              + All Students
              <span className="px-1.5 py-0.5 rounded-md bg-blue-100 text-[#0052B4] text-[10px] font-bold">
                {loadingAudience ? "..." : audience.students.count}
              </span>
            </button>

            <button
              type="button"
              onClick={() => addAudienceGroup("employers")}
              disabled={loadingAudience || audience.employers.count === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-amber-200 text-[#F58220] hover:bg-amber-50 text-xs font-bold transition shadow-2xs cursor-pointer disabled:opacity-50"
            >
              <Building2 className="w-3.5 h-3.5 text-[#F58220]" />
              + All HR / Employers
              <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-[#F58220] text-[10px] font-bold">
                {loadingAudience ? "..." : audience.employers.count}
              </span>
            </button>

            <button
              type="button"
              onClick={() => addAudienceGroup("all")}
              disabled={loadingAudience || audience.all.count === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-emerald-200 text-[#16A34A] hover:bg-emerald-50 text-xs font-bold transition shadow-2xs cursor-pointer disabled:opacity-50"
            >
              <Users className="w-3.5 h-3.5 text-[#16A34A]" />
              + All Active Users
              <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-[#16A34A] text-[10px] font-bold">
                {loadingAudience ? "..." : audience.all.count}
              </span>
            </button>
          </div>
        </div>

        {/* Main Compose Canvas */}
        <div className="bg-white rounded-2xl border border-[#E5EBF5] shadow-xs overflow-hidden flex flex-col">
          {/* Header Row: From Dropdown */}
          <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-3 flex-wrap bg-[#FCFDFF]">
            <span className="text-xs font-bold text-slate-500 w-16">From:</span>
            <div className="relative flex-1 max-w-md">
              <select
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="w-full appearance-none bg-[#F5F8FC] text-xs font-semibold text-[#0B1F4B] px-3.5 py-2 pr-8 rounded-xl border border-slate-200 focus:border-[#0052B4] focus:outline-none transition cursor-pointer"
              >
                {SENDER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            <span className="text-[11px] text-slate-400 hidden md:inline">
              Verified Sender Domain (wegrowjobz.com)
            </span>
          </div>

          {/* Row: To (Primary Recipient) */}
          <div className="px-5 py-2.5 border-b border-slate-100 flex items-center gap-3">
            <span className="text-xs font-bold text-slate-500 w-16">To:</span>
            <input
              type="text"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="Primary recipient or leave empty if using BCC broadcast..."
              className="flex-1 text-xs text-[#0B1F4B] py-1 bg-transparent focus:outline-none placeholder:text-slate-400"
            />
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              {!showCc && (
                <button
                  type="button"
                  onClick={() => setShowCc(true)}
                  className="hover:text-[#0052B4] transition cursor-pointer"
                >
                  Cc
                </button>
              )}
              {!showBcc && (
                <button
                  type="button"
                  onClick={() => setShowBcc(true)}
                  className="hover:text-[#0052B4] transition cursor-pointer"
                >
                  Bcc
                </button>
              )}
            </div>
          </div>

          {/* Row: CC (Collapsible) */}
          {showCc && (
            <div className="px-5 py-2.5 border-b border-slate-100 flex items-center gap-3 bg-[#FAFBFE]">
              <span className="text-xs font-bold text-slate-500 w-16">Cc:</span>
              <input
                type="text"
                value={cc}
                onChange={(e) => setCc(e.target.value)}
                placeholder="Comma separated emails for visible carbon copy..."
                className="flex-1 text-xs text-[#0B1F4B] py-1 bg-transparent focus:outline-none placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={() => {
                  setCc("");
                  setShowCc(false);
                }}
                className="text-slate-400 hover:text-slate-600"
                title="Remove CC field"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Row: BCC (Bulk Mail Chip Manager) */}
          {showBcc && (
            <div className="px-5 py-3 border-b border-slate-100 bg-[#F8FAFD]">
              <div className="flex items-start gap-3">
                <div className="flex items-center gap-1.5 w-16 pt-1">
                  <span className="text-xs font-bold text-[#0052B4]">Bcc:</span>
                  {bccList.length > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-blue-100 text-[#0052B4] text-[10px] font-extrabold">
                      {bccList.length}
                    </span>
                  )}
                </div>

                <div className="flex-1 space-y-2">
                  {/* Email Chips Container */}
                  <div className="flex flex-wrap items-center gap-1.5 max-h-36 overflow-y-auto p-1.5 bg-white rounded-xl border border-slate-200">
                    {bccList.map((email) => (
                      <span
                        key={email}
                        className="inline-flex items-center gap-1 bg-[#EEF4FF] text-[#0052B4] border border-blue-200 text-[11px] font-medium px-2 py-0.5 rounded-lg shadow-2xs"
                      >
                        {email}
                        <button
                          type="button"
                          onClick={() => removeBccEmail(email)}
                          className="hover:text-rose-600 transition"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}

                    <input
                      type="text"
                      value={bccInput}
                      onChange={(e) => setBccInput(e.target.value)}
                      onKeyDown={handleBccKeyDown}
                      onPaste={handleBccPaste}
                      placeholder={
                        bccList.length === 0
                          ? "Type email and hit Enter, or paste multiple emails (comma / newline)..."
                          : "Add more emails..."
                      }
                      className="flex-1 min-w-[220px] text-xs text-[#0B1F4B] py-1 bg-transparent focus:outline-none placeholder:text-slate-400"
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      💡 Tip: Paste 10, 50, or 100 emails at once. They will automatically be parsed into individual BCC recipients.
                    </span>
                    {bccList.length > 0 && (
                      <button
                        type="button"
                        onClick={clearAllBcc}
                        className="text-rose-600 hover:text-rose-800 font-semibold cursor-pointer"
                      >
                        Clear All ({bccList.length})
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Row: Subject */}
          <div className="px-5 py-2.5 border-b border-slate-100 flex items-center gap-3">
            <span className="text-xs font-bold text-slate-500 w-16">Subject:</span>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Broadcast Subject line..."
              className="flex-1 text-sm font-semibold text-[#0B1F4B] py-1 bg-transparent focus:outline-none placeholder:font-normal placeholder:text-slate-400"
            />
          </div>

          {/* View Tab Switcher (Edit vs Live Branded Preview) */}
          <div className="px-5 py-2 bg-[#FAFBFE] border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setActiveTab("edit")}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  activeTab === "edit"
                    ? "bg-[#0052B4] text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" /> Compose Editor
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("preview")}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  activeTab === "preview"
                    ? "bg-[#0052B4] text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Eye className="w-3.5 h-3.5" /> Live Email Preview
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowFormatting((prev) => !prev)}
              className={`p-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 transition ${
                showFormatting
                  ? "bg-blue-50 border-blue-200 text-[#0052B4]"
                  : "border-slate-200 text-slate-600 hover:bg-slate-100"
              }`}
              title="Toggle Formatting Toolbar"
            >
              <Type className="w-4 h-4" />
              <span className="hidden sm:inline">Formatting</span>
            </button>
          </div>

          {/* Gmail-Style Formatting Toolbar */}
          {showFormatting && activeTab === "edit" && (
            <div className="px-4 py-2 border-b border-slate-200 bg-white flex items-center gap-1 flex-wrap text-slate-700">
              {/* Undo / Redo */}
              <button
                type="button"
                onClick={() => execCmd("undo")}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 transition"
                title="Undo (Ctrl+Z)"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => execCmd("redo")}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 transition"
                title="Redo (Ctrl+Y)"
              >
                <RotateCw className="w-4 h-4" />
              </button>

              <div className="w-[1px] h-5 bg-slate-200 mx-1" />

              {/* Headings / Style */}
              <select
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "p") execCmd("formatBlock", "<p>");
                  else if (val === "h1") execCmd("formatBlock", "<h1>");
                  else if (val === "h2") execCmd("formatBlock", "<h2>");
                  else if (val === "h3") execCmd("formatBlock", "<h3>");
                }}
                className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 font-semibold text-slate-700 focus:outline-none cursor-pointer"
                defaultValue="p"
              >
                <option value="p">Normal text</option>
                <option value="h1">Heading 1</option>
                <option value="h2">Heading 2</option>
                <option value="h3">Subheading</option>
              </select>

              <div className="w-[1px] h-5 bg-slate-200 mx-1" />

              {/* Bold, Italic, Underline, Strikethrough */}
              <button
                type="button"
                onClick={() => execCmd("bold")}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 font-bold transition"
                title="Bold (Ctrl+B)"
              >
                <Bold className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => execCmd("italic")}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 italic transition"
                title="Italic (Ctrl+I)"
              >
                <Italic className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => execCmd("underline")}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 underline transition"
                title="Underline (Ctrl+U)"
              >
                <Underline className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => execCmd("strikeThrough")}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 line-through transition"
                title="Strikethrough"
              >
                <Strikethrough className="w-4 h-4" />
              </button>

              <div className="w-[1px] h-5 bg-slate-200 mx-1" />

              {/* Text Color Picker */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowColorPicker((prev) => !prev);
                    setShowHighlightPicker(false);
                  }}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition flex items-center gap-1"
                  title="Text Color"
                >
                  <Palette className="w-4 h-4 text-[#0052B4]" />
                  <span className="text-[10px] font-bold">A</span>
                </button>
                {showColorPicker && (
                  <div className="absolute left-0 top-full mt-1 bg-white rounded-xl shadow-lg border border-slate-200 p-2 z-30 w-44 space-y-1">
                    <div className="text-[10px] font-bold text-slate-400 px-1 mb-1 uppercase tracking-wider">
                      Text Color
                    </div>
                    {TEXT_COLORS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => {
                          execCmd("foreColor", c.value);
                          setShowColorPicker(false);
                        }}
                        className="w-full flex items-center gap-2 px-2 py-1 rounded-md text-xs hover:bg-slate-100 transition text-left cursor-pointer"
                      >
                        <span className="w-3.5 h-3.5 rounded-full border border-slate-300" style={{ backgroundColor: c.value }} />
                        <span className="text-slate-700 font-medium">{c.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Highlight Background Color */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowHighlightPicker((prev) => !prev);
                    setShowColorPicker(false);
                  }}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition flex items-center gap-0.5 text-xs font-bold"
                  title="Highlight Color"
                >
                  <span className="bg-yellow-200 px-1 rounded text-slate-800">ab</span>
                </button>
                {showHighlightPicker && (
                  <div className="absolute left-0 top-full mt-1 bg-white rounded-xl shadow-lg border border-slate-200 p-2 z-30 w-44 space-y-1">
                    <div className="text-[10px] font-bold text-slate-400 px-1 mb-1 uppercase tracking-wider">
                      Highlight
                    </div>
                    {HIGHLIGHT_COLORS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => {
                          execCmd("hiliteColor", c.value);
                          setShowHighlightPicker(false);
                        }}
                        className="w-full flex items-center gap-2 px-2 py-1 rounded-md text-xs hover:bg-slate-100 transition text-left cursor-pointer"
                      >
                        <span className="w-3.5 h-3.5 rounded-full border border-slate-300" style={{ backgroundColor: c.value }} />
                        <span className="text-slate-700 font-medium">{c.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="w-[1px] h-5 bg-slate-200 mx-1" />

              {/* Alignments */}
              <button
                type="button"
                onClick={() => execCmd("justifyLeft")}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition"
                title="Align Left"
              >
                <AlignLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => execCmd("justifyCenter")}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition"
                title="Align Center"
              >
                <AlignCenter className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => execCmd("justifyRight")}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition"
                title="Align Right"
              >
                <AlignRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => execCmd("justifyFull")}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition"
                title="Justify"
              >
                <AlignJustify className="w-4 h-4" />
              </button>

              <div className="w-[1px] h-5 bg-slate-200 mx-1" />

              {/* Lists */}
              <button
                type="button"
                onClick={() => execCmd("insertUnorderedList")}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition"
                title="Bulleted List"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => execCmd("insertOrderedList")}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition"
                title="Numbered List"
              >
                <ListOrdered className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => execCmd("formatBlock", "<blockquote>")}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition"
                title="Quote"
              >
                <Quote className="w-4 h-4" />
              </button>

              <div className="w-[1px] h-5 bg-slate-200 mx-1" />

              {/* Link */}
              <button
                type="button"
                onClick={() => setShowLinkModal(true)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition"
                title="Insert Link"
              >
                <Link2 className="w-4 h-4 text-[#0052B4]" />
              </button>

              {/* Clear Formatting */}
              <button
                type="button"
                onClick={() => execCmd("removeFormat")}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition"
                title="Clear Formatting"
              >
                <Eraser className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Modal / Popover: Insert Link */}
          {showLinkModal && (
            <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl p-5 max-w-sm w-full shadow-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#0B1F4B]">Insert Link</h3>
                  <button
                    type="button"
                    onClick={() => setShowLinkModal(false)}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Text to display (optional)
                  </label>
                  <input
                    type="text"
                    value={linkText}
                    onChange={(e) => setLinkText(e.target.value)}
                    placeholder="e.g. View Placement Drives"
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:border-[#0052B4] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Web URL <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="url"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:border-[#0052B4] focus:outline-none"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowLinkModal(false)}
                    className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-xl font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={applyLink}
                    className="px-4 py-1.5 text-xs bg-[#0052B4] hover:bg-[#004090] text-white rounded-xl font-bold shadow-xs"
                  >
                    Apply Link
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Canvas Body: Either Rich Editor OR Live Branded Preview */}
          {activeTab === "edit" ? (
            <div className="relative min-h-[360px] sm:min-h-[440px] flex flex-col p-5">
              <div
                ref={editorRef}
                contentEditable
                suppressContentEditableWarning
                className="w-full flex-1 focus:outline-none text-[#1E293B] text-sm leading-relaxed min-h-[320px] font-sans overflow-y-auto"
                style={{
                  wordBreak: "break-word",
                }}
              />
            </div>
          ) : (
            /* Live Branded Email Preview Tab */
            <div className="min-h-[360px] sm:min-h-[440px] bg-[#F1F4F9] p-4 sm:p-6 overflow-y-auto">
              <div className="max-w-[600px] mx-auto bg-white rounded-2xl overflow-hidden shadow-md border border-[#E1E8F2]">
                <div className="h-1 bg-gradient-to-r from-[#0052B4] via-[#0052B4] to-[#F58220]" />
                <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {/* Official WeGrow JobZ Logo */}
                    <img
                      src="/wegrow-jobz-logo.png"
                      alt="WeGrow JobZ"
                      className="h-10 sm:h-11 w-auto object-contain"
                    />
                  </div>
                  <span className="text-[10px] font-bold text-[#0052B4] bg-[#EDF5FD] px-3 py-1 rounded-full border border-blue-200 uppercase tracking-wider">
                    Official Broadcast
                  </span>
                </div>
                <div className="p-6 space-y-4">
                  <h2 className="text-lg font-bold text-[#0052B4]">
                    {subject || "Untitled Email Broadcast"}
                  </h2>
                  <hr className="border-t border-slate-200" />
                  <div
                    className="text-sm text-[#334155] leading-relaxed space-y-3"
                    dangerouslySetInnerHTML={{
                      __html: editorRef.current?.innerHTML || "<p className='text-slate-400 italic'>No message content written yet.</p>",
                    }}
                  />
                  {attachments.length > 0 && (
                    <div className="pt-4 border-t border-slate-200">
                      <span className="text-xs font-bold text-slate-500 block mb-2">
                        Attached Files ({attachments.length}):
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {attachments.map((att, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700"
                          >
                            <FileText className="w-3.5 h-3.5 text-[#0052B4]" />
                            {att.filename} ({formatBytes(att.size)})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <div className="bg-[#F8FAFD] p-4 text-center text-xs text-slate-400 border-t border-slate-100">
                  © {new Date().getFullYear()} WeGrow JobZ. All rights reserved.
                </div>
              </div>
            </div>
          )}

          {/* Attached Files List (Below Editor) */}
          {attachments.length > 0 && (
            <div className="px-5 py-3 border-t border-slate-100 bg-[#FAFBFE]">
              <div className="flex items-center gap-2 mb-2">
                <Paperclip className="w-3.5 h-3.5 text-[#0052B4]" />
                <span className="text-xs font-bold text-[#0B1F4B]">
                  Attached Documents ({attachments.length})
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {attachments.map((file, idx) => (
                  <div
                    key={idx}
                    className="inline-flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-2xs text-xs font-medium text-slate-700"
                  >
                    <FileText className="w-4 h-4 text-[#0052B4]" />
                    <span className="max-w-[200px] truncate">{file.filename}</span>
                    <span className="text-[10px] text-slate-400">
                      {formatBytes(file.size)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeAttachment(idx)}
                      className="text-slate-400 hover:text-rose-600 transition ml-1"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bottom Gmail-Style Action Bar */}
          <div className="px-5 py-3 border-t border-slate-200 bg-[#FCFDFF] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSend}
                disabled={sending}
                className="bg-[#0052B4] hover:bg-[#004090] text-white px-6 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {sending ? "Sending..." : "Send"}
              </button>

              <div className="w-[1px] h-6 bg-slate-200 mx-1" />

              {/* Hidden File Input */}
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={handleFileChange}
              />

              {/* Attach File Button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
                title="Attach Files (PDF, Images, Docs)"
              >
                <Paperclip className="w-4 h-4 text-[#0052B4]" />
                <span className="hidden sm:inline">Attach</span>
              </button>

              {/* Insert Link Button */}
              <button
                type="button"
                onClick={() => setShowLinkModal(true)}
                className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition cursor-pointer"
                title="Insert Link"
              >
                <Link2 className="w-4 h-4" />
              </button>

              {/* Emoji Picker Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowEmojiPicker((prev) => !prev)}
                  className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition cursor-pointer"
                  title="Insert Emoji"
                >
                  <Smile className="w-4 h-4 text-[#F58220]" />
                </button>
                {showEmojiPicker && (
                  <div className="absolute left-0 bottom-full mb-2 bg-white rounded-2xl shadow-xl border border-slate-200 p-2.5 z-40 w-52 grid grid-cols-4 gap-2">
                    {POPULAR_EMOJIS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => insertEmoji(em)}
                        className="text-lg p-2 rounded-xl hover:bg-slate-100 transition cursor-pointer text-center"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                {bccList.length > 0
                  ? `${bccList.length} recipient(s) in BCC`
                  : to
                  ? `To: ${to}`
                  : "No recipients selected yet"}
              </span>

              <button
                type="button"
                onClick={handleDiscard}
                className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                title="Discard Draft"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

