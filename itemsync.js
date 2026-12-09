// המידע שנשמר רק בדפדפן ← גם בשרת (8.12.2026, שלב 3, באישור גיא).
// מבחנים שיצרתי, השאלות שלי, כרטיסיות וההתקדמות בהן, ניסיונות במבחנים, תאריכים ידניים, תיבת ההודעות, פודקאסטים ו"מהמודל".
// 9.12.2026: גם לוח המבחנים ומערכת השעות שהסטודנט ערך ידנית (prefs) – kind "exams"/"timetable", item_id "mine",
// data = { exams:[...] | timetable:[...], edited:true } – אותו מבנה בדיוק כמו באפליקציה.
// כך מי שמתחבר ממכשיר אחר (או מהאפליקציה) רואה את מה שהיה לו. שום דבר לא נמחק מהמכשיר בגלל הסנכרון.
//
// איך: לכל פריט שומרים במכשיר "טביעת אצבע" של מה שסונכרן בפעם האחרונה.
// 1) מושכים מהשרת מה שהשתנה מאז הפעם הקודמת. פריט שלא שונה כאן מאז – מקבל את הגרסה מהשרת (גם מחיקה).
// 2) שולחים לשרת כל פריט שהשתנה כאן (או נמחק כאן) מאז הסנכרון הקודם.
// בפעם הראשונה: כל מה שיש במכשיר עולה לשרת, ומה שיש בשרת ואין כאן – יורד.

const KEY = "clearly-items-sync";        // { owner, since, h: { "kind/id": hash } }
const MAX = 190 * 1024;                  // השרת מקבל עד 200KB לשורה

// סוג בשרת לפי הפריט בספרייה המקומית (library). null = לא מסנכרנים (סיכומים כבר בשרת, קבצי קול וכו')
export function kindOf(it) {
  if (!it || !it.id) return null;
  if (it.id === "cards-state") return "card_state";
  if (it.id === "deadlines") return "deadlines";
  if (it.id === "inbox") return "inbox";
  if (it.id === "podcasts") return "podcasts";
  if (it.id === "moodle-feed") return "moodle_feed";
  if (it.type === "quiz" && it.source === "mine") return "quiz";
  if (it.type === "tq") return "question";
  if (it.type === "card") return "card";
  return null;
}
// מסמך אחד (תאריכים, תיבת הודעות, כרטיסיות…) שהשתנה גם כאן וגם במכשיר אחר: מאחדים ולא דורסים.
// רשימות – איחוד לפי id (ו"נקרא" אם נקרא באחד מהם); אובייקטים – איחוד מפתחות; השאר – מה שיש כאן.
const DOCS = new Set(["card_state", "deadlines", "inbox", "podcasts", "moodle_feed"]);
export function merge(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) {
    const idOf = (x) => (x && typeof x === "object" ? x.id ?? x.key ?? JSON.stringify(x) : JSON.stringify(x));
    const m = new Map(b.map((x) => [idOf(x), x]));
    for (const x of a) { const k = idOf(x), y = m.get(k); m.set(k, y && typeof y === "object" && typeof x === "object" ? { ...y, ...x, ...(y.read || x.read ? { read: true } : {}) } : x); }
    return [...m.values()];
  }
  if (a && b && typeof a === "object" && typeof b === "object") {
    const o = { ...b };
    for (const k of Object.keys(a)) o[k] = k in b ? merge(a[k], b[k]) : a[k];
    return o;
  }
  return a ?? b;
}
function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + ":" + s.length; }
// מצב נפרד לכל חשבון (כך חזרה של בעל המכשיר לא מתחילה מאפס ולא מעלה מחדש את כל מה שבמכשיר)
const load = (uid) => { try { return JSON.parse(localStorage.getItem(KEY + ":" + uid) || "null"); } catch { return null; } };
const save = (v) => { try { localStorage.setItem(KEY + ":" + v.owner, JSON.stringify(v)); } catch { /* */ } };

let running = null;
export function syncItems(ctx) { running ||= run(ctx).finally(() => { running = null; }); return running; }

