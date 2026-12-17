"use client";

import React, { useState } from "react";
import { Check, Minus } from "lucide-react";
import { ComparisonRow } from "@/types/packages";

const COMPARISON_DATA: ComparisonRow[] = [
  { service: "Job Posting Access", freeAccess: "1 Job Opening", quickHire: "3 Job Openings", proHire: "1 Job / 1 Candidate", eliteHire: "2 Job / 2 Candidate" },
  { service: "Job Promotion & Visibility", freeAccess: false, quickHire: "WeGrow JobZ App", proHire: "JobZ, WhatsApp, IG & FB", eliteHire: "All Channels & Campus" },
  { service: "Company Promotion", freeAccess: false, quickHire: false, proHire: "App & Social Media", eliteHire: "All Channels & Campus" },
  { service: "Job Listing Validity", freeAccess: "10 Days", quickHire: "30 Days", proHire: "60 Days", eliteHire: "100 Days" },
  { service: "Candidate Database Access", freeAccess: "10 Profiles w/ Contact", quickHire: "75 Shared Profiles", proHire: "Complete Hiring Assistance", eliteHire: "Complete Hiring Assistance" },
  { service: "Role-Based Screening", freeAccess: false, quickHire: "Profile Screening alone", proHire: "End-to-End Team Managed", eliteHire: "Complete End-to-End" },
  { service: "Recruitment Timeline", freeAccess: false, quickHire: false, proHire: "Within 15 Days*", eliteHire: "Within 15 Days*" },
  { service: "Candidate Notifications", freeAccess: false, quickHire: "1 Campaign", proHire: "3 Campaigns", eliteHire: "5 Campaigns" },
  { service: "Replacement Assurance", freeAccess: false, quickHire: false, proHire: "1 Free (30 Days)", eliteHire: "Up to 2 Free (90 Days)" },
  { service: "Recruitment Support", freeAccess: "Self-Service Support", quickHire: "Self Hiring", proHire: "Dedicated Coordinator", eliteHire: "Dedicated Coordinator" },
  { service: "Advance Payment", freeAccess: "Not Applicable", quickHire: "Not Applicable", proHire: "50% Advance Payment", eliteHire: "50% Advance Payment" },
];

export const PackageComparisonTable: React.FC = () => {
  const [selectedMobileTab, setSelectedMobileTab] = useState<"freeAccess" | "quickHire" | "proHire" | "eliteHire">("proHire");

  const renderCell = (val: string | boolean, highlight = false) => {
    if (typeof val === "string") {
      return (
        <span className={`text-xs font-semibold leading-snug ${highlight ? "text-[#0B2A6F]" : "text-slate-700"}`}>
          {val}
        </span>
      );
    }
    if (val) {
      return (
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 shadow-2xs">
          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
        </span>
      );
    }
    return (
      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-slate-400 border border-slate-200">
        <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
      </span>
    );
  };

  return (
    <div className="w-full bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="block lg:hidden p-4 border-b border-slate-100 bg-slate-50/70">
        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
          Compare Plan Features:
        </p>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {[
            { id: "freeAccess", label: "Free (₹0)" },
            { id: "quickHire", label: "Quick Hire (₹2,999)" },
            { id: "proHire", label: "Pro Hire (₹5,999)" },
            { id: "eliteHire", label: "Elite Hire (₹9,999)" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedMobileTab(tab.id as any)}
              className={`px-3 py-2 text-xs font-bold rounded-lg transition-all text-center ${
                selectedMobileTab === tab.id
                  ? "bg-[#FF6B00] text-white shadow-xs"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[720px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/90 text-slate-700">
              <th className="py-4 px-6 text-sm font-bold text-[#172554] w-[28%] sticky left-0 bg-slate-50 z-10">
                Features &amp; Services
              </th>
              <th className="py-4 px-4 text-center text-xs sm:text-sm font-bold text-emerald-700 w-[18%]">
                <div>Free Access</div>
                <div className="text-[11px] font-semibold text-slate-500">₹0</div>
              </th>
              <th className="py-4 px-4 text-center text-xs sm:text-sm font-bold text-[#1E5BE0] w-[18%]">
                <div>Quick Hire</div>
                <div className="text-[11px] font-semibold text-slate-500">₹2,999 + GST</div>
              </th>
              <th className="py-4 px-4 text-center text-xs sm:text-sm font-bold text-[#FF6B00] w-[18%] bg-orange-50/50 border-x border-orange-100">
                <div className="flex items-center justify-center gap-1">
                  <span>Pro Hire</span>
                  <span className="text-[10px] bg-[#FF6B00] text-white font-bold px-1.5 py-0.2 rounded-full">Popular</span>
                </div>
                <div className="text-[11px] font-semibold text-[#FF6B00]">₹5,999 + GST</div>
              </th>
              <th className="py-4 px-4 text-center text-xs sm:text-sm font-bold text-[#172554] w-[18%]">
                <div>Elite Hire</div>
                <div className="text-[11px] font-semibold text-slate-500">₹9,999 + GST</div>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
            {COMPARISON_DATA.map((row, index) => (
              <tr key={index} className="hover:bg-slate-50/80 transition-colors duration-150">
                <td className="py-3.5 px-6 font-semibold text-slate-800 sticky left-0 bg-white z-10 border-r border-slate-100 shadow-2xs">
                  {row.service}
                </td>
                <td className="py-3.5 px-4 text-center">{renderCell(row.freeAccess)}</td>
                <td className="py-3.5 px-4 text-center">{renderCell(row.quickHire)}</td>
                <td className="py-3.5 px-4 text-center bg-orange-50/30 border-x border-orange-100/60">
                  {renderCell(row.proHire, true)}
                </td>
                <td className="py-3.5 px-4 text-center">{renderCell(row.eliteHire)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
