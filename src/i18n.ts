import { digits, type Lang } from './core/format';

// Plain words a worker would actually say. Nepali is the default.
const ne = {
  appName: 'पसिना',
  tagline: 'ड्युटी र ओभरटाइमको डायरी',
  today: 'आज',
  yesterday: 'हिजो',
  backToToday: 'आजमा फर्कनुहोस्',
  shiftChip: '{h} घण्टा ड्युटी',
  ot: 'ओभरटाइम',
  otChip: '+{h}',
  otMore: 'अरू',
  otCustomTitle: 'कति घण्टा ओभरटाइम?',
  hoursUnit: 'घण्टा',
  less: 'घटाउनुहोस्',
  more: 'बढाउनुहोस्',
  done: 'भयो',
  close: 'बन्द गर्नुहोस्',
  cancel: 'रद्द',
  saved: 'सेभ भयो',
  notSavedMemory: 'यो फोनमा सेभ गर्न सकिएन — एप बन्द गर्दा हराउन सक्छ। ब्याकअप लिनुहोस्।',
  firstAction: 'आज ड्युटी गर्नुभयो? माथिको "{h} घण्टा ड्युटी" थिच्नुहोस्।',
  dayMenu: 'दिन बदल्नुहोस्',
  dayMenuTitle: '{date} — कस्तो दिन?',
  longPressHint: 'कुनै दिन थिचिराख्दा बिदा/बिरामी छान्न मिल्छ।',
  kind_work: 'ड्युटी दिन',
  kind_rest: 'हप्ते छुट्टी',
  kind_holiday: 'सरकारी बिदा',
  kind_off: 'बिदा लिएको',
  kind_sick: 'बिरामी',
  kindHint_work: 'सामान्य काम गर्ने दिन',
  kindHint_rest: 'हप्ताको छुट्टी — काम गरे छुट्टीको दरमा',
  kindHint_holiday: 'सार्वजनिक बिदा — काम गरे बिदाको दरमा',
  kindHint_off: 'काम नगरेको दिन',
  kindHint_sick: 'बिरामी भएर काम नगरेको',
  rowHours: '{h} घण्टा',
  rowOT: 'OT {h}',
  notLogged: 'लेखिएको छैन',
  monthStrip: 'ड्युटी {days} दिन · OT {ot} घण्टा',
  prevMonth: 'अघिल्लो महिना',
  nextMonth: 'अर्को महिना',
  editingDay: '{date} को ड्युटी',
  nav_diary: 'डायरी',
  nav_pay: 'हिसाब',
  nav_remit: 'पठाएको',
  nav_settings: 'सेटिङ',
  // settings
  settingsTitle: 'सेटिङ',
  language: 'भाषा',
  langToggle: 'English मा हेर्नुहोस्',
  largeText: 'ठूलो अक्षर',
  largeOn: 'ठूलो अक्षर: खुला',
  largeOff: 'ठूलो अक्षर: बन्द',
  // weekdays / months
  wd0: 'आइतबार', wd1: 'सोमबार', wd2: 'मंगलबार', wd3: 'बुधबार', wd4: 'बिहीबार', wd5: 'शुक्रबार', wd6: 'शनिबार',
  ws0: 'आइत', ws1: 'सोम', ws2: 'मंगल', ws3: 'बुध', ws4: 'बिही', ws5: 'शुक्र', ws6: 'शनि',
  m1: 'जनवरी', m2: 'फेब्रुअरी', m3: 'मार्च', m4: 'अप्रिल', m5: 'मे', m6: 'जुन',
  m7: 'जुलाई', m8: 'अगस्ट', m9: 'सेप्टेम्बर', m10: 'अक्टोबर', m11: 'नोभेम्बर', m12: 'डिसेम्बर',
};

export type Key = keyof typeof ne;

const en: Record<Key, string> = {
  appName: 'Pasina',
  tagline: 'Duty and overtime diary',
  today: 'Today',
  yesterday: 'Yesterday',
  backToToday: 'Back to today',
  shiftChip: '{h} hr duty',
  ot: 'Overtime',
  otChip: '+{h}',
  otMore: 'Other',
  otCustomTitle: 'How many OT hours?',
  hoursUnit: 'hours',
  less: 'Less',
  more: 'More',
  done: 'Done',
  close: 'Close',
  cancel: 'Cancel',
  saved: 'Saved',
  notSavedMemory: 'Could not save on this phone — it may be lost when the app closes. Take a backup.',
  firstAction: 'Worked today? Tap "{h} hr duty" above.',
  dayMenu: 'Change day',
  dayMenuTitle: '{date} — what kind of day?',
  longPressHint: 'Press and hold a day to mark leave or sick.',
  kind_work: 'Duty day',
  kind_rest: 'Weekly off',
  kind_holiday: 'Public holiday',
  kind_off: 'Leave',
  kind_sick: 'Sick',
  kindHint_work: 'Normal working day',
  kindHint_rest: 'Weekly off — work is paid at the off-day rate',
  kindHint_holiday: 'Public holiday — work is paid at the holiday rate',
  kindHint_off: 'Did not work',
  kindHint_sick: 'Off sick',
  rowHours: '{h} hr',
  rowOT: 'OT {h}',
  notLogged: 'Not written',
  monthStrip: 'Duty {days} days · OT {ot} hr',
  prevMonth: 'Previous month',
  nextMonth: 'Next month',
  editingDay: 'Duty for {date}',
  nav_diary: 'Diary',
  nav_pay: 'Pay',
  nav_remit: 'Sent home',
  nav_settings: 'Settings',
  settingsTitle: 'Settings',
  language: 'Language',
  langToggle: 'नेपालीमा हेर्नुहोस्',
  largeText: 'Large text',
  largeOn: 'Large text: on',
  largeOff: 'Large text: off',
  wd0: 'Sunday', wd1: 'Monday', wd2: 'Tuesday', wd3: 'Wednesday', wd4: 'Thursday', wd5: 'Friday', wd6: 'Saturday',
  ws0: 'Sun', ws1: 'Mon', ws2: 'Tue', ws3: 'Wed', ws4: 'Thu', ws5: 'Fri', ws6: 'Sat',
  m1: 'January', m2: 'February', m3: 'March', m4: 'April', m5: 'May', m6: 'June',
  m7: 'July', m8: 'August', m9: 'September', m10: 'October', m11: 'November', m12: 'December',
};

export const dictionaries: Record<Lang, Record<Key, string>> = { ne, en };

let current: Lang = 'ne';
export const setLang = (l: Lang) => {
  current = l;
  if (typeof document !== 'undefined') document.documentElement.lang = l;
};
export const lang = () => current;

/** t('shiftChip', { h: 8 }) — numbers in vars are shown in the current script. */
export function t(key: Key, vars: Record<string, string | number> = {}, l: Lang = current): string {
  const s = dictionaries[l][key] ?? dictionaries.ne[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => {
    const v = vars[k];
    if (v === undefined) return '';
    return typeof v === 'number' ? digits(v, l) : v;
  });
}
