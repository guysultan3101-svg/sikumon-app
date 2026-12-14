// תיקיות הקורסים – העתק 1:1 של האפליקציה (core/courseMerge.ts + data/useCourseFolders.ts, גיא 13.12.2026).
// כל קורס בפרופיל הוא תיקייה (גם בלי סיכומים), וסיכומים שנשמרו בשם אחר של אותו קורס (מודל / העלאה / תרגול) נכנסים אליה.
// תצוגה בלבד: שום שם לא משתנה בשרת. שם שלא מתאים בדיוק לקורס אחד נשאר בתיקייה משלו – אף סיכום לא נעלם.
import { courseKey } from "./search-he.js";

const TA = /(^|[\s\-–])(תרגיל|תרגול)(?=$|[\s\-–])/;
export const isTaCourse = (name) => TA.test(String(name || ""));
// מילות שם הקורס בלי "תרגיל", עם יי/וו כפולים כאות אחת
function words(name) {
  return courseKey(name).split(" ").filter((w) => w && !w.startsWith("#") && w !== "תרגיל" && w !== "תרגול").map((w) => w.replace(/יי/g, "י").replace(/וו/g, "ו"));
}
const within = (a, b) => a.length > 0 && a.every((w) => b.includes(w));

// התיקיות: הקורסים שלי; קורס תרגול מתקפל לקורס ההרצאה רק כשבדיוק קורס אחד מתאים
export function courseFolders(myCourses) {
  const list = (myCourses || []).filter(Boolean), out = [];
  for (const c of list) {
    if (isTaCourse(c)) {
      const w = words(c);
      const fits = list.filter((o) => o !== c && !isTaCourse(o) && (within(w, words(o)) || within(words(o), w)));
      if (fits.length === 1) continue;
    }
    if (!out.includes(c)) out.push(c);
  }
  return out;
}
// לאיזו תיקייה שייך שם קורס שמור: שם זהה, אחרת אותן מילים – רק כשבדיוק תיקייה אחת מתאימה
export function folderOf(saved, folders) {
  if (folders.includes(saved)) return saved;
  const w = words(saved);
  const fits = folders.filter((f) => { const fw = words(f); return within(w, fw) || within(fw, w); });
  return fits.length === 1 ? fits[0] : saved;
}

export const COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#8B5CF6", "#EC4899", "#F97316", "#06B6D4", "#84CC16", "#EF4444", "#6366F1", "#14B8A6", "#A855F7", "#EAB308"];
export const NEW_MS = 3 * 864e5;
export const isNb = (s) => String(s.title || "").startsWith("📓");
export const isFormula = (s) => s.kind === "formulas" || String(s.title || "").startsWith("דף נוסחאות");
export const nSum = (n) => (n === 1 ? "סיכום אחד" : `${n} סיכומים`);

/**
 * items: כל הסיכומים (שלי, וששיתפו איתי – עם from / fromId), כל אחד עם course, title, date.
 * מחזיר תיקיות: name, color, total, newCount, lessons, formulas, nb, nbMissing, mine, shared[{name,list}], sharedCount.
 */
export function buildFolders(items, myCourses0) {
  const myCourses = (myCourses0 || []).filter(Boolean);
  const base = courseFolders(myCourses);
  const sorted = [...items].sort((a, b) => Number(isNb(b)) - Number(isNb(a)) || String(b.date).localeCompare(String(a.date)));
  // סיכום ששיתפו איתי נכנס לקורס שלי באותו שם (גם אם אצל החבר הוא כתוב קצת אחרת)
  const myKeys = new Map();
  for (const c of [...myCourses, ...sorted.filter((x) => !x.from).map((x) => x.course)]) { const k = courseKey(c); if (c && !myKeys.has(k)) myKeys.set(k, c); }
  const by = new Map();
  for (const f of base) by.set(f, { mine: [], shared: [] });
  for (const s0 of sorted) {
    const s = s0.from ? { ...s0, course: myKeys.get(courseKey(s0.course)) || s0.course } : s0;
    const f = folderOf(s.course || "כללי", base);
    if (!by.has(f)) by.set(f, { mine: [], shared: [] });
    const b = by.get(f);
    if (!s.from) b.mine.push(s);
    else { const k = s.fromId || s.from; let p = b.shared.find((x) => x.key === k); if (!p) b.shared.push((p = { key: k, name: s.from, list: [] })); p.list.push(s); }
  }
  const t = Date.now();
  const out = [...by.entries()].map(([name, b], i) => {
    const mine = [...b.mine].sort((x, y) => String(y.date).localeCompare(String(x.date)));
    const nb = mine.find(isNb);
    const formulas = mine.filter(isFormula);
    const lessons = mine.filter((x) => !isNb(x) && !isFormula(x)).map((x) => ({ ...x, ta: isTaCourse(x.course) }));
    const shared = b.shared.sort((x, y) => y.list.length - x.list.length || x.name.localeCompare(y.name, "he"));
    return {
      name, color: COLORS[i % COLORS.length], total: mine.length, mine, shared, sharedCount: shared.reduce((n, x) => n + x.list.length, 0),
      newCount: lessons.filter((x) => t - new Date(x.date).getTime() < NEW_MS).length,
      lessons, formulas, nb, nbMissing: nb ? lessons.filter((x) => String(x.date) > String(nb.date)).length : 0,
    };
  });
  // קורסים עם סיכומים קודם (לפי סדר הפרופיל), אחר כך הריקים
  return [...out.filter((f) => f.total || f.sharedCount), ...out.filter((f) => !f.total && !f.sharedCount)];
}

// בדף קורס, 4 הריבועים פותחים את הדף מסונן לקורס (sessionStorage "clearly-folder", נקרא פעם אחת)
export function takeFolder() { try { const f = sessionStorage.getItem("clearly-folder") || ""; sessionStorage.removeItem("clearly-folder"); return f; } catch { return ""; } }
/** האם שם קורס שמור שייך לתיקייה (בלי תיקייה = הכול) */
export const inFolder = (saved, folder, myCourses) => !folder || folderOf(saved || "", courseFolders(myCourses || [])) === folder;