async function run({ api, store, prefs }) {
  const uid = api.user()?.id;
  if (!uid || api.isDemo?.()) return { pulled: 0, pushed: 0 };
  // המידע במכשיר (IndexedDB) משותף לכל מי שמתחבר בדפדפן הזה. לכן מסנכרנים רק את בעל המכשיר – מי שהתחבר כאן ראשון.
  // חשבון אחר באותו דפדפן (מחשב משותף): לא מושכים אליו ולא מעלים ממנו כלום – כדי שמידע של אחד לא יגיע לחשבון של השני.
  let devOwner = null; try { devOwner = localStorage.getItem("clearly-items-owner"); if (!devOwner) localStorage.setItem("clearly-items-owner", (devOwner = uid)); } catch { return { pulled: 0, pushed: 0 }; }
  if (devOwner !== uid) { try { localStorage.setItem("clearly-items-foreign", "1"); } catch { /* */ } return { pulled: 0, pushed: 0, foreign: true }; }
  let st = load(uid) || { owner: uid, since: null, h: {} };
  // מישהו אחר התחבר בדפדפן הזה מאז הסנכרון הקודם: מה שנוצר במכשיר בינתיים אולי שלו – לא מעלים אותו לחשבון של בעל המכשיר.
  let rebase = false; try { rebase = localStorage.getItem("clearly-items-foreign") === "1"; } catch { /* */ }
  // מה יש עכשיו במכשיר
  const local = new Map();
  for (const it of await store.listItems()) { const k = kindOf(it); if (k) local.set(`${k}/${it.id}`, { kind: k, id: it.id, data: it }); }
  for (const a of await store.listAttempts()) if (a?.id) local.set(`attempt/${a.id}`, { kind: "attempt", id: a.id, data: a });
  // לוח מבחנים / מערכת שעות שנערכו ידנית (רק אם נערכו – אחרת הם מגיעים מהאוניברסיטה ולא צריך לסנכרן)
  if (prefs) {
    applyPending(prefs);
    const p = prefs.get();
    if (p?.examsEdited) local.set("exams/mine", { kind: "exams", id: "mine", data: { exams: p.exams || [], edited: true } });
    if (p?.timetableEdited) local.set("timetable/mine", { kind: "timetable", id: "mine", data: { timetable: p.timetable || [], edited: true } });
    // תיקיות קורס שנמחקו (9.12.2026): כדי שתיקייה שנמחקה במכשיר אחד (או באפליקציה) לא תחזור מהמודל במכשיר אחר
    if (Array.isArray(p?.hiddenCourses) && (p.hiddenCourses.length || st.h["hidden_courses/mine"])) local.set("hidden_courses/mine", { kind: "hidden_courses", id: "mine", data: { hiddenCourses: p.hiddenCourses, edited: true } });
  }
  const hk = (kind, data) => hash(PREF_KINDS[kind] ? canon(data) : JSON.stringify(data));   // לוח מבחנים/מערכת: בלי תלות בסדר השדות של jsonb
  const cur = (x) => hk(x.kind, x.data);
  const put = (kind, data) => putAny(store, prefs, kind, data), del = (kind, id) => delAny(store, prefs, kind, id);

  // 1) מושכים מהשרת
  let pulled = 0, since = st.since;
  for (let page = 0; page < 20; page++) {
    const rows = await api.itemsPull(since);   // מ-updated_at >= since (שורות על הגבול חוזרות – זה לא מזיק, הן זהות)
    for (const r of rows) {
      const key = `${r.kind}/${r.item_id}`, mine = local.get(key);
      // מעבר מהגרסה הקודמת: לוח מבחנים/מערכת שסונכרן עם טביעה הישנה (JSON.stringify) ובלי בסיס – לא נחשב "השתנה כאן"
      const legacySame = mine && PREF_KINDS[r.kind] && !st.base?.[key] && st.h[key] === hash(JSON.stringify(mine.data));
      const changedHere = mine ? (cur(mine) !== st.h[key] && !legacySame) : !!st.h[key];   // השתנה (או נמחק) כאן מאז הסנכרון הקודם
      if (mine && changedHere && !r.deleted_at && PREF_KINDS[r.kind]) {
        // לוח מבחנים / מערכת שנערכו גם כאן וגם במכשיר אחר: מיזוג משלושה צדדים (9.12.2026) – כלום לא נדרס
        // בסיס: העותק מהסנכרון הקודם. אין (מעבר מהגרסה הקודמת) אבל השרת לא השתנה מאז הסנכרון הקודם – השרת עצמו הוא הבסיס
        const base = st.base?.[key] || (st.since && r.updated_at <= st.since ? r.data : null);
        const m = mergePrefDoc(r.kind, base, mine.data, r.data);
        await put(r.kind, m); local.set(key, { kind: r.kind, id: r.item_id, data: m }); st.h[key] = hk(r.kind, r.data); (st.base ||= {})[key] = r.data; pulled++;
      } else if (mine && changedHere && !r.deleted_at && DOCS.has(r.kind)) {
        // השתנה בשני המקומות: מאחדים, שומרים כאן, ובשלב 2 האיחוד עולה לשרת
        const m = merge(mine.data, r.data);
        await put(r.kind, m); local.set(key, { kind: r.kind, id: r.item_id, data: m }); st.h[key] = hk(r.kind, r.data); pulled++;
      } else if (!changedHere || !st.since) {
        if (r.deleted_at) {
          if (mine && !changedHere) { await del(r.kind, r.item_id); local.delete(key); pulled++; }
          delete st.h[key];
        } else if (!mine || !changedHere) {
          await put(r.kind, r.data); local.set(key, { kind: r.kind, id: r.item_id, data: r.data }); st.h[key] = hk(r.kind, r.data); if (PREF_KINDS[r.kind]) (st.base ||= {})[key] = r.data; pulled++;
        }
      }
      since = r.updated_at;
    }
    if (rows.length < 1000) break;
  }
  // 2) שולחים לשרת מה שהשתנה כאן
  const out = [];
  if (rebase) {
    for (const [key, x] of local) st.h[key] = cur(x);   // מה שיש עכשיו במכשיר נחשב "כבר מסונכרן" – לא עולה
    st.since = since; save(st);
    try { localStorage.removeItem("clearly-items-foreign"); } catch { /* */ }
    return { pulled, pushed: 0, rebased: true };
  }
  for (const [key, x] of local) {
    const h = cur(x);
    if (st.h[key] === h) continue;
    if (JSON.stringify(x.data).length > MAX) continue;   // גדול מדי לשרת – נשאר רק במכשיר
    out.push({ kind: x.kind, item_id: x.id, data: x.data, deleted_at: null, _key: key, _h: h });
  }
  // לוח מבחנים/מערכת: האתר אף פעם לא מוחק אותם בשרת (אין באתר "ביטול עריכה"; הגדרות שעוד לא קיימות – כמו במכשיר חדש באמצע השאלון – הן לא מחיקה)
  for (const key of Object.keys(st.h)) if (!local.has(key) && !PREF_KINDS[key.split("/")[0]]) { const [kind, ...rest] = key.split("/"); out.push({ kind, item_id: rest.join("/"), data: {}, deleted_at: new Date().toISOString(), _key: key, _h: null }); }
  let pushed = 0;
  for (let i = 0; i < out.length; i += 100) {
    const part = out.slice(i, i + 100);
    await api.itemsPush(part.map(({ _key, _h, ...r }) => r));
    for (const r of part) { if (r._h) st.h[r._key] = r._h; else delete st.h[r._key]; if (PREF_KINDS[r.kind] && !r.deleted_at) (st.base ||= {})[r._key] = r.data; }
    pushed += part.length;
  }
  st.since = since;
  save(st);
  return { pulled, pushed };
}
const PREF_KINDS = { exams: ["exams", "examsEdited"], timetable: ["timetable", "timetableEdited"], hidden_courses: ["hiddenCourses", null] };
// השוואה בלי תלות בסדר השדות (השרת שומר jsonb וממיין את המפתחות אחרת מהטופס)
const canon = (v) => Array.isArray(v) ? `[${v.map(canon).join(",")}]` : v && typeof v === "object" ? `{${Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canon(v[k])).join(",")}}` : JSON.stringify(v ?? null);
// מיזוג משלושה צדדים, כמו קווים במחברת: הזהות של שורה = כל התוכן שלה.
//  • שורה שנוספה באחד הצדדים – נשארת.  • שורה שנמחקה (או שונתה) בצד אחד ולא נגעו בה בשני – הגרסה החדשה.
//  • אותה שורה שונתה אחרת בשני הצדדים – שתי הגרסאות נשמרות (כלום לא נמחק בשקט).
export function mergePrefDoc(kind, base, mine, theirs) {
  const field = PREF_KINDS[kind][0];
  const list = (d) => (d && Array.isArray(d[field]) ? d[field] : []);
  const kb = new Set(list(base).map(canon)), km = new Set(list(mine).map(canon)), kt = new Set(list(theirs).map(canon));
  const out = [], seen = new Set();
  for (const x of list(theirs)) { const k = canon(x); if (kb.has(k) && !km.has(k)) continue; if (!seen.has(k)) { out.push(x); seen.add(k); } }   // שלהם, בלי מה שמחקתי
  for (const x of list(mine)) { const k = canon(x); if (!kb.has(k) && !kt.has(k) && !seen.has(k)) { out.push(x); seen.add(k); } }               // ועוד מה שהוספתי
  return { [field]: out, edited: true };
}
const PENDING = "clearly-items-pending-prefs";   // הגיע מהשרת לפני שיש במכשיר הגדרות (מכשיר חדש באמצע הרשמה) – יוחל אחר כך
function applyPending(prefs) {
  let pend = null; try { pend = JSON.parse(localStorage.getItem(PENDING) || "null"); } catch { /* */ }
  if (!pend || !prefs.get()) return;
  for (const [kind, data] of Object.entries(pend)) setPref(prefs, kind, data);
  try { localStorage.removeItem(PENDING); } catch { /* */ }
}
function setPref(prefs, kind, data) {
  const [field, flag] = PREF_KINDS[kind];
  const p = prefs.get();
  if (!p) { let pend = {}; try { pend = JSON.parse(localStorage.getItem(PENDING) || "{}"); } catch { /* */ } pend[kind] = data; try { localStorage.setItem(PENDING, JSON.stringify(pend)); } catch { /* */ } return; }
  if (kind === "hidden_courses") {
    // רשימת התיקיות שנמחקו: הקורסים יוצאים גם מהתיקיות ומהמערכת במכשיר הזה. מחיקה בשרת לא מחזירה אותם (אין "ביטול")
    if (!data) return;
    const hidden = [...new Set([...(Array.isArray(data.hiddenCourses) ? data.hiddenCourses : [])])];
    p.hiddenCourses = hidden;
    p.courses = (p.courses || []).filter((c) => !hidden.includes(c));
    if (!p.timetableEdited) p.timetable = (p.timetable || []).filter((x) => !hidden.includes(x.course));
    prefs.set(p); return;
  }
  if (data) { p[field] = Array.isArray(data[field]) ? data[field] : []; p[flag] = data.edited !== false; }
  else p[flag] = false;   // נמחק בשרת: חוזרים ללוח של האוניברסיטה (מתעדכן בסנכרון הבא)
  prefs.set(p);
}
async function putAny(store, prefs, kind, data) {
  if (PREF_KINDS[kind]) { if (prefs) setPref(prefs, kind, data); return; }
  if (kind === "attempt") await store.addAttempt(data); else await store.putItem(data);
}
async function delAny(store, prefs, kind, id) {
  if (PREF_KINDS[kind]) { if (prefs) setPref(prefs, kind, null); return; }
  if (kind === "attempt") { if (store.deleteAttempt) await store.deleteAttempt(id); } else await store.deleteItem(id);
}
