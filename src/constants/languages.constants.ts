export type AppLanguageCode = "en" | "ta" | "ml" | "kn" | "te" | "hi";

export interface LanguageOption {
  code: AppLanguageCode;
  name: string;
  nativeName: string;
}

export interface StateOption {
  id: string;
  name: string;
  nativeName: string;
  languages: AppLanguageCode[];
  popularCities: string[];
}

export const SUPPORTED_LANGUAGES: Record<AppLanguageCode, LanguageOption> = {
  en: { code: "en", name: "English", nativeName: "English" },
  ta: { code: "ta", name: "Tamil", nativeName: "தமிழ்" },
  ml: { code: "ml", name: "Malayalam", nativeName: "മലയാളം" },
  kn: { code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ" },
  te: { code: "te", name: "Telugu", nativeName: "తెలుగు" },
  hi: { code: "hi", name: "Hindi", nativeName: "हिन्दी" },
};

export const LANGUAGE_LIST: LanguageOption[] = Object.values(SUPPORTED_LANGUAGES);

export const STATE_OPTIONS: StateOption[] = [
  {
    id: "tamil_nadu",
    name: "Tamil Nadu",
    nativeName: "தமிழ்நாடு",
    languages: ["ta", "en"],
    popularCities: ["Chennai", "Coimbatore", "Madurai", "Trichy", "Salem", "Tiruppur"],
  },
  {
    id: "kerala",
    name: "Kerala",
    nativeName: "കേരളം",
    languages: ["ml", "en"],
    popularCities: ["Kochi", "Thiruvananthapuram", "Kozhikode", "Thrissur", "Kollam"],
  },
  {
    id: "karnataka",
    name: "Karnataka",
    nativeName: "ಕರ್ನಾಟಕ",
    languages: ["kn", "en"],
    popularCities: ["Bengaluru", "Mysuru", "Hubballi", "Mangaluru", "Belagavi"],
  },
  {
    id: "andhra_pradesh",
    name: "Andhra Pradesh",
    nativeName: "ఆంధ్రప్రదేశ్",
    languages: ["te", "en"],
    popularCities: ["Visakhapatnam", "Vijayawada", "Guntur", "Tirupati", "Nellore"],
  },
  {
    id: "telangana",
    name: "Telangana",
    nativeName: "తెలంగాణ",
    languages: ["te", "en"],
    popularCities: ["Hyderabad", "Warangal", "Nizamabad", "Karimnagar"],
  },
  {
    id: "delhi",
    name: "Delhi",
    nativeName: "दिल्ली",
    languages: ["hi", "en"],
    popularCities: ["New Delhi", "Noida", "Gurugram", "Faridabad", "Ghaziabad"],
  },
  {
    id: "other_states",
    name: "Other States",
    nativeName: "अन्य राज्य / Others",
    languages: ["hi", "en"],
    popularCities: ["Mumbai", "Pune", "Ahmedabad", "Kolkata", "Jaipur"],
  },
];

export const WEB_TRANSLATIONS: Record<
  AppLanguageCode,
  {
    navHome: string;
    navJobs: string;
    navAbout: string;
    navResources: string;
    navCareerTips: string;
    candidateLogin: string;
    hrLogin: string;
    dashboard: string;
    browseJobs: string;
    myApplications: string;
    savedJobs: string;
    resumes: string;
    reports: string;
    notifications: string;
    settings: string;
    signOut: string;
    allLanguagesLabel: string;
    languageUpdatedToast: string;
    changeLanguageBtn: string;
    reviewAgain: string;
    backToDashboard: string;
    dailySlidesBadge: string;
    cardStackBtn: string;
    recommendedSubtitle: string;
    noRecommendedTitle: string;
    noRecommendedSub: string;
    recentApplications: string;
    upcomingInterviews: string;
    topRecruiters: string;
    bookmarkedRoles: string;
    savedJobsSubtitle: string;
    noSavedJobsTitle: string;
    noSavedJobsSub: string;
    discoverPositions: string;
    dailySlidesSwipeSub: string;
  }
> = {
  en: {
    navHome: "Home",
    navJobs: "Jobs",
    navAbout: "About Us",
    navResources: "Resources",
    navCareerTips: "Career Tips",
    candidateLogin: "Candidate Login",
    hrLogin: "HR Login",
    dashboard: "Dashboard",
    browseJobs: "Browse Jobs",
    myApplications: "My Applications",
    savedJobs: "Saved Jobs",
    resumes: "Resume",
    reports: "Reports",
    notifications: "Notifications",
    settings: "Settings",
    signOut: "Sign Out",
    allLanguagesLabel: "All Supported Languages",
    languageUpdatedToast: "Language updated to {{lang}}",
    changeLanguageBtn: "Change Language",
    reviewAgain: "Review Again",
    backToDashboard: "Back to Dashboard",
    dailySlidesBadge: "{{count}} Daily Slides",
    cardStackBtn: "Card Stack",
    recommendedSubtitle: "Based on your profile, skills and career preferences",
    noRecommendedTitle: "No recommended jobs available right now",
    noRecommendedSub: "Explore our jobs board to discover new campus opportunities.",
    recentApplications: "Recent Applications",
    upcomingInterviews: "Upcoming Interviews",
    topRecruiters: "Top Recruiters",
    bookmarkedRoles: "Bookmarked Roles",
    savedJobsSubtitle: "Revisit bookmarked roles and submit applications before deadlines close.",
    noSavedJobsTitle: "No Saved Jobs Yet",
    noSavedJobsSub: "You have not bookmarked any jobs yet. Explore available jobs and save roles to review or apply later.",
    discoverPositions: "Discover Open Positions",
    dailySlidesSwipeSub: "Personalized daily job matches — swipe or click to save fast",
  },
  ta: {
    navHome: "முகப்பு",
    navJobs: "வேலைகள்",
    navAbout: "எங்களை பற்றி",
    navResources: "வளங்கள்",
    navCareerTips: "தொழில் வழிகாட்டி",
    candidateLogin: "வேலை தேடுவோர்",
    hrLogin: "நிறுவன உள்நுழைவு",
    dashboard: "முகப்புப் பலகை",
    browseJobs: "வேலைகள் பார்",
    myApplications: "விண்ணப்பங்கள்",
    savedJobs: "சேமித்த வேலைகள்",
    resumes: "ரெஸ்யூம்",
    reports: "அறிக்கைகள்",
    notifications: "அறிவிப்புகள்",
    settings: "அமைப்புகள்",
    signOut: "வெளியேறு",
    allLanguagesLabel: "அனைத்து மொழிகள்",
    languageUpdatedToast: "மொழி {{lang}} ஆக மாற்றப்பட்டது",
    changeLanguageBtn: "மொழியை மாற்று",
    reviewAgain: "மீண்டும் பார்",
    backToDashboard: "முகப்புப் பலகைக்குத் திரும்பு",
    dailySlidesBadge: "{{count}} தினசரி ஸ்லைடுகள்",
    cardStackBtn: "கார்டு ஸ்லைடுகள்",
    recommendedSubtitle: "உங்கள் திறன்கள் மற்றும் விருப்பங்களின் அடிப்படையில்",
    noRecommendedTitle: "தற்போது பரிந்துரைக்கப்பட்ட வேலைகள் இல்லை",
    noRecommendedSub: "புதிய வேலை வாய்ப்புகளைக் காண வேலைகள் பக்கத்தைப் பார்க்கவும்.",
    recentApplications: "சமீபத்திய விண்ணப்பங்கள்",
    upcomingInterviews: "வரவிருக்கும் நேர்காணல்கள்",
    topRecruiters: "முன்னணி நிறுவனங்கள்",
    bookmarkedRoles: "சேமித்த வேலை வாய்ப்புகள்",
    savedJobsSubtitle: "நீங்கள் சேமித்த வேலைகளைப் பார்த்து காலக்கெடுவிற்குள் விண்ணப்பிக்கவும்.",
    noSavedJobsTitle: "சேமித்த வேலைகள் எதுவும் இல்லை",
    noSavedJobsSub: "நீங்கள் இன்னும் எந்த வேலையையும் சேமிக்கவில்லை. வேலைகளைப் பார்த்து சேமிக்கவும்.",
    discoverPositions: "வேலை வாய்ப்புகளைத் தேடு",
    dailySlidesSwipeSub: "உங்களுக்கான தினசரி சிறப்பு வேலைகள் — ஸ்வைப் செய்து சேமிக்கவும்",
  },
  hi: {
    navHome: "होम",
    navJobs: "नौकरियां",
    navAbout: "हमारे बारे में",
    navResources: "संसाधन",
    navCareerTips: "करियर टिप्स",
    candidateLogin: "उम्मीदवार लॉगिन",
    hrLogin: "HR लॉगिन",
    dashboard: "डैशबोर्ड",
    browseJobs: "नौकरियां देखें",
    myApplications: "मेरे आवेदन",
    savedJobs: "सेव की गई नौकरियां",
    resumes: "रिज़्यूमे",
    reports: "रिपोर्ट्स",
    notifications: "सूचनाएं",
    settings: "सेटिंग्स",
    signOut: "लॉग आउट",
    allLanguagesLabel: "सभी उपलब्ध भाषाएं",
    languageUpdatedToast: "भाषा {{lang}} में बदल दी गई है",
    changeLanguageBtn: "भाषा बदलें",
    reviewAgain: "फिर से देखें",
    backToDashboard: "डैशबोर्ड पर वापस जाएं",
    dailySlidesBadge: "{{count}} दैनिक स्लाइड्स",
    cardStackBtn: "कार्ड स्टैक",
    recommendedSubtitle: "आपकी प्रोफ़ाइल, कौशल और प्राथमिकताओं के आधार पर",
    noRecommendedTitle: "अभी कोई अनुशंसित नौकरी उपलब्ध नहीं है",
    noRecommendedSub: "नए अवसर खोजने के लिए सभी नौकरियां देखें।",
    recentApplications: "हाल के आवेदन",
    upcomingInterviews: "आगामी साक्षात्कार",
    topRecruiters: "शीर्ष कंपनियां",
    bookmarkedRoles: "बुकमार्क की गई नौकरियां",
    savedJobsSubtitle: "सेव की गई नौकरियां देखें और समय सीमा से पहले आवेदन करें।",
    noSavedJobsTitle: "अभी कोई सेव की गई नौकरी नहीं है",
    noSavedJobsSub: "आपने अभी तक कोई नौकरी सेव नहीं की है। नई नौकरियां खोजें और सेव करें।",
    discoverPositions: "नौकरियां खोजें",
    dailySlidesSwipeSub: "आपके लिए दैनिक विशेष नौकरियां — सेव करने के लिए स्वाइप करें",
  },
  ml: {
    navHome: "ഹോം",
    navJobs: "ജോലികൾ",
    navAbout: "ഞങ്ങളെക്കുറിച്ച്",
    navResources: "വിഭവങ്ങൾ",
    navCareerTips: "കരിയർ ടിപ്പുകൾ",
    candidateLogin: "ഉദ്യോഗാർത്ഥി ലോഗിൻ",
    hrLogin: "HR ലോഗിൻ",
    dashboard: "ഡാഷ്‌ബോർഡ്",
    browseJobs: "ജോലികൾ കാണുക",
    myApplications: "എന്റെ അപേക്ഷകൾ",
    savedJobs: "സേവ് ചെയ്ത ജോലികൾ",
    resumes: "റെസ്യൂമെ",
    reports: "റിപ്പോർട്ടുകൾ",
    notifications: "അറിയിപ്പുകൾ",
    settings: "ക്രമീകരണങ്ങൾ",
    signOut: "സൈൻ ഔട്ട്",
    allLanguagesLabel: "എല്ലാ ഭാഷകളും",
    languageUpdatedToast: "ഭാഷ {{lang}} ആയി മാറ്റി",
    changeLanguageBtn: "ഭാഷ മാറ്റുക",
    reviewAgain: "വീണ്ടും കാണുക",
    backToDashboard: "ഡാഷ്‌ബോർഡിലേക്ക് മടങ്ങുക",
    dailySlidesBadge: "{{count}} പ്രതിദിന സ്ലൈഡുകൾ",
    cardStackBtn: "കാർഡ് സ്റ്റാക്ക്",
    recommendedSubtitle: "നിങ്ങളുടെ പ്രൊഫൈലും നൈപുണ്യവും അടിസ്ഥാനമാക്കി",
    noRecommendedTitle: "നിലവിൽ ശുപാർശ ചെയ്ത ജോലികൾ ഇല്ല",
    noRecommendedSub: "പുതിയ അവസരങ്ങൾക്കായി ജോലികൾ പരിശോധിക്കുക.",
    recentApplications: "സമീപകാല അപേക്ഷകൾ",
    upcomingInterviews: "വരാനിരിക്കുന്ന അഭിമുഖങ്ങൾ",
    topRecruiters: "മുൻനിര കമ്പനികൾ",
    bookmarkedRoles: "സേവ് ചെയ്ത ജോലികൾ",
    savedJobsSubtitle: "സേവ് ചെയ്ത ജോലികൾ പരിശോധിച്ച് അവസാന തീയതിക്ക് മുമ്പ് അപേക്ഷിക്കുക.",
    noSavedJobsTitle: "സേവ് ചെയ്ത ജോലികൾ ഒന്നുമില്ല",
    noSavedJobsSub: "നിങ്ങൾ ഇതുവരെ ജോലികൾ ഒന്നും സേവ് ചെയ്തിട്ടില്ല.",
    discoverPositions: "ജോലികൾ കണ്ടെത്തുക",
    dailySlidesSwipeSub: "ദിവസേനയുള്ള പ്രത്യേക ജോലികൾ — സേവ് ചെയ്യാൻ സ്വൈപ്പ് ചെയ്യുക",
  },
  kn: {
    navHome: "ಮುಖಪುಟ",
    navJobs: "ಉದ್ಯೋಗಗಳು",
    navAbout: "ನಮ್ಮ ಬಗ್ಗೆ",
    navResources: "ಸಂಪನ್ಮೂಲಗಳು",
    navCareerTips: "ವೃತ್ತಿ ಸಲಹೆಗಳು",
    candidateLogin: "ಅಭ್ಯರ್ಥಿ ಲಾಗಿನ್",
    hrLogin: "HR ಲಾಗಿನ್",
    dashboard: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
    browseJobs: "ಉದ್ಯೋಗಗಳನ್ನು ಹುಡುಕಿ",
    myApplications: "ನನ್ನ ಅರ್ಜಿಗಳು",
    savedJobs: "ಉಳಿಸಿದ ಉದ್ಯೋಗಗಳು",
    resumes: "ರೆಸ್ಯೂಮ್",
    reports: "ವರದಿಗಳು",
    notifications: "ಸೂಚನೆಗಳು",
    settings: "ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
    signOut: "ಲಾಗ್ ಔಟ್",
    allLanguagesLabel: "ಎಲ್ಲಾ ಭಾಷೆಗಳು",
    languageUpdatedToast: "ಭಾಷೆಯನ್ನು {{lang}} ಗೆ ಬದಲಾಯಿಸಲಾಗಿದೆ",
    changeLanguageBtn: "ಭಾಷೆ ಬದಲಾಯಿಸಿ",
    reviewAgain: "ಮತ್ತೆ ನೋಡಿ",
    backToDashboard: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ಗೆ ಹಿಂತಿರುಗಿ",
    dailySlidesBadge: "{{count}} ದೈನಂದಿನ ಸ್ಲೈಡ್‌ಗಳು",
    cardStackBtn: "ಕಾರ್ಡ್ ಸ್ಟ್ಯಾಕ್",
    recommendedSubtitle: "ನಿಮ್ಮ ಪ್ರೊಫೈಲ್, ಕೌಶಲ್ಯಗಳು ಮತ್ತು ಆಸಕ್ತಿಗಳ ಆಧಾರದ ಮೇಲೆ",
    noRecommendedTitle: "ಸದ್ಯಕ್ಕೆ ಶಿಫಾರಸು ಮಾಡಿದ ಉದ್ಯೋಗಗಳಿಲ್ಲ",
    noRecommendedSub: "ಹೊಸ ಅವಕಾಶಗಳನ್ನು ಕಂಡುಹಿಡಿಯಲು ಉದ್ಯೋಗ ಪಟ್ಟಿಯನ್ನು ನೋಡಿ.",
    recentApplications: "ಇತ್ತೀಚಿನ ಅರ್ಜಿಗಳು",
    upcomingInterviews: "ಮುಂಬರುವ ಸಂದರ್ಶನಗಳು",
    topRecruiters: "ಪ್ರಮುಖ ಕಂಪನಿಗಳು",
    bookmarkedRoles: "ಉಳಿಸಿದ ಉದ್ಯೋಗಗಳು",
    savedJobsSubtitle: "ಉಳಿಸಿದ ಉದ್ಯೋಗಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಕೊನೆಯ ದಿನಾಂಕದ ಮೊದಲು ಅರ್ಜಿ ಸಲ್ಲಿಸಿ.",
    noSavedJobsTitle: "ಇನ್ನೂ ಯಾವುದೇ ಉದ್ಯೋಗಗಳನ್ನು ಉಳಿಸಿಲ್ಲ",
    noSavedJobsSub: "ನೀವು ಇನ್ನೂ ಯಾವುದೇ ಉದ್ಯೋಗವನ್ನು ಬುಕ್‌ಮಾರ್ಕ್ ಮಾಡಿಲ್ಲ.",
    discoverPositions: "ಉದ್ಯೋಗಗಳನ್ನು ಹುಡುಕಿ",
    dailySlidesSwipeSub: "ನಿಮ್ಮ ದೈನಂದಿನ ವಿಶೇಷ ಉದ್ಯೋಗಗಳು — ಉಳಿಸಲು ಸ್ವೈಪ್ ಮಾಡಿ",
  },
  te: {
    navHome: "హోమ్",
    navJobs: "ఉద్యోగాలు",
    navAbout: "మా గురించి",
    navResources: "వనరులు",
    navCareerTips: "కెరీర్ చిట్కాలు",
    candidateLogin: "అభ్యర్థి లాగిన్",
    hrLogin: "HR లాగిన్",
    dashboard: "డాష్‌బోర్డ్",
    browseJobs: "ఉద్యోగాలు చూడండి",
    myApplications: "నా దరఖాస్తులు",
    savedJobs: "సేవ్ చేసిన ఉద్యోగాలు",
    resumes: "రెజ్యూమ్",
    reports: "నివేదికలు",
    notifications: "నోటిఫికేషన్లు",
    settings: "సెట్టింగ్‌లు",
    signOut: "సైన్ అవుట్",
    allLanguagesLabel: "అన్ని భాషలు",
    languageUpdatedToast: "భాష {{lang}} కి మార్చబడింది",
    changeLanguageBtn: "భాష మార్చండి",
    reviewAgain: "మళ్ళీ చూడండి",
    backToDashboard: "డాష్‌బోర్డ్‌కు తిరిగి వెళ్ళండి",
    dailySlidesBadge: "{{count}} రోజువారీ స్లైడ్‌లు",
    cardStackBtn: "కార్డ్ స్టాక్",
    recommendedSubtitle: "మీ ప్రొఫైల్, నైపుణ్యాలు మరియు ప్రాధాన్యతల ఆధారంగా",
    noRecommendedTitle: "ప్రస్తుతం సిఫార్సు చేసిన ఉద్యోగాలు లేవు",
    noRecommendedSub: "కొత్త అవకాశాల కోసం అన్ని ఉద్యోగాలను చూడండి.",
    recentApplications: "ఇటీవలి దరఖాస్తులు",
    upcomingInterviews: "రాబోయే ఇంటర్వ్యూలు",
    topRecruiters: "ప్రముఖ కంపెనీలు",
    bookmarkedRoles: "బుక్‌మార్క్ చేసిన ఉద్యోగాలు",
    savedJobsSubtitle: "సేవ్ చేసిన ఉద్యోగాలను పరిశీలించి గడువులోగా దరఖాస్తు చేయండి.",
    noSavedJobsTitle: "ఇంకా సేవ్ చేసిన ఉద్యోగాలు లేవు",
    noSavedJobsSub: "మీరు ఇంకా ఏ ఉద్యోగాన్నీ సేవ్ చేయలేదు.",
    discoverPositions: "ఉద్యోగాలను కనుగొనండి",
    dailySlidesSwipeSub: "మీ రోజువారీ ప్రత్యేక ఉద్యోగాలు — సేవ్ చేయడానికి స్వైప్ చేయండి",
  },
};
