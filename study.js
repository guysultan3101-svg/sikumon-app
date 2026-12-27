// סיכומים ומבחנים: ייבוא מ-Drive, רשימת סיכומים לפי קורס, מבחנים אישיים, היסטוריה ויצירת מבחן.
// הכול נשמר במכשיר (IndexedDB) – שום דבר לא עולה לשרת.

import { takeQuizSlot, markQuizStarted } from "./limits.js";
import { matchCourse } from "./uni-merge.js";
import { makeQuery, markDom, courseKey } from "./search-he.js";
import { buildFolders, nSum, NEW_MS } from "./folders.js";
import { centerOnOpen, openSheet } from "./sheet.js";
import { renderViz } from "./vizsum.js";
import { breakMath } from "./mathlines.js";

export function initStudy(ctx) {
  const { view, $, esc, svg, toast, prefs, store, demoQuiz } = ctx;
  // "שיעור 5 · 3.11.2026" לסיכום של שיעור (מזום / מהקלטה); אחרת רק התאריך
  const when = (s) => (s.lessonDate ? ctx.lessonLabel(s.course, s.lessonDate, s.lessonNo) : fmtDay(s.date));
  const srcIcon = (s) => (s.source === "zoom" ? "📹 " : s.source === "recording" ? "🎙️ " : "");
  const fmtDay = (iso) => new Date(iso).toLocaleDateString("he-IL", { day: "numeric", month: "numeric", year: "2-digit" });
  const byCourse = (items) => {
    const order = prefs.get().courses || [];
    const m = new Map();
    for (const it of items) { if (!m.has(it.course)) m.set(it.course, []); m.get(it.course).push(it); }
    return [...m.entries()].sort((a, b) => (order.indexOf(a[0]) + 1 || 99) - (order.indexOf(b[0]) + 1 || 99));
  };
  // טווח מספרים בכותרת (1–2) מוצג משמאל לימין, כדי שלא יתהפך
  // רק טווח של שני מספרים ("1–2"); תאריך כמו 12-11-2026 נשאר כמו שהוא (הוא כבר מוצג נכון)
  const escT = (t) => esc(t).replace(/(?<![\d.\/]|\d\s*[–-]\s*)(\d+)\s*([–-])\s*(\d+)(?![\d.\/]|\s*[–-]\s*\d)/g, '<bdi dir="ltr">$1$2$3</bdi>');
  const lib = async (type) => (await store.listItems()).filter((x) => x.type === type);

  // ---------- ייבוא החבילה מ-Drive ----------
  async function importPack(file) {
    let pack;
    try { pack = JSON.parse(await file.text()); } catch { throw new Error("הקובץ לא נקרא. בחר/י את 'סיכומון - החומר שלי.json'."); }
    return applyPack(pack);
  }
  async function applyPack(pack) {
    if (pack?.type !== "sikumon-pack") throw new Error("זה לא קובץ של Clearly.");
    for (const s of pack.summaries || []) await store.putItem({ ...s, type: "summary" });
    if (pack.moodle) await store.putItem({ id: "moodle-feed", type: "moodle", courses: pack.moodle, at: pack.createdAt });
    if (pack.deadlines) await store.putItem({ id: "deadlines", type: "deadlines", events: pack.deadlines, at: pack.createdAt });
    if (pack.podcasts) await store.putItem({ id: "podcasts", type: "podcasts", items: pack.podcasts, at: pack.createdAt });
    if (pack.messages) await store.putItem({ id: "pack-messages", type: "messages", items: pack.messages, at: pack.createdAt });
    for (const q of pack.quizzes || []) await store.putItem({ ...q, type: "quiz" });
    // תמלולי שיעורים מהזום (מהמחשב) – מופיעים באזור ההקלטות של הקורס, מחוברים לסיכום של אותו שיעור
    for (const t of pack.transcripts || []) await store.putItem({ ...t, type: "transcript" });
    // קורסים חדשים מ-Moodle נכנסים גם למחברות
    const p = prefs.get();
    const add = (pack.courses || []).filter((c) => !(p.courses || []).includes(c) && !(p.hiddenCourses || []).includes(c));
    // מערכת השעות מגיעה מהמחשב, כל עוד לא שינית אותה בעצמך באפליקציה
    if (pack.exams?.length && !p.examsEdited) p.exams = pack.exams;
    if (pack.timetable?.length && !p.timetableEdited) p.timetable = pack.timetable.filter((x) => !(p.hiddenCourses || []).includes(x.course));
    p.courses = [...(p.courses || []), ...add];
    p.lastImport = new Date().toISOString();
    prefs.set(p);
    return { summaries: (pack.summaries || []).length, quizzes: (pack.quizzes || []).length, courses: add.length };
  }
  // ---------- סנכרון אוטומטי מהמחשב (מודל + סיכומים + מבחנים) ----------
  // המחשב מעלה קובץ נעול; כאן מורידים אותו ופותחים עם קוד הצימוד. בלי הקוד הקובץ לא קריא.
  const SYNC_BASE = "https://guysultan3101-svg.github.io/sikumon-sync/";
  const normCode = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const getCode = () => { try { return localStorage.getItem("sikumon-sync-code") || ""; } catch { return ""; } };
  const b64 = (x) => Uint8Array.from(atob(x), (ch) => ch.charCodeAt(0));
  async function syncFileName(code) {
    const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("sikumon-sync:" + normCode(code)));
    return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 20) + ".json";
  }
  async function decryptBytes(code, f) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(normCode(code)), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64(f.salt), iterations: f.iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    return crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(f.iv) }, key, b64(f.data));
  }
  async function decrypt(code, f) { return JSON.parse(new TextDecoder().decode(await decryptBytes(code, f))); }
  // קובץ קול של פודקאסט: מורידים פעם אחת, פותחים עם קוד הצימוד, ושומרים במכשיר לשמיעה גם בלי אינטרנט
  async function podcastAudio(pod) {
    const cached = await store.getItem("pod-audio-" + pod.key);
    if (cached?.blob) return cached.blob;
    const res = await fetch(SYNC_BASE + pod.file, { cache: "no-store" });
    if (!res.ok) throw new Error("הפרק עוד לא זמין להורדה. נסה/י שוב בעוד כמה דקות.");
    const blob = new Blob([await decryptBytes(getCode(), await res.json())], { type: "audio/mpeg" });
    await store.putItem({ id: "pod-audio-" + pod.key, type: "pod-audio", blob });
    return blob;
  }
  let syncing = null;
  async function syncNow(code = getCode(), { quiet = true } = {}) {
    if (!code) return null;
    if (syncing) return syncing;
    syncing = (async () => {
      const res = await fetch(SYNC_BASE + (await syncFileName(code)) + "?t=" + Date.now(), { cache: "no-store" });
      if (res.status === 404) throw new Error("לא נמצא עדכון לקוד הזה. בדוק/י שהקוד הוקלד נכון.");
      if (!res.ok) throw new Error("אין חיבור לאינטרנט כרגע.");
      let pack;
      try { pack = await decrypt(code, await res.json()); } catch { throw new Error("הקוד לא מתאים. בדוק/י שהוקלד נכון."); }
      const p0 = prefs.get();
      const fresh = !p0.lastSync || pack.createdAt !== p0.lastSyncPack;
      const r = await applyPack(pack);
      const p = prefs.get(); p.lastSync = new Date().toISOString(); p.lastSyncPack = pack.createdAt; prefs.set(p);
      if (fresh && !quiet) toast(`עודכן מהמודל: ${r.summaries} סיכומים, ${r.quizzes} מבחנים`);
      return { ...r, fresh };
    })();
    try { return await syncing; } finally { syncing = null; }
  }
  // מסך הצימוד: מקלידים פעם אחת את הקוד מהמחשב
  function pairCard() {
    const code = getCode();
    const p = prefs.get();
    if (code) return `<div class="soft small row" style="justify-content:space-between"><span>🔗 <b>מחובר למודל דרך המחשב.</b> ${p.lastSync ? `עודכן <bdi>${new Date(p.lastSync).toLocaleString("he-IL", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })}</bdi>` : ""}</span><button class="btn ghost small-btn" id="syncBtn">רענון</button></div>`;
    // קוד צימוד מהמחשב – רק דרך הקישור המיוחד (#summaries?pair). לבודקים זה מבלבל
    if (!/pair/.test(location.href)) return "";
    return `<details class="soft small"><summary>יש לך קוד צימוד מהמחשב?</summary><section class="pair" style="margin-top:8px"><h2 style="font-size:19px;margin:0">🔗 חיבור בקוד צימוד</h2>
      <p class="small muted">מקלידים פעם אחת את קוד הצימוד מהמחשב. מאותו רגע, כל מה שחדש במודל, כל סיכום וכל מבחן נכנסים לאפליקציה לבד.</p>
      <div class="row" style="margin-top:10px"><input type="text" id="pairCode" name="pairCode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX" style="flex:1;min-width:180px;direction:ltr;text-align:center;font-family:var(--font-mono);letter-spacing:.1em"><button class="btn" id="pairGo">חיבור</button></div></section></details>`;
  }
  function bindPair(after) {
    $("#syncBtn") && ($("#syncBtn").onclick = async () => {
      try { const r = await syncNow(getCode(), { quiet: false }); if (r && !r.fresh) toast("הכול מעודכן"); after(); } catch (e) { toast(e.message); }
    });
    $("#pairGo") && ($("#pairGo").onclick = async () => {
      const code = $("#pairCode").value;
      if (normCode(code).length !== 12) { toast("הקוד צריך להיות 12 תווים, כמו XXXX-XXXX-XXXX"); return; }
      $("#pairGo").disabled = true; $("#pairGo").textContent = "מתחבר…";
      try {
        await syncNow(code);
        try { localStorage.setItem("sikumon-sync-code", normCode(code)); } catch { /* */ }
        toast("מחובר! הסיכומים, המבחנים והמודל נכנסו לאפליקציה");
        after();
      } catch (e) { toast(e.message); $("#pairGo").disabled = false; $("#pairGo").textContent = "חיבור"; }
    });
  }

  function importButton(label = "ייבוא מ-Drive") {
    return `<label class="btn ghost">${svg("download")} ${label}<input type="file" class="packInput" accept=".json,application/json" hidden></label>`;
  }
  function bindImport(after) {
    view.querySelectorAll(".packInput").forEach((inp) => (inp.onchange = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      try {
        const r = await importPack(f);
        toast(`יובאו ${r.summaries} סיכומים ו-${r.quizzes} מבחנים${r.courses ? `, ו-${r.courses} קורסים נוספו למחברות` : ""}`);
        after();
      } catch (err) { toast(err.message); }
      e.target.value = "";
    }));
  }

  // ---------- רמת קושי לכל קורס (1 = הכי קל לי, 5 = הכי קשה) ----------
  const levelOf = (c) => ((prefs.get() || {}).levels || {})[c] || 0;
  function setLevel(c, n) {
    const p = prefs.get(); if (!p) return;
    p.levels = { ...(p.levels || {}) };
    if (n) p.levels[c] = n; else delete p.levels[c];
    prefs.set(p);
    ctx.pushPrefs?.();
  }
  function levelPicker(course) {
    const v = levelOf(course);
    return `<div class="lvl-row" data-course="${esc(course)}"><span class="small">קושי עבורי:</span><span class="lvl" role="group" aria-label="רמת קושי של הקורס, 1 הכי קל ו-5 הכי קשה">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="lvl-b" data-lvl="${n}" aria-pressed="${v === n}" aria-label="קושי ${n} מתוך 5">${n}</button>`).join("")}</span><span class="small muted">1 קל לי · 5 הכי קשה</span></div>`;
  }
  function bindLevels(root, after) {
    root.querySelectorAll(".lvl-row").forEach((row) => row.querySelectorAll(".lvl-b").forEach((b) => (b.onclick = () => {
      const c = row.dataset.course, n = +b.dataset.lvl, cur = levelOf(c);
      setLevel(c, cur === n ? 0 : n);   // לחיצה שוב על אותו מספר מבטלת
      row.querySelectorAll(".lvl-b").forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.lvl === levelOf(c))));
      toast(levelOf(c) ? `קושי ${levelOf(c)} מתוך 5. מעכשיו העוזר, הסיכומים החדשים והמבחנים יותאמו לזה` : "רמת הקושי נמחקה");
      after?.();
    })));
  }
  const isNb = (s) => String(s.title || "").startsWith("📓");

  // ---------- סיכומים: תיקיות קורסים (העתק 1:1 של האפליקציה: summaries.tsx, sum/course.tsx, sum/shared.tsx – 13.12.2026) ----------
  // כל הסיכומים להצגה: סיכום שקיים גם במכשיר וגם בשרת מוצג פעם אחת (העותק במכשיר)
  async function sumItems() {
    const all = await lib("summary"), localIds = new Set(all.map((x) => x.id));
    const normT = (t) => String(t || "").replace(/[\s"'״׳–-]+/g, " ").trim().toLowerCase();
    const localTitles = new Set(all.filter((x) => !x.server && !x.from).map((x) => normT(x.title)));
    return all.filter((x) => !(x.ref?.startsWith("local:") && localIds.has(x.ref.slice(6))) && !(x.server && !x.from && !isNb(x) && localTitles.has(normT(x.title))));
  }
  const folders = async () => buildFolders(await sumItems(), prefs.get()?.courses || []);
  const MONTHS = ["ינו׳", "פבר׳", "מרץ", "אפר׳", "מאי", "יוני", "יולי", "אוג׳", "ספט׳", "אוק׳", "נוב׳", "דצמ׳"];
  const BACK = (to, label) => `<a class="back-btn round" href="${to}" aria-label="${esc(label)}" title="${esc(label)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></a>`;
  // החץ והכותרת בשורה אחת, והספירה מתחת (PageHead באפליקציה)
  const pageHead = (title, sub, back, backLabel) => `<div class="sf-head"><div class="sf-title">${BACK(back, backLabel)}<h1>${esc(title)}</h1></div>${sub ? `<p class="sf-sub">${esc(sub)}</p>` : ""}</div>`;
  const searchBar = (label, course = "") => `<a class="sf-search" href="#search" data-course="${esc(course)}">${svg("search")}<span>${esc(label)}</span></a>`;
  const toolSquares = (items) => `<div class="sf-tools">${items.map(([t, s, to, y]) => `<a class="sf-tool${y ? " y" : ""}" href="${to}"><b>${t}</b><span>${s}</span></a>`).join("")}</div>`;
  // בדף קורס: החיפוש ו-4 הריבועים מסננים לקורס הזה (כמו params.course באפליקציה)
  const bindCourseLinks = (course) => {
    view.querySelectorAll(".sf-search").forEach((a) => (a.onclick = () => { try { if (a.dataset.course) sessionStorage.setItem("clearly-search-course", a.dataset.course); } catch { /* בלי סינון */ } }));
    view.querySelectorAll(".sf-tool").forEach((a) => (a.onclick = (e) => {
      try { if (course) sessionStorage.setItem("clearly-folder", course); else sessionStorage.removeItem("clearly-folder"); } catch { /* בלי סינון */ }
      // בדף קורס (15.12.2026, כמו באפליקציה): הריבוע נפתח בחלון מלמטה בתוך הדף, עם התוכן של הקורס הזה בלבד
      if (course && ctx.courseSheet) { e.preventDefault(); ctx.courseSheet(a.getAttribute("href"), a.querySelector("b").textContent, course); }
    }));
  };

  async function summaries() {
    const items = await sumItems();
    const fs = buildFolders(items, prefs.get()?.courses || []);
    const latest = fs.flatMap((f) => f.lessons.map((s) => ({ s, f }))).sort((a, b) => String(b.s.date).localeCompare(String(a.s.date))).slice(0, 4);
    view.innerHTML = `<div class="page sumf" data-noback>
      ${pageHead("הסיכומים שלי", `${fs.length} קורסים · ${nSum(items.length)}`, "#home", "חזרה לבית")}
      ${searchBar("חיפוש בכל הסיכומים…")}
      ${toolSquares([["📄 העלאת סיכום", "סיכום משלך, נשמר כמו שהוא", "#upload"], ["⭐ מה יהיה במבחן", "מה שהמרצים אמרו שחשוב", "#exam-focus", 1], ["🎧 פודקאסטים", "פרק קצר לכל סיכום", "#podcasts"], ["🧩 תוספים מהמודל", "תרגילים, פתרונות וסילבוס", "#extras"]])}
      ${pairCard()}
      ${items.length ? "" : `<section class="soft"><h2 style="font-size:20px;margin:0">עוד אין סיכומים</h2><p class="small muted">שיעורים שהוקלטו בזום יסוכמו באפליקציה לטלפון, שיוצאת בקרוב, והסיכומים יופיעו גם כאן. בינתיים אפשר להעלות סיכום משלך.</p><div class="row" style="margin-top:8px"><a class="btn" href="#upload">📄 העלאת סיכום</a><a class="btn ghost" href="#connect">🔗 חיבור למודל</a></div></section>`}
      ${fs.length ? `<h2 class="sf-h">הקורסים שלי</h2><div class="sf-folders">${fs.map((f) => {
        const empty = !f.total && !f.sharedCount;
        return `<a class="sf-folder${empty ? " empty" : ""}" href="#sumc-${encodeURIComponent(f.name)}" style="--fc:${f.color}" aria-label="${esc(`${f.name}, ${empty ? "עוד אין סיכומים" : nSum(f.total)}${f.newCount ? `, ${f.newCount} חדשים` : ""}`)}"><i class="tab" aria-hidden="true"></i>${f.newCount ? `<span class="sf-new">${f.newCount} חדשים</span>` : ""}<b class="nm${f.newCount ? " pad" : ""}">${esc(f.name)}</b><span class="ct">${empty ? "עוד אין סיכומים" : `${nSum(f.total)}${f.formulas.length ? " · 📐 דף נוסחאות" : ""}`}</span></a>`;
      }).join("")}</div>` : ""}
      ${latest.length ? `<h2 class="sf-h">נוספו לאחרונה</h2><div class="sf-list">${latest.map(({ s, f }) => `<a class="sf-latest" href="#sum-${esc(s.id)}"><i style="background:${f.color}"></i><span><b>${escT(s.title)}</b><small>${esc(f.name)}</small></span></a>`).join("")}</div>` : ""}
    </div>`;
    bindImport(summaries);
    bindPair(summaries);
    bindCourseLinks("");
  }

  // שורה ברשימה: היום מעל החודש, קו דק, הכותרת, והערה קטנה / "חדש" (Row באפליקציה)
  const row = ({ date, icon, title, note, isNew, href }) => { const d = date ? new Date(date) : null; return `<a class="sf-row" href="${href}"><span class="dt">${d ? `<b>${d.getDate()}</b><small>${MONTHS[d.getMonth()]}</small>` : `<span class="ic">${icon}</span>`}</span><i class="hl" aria-hidden="true"></i><span class="tt">${escT(title)}${note ? `<small> · ${esc(note)}</small>` : ""}</span>${isNew ? '<span class="sf-new">חדש</span>' : ""}</a>`; };

  async function coursePage(name, more = false) {
    const f = (await folders()).find((x) => x.name === name);
    if (!f) { view.innerHTML = `<div class="page sumf" data-noback>${pageHead(name || "קורס", "", "#summaries", "חזרה לסיכומים")}<p class="muted">הקורס לא נמצא ברשימת הקורסים שלך.</p></div>`; return; }
    const lv = levelOf(f.name), t = Date.now();
    const shown = more ? f.lessons : f.lessons.slice(0, 5);
    const canNb = f.lessons.some((x) => !x.demo) && (!f.nb || f.nbMissing);
    view.innerHTML = `<div class="page sumf" data-noback>
      ${pageHead(f.name, f.total ? `${nSum(f.total)}${f.newCount ? ` · ${f.newCount} חדשים` : ""}` : "עוד אין סיכומים", "#summaries", "חזרה לסיכומים")}
      ${searchBar("חיפוש בסיכומים של הקורס…", f.name)}
      ${toolSquares([["📄 העלאת סיכום", "סיכום משלך, ישר לקורס הזה", "#upload"], ["⭐ מה יהיה במבחן", "מה שהמרצה אמר שחשוב בקורס", "#exam-focus", 1], ["🎧 פודקאסטים", "הפרקים של הקורס", "#podcasts"], ["🧩 תוספים מהמודל", "תרגילים, פתרונות וסילבוס של הקורס", "#extras"]])}
      ${f.total ? `<div class="sf-nb${f.nb ? " on" : ""}">${f.nb ? `<a class="in" href="#sum-${esc(f.nb.id)}">` : '<div class="in">'}<span class="ic">📓</span><span class="tx"><b>${f.nb ? "המחברת המסכמת" : "עוד אין מחברת מסכמת"}</b><small>${f.nb ? `נבנתה ב-${esc(fmtDay(f.nb.date))}` : `מחברת אחת מכל ${f.total} הסיכומים, מסודרת לפי נושאים`}</small>${f.nb ? `<small class="${f.nbMissing ? "warn" : "ok"}">${f.nbMissing ? `⚠️ חסרים בה ${f.nbMissing} שיעורים שנוספו אחר כך` : "✓ כל השיעורים בפנים"}</small>` : ""}</span>${f.nb ? "</a>" : "</div>"}${canNb ? `<button class="btn small-btn nb-btn" type="button">${f.nb ? "להשלים" : "לבנות"}</button>` : ""}</div>`
        : '<div class="sf-nb"><div class="in"><span class="tx"><b>📓 עוד אין סיכומים בקורס</b><small>שיעורים שהוקלטו בזום יסוכמו באפליקציה לטלפון, שיוצאת בקרוב, והסיכומים יופיעו גם כאן. בינתיים אפשר להעלות סיכום משלך.</small></span></div></div>'}
      <div class="sf-lvl"><div class="r"><span class="lb">קושי עבורי:</span><span class="lvl" role="radiogroup" aria-label="רמת קושי של הקורס, 1 הכי קל ו-5 הכי קשה">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="lvl-b" role="radio" data-lvl="${n}" aria-checked="${lv === n}" aria-label="קושי ${n} מתוך 5">${n}</button>`).join("")}</span><a class="sf-pill" href="#sumsh-${encodeURIComponent(f.name)}">🤝 שיתפו איתי (${f.sharedCount})</a></div><small>1 קל לי · 5 הכי קשה</small></div>
      ${f.total ? `<div class="sf-list"><div class="sf-lh"><i style="background:${f.color}"></i><b>השיעורים</b>${f.newCount ? `<span class="sf-new">${f.newCount} חדשים</span>` : ""}<small>${f.total}</small></div>
        ${f.formulas[0] ? row({ icon: "📐", title: f.formulas[0].title, note: f.formulas.length > 1 ? `+${f.formulas.length - 1} קודמים` : "", href: `#sum-${esc(f.formulas[0].id)}` }) : ""}
        ${shown.map((s) => row({ date: s.date, title: s.title, note: s.ta ? "שיעור תרגול" : "", isNew: t - new Date(s.date).getTime() < NEW_MS, href: `#sum-${esc(s.id)}` })).join("")}
        ${more ? f.formulas.slice(1).map((s) => row({ date: s.date, title: `📐 ${s.title}`, href: `#sum-${esc(s.id)}` })).join("") : ""}
        ${f.total > 6 ? `<button type="button" class="sf-more">${more ? "↑ להציג פחות" : `כל ${f.total} הסיכומים ←`}</button>` : ""}</div>` : ""}
    </div>`;
    bindCourseLinks(f.name);
    view.querySelector(".sf-more")?.addEventListener("click", () => coursePage(name, !more));
    view.querySelectorAll(".sf-lvl .lvl-b").forEach((b) => (b.onclick = () => {
      const n = +b.dataset.lvl; setLevel(f.name, levelOf(f.name) === n ? 0 : n);
      view.querySelectorAll(".sf-lvl .lvl-b").forEach((x) => x.setAttribute("aria-checked", String(+x.dataset.lvl === levelOf(f.name))));
      toast(levelOf(f.name) ? `קושי ${levelOf(f.name)} מתוך 5. מעכשיו העוזר, הסיכומים החדשים והמבחנים יותאמו לזה` : "רמת הקושי נמחקה");
    }));
    // המחברת המסכמת: הטקסט של כל הסיכומים שלי בקורס (מהישן לחדש), בלי מחברת קודמת (נספר כסיכום אחד מהמכסה)
    const nbBtn = view.querySelector(".nb-btn");
    if (nbBtn) nbBtn.onclick = async () => {
      if (!ctx.api) return;
      nbBtn.disabled = true; nbBtn.textContent = "בונה… (עד דקה)";
      try {
        const mine = f.mine.filter((x) => !isNb(x) && !x.demo).sort((x, y) => String(x.date).localeCompare(String(y.date)));
        const toText = (html) => { const d = document.createElement("div"); d.innerHTML = html || ""; d.querySelectorAll("h1,h2,h3,h4,p,li,tr,br").forEach((n) => n.append("\n")); return d.textContent.replace(/\n{3,}/g, "\n\n").trim(); };
        const text = mine.map((x) => `## ${x.title}\n${ctx.htmlToMd ? ctx.htmlToMd(x.html) : toText(x.html)}`).join("\n\n");
        // מחברת קיימת שומרת את שם הקורס שלה – כך היא מתעדכנת ולא נוצרת שנייה
        const r = await ctx.api.courseNotebook(f.nb?.course || f.name, text, Math.max(mine.length, 2));
        await ctx.syncSummaries?.();
        toast(`📓 המחברת המסכמת של ${f.name} מוכנה (מ-${r.count} סיכומים)`);
        coursePage(name, more);
      } catch (err) { toast(err.message); nbBtn.disabled = false; nbBtn.textContent = f.nb ? "להשלים" : "לבנות"; }
    };
  }

  // "🤝 שיתפו איתי" של קורס אחד: כל חבר שמשתף את הקורס הוא תיקייה עם הסיכומים שלו. כולן פתוחות בהתחלה
  const AV = ["#F472B6", "#60A5FA", "#34D399", "#FBBF24", "#A78BFA", "#FB923C"];
  async function sharedPage(name) {
    const f = (await folders()).find((x) => x.name === name);
    const friends = f?.shared || [];
    view.innerHTML = `<div class="page sumf" data-noback>
      ${pageHead("🤝 שיתפו איתי", `${name}${friends.length ? ` · ${friends.length === 1 ? "חבר/ה אחד/ת שיתף/ה" : `${friends.length} חברים שיתפו`}` : ""}`, `#sumc-${encodeURIComponent(name)}`, "חזרה לקורס")}
      ${friends.length ? friends.map((fr, i) => `<details class="sf-friend" open><summary><span class="av" style="background:${AV[i % AV.length]}">${esc(fr.name.trim().charAt(0))}</span><span class="tx"><b><bdi>${esc(fr.name)}</bdi></b><small>${fr.list.length === 1 ? "סיכום אחד בקורס הזה" : `${fr.list.length} סיכומים בקורס הזה`}</small></span><span class="chev" aria-hidden="true">‹</span></summary>${fr.list.map((s) => row({ date: s.date, title: s.title, href: `#sum-${esc(s.id)}` })).join("")}</details>`).join("")
        : '<p class="muted">עוד אף אחד לא שיתף איתך סיכומים בקורס הזה.</p>'}
      <p class="small muted">גם את/ה יכול/ה לשתף קורס עם חבר: בפרופיל של החבר ← 🤝 שיתוף.</p>
    </div>`;
  }

  const VIEW_KEY = "clearly-sum-view";
  async function summaryPage(id) {
    const s = await store.getItem(id);
    if (!s) { view.innerHTML = '<div class="page"><p>הסיכום לא נמצא.</p><a href="#summaries">לכל הסיכומים</a></div>'; return; }
    const quiz = (await lib("quiz")).find((q) => q.summaryId === id);
    // הגענו מהחיפוש: מסמנים את המילה בסיכום וגוללים ישר למקום הראשון שבו היא מופיעה (בתצוגת הטקסט)
    let hq = ""; try { hq = sessionStorage.getItem("clearly-hl") || ""; sessionStorage.removeItem("clearly-hl"); } catch { /* בלי אחסון */ }
    // תצוגת שקפים "3 לצד" (גיא 18.12.2026) היא ברירת המחדל; "תצוגת טקסט רגילה" נשמרת במכשיר
    let textView = !!hq; try { textView ||= localStorage.getItem(VIEW_KEY) === "text"; } catch { /* */ }
    view.innerHTML = `<div class="page summary${textView ? "" : " vzs-on"}">
      <a href="#summaries" class="small">→ כל הסיכומים</a>
      <div class="row sum-chips"><span class="chip">${esc(s.course)}</span><span class="chip">${srcIcon(s)}<bdi>${esc(when(s))}</bdi></span></div>
      ${!s.from && !s.demo ? `<div class="row" style="gap:8px;align-items:center"><label class="small" for="sumCourse">📂 הקורס של הסיכום:</label><select id="sumCourse" style="min-width:180px">${[...new Set([s.course, ...(prefs.get()?.courses || [])].filter(Boolean))].map((c) => `<option ${c === s.course ? "selected" : ""}>${esc(c)}</option>`).join("")}</select><button class="btn ghost small-btn" type="button" id="sumCourseGo">שמירה</button></div>` : ""}
      <h1 style="font-size:clamp(24px,4vw,34px)">${escT(s.title)}</h1>
      <div class="row vzs-mode"><button type="button" class="link" id="vzsToggle" aria-pressed="${textView}">${textView ? "🖼️ תצוגת שקפים" : "📄 תצוגת טקסט רגילה"}</button></div>
      <div class="vzs-host" id="vzsHost"${textView ? " hidden" : ""}></div>
      <article class="card md-body"${textView ? "" : " hidden"}>${s.html}</article>
      <div class="vzs-extras"></div>
      <div class="row">${quiz ? `<a class="btn" href="#quiz-${esc(quiz.id)}">${svg("check")} למבחן על הסיכום (${quiz.questions.length} שאלות)</a>` : ""}<button class="btn ghost" id="sumPdf" type="button" hidden>📄 PDF</button></div>
    </div>`;
    // טבלאות רחבות נגללות הצידה בטלפון
    view.querySelectorAll(".md-body table").forEach((t) => { const w = document.createElement("div"); w.className = "tablewrap"; t.replaceWith(w); w.appendChild(t); });
    // השקפים: מ-viz אם יש, אחרת מהסיכום עצמו (כל ## = שקף)
    const host = $("#vzsHost"), pageEl = view.querySelector(".page.summary"), art = view.querySelector("article.md-body");
    breakMath(art);
    let deck = null;
    // ⚑ דיווח על טעות בשקף (18.12.2026) – רק בסיכום מהשרת עם viz (בסיכום מקומי אין למי לדווח)
    const srvId = s.server && s.id.startsWith("srv-") && s.viz ? s.id.slice(4) : "";
    const onReport = srvId && ctx.api?.reportVizError ? (r) => {
      const sh = openSheet({ title: "⚑ מצאתי טעות בשקף", html: `<p class="small muted">שקף ${r.slide}: ${esc(r.title || "")}</p>
        <label class="small" for="vzRepNote">מה לא נכון? (לא חובה)</label>
        <textarea id="vzRepNote" maxlength="500" rows="4" style="width:100%" placeholder="למשל: הנוסחה בשורה השנייה שגויה"></textarea>
        <div class="row" style="margin-top:10px"><button type="button" class="btn" id="vzRepSend">שליחה</button></div>` });
      const btn = sh.el.querySelector("#vzRepSend");
      btn.onclick = async () => {
        btn.disabled = true;
        try { await ctx.api.reportVizError(srvId, r.slide, sh.el.querySelector("#vzRepNote").value); sh.close(); toast("תודה! נבדוק את השקף"); }
        catch (e) { btn.disabled = false; toast(/limit/.test(e?.message || "") ? "שלחת הרבה דיווחים היום – אפשר לנסות שוב מחר" : "השליחה לא הצליחה – אפשר לנסות שוב"); }
      };
    } : undefined;
    try { deck = renderViz(host, s, { meta: `${s.course || ""} · ${when(s)}`, onReport }); }
    catch (e) { console.warn("vizsum", e); textView = true; pageEl.classList.remove("vzs-on"); host.hidden = true; art.hidden = false; $("#vzsToggle").parentElement.remove(); }
    // סיכום מהשרת בלי ציורים: נוצרים פעם אחת ונשמרים. מחליפים רק אם עוד נמצאים בשקף הפתיחה, כדי לא לקפוץ באמצע קריאה
    if (deck && s.server && !s.viz && !["text", "upload"].includes(s.source) && !/^📓/.test(s.title || "") && ctx.api?.vizNow) ctx.api.vizNow(s.id.replace(/^srv-/, "")).then(async (viz) => {
      if (!viz) return; const cur = await store.getItem(id); if (cur) await store.putItem({ ...cur, viz });
      if (!viz.sections?.length || !host.isConnected || deck.current() !== 0) return;
      deck.destroy(); deck = renderViz(host, { ...s, viz }, { meta: `${s.course || ""} · ${when(s)}` });
    }).catch(() => {});
    // סיכום שהועלה כ-PDF: הקובץ עצמו למעלה, והטקסט שנקרא ממנו מקופל (לחיפוש)
    if (s.server && s.source === "text" && !s.from && ctx.api?.getOriginal) ctx.api.getOriginal(s.id.replace(/^srv-/, "")).then(async (o) => {
      if (!o || !pageEl.isConnected) return;
      const sec = document.createElement("section"), det = document.createElement("details"); sec.className = "orig"; det.className = "orig-txt"; det.open = !!hq;
      det.innerHTML = '<summary>הטקסט מתוך הקובץ</summary><p class="small muted">לחיפוש ולשאלות. נוסחאות מופיעות נכון בקובץ למעלה.</p>';
      pageEl.querySelector("h1").after(sec); pageEl.classList.add("has-orig");
      const url = URL.createObjectURL(new Blob([o.data], { type: "application/pdf" }));
      try { await (await import("./notes.js")).showPdf(sec, o.data.slice()); } catch { sec.remove(); pageEl.classList.remove("has-orig"); URL.revokeObjectURL(url); return; }
      sec.insertAdjacentHTML("afterend", `<div class="row"><a class="btn ghost small-btn" id="origDl" download="${esc(o.name || "סיכום.pdf")}" href="${url}">⬇️ הורדת הקובץ</a></div>`);
      const mode = pageEl.querySelector(".vzs-mode"); (mode || host).before(det); det.append(...[mode, host, art].filter(Boolean));
      det.addEventListener("toggle", () => det.open && deck?.refit()); addEventListener("hashchange", () => URL.revokeObjectURL(url), { once: true });
    }).catch(() => {});
    const tog = $("#vzsToggle");
    if (tog) tog.onclick = () => {
      textView = !textView;
      try { localStorage.setItem(VIEW_KEY, textView ? "text" : "slides"); } catch { /* */ }
      pageEl.classList.toggle("vzs-on", !textView); host.hidden = textView; art.hidden = !textView;
      tog.textContent = textView ? "🖼️ תצוגת שקפים" : "📄 תצוגת טקסט רגילה"; tog.setAttribute("aria-pressed", String(textView));
      if (!textView) deck?.refit();
    };
    addEventListener("hashchange", () => deck?.destroy(), { once: true });
    if (hq) {
      const first = markDom(view.querySelector(".md-body"), makeQuery(hq));
      if (first) {
        const n = view.querySelectorAll(".md-body mark.hl").length;
        view.querySelector(".page h1").insertAdjacentHTML("afterend", `<p class="small hl-note" role="status">🔍 מסומן: "${esc(hq)}" · ${n === 1 ? "מקום אחד" : n + " מקומות"} <button type="button" class="link" id="hlNext">הבא ↓</button> <button type="button" class="link" id="hlClear">ניקוי הסימון</button></p>`);
        let at = 0; const marks = [...view.querySelectorAll(".md-body mark.hl")];
        const go = (k) => { marks.forEach((m) => m.classList.remove("now")); const m = marks[k]; m.classList.add("now"); m.scrollIntoView({ block: "center", behavior: "smooth" }); };
        $("#hlNext").onclick = () => { at = (at + 1) % marks.length; go(at); };
        $("#hlClear").onclick = () => { marks.forEach((m) => m.replaceWith(m.textContent)); view.querySelector(".hl-note")?.remove(); };
        requestAnimationFrame(() => setTimeout(() => go(0), 120));
      }
    }
    $("#sumPdf").onclick = () => exportPdf(s);
    ctx.boardExtras?.(view.querySelector(".page.summary"), s).catch(() => {});   // 📸 צילומי הלוח ו"✍️ מהמחברת שלך" של השיעור (15.12.2026)
    if ($("#sumCourseGo")) $("#sumCourseGo").onclick = async () => {
      const c = $("#sumCourse").value; if (!c || c === s.course) return toast("זה כבר הקורס של הסיכום");
      try {
        if (s.server && s.id.startsWith("srv-")) await ctx.api.setSummaryCourse(s.id.slice(4), c);
        else {
          const copy = (await lib("summary")).find((x) => x.ref === "local:" + s.id);
          if (copy) { await ctx.api.setSummaryCourse(copy.id.slice(4), c); await store.putItem({ ...copy, course: c }); }
        }
        await store.putItem({ ...s, course: c });
        toast(`✓ הסיכום עבר ל${c}`); dispatchEvent(new HashChangeEvent("hashchange"));
      } catch (e) { toast("לא הצלחתי לשנות: " + e.message); }
    };
  }

  // ייצוא סיכום / מחברת מסכמת לקובץ PDF אמיתי (בלי חלון הדפסה): הלוגו של Clearly בפינה הימנית העליונה של כל עמוד.
  // במחשב הקובץ יורד; באייפון/אייפד נפתח "שיתוף" – משם שומרים בקבצים או מדפיסים.
  // הדף נבנה מחוץ למסך, הדפדפן עצמו מצייר כל עמוד (SVG ← תמונה) – כך עברית, אנגלית ומספרים יוצאים בדיוק כמו במסך –
  // וכל העמודים נכנסים לקובץ PDF אחד.
  const JSPDF = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
  const loadPdfLib = () => window.jspdf ? Promise.resolve() : new Promise((ok, bad) => {
    const sc = document.createElement("script"); sc.src = JSPDF; sc.onload = ok;
    // SRI: the browser refuses the file if the CDN ever serves different bytes
    sc.integrity = "sha384-JcnsjUPPylna1s1fvi1u12X5qjY5OL56iySh75FdtrwhO/SWXgMjoVqcKyIIWOLk"; sc.crossOrigin = "anonymous";
    sc.onerror = () => { sc.remove(); bad(new Error("אין חיבור לאינטרנט – לא הצלחתי להכין PDF")); };
    document.head.appendChild(sc);
  });
  const toDataUrl = (blob) => new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = bad; r.readAsDataURL(blob); });
  // הגופנים של האפליקציה (Heebo / Rubik) מוטמעים בתמונה, אחרת היא נכתבת בגופן ברירת מחדל
  let fontCss = null;
  async function embeddedFonts() {
    if (fontCss !== null) return fontCss;
    fontCss = "";
    try {
      const links = [...document.querySelectorAll('link[rel="stylesheet"][href*="fonts.googleapis"]')];
      for (const l of links) {
        let css = await (await fetch(l.href)).text();
        // רק עברית ולטינית בסיסית – לא מורידים את כל השפות
        const faces = css.split("}").filter((f) => /@font-face/.test(f) && /U\+0590|U\+0000-00FF/i.test(f));
        for (const f of faces) {
          const u = f.match(/url\((https:[^)]+)\)/)?.[1]; if (!u) continue;
          const data = await toDataUrl(await (await fetch(u)).blob());
          fontCss += f.replace(u, data) + "}\n";
        }
      }
    } catch { /* בלי חיבור – גופן ברירת מחדל */ }
    return fontCss;
  }
  // כל ה-CSS של האפליקציה (מהקבצים שלנו), כדי שהעמוד ייראה כמו הסיכום במסך
  const appCss = () => [...document.styleSheets].map((sh) => { try { return [...sh.cssRules].map((r) => r.cssText).join("\n"); } catch { return ""; } }).join("\n");
  let pdfBusy = false;
  async function exportPdf(s) {
    if (pdfBusy) return; pdfBusy = true;
    const btn = document.getElementById("printBtn"), label = btn?.textContent;
    if (btn) { btn.disabled = true; btn.textContent = "⏳ מכין PDF…"; }
    const name = String(s.title || "סיכום").replace(/[\/:*?"<>|]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) + " - Clearly.pdf";
    document.getElementById("pdfHold")?.remove();
    const hold = document.createElement("div"); hold.id = "pdfHold";
    hold.innerHTML = `<div id="pdfRoot" dir="rtl" lang="he"><div class="pmeta">${esc(s.course)} · <bdi>${esc(when(s))}</bdi></div><h1>${escT(s.title)}</h1><article class="md-body">${s.html}</article></div>`;
    document.body.appendChild(hold);
    const root = hold.firstElementChild;
    try {
      const [, fonts] = await Promise.all([loadPdfLib(), embeddedFonts()]);
      // תמונות בתוך הסיכום: מוטמעות (תמונה חיצונית לא נטענת בתוך SVG)
      await Promise.all([...root.querySelectorAll("img")].map(async (im) => {
        try { if (!im.src.startsWith("data:")) im.src = await toDataUrl(await (await fetch(im.src)).blob()); await im.decode(); } catch { im.remove(); }
      }));
      try { await document.fonts.ready; } catch { /* */ }
      const logo = new Image(); logo.src = "icons/logo-mark.png";
      try { await logo.decode(); } catch { /* ממשיכים גם בלי הלוגו */ }
      // מידות: עמוד A4, שוליים (מ"מ) – למעלה מקום ללוגו. רוחב התוכן במסך = 700px
      const MM = { top: 22, side: 12, bottom: 14 }, PW = 210, PH = 297, CW = 700;
      const pxPerMm = CW / (PW - 2 * MM.side), pageH = Math.floor((PH - MM.top - MM.bottom) * pxPerMm);
      // איפה מותר לחתוך עמוד: בין שורות/פסקאות/שורות טבלה, לא באמצע שורה. כותרת לא נשארת לבד בתחתית עמוד
      // תמונה גבוהה מעמוד מוקטנת לגובה עמוד – שלא תיחתך באמצע
      root.querySelectorAll("img").forEach((im) => { im.style.maxHeight = pageH - 110 + "px"; im.style.width = "auto"; im.style.maxWidth = "100%"; });
      // טבלה רחבה מהעמוד – שום עמודה לא נחתכת: (1) גופן קטן יותר, (2) מילים ארוכות נשברות בתוך התא, (3) אם עדיין רחבה – כל הטבלה מוקטנת
      const W0 = root.clientWidth;
      root.querySelectorAll("table").forEach((tb) => {
        for (let f = 13; tb.scrollWidth > W0 + 1 && f > 9; f--) tb.style.fontSize = f + "px";
        // קודם שוברים רק כותרות עמודות, אחר כך מקטינים את הטבלה (עד 60%), ורק בסוף שוברים גם מספרים בתאים
        const fits = () => tb.getBoundingClientRect().width <= W0 + 1;   // כולל את ההקטנה (zoom)
        if (!fits()) tb.querySelectorAll("th").forEach((c) => { c.style.overflowWrap = "anywhere"; });
        if (!fits()) tb.style.zoom = String(Math.max(0.6, (W0 - 2) / tb.scrollWidth));
        if (!fits()) { tb.style.zoom = ""; tb.querySelectorAll("td").forEach((c) => { c.style.overflowWrap = "anywhere"; }); }
        if (!fits()) tb.style.zoom = String(Math.max(0.3, (W0 - 2) / tb.scrollWidth));
      });
      const top0 = root.getBoundingClientRect().top, total = Math.ceil(root.scrollHeight);
      const box = (el) => { const r = el.getBoundingClientRect(); return { top: Math.floor(r.top - top0), y: Math.ceil(r.bottom - top0) }; };
      // שורות הטקסט (כל שורה במקום שלה בדף). שורות בתוך כותרת או טבלה לא משמשות לחיתוך
      const lines = [], lineCuts = [];
      const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const rg = document.createRange();
      while (tw.nextNode()) {
        const n = tw.currentNode, inner = n.parentElement.closest("h1, h2, h3, h4, table");
        rg.selectNodeContents(n);
        for (const r of rg.getClientRects()) if (r.height) { const l = { top: Math.floor(r.top - top0), y: Math.ceil(r.bottom - top0) }; lines.push(l); if (!inner) lineCuts.push(l.y); }
      }
      // דברים שאסור לחתוך דרכם: שורה, שורת טבלה, תמונה
      const solid = lines.concat([...root.querySelectorAll("tr, img")].map(box));
      // מקומות חיתוך: סוף פסקה/פריט/שורת טבלה/בלוק, בין שתי שורות טקסט, או ממש לפני כותרת (כך כותרת לא נשארת לבד בתחתית עמוד)
      const heads = [...root.querySelectorAll("h1, h2, h3, h4")].map(box);
      // כותרת לא נשארת לבד בתחתית עמוד: אסור לחתוך בתוך כותרת, ואסור לחתוך אם מאז הכותרת האחרונה שמעל החיתוך
      // עוד לא הופיעה אף שורה של תוכן (טקסט, שורת טבלה או תמונה). כך גם "פרק" ומיד "סעיף" עוברים יחד לעמוד הבא
      const inHead = (l) => heads.some((h) => l.top >= h.top - 1 && l.y <= h.y + 1);
      const content = lines.filter((l) => !inHead(l)).concat([...root.querySelectorAll("tr, img")].map(box));
      const headOk = (y) => {
        if (heads.some((h) => y > h.top + 1 && y < h.y)) return false;
        const above = heads.filter((h) => h.y <= y + 1).reduce((m, h) => (!m || h.y > m.y ? h : m), null);
        return !above || content.some((c) => c.top >= above.y - 1 && c.y <= y + 1);
      };
      const cand = [...new Set([
        ...[...root.querySelectorAll("p, li, tr, blockquote, pre, hr, img, .pmeta, table, ul, ol")].map((el) => box(el).y),
        ...lineCuts, ...heads.map((h) => h.top),
      ])].filter(headOk).sort((a, b) => b - a);
      // גיבוי לשורת טבלה ענקית (גבוהה מעמוד): מותר לחתוך גם בין שורות טקסט בתוך התא
      const allLines = [...new Set(lines.map((l) => l.y))].filter(headOk).sort((a, b) => b - a);
      const clear = (y, list) => !list.some((s) => s.top < y - 1 && s.y > y + 1);
      const pages = []; let start = 0;
      while (start < total - 2) {
        let end = start + pageH;
        if (end < total) {
          let fit = cand.find((y) => y > start + 20 && y <= end && clear(y, solid));
          // עמוד שנשאר כמעט ריק (למשל רק כותרות של טבלה ואחריהן שורה ענקית) – עדיף לחתוך בין שורות טקסט בתוך הטבלה
          if (!fit || fit < start + pageH * 0.5) {
            const inner = allLines.find((y) => y > start + 20 && y <= end && clear(y, lines));
            if (inner && (!fit || inner > fit)) fit = inner;
          }
          if (fit) end = fit;
        } else end = total;
        pages.push([start, end]); start = end;
      }
      const css = fonts + appCss();
      const body = new XMLSerializer().serializeToString(root);
      const pdf = new window.jspdf.jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
      const SCALE = 2;
      for (let i = 0; i < pages.length; i++) {
        const [a, b] = pages[i], h = b - a;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${CW}" height="${h}"><foreignObject x="0" y="0" width="${CW}" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${CW}px;height:${h}px;overflow:hidden;background:#fff"><style>${css.replace(/<\/style/gi, "<\/style")}</style><div style="margin-top:${-a}px">${body}</div></div></foreignObject></svg>`;
        const img = new Image();
        img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
        await img.decode();
        const cv = document.createElement("canvas"); cv.width = CW * SCALE; cv.height = h * SCALE;
        const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height);
        if (i) pdf.addPage();
        pdf.addImage(cv.toDataURL("image/jpeg", 0.92), "JPEG", MM.side, MM.top, PW - 2 * MM.side, h / pxPerMm);
      }
      // הלוגו + Clearly בפינה הימנית העליונה של כל עמוד, ומספר עמוד למטה
      const n = pdf.internal.getNumberOfPages(), W = PW;
      for (let i = 1; i <= n; i++) {
        pdf.setPage(i);
        if (logo.naturalWidth) pdf.addImage(logo, "PNG", W - 12 - 9, 7, 9, 9);
        pdf.setFont("helvetica", "bold"); pdf.setFontSize(13); pdf.setTextColor(38, 43, 107);
        pdf.text("Clearly", W - 12 - 11, 13.5, { align: "right" });
        pdf.setDrawColor(213, 222, 242); pdf.setLineWidth(0.4); pdf.line(12, 18, W - 12, 18);
        pdf.setFont("helvetica", "normal"); pdf.setFontSize(9); pdf.setTextColor(120, 130, 150);
        pdf.text(`${i} / ${n}`, W / 2, PH - 7, { align: "center" });
      }
      const blob = pdf.output("blob");
      const file = new File([blob], name, { type: "application/pdf" });
      // באייפון/אייפד: חלון השיתוף (שמירה בקבצים / הדפסה / שליחה). אחרת – הורדה רגילה
      const touch = navigator.maxTouchPoints > 1 && /iPhone|iPad|Macintosh|Android/.test(navigator.userAgent);
      if (touch && navigator.canShare?.({ files: [file] })) {
        const share = async () => { try { await navigator.share({ files: [file], title: name }); return true; } catch (e) { if (e?.name === "AbortError") return true; if (e?.name === "NotAllowedError") return false; throw e; } };
        // ההכנה לוקחת כמה שניות, ואז הדפדפן לפעמים דורש לחיצה חדשה כדי לפתוח שיתוף – מציגים כפתור "ה-PDF מוכן"
        if (!(await share())) {
          document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="pdfReady" role="dialog" aria-modal="true"><div class="card" style="display:grid;gap:12px;text-align:center;max-width:340px"><b style="font-size:19px">📄 ה-PDF מוכן</b><button class="btn" id="pdfShare">שמירה / שיתוף / הדפסה</button><button class="btn ghost small-btn" id="pdfClose">סגירה</button></div></div>`);
          const m = document.getElementById("pdfReady");
          document.getElementById("pdfShare").onclick = async () => { m.remove(); await share().catch((e) => toast("לא הצלחתי לשתף: " + e.message)); };
          document.getElementById("pdfClose").onclick = () => m.remove();
        }
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        toast("📄 ה-PDF ירד למחשב");
      }
    } catch (e) {
      toast("לא הצלחתי להכין PDF: " + (e?.message || e));
    } finally {
      hold.remove(); pdfBusy = false;
      if (btn) { btn.disabled = false; btn.textContent = label; }
    }
  }

  // ---------- מבחנים ----------
  let retryQuiz = null; // "רק הטעויות" – מבחן זמני בזיכרון

  // ---------- ✅ "התרגול שלי" (סקיצה שגיא אישר 13.12.2026) ----------
  // כל הקורסים (גם בלי סיכומים), שמות כפולים של אותו קורס מאוחדים (מיקרו / תרגיל מיקרו / מבוא לכלכלה מיקרו),
  // מסודרים לפי המבחן הקרוב; קורס נפתח בלחיצה. בטלפון – בלי מילה שנשברת לשורה שנייה.
  const stripEx = (s) => String(s || "").replace(/[-–]?\s*(תרגיל|תרגול)\s*/g, " ").replace(/\s+/g, " ").trim();
  function courseCanon() {
    const p = prefs.get();
    const known = [...new Set([...(p.courses || []), ...(p.timetable || []).map((x) => x.uniCourse || x.course), ...(p.exams || []).map((e) => e.course)].filter(Boolean))].filter((x) => !/תרגיל|תרגול/.test(x));
    return { known, canon: (n) => (n && (matchCourse(stripEx(n), known) || matchCourse(n, known))) || n || "כללי" };
  }
  let qOpen = null, qAll = null;
  async function quizzes() {
    const qs = await lib("quiz"), sums = await lib("summary");
    const attempts = (await store.listAttempts()).sort((a, b) => b.at.localeCompare(a.at));
    const stats = (id) => { const a = attempts.filter((x) => x.quizId === id); return a.length ? { n: a.length, last: a[0], best: Math.max(...a.map((x) => x.score / x.total)) } : null; };
    const p = prefs.get(); const { known, canon } = courseCanon();
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const dt = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
    const days = (d) => Math.round((d - today) / 864e5);
    const inD = (n) => (n === 0 ? "היום" : n === 1 ? "מחר" : `בעוד ${n} ימים`);
    const DN = ["א'", "ב'", "ג'", "ד'", "ה'", "ו'", "ש'"], dm = (d) => `${d.getDate()}.${d.getMonth() + 1}`;
    const up = (p.exams || []).filter((e) => e.date && days(dt(e.date)) >= 0).sort((a, b) => a.date.localeCompare(b.date));
    const groups = new Map();
    const g = (name) => { if (!groups.has(name)) groups.set(name, { name, quizzes: [], sums: 0, exam: null }); return groups.get(name); };
    for (const c of known) g(c);
    for (const q of qs) g(canon(q.course)).quizzes.push(q);
    for (const x of sums) g(canon(x.course)).sums++;
    for (const e of up) { const gr = g(canon(e.course)); if (!gr.exam) gr.exam = e; }
    const C = [...groups.values()].filter((c) => c.name !== "כללי" || c.quizzes.length).sort((a, b) => (a.exam?.date || "9") .localeCompare(b.exam?.date || "9") || b.quizzes.length - a.quizzes.length);
    const dl = ((await store.getItem("deadlines"))?.events || []).filter((x) => !x.done && x.due && new Date(x.due) > new Date()).sort((a, b) => String(a.due).localeCompare(String(b.due)));
    const nextA = dl[0], ne = up[0];
    const hm = (d) => d.toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" });
    const short = (c) => String(c).replace(/לכלכלנים( וחשבונאים)?/, "").replace(/-?טרום בסיסי ב'/, "").replace("מבוא לכלכלה ", "").replace(/\s+א'$/, "").trim();
    const quizRow = (q) => { const st = stats(q.id); return `<div class="qz"><a href="#quiz-${esc(q.id)}"><span>📝 ${escT(q.title)}</span><small>${q.questions.length} שאלות${st ? ` · ${st.n} ${st.n === 1 ? "ניסיון" : "ניסיונות"}` : ""}</small></a>${q.source === "mine" ? `<button class="link del-quiz" type="button" data-id="${esc(q.id)}" aria-label="מחיקת המבחן">${svg("trash")}</button>` : `<b>למבחן ›</b>`}</div>`; };
    view.innerHTML = `<div class="page prac" style="max-width:820px">
      <div class="row page-top top3"><h1>התרגול שלי</h1><a class="btn nb" href="#quiz-new">＋ מבחן חדש</a></div>
      <div class="quad quad-top">
        <a class="card" href="#assignments"><b class="card-t">📤 הגשת עבודות ${dl.length ? `<span class="chip new">${dl.length}</span>` : ""}</b><p class="small muted desc">כל המטלות מהמודל, ומה נשאר להגיש</p>${nextA ? (() => { const d = new Date(nextA.due), d0 = new Date(d); d0.setHours(0, 0, 0, 0); return `<p class="nx sub">${inD(days(d0))} ${hm(d)} · ${esc(nextA.name)}</p>`; })() : ""}<span class="small go">להגשות ←</span></a>
        <a class="card" href="#deadlines"><b class="card-t">⏳ לוח מבחנים<span class="lg"> והגשת עבודות</span></b><p class="small muted desc">כל המועדים במקום אחד</p>${ne ? `<p class="nx exm">${esc(short(canon(ne.course)))} · ${days(dt(ne.date))} ימים</p>` : ""}<span class="small go">ללוח ←</span></a>
      </div>
      <div class="quad quad-3"><a class="card" href="#cards"><b class="card-t">🃏 כרטיסיות</b><p class="small muted">חזרה מרווחת</p></a><a class="card" href="#progress"><b class="card-t">📈 התקדמות</b><p class="small muted">ציונים ובמה לחזור</p></a><a class="card" href="#sim"><b class="card-t">⏱️ סימולציה</b><p class="small muted">מבחן עם טיימר</p></a></div>
      ${C.some((c) => c.quizzes.length) ? `<section class="card mix"><h2>🔀 חזרה למבחן</h2><p class="small muted desc">שאלות מעורבבות מכל המבחנים של הקורס, כמו במבחן אמיתי.</p><div class="mixrow"><select id="mixCourse" name="mixCourse" aria-label="קורס">${C.filter((c) => c.quizzes.length).map((c) => `<option value="${esc(c.name)}">${esc(c.name)}</option>`).join("")}</select><button class="btn" type="button" id="mixGo">התחלה</button></div></section>` : ""}
      ${up.length ? `<div class="sec"><h2>המבחנים הקרובים</h2><small>לחיצה פותחת את הקורס</small></div><div class="xstrip">${up.slice(0, 4).map((e) => { const d = dt(e.date); return `<button type="button" class="xd" data-c="${esc(canon(e.course))}"><em>${esc(short(canon(e.course)))}</em><small>${DN[d.getDay()]} ${dm(d)}</small><b>${days(d)}</b><small>ימים</small></button>`; }).join("")}</div>` : ""}
      <div class="sec"><h2>לפי קורס</h2><small>מסודר לפי המבחן הקרוב</small></div>
      <div class="crs">${C.map((c) => { const o = qOpen === c.name, e = c.exam; const list = qAll === c.name ? c.quizzes : c.quizzes.slice(-3).reverse();
        return `<div class="cc ${o ? "open" : ""}" data-o="${esc(c.name)}" role="button" tabindex="0" aria-expanded="${o}"><div class="top"><b>${esc(c.name)}</b>${e ? `<span class="tag exm">🎯 ${dm(dt(e.date))} · ${inD(days(dt(e.date)))}</span>` : `<span class="tag none">אין מועד</span>`}</div>
          <div class="meta"><span>${c.quizzes.length ? c.quizzes.length + " מבחנים לתרגול" : "עוד אין מבחנים"}</span>·<span>${c.sums ? c.sums + " סיכומים" : "אין סיכומים"}</span><span class="ar">${o ? "▴" : "▾"}</span></div>
          ${o ? (c.quizzes.length ? `<div class="cdet"><div class="acts"><a href="#sim">⏱️ סימולציה למבחן</a><a class="sec2" href="#" data-mix="${esc(c.name)}">🔀 חזרה מעורבת</a></div>${list.map(quizRow).join("")}${c.quizzes.length > 3 && qAll !== c.name ? `<button type="button" class="allq" data-all="${esc(c.name)}">כל ${c.quizzes.length} המבחנים בקורס ›</button>` : ""}</div>`
            : `<div class="cdet"><p class="small muted" style="margin:0">עוד אין סיכומים בקורס הזה, אז אין עדיין מבחנים. כשיהיה סיכום של שיעור, המבחנים שלו יופיעו כאן.</p><div class="acts one"><a class="sec2" href="#upload">⬆️ העלאת סיכום</a></div></div>`) : ""}</div>`; }).join("") || '<p class="muted">עוד אין קורסים. הם מגיעים מהמודל או מהפרופיל.</p>'}</div>
      <section class="soft hist"><h2 style="font-size:20px">היסטוריה</h2>
        ${attempts.length ? `<div class="list" style="margin-top:10px">${attempts.slice(0, 30).map((a) => `<div class="item"><span style="min-width:0"><span class="t">${escT(a.title)}</span><br><span class="small muted">${esc(a.course)} · <bdi>${new Date(a.at).toLocaleString("he-IL", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })}</bdi></span></span><span class="chip ${a.score === a.total ? "ok" : ""}">${a.score}/${a.total}</span></div>`).join("")}</div>` : '<p class="small muted">עוד לא עשית מבחנים. כל מבחן שתעשה/י יישמר כאן עם הציון והתאריך.</p>'}
      </section>
    </div>`;
    const startMix = (name) => { location.hash = "quiz-mixc-" + encodeURIComponent(name); };
    $("#mixGo") && ($("#mixGo").onclick = () => startMix($("#mixCourse").value));
    // קורס שנפתח זז לאמצע המסך (15.12.2026, כמו centerOnOpen באפליקציה; "פחות אנימציות" → בלי אנימציה)
    const reopen = async (name) => { await quizzes(); const el = view.querySelector(`.cc[data-o="${CSS.escape(name)}"]`); centerOnOpen(el); el?.focus({ preventScroll: true }); };
    view.querySelectorAll(".xd").forEach((b) => (b.onclick = () => { qOpen = b.dataset.c; qAll = null; reopen(qOpen); }));
    view.querySelectorAll(".cc").forEach((c) => {
      const t = async () => { const name = c.dataset.o, was = qOpen === name; qOpen = was ? null : name; qAll = null; await quizzes(); const el = view.querySelector(`.cc[data-o="${CSS.escape(name)}"]`); if (!was) centerOnOpen(el); el?.focus({ preventScroll: true }); };
      c.onclick = (e) => { if (e.target.closest(".cdet")) return; t(); };
      c.onkeydown = (e) => { if (e.target !== c) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); t(); } };
    });
    view.querySelectorAll("[data-mix]").forEach((a) => (a.onclick = (e) => { e.preventDefault(); startMix(a.dataset.mix); }));
    view.querySelectorAll("[data-all]").forEach((b) => (b.onclick = () => { qAll = b.dataset.all; quizzes(); }));
    view.querySelectorAll(".del-quiz").forEach((b) => (b.onclick = async (e) => {
      e.preventDefault(); e.stopPropagation();
      if (!b.dataset.sure) { b.dataset.sure = "1"; b.classList.add("danger-text"); toast("לחץ/י שוב כדי למחוק את המבחן"); return; }
      await store.deleteItem(b.dataset.id); toast("המבחן נמחק"); quizzes();
    }));
  }

  // חזרה מעורבת לפי קורס מאוחד (13.12.2026): כל המבחנים של כל השמות של אותו קורס
  async function mixQuizCourse(name) {
    const qs = await lib("quiz"); const { canon } = courseCanon();
    const pool = qs.filter((q) => canon(q.course) === name).flatMap((q) => q.questions);
    if (!pool.length) { location.hash = "quizzes"; return; }
    const pick = pool.map((q) => [Math.random(), q]).sort((a, b) => a[0] - b[0]).slice(0, 10).map((x) => x[1]);
    runQuiz({ id: "mixc-" + name, title: "חזרה למבחן – " + name, course: name, questions: pick });
  }

  // מבחן מעורב: עד 10 שאלות אקראיות מכל המבחנים של הקורס
  async function mixQuiz(i) {
    const qs = await lib("quiz");
    const course = byCourse(qs).map(([c]) => c)[i];
    const pool = qs.filter((q) => q.course === course).flatMap((q) => q.questions);
    if (!pool.length) { location.hash = "quizzes"; return; }
    const pick = pool.map((q) => [Math.random(), q]).sort((a, b) => a[0] - b[0]).slice(0, 10).map((x) => x[1]);
    runQuiz({ id: "mix-" + i, title: "חזרה למבחן – " + course, course, questions: pick });
  }

  async function quizById(id) {
    if (id === "retry" && retryQuiz) { if (!(await takeQuizSlot())) { location.hash = "quizzes"; return; } return runQuiz(retryQuiz); }
    const q = id === "demo" ? { ...demoQuiz, id: "demo", title: "מיקרו – שאלות לדוגמה", course: "דוגמה" } : await store.getItem(id);
    if (!q) { location.hash = "quizzes"; return; }
    // לפי המכסה החודשית (מבחן לדוגמה לא נספר)
    if (id !== "demo" && !(await takeQuizSlot())) { location.hash = "quizzes"; return; }
    runQuiz(q);
  }

  // ---------- הרצת מבחן ----------
  function runQuiz(quiz, i = 0, score = 0, picked = null, wrong = []) {
    const qs = quiz.questions;
    if (i >= qs.length) {
      ctx.onQuizDone?.();
      store.addAttempt({ id: "att-" + Date.now(), quizId: quiz.id, title: quiz.title, course: quiz.course, at: new Date().toISOString(), score, total: qs.length, wrong });
      const pct = score / qs.length;
      view.innerHTML = `<div class="page" style="text-align:center;justify-items:center">
        <p class="eyebrow">סיימת</p><h1 style="font-size:56px"><bdi>${score} / ${qs.length}</bdi></h1>
        <p class="muted">${pct === 1 ? "מושלם! החומר יושב טוב." : pct >= 0.7 ? "יפה מאוד. כדאי לעבור שוב על מה שטעית בו." : "שווה לחזור על הסיכום ולנסות שוב."}</p>
        <div class="row" style="justify-content:center">
          ${wrong.length ? '<button class="btn" id="retryWrong">לתרגל רק את הטעויות</button>' : ""}
          <button class="btn ghost" id="again">שוב מההתחלה</button>
          ${quiz.summaryId ? `<a class="btn ghost" href="#sum-${esc(quiz.summaryId)}">חזרה לסיכום</a>` : ""}
          <a class="btn ghost" href="#quizzes">כל המבחנים</a>
        </div></div>`;
      $("#again").onclick = () => runQuiz(quiz);
      $("#retryWrong") && ($("#retryWrong").onclick = () => {
        retryQuiz = { ...quiz, id: quiz.id, title: quiz.title + " (טעויות)", questions: wrong.map((k) => qs[k]) };
        runQuiz(retryQuiz);
      });
      return;
    }
    const q = qs[i];
    view.innerHTML = `<div class="page">
      <div class="progress" aria-hidden="true"><i style="width:${(i / qs.length) * 100}%"></i></div>
      <div class="row" style="justify-content:space-between"><p class="eyebrow">שאלה ${i + 1} מתוך ${qs.length}</p><span class="chip">${esc(quiz.course)}</span></div>
      <h2 style="font-size:26px">${esc(q.q)}</h2>
      <div class="options">${q.options.map((o, k) => {
        const cls = picked === null ? "" : k === q.a ? "correct" : k === picked ? "wrong" : "";
        return `<button class="opt ${cls}" data-k="${k}" ${picked !== null ? "disabled" : ""}>${esc(o)}</button>`;
      }).join("")}</div>
      <div aria-live="polite">${picked !== null ? `<p class="notice">${picked === q.a ? "נכון! " : "לא בדיוק. "}${esc(q.why || "")}</p>` : ""}</div>
      ${picked !== null ? `<div class="row"><button class="btn" id="next">${i + 1 < qs.length ? "לשאלה הבאה" : "לתוצאה"}</button></div>` : ""}
    </div>`;
    view.querySelectorAll(".opt").forEach((b) => (b.onclick = () => {
      markQuizStarted();   // המבחן נספר מהתשובה הראשונה, לא מהפתיחה
      const k = +b.dataset.k, ok = k === q.a;
      runQuiz(quiz, i, score + (ok ? 1 : 0), k, ok ? wrong : [...wrong, i]);
    }));
    $("#next") && ($("#next").onclick = () => runQuiz(quiz, i + 1, score, null, wrong));
  }

  // ---------- יצירת מבחן אישי ----------
  function quizEditor() {
    const courses = prefs.get().courses || [];
    const qBlock = (n) => `<fieldset class="soft fs qblock"><legend>שאלה ${n}</legend>
      <label class="field">השאלה<textarea class="qq" rows="2" autocomplete="off" placeholder="למשל: מהי הזהות החשבונאית?"></textarea></label>
      <div class="options">${[0, 1, 2, 3].map((k) => `<label class="opt-edit"><input type="radio" name="ans${n}" value="${k}" ${k === 0 ? "checked" : ""} aria-label="תשובה נכונה"><input type="text" class="qo" autocomplete="off" placeholder="תשובה ${k + 1}${k === 0 ? " (סמן/י את הנכונה בעיגול)" : ""}"></label>`).join("")}</div>
      <label class="field">הסבר (לא חובה)<input type="text" class="qw" autocomplete="off" placeholder="למה זו התשובה הנכונה…"></label></fieldset>`;
    view.innerHTML = `<div class="page">
      <a href="#quizzes" class="small">→ כל המבחנים</a>
      <h1 style="font-size:30px">מבחן חדש</h1>
      <p class="muted">כותבים שאלות בעצמך, למשל ממבחן משנה קודמת או ממה שהמרצה אמר שחשוב. המבחן נשמר אצלך, ואפשר לחזור עליו כמה שרוצים.</p>
      <label class="field">שם המבחן<input type="text" id="qtitle" name="qtitle" autocomplete="off" placeholder="למשל: מיקרו – מבחן תשפ״ה מועד א׳"></label>
      <label class="field">קורס<select id="qcourse" name="qcourse">${courses.map((c) => `<option>${esc(c)}</option>`).join("")}</select></label>
      <div id="qlist">${qBlock(1)}</div>
      <div class="row"><button class="btn ghost" id="addQ">${svg("plus")} עוד שאלה</button><button class="btn" id="saveQ">שמירת המבחן</button></div>
    </div>`;
    let n = 1;
    $("#addQ").onclick = () => { n += 1; $("#qlist").insertAdjacentHTML("beforeend", qBlock(n)); $("#qlist").lastElementChild.querySelector(".qq").focus(); };
    $("#saveQ").onclick = async () => {
      const questions = [...view.querySelectorAll(".qblock")].map((b) => {
        const opts = [...b.querySelectorAll(".qo")].map((x) => x.value.trim());
        const a = +b.querySelector("input[type=radio]:checked").value;
        const keep = opts.map((o, k) => [o, k]).filter(([o]) => o);
        return { q: b.querySelector(".qq").value.trim(), options: keep.map(([o]) => o), a: keep.findIndex(([, k]) => k === a), why: b.querySelector(".qw").value.trim() };
      }).filter((q) => q.q && q.options.length >= 2 && q.a >= 0);
      if (!questions.length) { toast("צריך לפחות שאלה אחת עם שתי תשובות ותשובה נכונה מסומנת"); return; }
      const quiz = { id: "my-" + Date.now(), type: "quiz", source: "mine", title: $("#qtitle").value.trim() || "המבחן שלי", course: $("#qcourse").value, questions };
      await store.putItem(quiz);
      toast(`המבחן נשמר: ${questions.length} שאלות`);
      location.hash = "quizzes";
    };
  }

  const TYPE_ICON = { resource: "📄", folder: "📁", url: "🔗", assign: "📝", quiz: "✅", forum: "💬", lti: "🎥", page: "📃", zoom: "🎥" };
  const isNew = (it) => it.firstSeen && it.firstSeen !== "baseline" && Date.now() - new Date(it.firstSeen) < 7 * 864e5;
  async function moodleCourse(course) {
    const feed = await store.getItem("moodle-feed");
    return feed?.courses.find((c) => c.course === course) || null;
  }
  async function moodleNew() {
    const feed = await store.getItem("moodle-feed");
    if (!feed) return null;
    return feed.courses.flatMap((c) => c.sections.flatMap((s) => s.items.filter(isNew).map((it) => ({ ...it, course: c.course }))))
      .sort((a, b) => b.firstSeen.localeCompare(a.firstSeen));
  }
  // לחיצה על פריט מהמודל נפתחת בתוך האפליקציה (#mf-…): הסיכום שלנו שלו, או דף פרטים
  const moodleItem = (it, withCourse = false) => `<a class="item" href="#mf-${encodeURIComponent(it.url)}"><span style="min-width:0"><span class="t">${TYPE_ICON[it.type] || "•"} ${esc(it.name)}</span>${withCourse || it.dates ? `<br><span class="small muted">${withCourse ? esc(it.course) : ""}${withCourse && it.dates ? " · " : ""}${esc(it.dates)}</span>` : ""}</span>${isNew(it) ? '<span class="chip new">חדש</span>' : ""}</a>`;
  // הסיכום שלנו לקובץ מהמודל: אותו קורס, והשם של הקובץ מופיע בשם הסיכום (כמילים שלמות – "מצגת 1" ≠ "מצגת 10")
  const norm = (s) => " " + String(s || "").toLowerCase().replace(/^g-/, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim() + " ";
  async function summaryForMoodle(it, course) {
    const n = norm(it.name);
    if (n.trim().length < 3) return null;
    const sums = (await lib("summary")).filter((s) => s.kind !== "formulas" && (!course || norm(s.course) === norm(course)));
    return sums.find((s) => norm(s.id).includes(n) || norm(s.title).includes(n) || norm(s.file).includes(n)) || null;
  }
  // קישור ישיר לקובץ עצמו (ולא לדף הפעילות במודל)
  const directUrl = (it) => it.type === "resource" ? it.url + (it.url.includes("?") ? "&" : "?") + "redirect=1" : it.url;
  async function moodleFilePage(url) {
    const feed = await store.getItem("moodle-feed");
    let it = null, mc = null, sec = null;
    for (const c of feed?.courses || []) for (const s of c.sections) { const f = s.items.find((x) => x.url === url); if (f) { it = f; mc = c; sec = s; } }
    if (!it) { view.innerHTML = '<div class="page"><p>הפריט לא נמצא. אולי הוא הוסר מהמודל.</p><a href="#notebooks">למחברות</a></div>'; return; }
    const sum = await summaryForMoodle(it, mc.course);
    const open = `<a class="btn ghost" href="${esc(directUrl(it))}" target="_blank" rel="noopener">${TYPE_ICON[it.type] || "•"} ${it.type === "resource" ? "הקובץ המקורי במודל" : "פתיחה במודל"}</a>`;
    if (sum) {
      // יש סיכום – נפתח ישר בתוך האפליקציה, עם הקובץ המקורי כאופציה
      await summaryPage(sum.id);
      view.querySelector(".page")?.insertAdjacentHTML("afterbegin", `<div class="notice" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:space-between"><span>📥 מהמודל: <b>${esc(it.name)}</b> · ${esc(mc.course)}</span>${open}</div>`);
      return;
    }
    const assign = it.type === "assign";
    view.innerHTML = `<div class="page" style="max-width:760px">
      <a href="#notebooks" class="small">→ ${esc(mc.course)}</a>
      <h1 style="font-size:28px">${TYPE_ICON[it.type] || "•"} ${esc(it.name)}</h1>
      <div class="row"><span class="chip">${esc(mc.course)}</span>${sec?.title ? `<span class="chip">${esc(sec.title)}</span>` : ""}${it.dates ? `<span class="chip">${esc(it.dates)}</span>` : ""}${isNew(it) ? '<span class="chip new">חדש</span>' : ""}</div>
      <section class="soft">
        ${assign ? `<h3>📝 מטלה להגשה</h3><p class="small muted">כל ההגשות שלך מרוכזות ב"הגשת עבודות".</p><div class="row"><a class="btn" href="#assignments">📝 להגשת עבודות</a>${open}</div>`
        : it.type === "resource" ? `<h3>📄 קובץ של המרצה</h3><p class="small muted">קבצים של המרצה לא מסוכמים. אפשר לפתוח את הקובץ במודל.</p><div class="row">${open}</div>`
        : `<p class="small muted">זה פריט מסוג שנפתח רק במודל (פורום, בוחן, קישור או זום).</p><div class="row">${open}</div>`}
        <p class="small muted" style="margin-top:8px">אם המודל מבקש להתחבר – מתחברים פעם אחת, ומשם זה נפתח ישר.</p>
      </section></div>`;
  }

  function moodleSection(mc) {
    if (!mc) return "";
    const newCount = mc.sections.reduce((a, s) => a + s.items.filter(isNew).length, 0);
    return `<section class="soft"><div class="row" style="justify-content:space-between"><h2 style="font-size:20px">מהמודל ${newCount ? `<span class="chip new">${newCount} חדשים</span>` : ""}</h2><a class="small" href="${esc(mc.url)}" target="_blank" rel="noopener">פתיחה במודל</a></div>
      ${mc.sections.map((s) => `<details class="msec" ${s.items.some(isNew) ? "open" : ""}><summary><b>${esc(s.title || "כללי")}</b> <span class="small muted">(${s.items.length})</span></summary><div class="list" style="margin-top:8px">${s.items.map((it) => moodleItem(it)).join("")}</div></details>`).join("")}
      <p class="small muted" style="margin-top:8px">${mc.updated && !isNaN(new Date(mc.updated)) ? `עודכן <bdi>${new Date(mc.updated).toLocaleString("he-IL", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })}</bdi>. ` : ""}קבצים שסוכמו נפתחים כאן, באפליקציה.</p></section>`;
  }

  return { levelOf, levelPicker, bindLevels, podcastAudio, syncNow, getCode, pairCard, bindPair, moodleCourse, moodleNew, moodleItem, moodleSection, moodleFilePage, summaryForMoodle, isNew, summaries, coursePage, sharedPage, summaryPage, quizzes, quizById, mixQuiz, mixQuizCourse, quizEditor, importPack };
}
