export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'English', status: 'active' },
  { code: 'om', label: 'Afaan Oromo', nativeLabel: 'Afaan Oromoo', status: 'scaffolded' },
  { code: 'am', label: 'Amharic', nativeLabel: 'አማርኛ', status: 'scaffolded' },
];

const en = {
  brand: {
    shortName: 'Shashemene SSCRCMS',
    fullName: 'Shashemene Smart Citizen Reporting & Complaint Management System',
    subtitle: 'Kebele & City Administration Public Service Portal',
  },
  nav: {
    home: 'Home',
    about: 'About',
    howItWorks: 'How It Works',
    categories: 'Categories',
    announcements: 'Announcements',
    track: 'Track Complaint',
    help: 'Help & Contact',
    login: 'Sign In',
    register: 'Register',
    reportProblem: 'Report a Problem',
  },
  home: {
    badge: 'Two-Level Public Service Reporting',
    heroTitle: 'Report local service issues directly to your Kebele and track every step.',
    heroDescription:
      'A transparent civic platform connecting Shashemene residents with Kebele administrations and Shashemene City Administration for electricity, water, sanitation, road, and public infrastructure issues.',
    primaryCta: 'Report a Problem',
    secondaryCta: 'Track by Reference',
    emergencyBanner:
      'Non-Emergency Platform: Do not use this website for life-threatening emergencies. Contact emergency services directly for immediate danger.',
  },
  common: {
    loading: 'Loading...',
    save: 'Save',
    cancel: 'Cancel',
    submit: 'Submit',
    backHome: 'Back to Home',
    languageNote:
      'English is the primary supported language in v1.0. Afaan Oromo and Amharic localization keys are structured and ready for verified translations.',
  },
};

export const translations = {
  en,
  om: {
    ...en,
    nav: {
      ...en.nav,
      home: 'Fuula Duraa',
      about: 'Waa’ee Keenya',
      howItWorks: 'Akkamitti Hojjeta',
      categories: 'Ramaddiiwwan',
      announcements: 'Beeksisota',
      track: 'Komiin Hordofi',
      help: 'Gargaarsa',
      login: 'Seeni',
      register: 'Galmaa’i',
      reportProblem: 'Rakkoo Gabaasi',
    },
  },
  am: {
    ...en,
    nav: {
      ...en.nav,
      home: 'መነሻ',
      about: 'ስለ እኛ',
      howItWorks: 'አሰራር',
      categories: 'ምድቦች',
      announcements: 'ማስታወቂያዎች',
      track: 'ቅሬታ መከታተያ',
      help: 'እገዛ እና አድራሻ',
      login: 'ግባ',
      register: 'ተመዝገብ',
      reportProblem: 'ችግር ሪፖርት አድርግ',
    },
  },
};
