"use client";

import React from "react";
import {
  Layers,
  Plus,
  Trash2,
  Phone,
  Video,
  UserCheck,
  CheckCircle2,
} from "lucide-react";
import { HiringStage, HiringType } from "@/types";
import { HIRING_TYPE_OPTIONS } from "@/constants/hiring";

export type HiringFlowMode = "stages" | "hiringType";

interface HiringFlowSectionProps {
  sectionNumber?: string;
  flowMode: HiringFlowMode;
  onFlowModeChange: (mode: HiringFlowMode) => void;
  hiringType: HiringType;
  onHiringTypeChange: (val: HiringType) => void;
  hiringStages: HiringStage[];
  onHiringStagesChange: (stages: HiringStage[]) => void;
}

function getHiringTypeIcon(value: HiringType) {
  switch (value) {
    case "Telephonic":
      return Phone;
    case "Online":
      return Video;
    case "Direct Interview":
      return UserCheck;
  }
}

export default function HiringFlowSection({
  sectionNumber = "4",
  flowMode,
  onFlowModeChange,
  hiringType,
  onHiringTypeChange,
  hiringStages,
  onHiringStagesChange,
}: HiringFlowSectionProps) {
  const handleAddStage = () => {
    const nextStepNum = String(hiringStages.length + 1).padStart(2, "0");
    onHiringStagesChange([
      ...hiringStages,
      {
        step: nextStepNum,
        title: `Round ${hiringStages.length + 1}`,
        desc: "Evaluation focus for this round",
      },
    ]);
  };

  const handleRemoveStage = (index: number) => {
    const filtered = hiringStages.filter((_, idx) => idx !== index);
    const renumbered = filtered.map((stage, idx) => ({
      ...stage,
      step: String(idx + 1).padStart(2, "0"),
    }));
    onHiringStagesChange(renumbered);
  };

  const handleStageChange = (
    index: number,
    field: "title" | "desc",
    value: string
  ) => {
    const updated = [...hiringStages];
    updated[index] = { ...updated[index], [field]: value };
    onHiringStagesChange(updated);
  };

  return (
    <div className="space-y-3.5 pt-3 border-t border-[#EEF1F7]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EEF1F7] pb-2">
        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#1E5BE0] flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            {sectionNumber}. Hiring Flow (Choose Any One Option)
          </h4>
          <p className="text-[10px] text-[#6B7694]">
            Enable either Custom Hiring Stages (multi-round) or a Direct Hiring Type
          </p>
        </div>

        {flowMode === "stages" && (
          <button
            type="button"
            onClick={handleAddStage}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1E5BE0] bg-[#E8F0FF] hover:bg-[#d8e6ff] px-2.5 py-1 rounded-lg transition cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-3 h-3" />
            <span>Add Round</span>
          </button>
        )}
      </div>

      {/* Two Mutually-Exclusive Option Cards (Enable Either One) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => onFlowModeChange("stages")}
          aria-pressed={flowMode === "stages"}
          className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-all cursor-pointer ${
            flowMode === "stages"
              ? "bg-[#EEF4FF] border-[#1E5BE0] shadow-xs ring-1 ring-[#1E5BE0]/20"
              : "bg-[#F8FAFD] border-[#E3E8F0] hover:border-[#C5D5F5]"
          }`}
        >
          <div
            className={`w-4 h-4 mt-0.5 rounded-full border-2 flex items-center justify-center shrink-0 ${
              flowMode === "stages" ? "border-[#1E5BE0]" : "border-[#9BA5BB]"
            }`}
          >
            {flowMode === "stages" && (
              <span className="w-2 h-2 rounded-full bg-[#1E5BE0]" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-xs font-bold text-[#0B1F4B]">
                Option 1: Hiring Stages
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  flowMode === "stages"
                    ? "bg-[#1E5BE0] text-white"
                    : "bg-[#E9EFF6] text-[#6B7694]"
                }`}
              >
                {flowMode === "stages" ? "Enabled" : "Disabled"}
              </span>
            </div>
            <p className="text-[11px] text-[#6B7694] mt-0.5">
              Multi-step recruitment workflow rounds (Apply, Shortlist, Interview, Offer)
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onFlowModeChange("hiringType")}
          aria-pressed={flowMode === "hiringType"}
          className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-all cursor-pointer ${
            flowMode === "hiringType"
              ? "bg-[#EEF4FF] border-[#1E5BE0] shadow-xs ring-1 ring-[#1E5BE0]/20"
              : "bg-[#F8FAFD] border-[#E3E8F0] hover:border-[#C5D5F5]"
          }`}
        >
          <div
            className={`w-4 h-4 mt-0.5 rounded-full border-2 flex items-center justify-center shrink-0 ${
              flowMode === "hiringType" ? "border-[#1E5BE0]" : "border-[#9BA5BB]"
            }`}
          >
            {flowMode === "hiringType" && (
              <span className="w-2 h-2 rounded-full bg-[#1E5BE0]" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-xs font-bold text-[#0B1F4B]">
                Option 2: Hiring Type
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  flowMode === "hiringType"
                    ? "bg-[#1E5BE0] text-white"
                    : "bg-[#E9EFF6] text-[#6B7694]"
                }`}
              >
                {flowMode === "hiringType" ? "Enabled" : "Disabled"}
              </span>
            </div>
            <p className="text-[11px] text-[#6B7694] mt-0.5">
              Select direct interview mode: Telephonic, Online, or Direct Interview
            </p>
          </div>
        </button>
      </div>

      {/* Active Option Panel */}
      {flowMode === "stages" ? (
        <div className="space-y-2.5">
          {hiringStages.map((stage, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl bg-[#F8FAFD] border border-[#EEF1F7] flex items-start sm:items-center gap-2.5 hover:border-[#D0E2FF] transition-all"
            >
              <div className="w-7 h-7 rounded-lg bg-[#1E5BE0] text-white flex items-center justify-center text-[10px] font-black shrink-0">
                {stage.step}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 flex-1 w-full">
                <div className="sm:col-span-5">
                  <label className="block text-[9px] font-bold text-[#6B7694] uppercase tracking-wider mb-0.5">
                    Round / Stage Title
                  </label>
                  <input
                    type="text"
                    required
                    value={stage.title}
                    onChange={(e) => handleStageChange(idx, "title", e.target.value)}
                    placeholder="e.g. Technical Interview"
                    className="w-full bg-white border border-[#E3E8F0] text-[#0B1F4B] text-xs px-2.5 py-1.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#1E5BE0]"
                  />
                </div>
                <div className="sm:col-span-7">
                  <label className="block text-[9px] font-bold text-[#6B7694] uppercase tracking-wider mb-0.5">
                    Focus / Criteria Description
                  </label>
                  <input
                    type="text"
                    required
                    value={stage.desc}
                    onChange={(e) => handleStageChange(idx, "desc", e.target.value)}
                    placeholder="e.g. Problem solving & coding round"
                    className="w-full bg-white border border-[#E3E8F0] text-[#0B1F4B] text-xs px-2.5 py-1.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#1E5BE0]"
                  />
                </div>
              </div>

              {hiringStages.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveStage(idx)}
                  className="p-1 text-[#8E9AAC] hover:text-rose-500 hover:bg-rose-50 rounded-lg transition cursor-pointer self-center"
                  title="Remove this round"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="p-3.5 rounded-xl bg-[#F8FAFD] border border-[#D0E2FF] space-y-2.5">
          <p className="text-[11px] font-bold text-[#0B1F4B]">
            Select Hiring Type (Single Choice)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {HIRING_TYPE_OPTIONS.map((option) => {
              const Icon = getHiringTypeIcon(option.value);
              const isSelected = hiringType === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onHiringTypeChange(option.value)}
                  aria-pressed={isSelected}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                    isSelected
                      ? "bg-[#1E5BE0] text-white border-[#1E5BE0] shadow-xs"
                      : "bg-white text-[#0B1F4B] border-[#E3E8F0] hover:border-[#1E5BE0]"
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-[#E8F0FF] text-[#1E5BE0]"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold">{option.label}</span>
                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                    </div>
                    <p
                      className={`text-[10px] mt-0.5 leading-snug ${
                        isSelected ? "text-blue-100" : "text-[#6B7694]"
                      }`}
                    >
                      {option.shortDesc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
