import { HiringType } from "@/types";

export const HIRING_TYPE_OPTIONS: Array<{
  value: HiringType;
  label: string;
  shortDesc: string;
  detailDesc: string;
}> = [
  {
    value: "Telephonic",
    label: "Telephonic",
    shortDesc: "Phone screening & call interview",
    detailDesc:
      "Recruiter will contact shortlisted candidates directly over a phone call for screening and interview.",
  },
  {
    value: "Online",
    label: "Online",
    shortDesc: "Virtual video interview (Meet / Zoom)",
    detailDesc:
      "Interview will be conducted virtually via online video call (Google Meet / Zoom / Microsoft Teams).",
  },
  {
    value: "Direct Interview",
    label: "Direct Interview",
    shortDesc: "In-person face-to-face interview",
    detailDesc:
      "Candidates will attend an in-person / direct face-to-face interview at the company or campus location.",
  },
];

export function getHiringTypeMeta(type?: HiringType | null) {
  if (!type) return null;
  return HIRING_TYPE_OPTIONS.find((opt) => opt.value === type) || null;
}
