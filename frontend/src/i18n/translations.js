export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'English', status: 'active' },
  { code: 'om', label: 'Afaan Oromo', nativeLabel: 'Afaan Oromoo', status: 'beta' },
  { code: 'am', label: 'Amharic', nativeLabel: 'አማርኛ', status: 'beta' },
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
    openPortal: 'Open Portal',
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
    categoriesHeading: 'Reportable Public Service Categories',
    howItWorksHeading: 'How Shashemene Citizen Reporting Works',
  },
  common: {
    loading: 'Loading...',
    save: 'Save',
    cancel: 'Cancel',
    submit: 'Submit',
    backHome: 'Back to Home',
    skipToContent: 'Skip to main content',
    languageNote:
      'English is the baseline language in v1.0, with Afaan Oromo and Amharic translation dictionaries active for key civic navigation and structured for full review.',
  },
};

export const translations = {
  en,
  om: {
    ...en,
    brand: {
      ...en.brand,
      subtitle: 'Tajaajila Uummataa Ganda fi Bulchiinsa Magaalaa Shaashamannee',
    },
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
      openPortal: 'Poortaalii Bani',
    },
    home: {
      ...en.home,
      badge: 'Gabaasa Tajaajila Uummataa Sadarkaa Lamaa',
      heroTitle:
        'Rakkoo tajaajila naannoo keessanii kallattiin Ganda keessanitti gabaasaa; tarkaanfii hunda hordofaa.',
      primaryCta: 'Rakkoo Gabaasi',
      secondaryCta: 'Lakkoofsaan Hordofi',
      categoriesHeading: 'Ramaddiiwwan Tajaajila Uummataa',
      howItWorksHeading: 'Sirni Gabaasaa Shaashamannee Akkamitti Hojjeta',
    },
    common: {
      ...en.common,
      skipToContent: 'Gara qabiyyee ijoo darbi',
    },
  },
  am: {
    ...en,
    brand: {
      ...en.brand,
      subtitle: 'የሻሸመኔ ቀበሌ እና ከተማ አስተዳደር የህዝብ አገልግሎት ፖርታል',
    },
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
      openPortal: 'ፖርታል ክፈት',
    },
    home: {
      ...en.home,
      badge: 'ባለሁለት ደረጃ የህዝብ አገልግሎት ሪፖርት',
      heroTitle: 'የአካባቢ አገልግሎት ችግሮችን በቀጥታ ለቀበሌዎ ሪፖርት ያድርጉ እና እያንዳንዱን እርምጃ ይከታተሉ።',
      primaryCta: 'ችግር ሪፖርት አድርግ',
      secondaryCta: 'በመለያ ቁጥር ተከታተል',
      categoriesHeading: 'የሚዘገቡ የህዝብ አገልግሎት ምድቦች',
      howItWorksHeading: 'የሻሸመኔ የዜጎች ሪፖርት አሰራር',
    },
    common: {
      ...en.common,
      skipToContent: 'ወደ ዋናው ይዘት እለፍ',
    },
  },
};
