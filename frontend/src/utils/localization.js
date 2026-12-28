export const CURRENCIES = {
  USD: { symbol: '$', rate: 1, label: 'USD ($)' },
  EUR: { symbol: '€', rate: 0.92, label: 'EUR (€)' },
  GBP: { symbol: '£', rate: 0.79, label: 'GBP (£)' },
  INR: { symbol: '₹', rate: 84.0, label: 'INR (₹)' },
  AED: { symbol: 'د.إ ', rate: 3.67, label: 'AED' },
  JPY: { symbol: '¥', rate: 152.0, label: 'JPY (¥)' },
  SGD: { symbol: 'S$', rate: 1.34, label: 'SGD (S$)' },
  CAD: { symbol: 'C$', rate: 1.39, label: 'CAD (C$)' },
  AUD: { symbol: 'A$', rate: 1.53, label: 'AUD (A$)' },
  CHF: { symbol: 'CHF ', rate: 0.88, label: 'CHF' },
};

export function formatMoney(amount, currency = 'USD') {
  const cfg = CURRENCIES[currency] || CURRENCIES.USD;
  const converted = (Number(amount) || 0) * cfg.rate;
  const digits = currency === 'JPY' ? 0 : 2;
  return `${cfg.symbol}${converted.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;
}

export const TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Los_Angeles',
  'America/Chicago',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];

// 60+ language-ready interface architecture
export const LANGUAGES = [
  { code: 'en', name: 'English' }, { code: 'es', name: 'Español' }, { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' }, { code: 'hi', name: 'हिन्दी (Hindi)' }, { code: 'ar', name: 'العربية (Arabic)' },
  { code: 'zh', name: '中文 (Chinese)' }, { code: 'ja', name: '日本語 (Japanese)' }, { code: 'ko', name: '한국어 (Korean)' },
  { code: 'pt', name: 'Português' }, { code: 'it', name: 'Italiano' }, { code: 'ru', name: 'Русский' },
  { code: 'nl', name: 'Nederlands' }, { code: 'tr', name: 'Türkçe' }, { code: 'th', name: 'ไทย' },
  { code: 'vi', name: 'Tiếng Việt' }, { code: 'id', name: 'Bahasa Indonesia' }, { code: 'ms', name: 'Bahasa Melayu' },
  { code: 'pl', name: 'Polski' }, { code: 'sv', name: 'Svenska' }, { code: 'no', name: 'Norsk' },
  { code: 'da', name: 'Dansk' }, { code: 'fi', name: 'Suomi' }, { code: 'el', name: 'Ελληνικά' },
  { code: 'he', name: 'עברית' }, { code: 'cs', name: 'Čeština' }, { code: 'ro', name: 'Română' },
  { code: 'hu', name: 'Magyar' }, { code: 'uk', name: 'Українська' }, { code: 'bg', name: 'Български' },
  { code: 'hr', name: 'Hrvatski' }, { code: 'sk', name: 'Slovenčina' }, { code: 'sl', name: 'Slovenščina' },
  { code: 'sr', name: 'Српски' }, { code: 'bn', name: 'বাংলা (Bengali)' }, { code: 'ta', name: 'தமிழ் (Tamil)' },
  { code: 'te', name: 'తెలుగు (Telugu)' }, { code: 'mr', name: 'मराठी (Marathi)' }, { code: 'gu', name: 'ગુજરાતી (Gujarati)' },
  { code: 'kn', name: 'ಕನ್ನಡ (Kannada)' }, { code: 'ml', name: 'മലയാളം (Malayalam)' }, { code: 'pa', name: 'ਪੰਜਾਬੀ (Punjabi)' },
  { code: 'ur', name: 'اردو (Urdu)' }, { code: 'fa', name: 'فارسی (Persian)' }, { code: 'sw', name: 'Kiswahili' },
  { code: 'tl', name: 'Tagalog' }, { code: 'ca', name: 'Català' }, { code: 'eu', name: 'Euskara' },
  { code: 'gl', name: 'Galego' }, { code: 'et', name: 'Eesti' }, { code: 'lv', name: 'Latviešu' },
  { code: 'lt', name: 'Lietuvių' }, { code: 'is', name: 'Íslenska' }, { code: 'ga', name: 'Gaeilge' },
  { code: 'cy', name: 'Cymraeg' }, { code: 'mt', name: 'Malti' }, { code: 'af', name: 'Afrikaans' },
  { code: 'zu', name: 'isiZulu' }, { code: 'am', name: 'አማርኛ' }, { code: 'ka', name: 'ქართული' },
  { code: 'hy', name: 'Հայերեն' }, { code: 'az', name: 'Azərbaycan' }, { code: 'kk', name: 'Қазақ' },
  { code: 'uz', name: 'Oʻzbek' }, { code: 'ne', name: 'नेपाली' }, { code: 'si', name: 'සිංහල' },
];

export const ROLE_NAV_MAP = {
  admin: ['dashboard', 'properties', 'rooms', 'guests', 'reservations', 'payments', 'housekeeping', 'maintenance', 'revenue', 'channels', 'marketplace', 'concierge', 'loyalty', 'enterprise', 'analytics', 'settings'],
  front_desk: ['dashboard', 'rooms', 'guests', 'reservations', 'payments', 'housekeeping', 'maintenance', 'concierge'],
  reservations: ['dashboard', 'properties', 'rooms', 'guests', 'reservations', 'channels', 'marketplace'],
  revenue: ['dashboard', 'revenue', 'channels', 'analytics', 'reservations'],
  housekeeping: ['dashboard', 'housekeeping', 'maintenance', 'rooms'],
  travel_agent: ['dashboard', 'marketplace', 'reservations', 'guests', 'channels'],
  corporate: ['dashboard', 'enterprise', 'marketplace', 'analytics', 'reservations'],
  finance: ['dashboard', 'payments', 'enterprise', 'analytics', 'revenue'],
  guest: ['dashboard', 'marketplace', 'concierge', 'loyalty', 'reservations'],
};

export const STATUS_COLORS = {
  Available: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Occupied: 'bg-blue-50 text-blue-700 ring-blue-200',
  Cleaning: 'bg-amber-50 text-amber-700 ring-amber-200',
  Maintenance: 'bg-rose-50 text-rose-700 ring-rose-200',
  Confirmed: 'bg-blue-50 text-blue-700 ring-blue-200',
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  'Checked-In': 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  'Checked-Out': 'bg-slate-100 text-slate-700 ring-slate-200',
  Cancelled: 'bg-rose-50 text-rose-700 ring-rose-200',
  Refunded: 'bg-purple-50 text-purple-700 ring-purple-200',
  Completed: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Paid: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Partial: 'bg-amber-50 text-amber-700 ring-amber-200',
  Issued: 'bg-blue-50 text-blue-700 ring-blue-200',
  Open: 'bg-rose-50 text-rose-700 ring-rose-200',
  'In Progress': 'bg-blue-50 text-blue-700 ring-blue-200',
  Resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Inspected: 'bg-purple-50 text-purple-700 ring-purple-200',
  Connected: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Warning: 'bg-amber-50 text-amber-700 ring-amber-200',
  Approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 ring-rose-200',
  Reimbursed: 'bg-purple-50 text-purple-700 ring-purple-200',
  Compliant: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  Exception: 'bg-rose-50 text-rose-700 ring-rose-200',
  Active: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};
