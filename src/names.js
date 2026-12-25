// The names of the ready-made habits in both languages, so that they follow the app's language after they are added.
// The build stops when a name in the packs (app.js, build_en.py) is missing here.
export const PACK_NAMES = [
  ["الصلوات الخمس في وقتها", "The five prayers on time"],
  ["السنن الرواتب", "Regular sunnah prayers"],
  ["صلاة الضحى", "Duha prayer"],
  ["صلاة الوتر", "Witr"],
  ["أذكار الصباح", "Morning adhkar"],
  ["أذكار المساء", "Evening adhkar"],
  ["أذكار النوم", "Bedtime adhkar"],
  ["الاستغفار", "Istighfar"],
  ["الصلاة على النبي ﷺ", "Salawat on the Prophet ﷺ"],
  ["الإكثار من الصلاة على النبي ﷺ", "Extra salawat on the Prophet ﷺ"],
  ["صفحتان من القرآن الكريم", "Quran, 2 pages"],
  ["سورة الملك قبل النوم", "Surat al-Mulk before sleep"],
  ["حفظ آية جديدة", "Memorize a new verse"],
  ["سورة الكهف", "Surat al-Kahf"],
  ["بر الوالدين", "Honor your parents"],
  ["صلة الرحم", "Keep family ties"],
  ["صدقة الجمعة", "Friday charity"],
  ["صيام الاثنين والخميس", "Fast Monday and Thursday"],
  ["صيام الأيام البيض", "Fast the White Days"],
  ["صيام العشر من ذي الحجة", "Fast the first days of Dhu al-Hijjah"],
  ["شرب الماء", "Drink water"],
  ["المشي ٢٠ دقيقة", "Walk 20 minutes"],
  ["القراءة ١٠ صفحات", "Read 10 pages"],
  ["النوم مبكرًا", "Sleep early"],
];
// Arabic names that two of them had before 0.5.0
const RENAMED = { 'الوتر': 'صلاة الوتر', 'ورد القرآن، صفحتان': 'صفحتان من القرآن الكريم' };
// the four suggestions of the first day before 0.5.0
export const FIRST_NAMES = [
  ["أذكار الصباح", "Morning adhkar"],
  ["شرب ٨ أكواب ماء", "Drink 8 glasses of water"],
  ["قراءة ١٠ صفحات", "Read 10 pages"],
  ["مشي ٢٠ دقيقة", "Walk 20 minutes"],
];
const NEW = ["عادة جديدة", "New habit"]; // the name a habit has until the person writes one

const other = (pairs, name, to) => { const p = pairs.find((x) => x[1 - to] === name); return p && p[to]; };

// The habit's name in `lang`. Only names the app itself gave are changed: the habit came from the library (its id says so)
// and its name was not edited. Whatever a person wrote stays as they wrote it.
export function localName(h, lang) {
  const to = lang === 'en' ? 1 : 0;
  if (/^n\d+m*$/.test(h.id)) return h.name === NEW[1 - to] ? NEW[to] : h.name;
  if (/^fd\d+_\d+m*$/.test(h.id)) return other(FIRST_NAMES, h.name, to) || h.name;
  if (/^(q\d+|[a-z]+\d+x\d+)m*$/.test(h.id)) { const name = RENAMED[h.name] || h.name; return other(PACK_NAMES, name, to) || name; }
  return h.name;
}
export const localNames = (habits, lang) => habits.map((h) => { const name = localName(h, lang); return name === h.name ? h : { ...h, name }; });
