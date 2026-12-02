"use client";

import React from "react";
import { Phone, Video, UserCheck } from "lucide-react";
import { HiringType } from "@/types";
import { getHiringTypeMeta } from "@/constants/hiring";

export function HiringTypeIcon({
  hiringType,
  className = "w-3.5 h-3.5",
}: {
  hiringType: HiringType;
  className?: string;
}) {
  switch (hiringType) {
    case "Telephonic":
      return <Phone className={className} />;
    case "Online":
      return <Video className={className} />;
    case "Direct Interview":
      return <UserCheck className={className} />;
  }
}

export function HiringTypePill({
  hiringType,
  variant = "orange",
}: {
  hiringType: HiringType;
  variant?: "orange" | "blue" | "soft";
}) {
  const styles =
    variant === "blue"
      ? "bg-[#E8F0FF] text-[#1E5BE0] border border-[#D0E2FF]"
      : variant === "soft"
      ? "bg-[#FFF4EA] text-[#C25400] border border-[#FED7AA]"
      : "bg-[#FFF0E6] text-[#FF6B00] border border-[#FFE0CC]";

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${styles}`}
    >
      <HiringTypeIcon hiringType={hiringType} className="w-3 h-3" />
      <span>{hiringType}</span>
    </span>
  );
}

export function HiringTypeProcessCard({
  hiringType,
}: {
  hiringType: HiringType;
}) {
  const meta = getHiringTypeMeta(hiringType);

  return (
    <div className="p-4 rounded-xl bg-[#F8FAFD] border border-[#D0E2FF] flex items-start gap-3.5">
      <div className="w-10 h-10 rounded-xl bg-[#1E5BE0] text-white flex items-center justify-center shrink-0">
        <HiringTypeIcon hiringType={hiringType} className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#1E5BE0]">
            Hiring Type
          </span>
          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#E8F0FF] text-[#1E5BE0]">
            {hiringType}
          </span>
        </div>
        <h4 className="text-sm font-bold text-[#0B1F4B] mt-1">
          {meta?.shortDesc || hiringType}
        </h4>
        {meta?.detailDesc && (
          <p className="text-xs text-[#6B7694] mt-0.5 leading-relaxed">
            {meta.detailDesc}
          </p>
        )}
      </div>
    </div>
  );
}
