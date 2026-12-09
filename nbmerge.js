// מיזוג בטוח של מחברת שהשתנתה בשני מכשירים (9.12.2026) – אותה לוגיקה בדיוק כמו באפליקציה (mobile/src/ink/merge.ts).
// שלושה צדדים: base = העותק שהמכשיר הזה התחיל ממנו (מה שירד/עלה בסנכרון האחרון), mine = המכשיר עכשיו, theirs = השרת עכשיו.
//  • עמוד או קו שנוסף באחד הצדדים – נשאר.
//  • קו שמחקתי (היה ב-base ואין אצלי) – נמחק; קו שנמחק במכשיר השני – נשאר מחוק.
//  • עמוד שנמחק בצד אחד ולא השתנה בשני – נמחק; אם בצד השני ציירו עליו – נשאר.
//  • טקסט מוקלד / כותרת / סוג דף: אם רק צד אחד שינה – הוא קובע; אם שניהם – שני הטקסטים נשמרים.
//  • שדות אחרים – מהעותק החדש יותר.

// זהות של קו: כלי, צבע, עובי ונקודות (לקווים אין מזהה)
const strokeKey = (s) => `${s.tool}|${s.color}|${s.width}|${(s.points || []).length}|${(s.points || []).slice(0, 6).join(",")}|${(s.points || []).slice(-6).join(",")}`;
const imgKey = (o) => o.id;

function merge3(base, mine, theirs, key) {
  const kb = new Set(base.map(key)), km = new Set(mine.map(key)), kt = new Set(theirs.map(key));
  const out = [], seen = new Set();
  // העותק שלהם, בלי מה שמחקתי (היה ב-base ואין אצלי)
  for (const x of theirs) { const k = key(x); if (kb.has(k) && !km.has(k)) continue; if (!seen.has(k)) { out.push(x); seen.add(k); } }
  // ועוד מה שהוספתי (לא היה ב-base) – אם אין להם כבר
  for (const x of mine) { const k = key(x); if (!kb.has(k) && !kt.has(k) && !seen.has(k)) { out.push(x); seen.add(k); } }
  return out;
}

const pick = (base, mine, theirs, both) => {
  const b = JSON.stringify(base), m = JSON.stringify(mine), t = JSON.stringify(theirs);
  if (m === t || m === b) return theirs;
  if (t === b) return mine;
  return both(mine, theirs);
};

function mergePage(b, m, t) {
  const base = b ?? { ...m, strokes: [], images: [] };
  return {
    ...t, ...m,
    bg: pick(base.bg, m.bg, t.bg, (x) => x),
    image: pick(base.image, m.image, t.image, (x, y) => x ?? y),
    imgBox: pick(base.imgBox, m.imgBox, t.imgBox, (x) => x),
    strokes: merge3(base.strokes ?? [], m.strokes ?? [], t.strokes ?? [], strokeKey),
    images: merge3(base.images ?? [], m.images ?? [], t.images ?? [], imgKey),
  };
}

export function mergeNotebooks(base, mine, theirs) {
  const b = base ?? { ...mine, pages: [] };
  const bp = new Map((b.pages || []).map((p) => [p.id, p]));
  const mp = new Map((mine.pages || []).map((p) => [p.id, p]));
  const tp = new Map((theirs.pages || []).map((p) => [p.id, p]));
  const pages = [];
  const touched = (p, q) => JSON.stringify(p) !== JSON.stringify(q);
  // קודם הסדר שלהם
  for (const t of theirs.pages || []) {
    const m = mp.get(t.id), bpg = bp.get(t.id);
    if (m) pages.push(mergePage(bpg, m, t));
    else if (bpg && !touched(bpg, t)) continue;    // מחקתי אותו, ושם לא שינו
    else pages.push(t);                            // חדש שם, או ששינו אותו אחרי שמחקתי – נשאר
  }
  // העמודים החדשים שלי (ועמודים שמחקו שם אבל אני שיניתי), אחרי העמוד שהיה לפניהם אצלי
  const myPages = mine.pages || [];
  for (let i = 0; i < myPages.length; i++) {
    const m = myPages[i];
    if (tp.has(m.id)) continue;
    const bpg = bp.get(m.id);
    if (bpg && !touched(bpg, m)) continue;         // מחקו אותו שם, ואני לא שיניתי
    const prev = i > 0 ? pages.findIndex((p) => p.id === myPages[i - 1].id) : -1;
    pages.splice(prev + 1, 0, m);
  }
  const text = pick(b.text ?? "", mine.text ?? "", theirs.text ?? "", (x, y) => `${x}\n\n${y}`);
  const title = pick(b.title ?? "", mine.title ?? "", theirs.title ?? "", (x) => x);
  const newer = String(mine.updatedAt ?? "") >= String(theirs.updatedAt ?? "") ? mine : theirs;
  return { ...theirs, ...newer, title, text, pages, updatedAt: new Date().toISOString() };
}
