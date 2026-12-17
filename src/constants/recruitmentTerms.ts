export const CURRENT_TERMS_VERSION = "2026.1";

export interface TermClause {
  number: number;
  title: string;
  summary: string;
  content: string;
  isCrucial?: boolean;
}

export const RECRUITMENT_TERMS_CLAUSES: TermClause[] = [
  {
    number: 1,
    title: "Scope of Service",
    summary: "Recruitment facilitation and pipeline support.",
    content:
      "WeGrow Jobz provides recruitment support, including candidate sourcing, initial screening, shortlisting and interview coordination according to the selected package.",
    isCrucial: false,
  },
  {
    number: 2,
    title: "Employer's Responsibility",
    summary: "Final hiring decision and statutory employment compliance.",
    content:
      "The final candidate selection, background verification, salary negotiation, employment agreement and appointment decision are the responsibility of the hiring company.",
    isCrucial: true,
  },
  {
    number: 3,
    title: "Post-Joining Responsibility",
    summary: "Workplace conduct and ongoing employment management.",
    content:
      "Once a candidate joins the company, WeGrow Jobz is not responsible for the candidate's personal behaviour, attitude, discipline, workplace conduct, job performance or employment-related disputes.",
    isCrucial: true,
  },
  {
    number: 4,
    title: "No Guarantee of Candidate Performance",
    summary: "Facilitation without warranty of performance.",
    content:
      "WeGrow Jobz facilitates recruitment but does not guarantee future candidate performance, long-term retention or workplace behaviour.",
    isCrucial: true,
  },
  {
    number: 5,
    title: "Candidate Information",
    summary: "Data verification and employer due diligence.",
    content:
      "Candidate information is shared based on the details provided by candidates and the verification checks included in the selected package. Employers must independently verify important credentials before hiring.",
    isCrucial: false,
  },
  {
    number: 6,
    title: "Payment & Replacement Policy",
    summary: "Package commercial agreements and terms.",
    content:
      "Package pricing, payment terms, cancellation conditions and replacement policies are governed by the specific package agreement.",
    isCrucial: false,
  },
  {
    number: 7,
    title: "Limitation of Responsibility",
    summary: "Legal boundaries of consultancy scope.",
    content:
      "WeGrow Jobz is not responsible for events outside its agreed recruitment services. This clause does not exclude any responsibility that cannot legally be excluded.",
    isCrucial: true,
  },
];

export const USER_TERMS_VERSION = "2026.12";

export interface OnboardingTermsSection {
  number: string;
  title: string;
  points: string[];
}

export const CANDIDATE_TERMS_META = {
  title: "Terms & Conditions",
  subtitle: "For Students & Job Seekers · Candidate Plans · Effective 6 December 2026",
  intro:
    "These terms apply to every candidate who registers on WeGrow JobZ or buys Placement Pro. By creating a profile or paying for a plan, the candidate accepts them.",
  footerNote: "+91 93443 37332 · wegrowjobz.com · hr@wegrowjobz.com",
};

export const CANDIDATE_PLANS_OVERVIEW = [
  {
    name: "Free Starter",
    price: "₹0 always free",
    highlights: [
      "Register, share resume & search jobs yourself",
      "Apply to jobs manually & track your applications",
      "Always valid",
    ],
  },
  {
    name: "Placement Pro",
    price: "₹999 + GST · one-time · 3 months",
    highlights: [
      "Profile shared with recruiters + matching openings",
      "Professionally built resume + 2 mock interviews + 1-on-1 counselling",
      "Special discount on courses at WeGrow Skill Campus",
    ],
  },
];

export const CANDIDATE_TERMS_SECTIONS: OnboardingTermsSection[] = [
  {
    number: "01",
    title: "Plans and pricing",
    points: [
      "Free Starter is always free. Placement Pro is a one-time paid plan (plus applicable GST) and includes only the services listed in the plan sheet.",
      "Prices may change, but a change does not affect a plan already paid for.",
    ],
  },
  {
    number: "02",
    title: "Your account",
    points: [
      "You must give true and complete details about your education, experience and contact information.",
      "One registration per person. We may ask for documents to verify your details, and may suspend accounts with false information.",
    ],
  },
  {
    number: "03",
    title: "Applying for jobs is always free",
    points: [
      "Applying for jobs through WeGrow JobZ is free for every candidate. Neither plan includes technical support: candidates search, apply and follow up manually.",
      "WeGrow JobZ never asks candidates for money on behalf of any employer. If anyone asks you to pay for a job or an interview in our name, report it to us.",
    ],
  },
  {
    number: "04",
    title: "Placement Pro services",
    points: [
      "Your professional resume is prepared within 7 working days of receiving your details.",
      "You get 2 mock interviews with feedback, aptitude and HR preparation, and a 1-on-1 counselling session with a personalised roadmap.",
      "Our team refers your profile to matching recruiter openings. You apply, attend interviews and follow up with employers yourself.",
    ],
  },
  {
    number: "05",
    title: "Course discount",
    points: [
      "Placement Pro candidates get a special discount on courses at WeGrow Skill Campus, usable once during the plan's validity and not exchangeable for cash.",
    ],
  },
  {
    number: "06",
    title: "Validity",
    points: [
      "Placement Pro is valid for 3 months from the date of payment. Services not used within this time lapse and are not carried forward.",
    ],
  },
  {
    number: "07",
    title: "No placement guarantee",
    points: [
      "We give you full support, but employers make the final selection. We do not guarantee a job offer, a set number of interviews, a particular salary, company or location.",
    ],
  },
  {
    number: "08",
    title: "Payment and refunds",
    points: [
      "Placement Pro is paid in full in advance. Cancelling within 7 days before any service starts qualifies for a refund less a 10% admin charge; once work starts, the fee is non-refundable.",
      "Approved refunds are paid within 15 working days to the original payment method.",
    ],
  },
  {
    number: "09",
    title: "Your responsibilities",
    points: [
      "Attend scheduled interviews on time (or notify at least 24 hours before), reply within 2 working days, and behave professionally. After 2 missed interviews without notice, services may stop without refund.",
    ],
  },
  {
    number: "10",
    title: "Offers and joining",
    points: [
      "Tell us when you receive, accept or decline an offer and when you join. Placement Pro ends when you join a job through us. We do not take any share of your salary.",
    ],
  },
  {
    number: "11",
    title: "Your data and privacy",
    points: [
      "We share your profile only with employers for relevant openings in line with the Digital Personal Data Protection Act, 2023. You can request data correction or deletion at any time.",
    ],
  },
  {
    number: "12",
    title: "Liability and governing law",
    points: [
      "Employment terms, salary and workplace conduct are between you and the employer. Our total liability is limited to the fee you paid. Indian law applies.",
    ],
  },
];

export const EMPLOYER_TERMS_META = {
  title: "Terms & Conditions",
  subtitle: "For Employers & Recruiters · Last updated: 7 December 2026",
  intro:
    "Please read these terms before choosing a recruitment plan. By posting a job or paying for a plan, you agree to them. The full Employer Recruitment Service Agreement is shared with your quotation.",
  footerNote:
    "By clicking Accept & Continue in WeGrow JobZ, you confirm that you have read and agree to these terms.",
};

export const EMPLOYER_PLANS_OVERVIEW = [
  { name: "Free Access", price: "₹0" },
  { name: "Quick Hire", price: "from ₹2,999" },
  { name: "Pro Hire", price: "from ₹5,999" },
  { name: "Elite Hire", price: "from ₹9,999" },
];

export const EMPLOYER_TERMS_SECTIONS: OnboardingTermsSection[] = [
  {
    number: "01",
    title: "Plans and fees",
    points: [
      "Free Access ₹0, Quick Hire from ₹2,999, Pro Hire from ₹5,999, Elite Hire from ₹9,999. Fees are per job and exclude GST.",
      "The final fee for each role is shown on your quotation or invoice, and each plan includes only the services listed for it.",
    ],
  },
  {
    number: "02",
    title: "Payment",
    points: [
      "Quick Hire: 100% in advance. Pro Hire and Elite Hire: 50% in advance; balance 50% on joining date or within 7 days of invoice, whichever is earlier.",
      "Work starts only after advance is received. Unpaid dues may pause services and replacement guarantees.",
    ],
  },
  {
    number: "03",
    title: "Job posting and validity",
    points: [
      "One job opening means one role, one job description and one location. Jobs stay live for 10, 30, 60 or 100 days depending on the plan.",
      "Unused openings, campaigns and profile access lapse when validity ends.",
    ],
  },
  {
    number: "04",
    title: "Our services",
    points: [
      "We share candidate profiles matching your stated requirements. Pro Hire and Elite Hire include company promotion on our channels after your content approval.",
      "15-day recruitment commitment (Pro & Elite): we aim to close within 15 days of receiving advance and full job details (pauses if feedback waits >3 working days). Final hiring decision is always yours.",
    ],
  },
  {
    number: "05",
    title: "Your responsibilities",
    points: [
      "Give true details of your company, role, salary and location. Follow employment laws and do not discriminate.",
      "Never ask candidates for money, deposits or original documents. Share interview feedback within 3 working days and report offers/joining dates.",
    ],
  },
  {
    number: "06",
    title: "Replacement guarantee",
    points: [
      "Pro Hire: 1 free replacement within 30 days of joining. Elite Hire: up to 2 within 90 days (only when fees are fully paid, notified within 7 days, and role/salary/location unchanged; excludes layoffs/closed roles/delayed salary).",
    ],
  },
  {
    number: "07",
    title: "Direct hiring",
    points: [
      "If you hire a candidate we introduced, for any role, within 6 months without telling us, the full plan fee plus GST is payable.",
    ],
  },
  {
    number: "08",
    title: "Candidate data and privacy",
    points: [
      "Use candidate details only for the advertised role, keep them secure and delete them when no longer needed under the Digital Personal Data Protection Act, 2023.",
    ],
  },
  {
    number: "09",
    title: "Refunds",
    points: [
      "No refund once a job is live or a profile is shared. Cancellation before that: refund less a 10% admin charge, paid within 15 working days to the original payment mode.",
    ],
  },
  {
    number: "10",
    title: "Liability and disputes",
    points: [
      "We act only as an intermediary and are not liable for a candidate's conduct or performance. Total liability is limited to the fee paid. Disputes are settled by discussion, then arbitration under Indian law.",
    ],
  },
];

