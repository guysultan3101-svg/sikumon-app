// Clearly – האפליקציה (גרסת בדיקה). ניווט לפי # בכתובת, כל מסך הוא פונקציה שמציירת HTML.
import { takeFolder, inFolder } from "./folders.js";
import { LessonRecorder, store, segmentsOf, support, recoverOrphans } from "./recorder.js";
import { quizzesLeft } from "./limits.js";
import { demoSummary, demoQuiz, onboardingQuestions, quizQuestion, newLearnIds } from "./demo-data.js";
import { syncItems } from "./itemsync.js";
import { mergeNotebooks } from "./nbmerge.js";
import { InkEditor, COLORS, MARKER_COLORS, pdfToPages, makeThumb, fileToText } from "./notes.js";
import { initStudy } from "./study.js";
import { initExtras } from "./extras.js";
import { initPractice } from "./practice.js";
import { openSheet } from "./sheet.js";
import { initBoard } from "./board.js";
import { mdToHtml } from "./md.js";
import { initPlanner } from "./planner.js";
import { fillFromUni } from "./uni-merge.js";
import { INSTITUTIONS, ALIASES } from "./institutions.js";
import { addUniSearch } from "./uni-search.js";
import { initTools } from "./tools.js";
import { initSocial } from "./social.js";
import { initSettings } from "./settings.js";
import { initRights } from "./rights.js";
import { initScholarships } from "./scholarships.js";
import { initAssistant } from "./assistant.js";
import { initAssignments } from "./assignments.js";
import * as ai from "./ai.js";
import * as api from "./api.js";

const $ = (sel, el = document) => el.querySelector(sel);
const view = $("#view");

// ---------- אחסון הגדרות (במכשיר) ----------
const prefs = {
  get() { try { return JSON.parse(localStorage.getItem("sikumon-prefs") || "null"); } catch { return null; } },
  set(v) { try { localStorage.setItem("sikumon-prefs", JSON.stringify(v)); } catch { /* מצב פרטי */ } },
};

// ---------- אייקונים ----------
const icon = {
  home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  play: '<path d="M7 5v14l12-7z"/>',
  share: '<path d="M12 3v13M7 8l5-5 5 5"/><path d="M5 14v6h14v-6"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  folder: '<path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  pen: '<path d="M4 20l4-1L19 8a2.1 2.1 0 0 0-3-3L5 16z"/><path d="M14 7l3 3"/>',
  marker: '<path d="M9 15l-4 5h5l2-2"/><path d="M8 13l7-9 5 4-8 8z"/>',
  eraser: '<path d="M8 20h12"/><path d="M4 15l9-10 7 7-8 8H8z"/><path d="M9 10l6 6"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  line: '<path d="M4 20 20 4"/><path d="M8 20l-4-4M20 8l-4-4"/>',
  rect: '<rect x="4" y="6" width="16" height="12" rx="1"/>',
  ellipse: '<ellipse cx="12" cy="12" rx="9" ry="6.5"/>',
  arrow: '<path d="M5 19 19 5M10 5h9v9"/>',
  lasso: '<path d="M12 4c5 0 9 2.5 9 6s-4 6-9 6-9-2.5-9-6 4-6 9-6z" stroke-dasharray="3 3"/><path d="M7 15c-2 2-1 5 2 5"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  split: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 4 6"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  hand: '<path d="M7 11V6a1.5 1.5 0 0 1 3 0v4M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V5.5a1.5 1.5 0 0 1 3 0V11M16 11V8.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-1a7 7 0 0 1-5-2.5L3.5 15a1.5 1.5 0 0 1 2.3-2L7 14"/>',
  type: '<path d="M4 7V5h16v2M12 5v14M9 19h6"/>',
  check: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 12l3 3 5-6"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5"/><path d="M5 20h14"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  shrink: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  upload: '<path d="M12 16V5M7 10l5-5 5 5"/><path d="M5 20h14"/>',
  // הודעות בכותרת של הבית (15.12.2026, כמו באפליקציה)
  send: '<path d="M21 3 10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>',
};
const svg = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon[name]}</svg>`;

// 5 לשוניות (25.11.2026): בית · יומן · תפריט (באמצע) · סיכומים · תרגול
// 15.12.2026 (כמו באפליקציה): הכפתור האמצעי הוא "תפריט" – לחיצה פותחת תפריט, לחיצה ארוכה = הקלטה מיד.
// בזמן הקלטה הוא חוזר להיות מיקרופון "הקלטה" (לחיצה אחת חזרה להקלטה).
const TABS = [
  { hash: "home", label: "בית", icon: "home" },
  { hash: "calendar", label: "יומן", icon: "cal" },
  { hash: "record", label: "תפריט", icon: "plus", cls: "rec-tab" },
  { hash: "summaries", label: "סיכומים", icon: "book" },
  { hash: "quizzes", label: "תרגול", icon: "check" },
];
// אזורים שאין להם לשונית: איזו לשונית נדלקת בהם
const MERGED = { social: "home", messages: "home", profile: "home", notebooks: "home", assignments: "quizzes", extras: "summaries" };
// סדר הקורסים – כמו בדף הסיכומים (לפי רשימת הקורסים שלי), כדי שבכל מקום יסודות החשבונאות ראשון, מיקרו שני וכו'
const courseRank = (c) => { const o = prefs.get()?.courses || []; const i = o.indexOf(c); return i < 0 ? 99 : i; };
const byCourseOrder = (a, b) => courseRank(a) - courseRank(b) || String(a).localeCompare(String(b), "he");
function renderTabs(active) {
  // בשאלון הפתיחה אין תפריט
  $(".app").classList.toggle("bare", active === null);
  $("#tabs").innerHTML = TABS.map((t) =>
    `<a href="#${t.hash}" class="${t.cls || ""}" ${active === t.hash ? 'aria-current="page"' : ""}>${t.cls === "rec-tab" ? `<span class="rec-dot">${svg(t.icon)}</span>` : svg(t.icon)}<span>${t.label}</span></a>`).join("");
  placeTabLens();
  wireMenuTab();
}

// העיגול בכותרת של הבית: התמונה מהפרופיל (אם יש), אחרת האות הראשונה של השם (15.12.2026, כמו באפליקציה)
const AV_URL = /^https:\/\/islplhnlvaukixaglxof\.supabase\.co\/storage\/v1\/object\/public\/avatars\//;
function meAvatar(p) {
  const u = api.profile()?.avatar_url;
  if (u && AV_URL.test(u)) return `<img src="${esc(u)}" alt="">`;
  return `<span aria-hidden="true">${esc((String(p.name || api.profile()?.full_name || "").trim() || "?").slice(0, 1))}</span>`;
}

// ---------- "תפריט" – הכפתור האמצעי (כמו PlusMenu באפליקציה) ----------
// 💬 הודעות עברו לכותרת של הבית (15.12.2026, כמו באפליקציה ובאינסטגרם) – אין יותר כפתור צף
const MENU_ITEMS = [
  ["צילום הלוח", "camera", "#board"],   // 15.12.2026: לא דף – פותח את המצלמה (board.js)
  ["העלאת קובץ לסיכום", "upload", "#upload"],
  ["חברים", "users", "#social-friends"],
  ["תוספים מהמודל", "book", "#extras"],
];
function wireMenuTab() {
  const a = document.querySelector("#tabs a.rec-tab"); if (!a) return;
  let rec = false; try { rec = !!recorder?.running; } catch { /* עוד לא נטען */ }
  a.querySelector(".rec-dot").innerHTML = svg(rec ? "mic" : "plus");
  a.lastElementChild.textContent = rec ? "הקלטה" : "תפריט";
  if (rec) { ["role", "aria-haspopup", "aria-expanded"].forEach((k) => a.removeAttribute(k)); a.onclick = a.onkeydown = a.onpointerdown = null; return; }
  a.setAttribute("role", "button"); a.setAttribute("aria-haspopup", "dialog"); a.setAttribute("aria-expanded", "false");
  // לחיצה ארוכה (350ms) = ישר להקלטה, כמו באפליקציה
  let timer = null, longDone = false;
  a.onpointerdown = () => { longDone = false; clearTimeout(timer); timer = setTimeout(() => { longDone = true; closeMenu(false); location.hash = "#record"; }, 350); };
  a.onpointerup = a.onpointerleave = a.onpointercancel = () => clearTimeout(timer);
  a.oncontextmenu = (e) => e.preventDefault();
  a.onclick = (e) => { e.preventDefault(); if (longDone) { longDone = false; return; } openMenu(); };
  a.onkeydown = (e) => { if (e.key === " ") { e.preventDefault(); openMenu(); } };
}
function openMenu() {
  if (document.getElementById("plusMenu")) return;
  const tab = document.querySelector("#tabs a.rec-tab");
  tab?.setAttribute("aria-expanded", "true");
  document.body.insertAdjacentHTML("beforeend", `<div class="plus-menu" id="plusMenu" role="dialog" aria-modal="true" aria-label="תפריט">
    <div class="pm-col">
      <a class="pm-pill pm-rec" href="#record">${svg("mic")}<span>הקלטה</span></a>
      ${MENU_ITEMS.map(([l, ic, h]) => `<a class="pm-pill" href="${h}">${svg(ic)}<span>${l}</span></a>`).join("")}
    </div>
    <button type="button" class="pm-x" aria-label="סגירת התפריט">${svg("plus")}</button>
  </div>`);
  const m = document.getElementById("plusMenu");
  // ה-× יושב בדיוק במקום הכפתור האמצעי (באפליקציה: הכפתור עצמו הופך ל-×)
  const dot = tab?.querySelector(".rec-dot"), x = m.querySelector(".pm-x");
  if (dot && dot.offsetParent) {
    const z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1, r = dot.getBoundingClientRect();
    x.style.left = (r.left + r.width / 2) / z - 30 + "px"; x.style.top = (r.top + r.height / 2) / z - 30 + "px"; x.style.bottom = "auto";
  }
  m.onclick = (e) => {
    if (e.target === m || e.target.closest(".pm-x")) { closeMenu(); return; }
    const a = e.target.closest("a"); if (!a) return;
    if (a.getAttribute("href") === "#board") { e.preventDefault(); closeMenu(false); board.open(); return; }
    closeMenu(false);
  };
  m.onkeydown = (e) => {
    if (e.key === "Escape") { e.preventDefault(); closeMenu(); return; }
    if (e.key !== "Tab") return;
    const f = [...m.querySelectorAll("a,button")], i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  };
  m.querySelector(".pm-pill").focus();
}
function closeMenu(refocus = true) {
  const m = document.getElementById("plusMenu"); if (!m) return;
  m.remove();
  const tab = document.querySelector("#tabs a.rec-tab");
  tab?.setAttribute("aria-expanded", "false");
  if (refocus) tab?.focus();
}
addEventListener("hashchange", () => closeMenu(false));

// Liquid Glass (29.11.2026): "עדשה" בהירה מאחורי הלשונית הנבחרת. הסרגל נבנה מחדש בכל מעבר מסך,
// אז העדשה החדשה מתחילה במקום של הקודמת ומחליקה ללשונית החדשה. מאחורי כפתור ההקלטה אין עדשה.
let tabLensAt = null;
function placeTabLens(animate = true) {
  const nav = $("#tabs"); if (!nav) return;
  let lens = nav.querySelector(":scope > .lg-lens");
  if (!lens) { lens = document.createElement("span"); lens.className = "lg-lens"; lens.setAttribute("aria-hidden", "true"); nav.prepend(lens); }
  const cur = nav.querySelector('a[aria-current="page"]:not(.rec-tab)');
  if (!cur || !nav.offsetParent) { lens.style.opacity = "0"; tabLensAt = null; return; }
  // offsetLeft/offsetWidth ולא getBoundingClientRect: במחשב יש zoom: .9 על הדף, והמדידה צריכה להיות ביחידות של הסרגל עצמו
  const to = [cur.offsetLeft, cur.offsetWidth];
  if (tabLensAt && animate) { lens.style.transition = "none"; lens.style.left = tabLensAt[0] + "px"; lens.style.width = tabLensAt[1] + "px"; void lens.offsetWidth; lens.style.transition = ""; }
  else if (!animate) lens.style.transition = "none";
  lens.style.opacity = "1"; lens.style.left = to[0] + "px"; lens.style.width = to[1] + "px"; tabLensAt = to;
  if (!animate) { void lens.offsetWidth; lens.style.transition = ""; }
}
addEventListener("resize", () => placeTabLens(false));

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), 3200);
}
const fmtTime = (ms) => {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return (h ? h + ":" : "") + String(m).padStart(2, "0") + ":" + String(sec).padStart(2, "0");
};
const fmtMB = (b) => (b / 1048576).toFixed(1) + " MB";
const fmtDate = (iso) => new Date(iso).toLocaleString("he-IL", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------- יומן תקלות (נשמר במכשיר, מוצג ב"בדיקת מכשיר") ----------
function logError(where, e) {
  try {
    const log = JSON.parse(localStorage.getItem("sikumon-errors") || "[]");
    log.push({ at: new Date().toISOString(), where, msg: String(e?.stack || e?.message || e).slice(0, 400) });
    localStorage.setItem("sikumon-errors", JSON.stringify(log.slice(-20)));
  } catch { /* */ }
}
window.addEventListener("error", (e) => logError("window", e.error || e.message));
window.addEventListener("unhandledrejection", (e) => logError("promise", e.reason));

// ---------- מסכים ----------
function onboarding(step = 0, answers = {}) {
  renderTabs(null);
  if (step === 0) {
    const name = answers.name ?? (api.profile()?.full_name || "").split(" ")[0];
    view.innerHTML = `<div class="page">
      <p class="eyebrow">ברוכים הבאים</p>
      <h1 style="font-size:clamp(32px,5vw,48px)">נתאים את <span class="mark">Clearly</span> בדיוק אלייך</h1>
      <p class="muted">9 שאלות קצרות על איך שאת/ה לומד/ת. את הקורסים נביא מהמודל. לוקח בערך דקה.</p>
      <label class="field">איך לקרוא לך?<input type="text" id="name" name="name" autocomplete="given-name" placeholder="השם הפרטי שלך" value="${esc(name)}"></label>
      <label class="field">מוסד לימודים<select id="inst" name="inst">${[...INSTITUTIONS, "אחר"].map((n) => `<option${n === answers.inst ? " selected" : ""}>${n}</option>`).join("")}</select></label>
      <label class="field">באיזו שנה את/ה בלימודים?<select id="year" name="year" required aria-required="true"><option value="">בחירה</option>${api.STUDY_YEARS.map((y, i) => `<option value="${i + 1}"${i + 1 === answers.studyYear ? " selected" : ""}>${y}</option>`).join("")}</select></label>
      <div class="row"><button class="btn" id="go">מתחילים</button></div>
    </div>`;
    addUniSearch($("#inst"), [...INSTITUTIONS, "אחר"], { aliases: ALIASES });
    $("#go").onclick = () => {
      const studyYear = +$("#year").value || null;
      if (!studyYear) { toast("בחר/י באיזו שנה את/ה בלימודים"); $("#year").focus(); return; }
      onboarding(1, { ...answers, name: $("#name").value.trim(), inst: $("#inst").value, studyYear });
    };
    return;
  }
  const q = onboardingQuestions[step - 1];
  if (!q) return consentStep(answers);
  const cur = answers[q.id];
  view.innerHTML = `<div class="page">
    <div class="progress" aria-hidden="true"><i style="width:${(step / onboardingQuestions.length) * 100}%"></i></div>
    <p class="eyebrow">שאלה ${step} מתוך ${onboardingQuestions.length}</p>
    <h2 style="font-size:28px">${q.q}</h2>
    <div class="options">${q.options.map((o, i) => `<button class="opt" data-i="${i}" aria-pressed="${o === cur}">${o}</button>`).join("")}</div>
    <div class="row" style="margin-top:18px"><button class="btn ghost" id="obBack">→ חזרה</button></div>
  </div>`;
  view.querySelectorAll(".opt").forEach((b) => (b.onclick = () => onboarding(step + 1, { ...answers, [q.id]: q.options[+b.dataset.i] })));
  // חזרה לשאלה הקודמת (או לפרטים בהתחלה). התשובות שכבר נבחרו נשמרות ומסומנות
  $("#obBack").onclick = () => onboarding(step - 1, answers);
}

// בשאלון ההרשמה (גיא 14.12.2026): אישור השליחה ל-AI כבר בדרך פנימה, כדי שהסיכומים האוטומטיים יעבדו מההתחלה.
// "לא עכשיו" – ממשיכים, ונזכיר פעם ביום (חלון) + כרטיס בבית.
function consentStep(answers) {
  if (api.aiConsented()) return miluimStep(answers);
  view.innerHTML = `<div class="page">
    <p class="eyebrow">כמעט סיימנו</p>
    <h2 style="font-size:28px">✨ סיכומים אוטומטיים</h2>
    <div class="ac-box"><p>כדי לסכם לך שיעורים לבד, לתמלל ולענות על שאלות, Clearly שולחת את <b>הקבצים, ההקלטות, הצילומים (לוח ומחברת) והשאלות שלך</b> ל-<b>Google (Gemini)</b> – לעיבוד בלבד.</p>
    <ul>
      <li>המידע לא משמש לפרסום ולא נמכר</li>
      <li>לא נשמר אצל Google אחרי העיבוד (לכל המאוחר 48 שעות), אצלנו רק הסיכום (וצילום לוח שבחרת לשמור)</li>
      <li><a href="/privacy/" target="_blank" rel="noopener">מדיניות הפרטיות</a></li>
    </ul></div>
    <p class="small muted">אפשר לבטל בכל רגע בהגדרות ← AI</p>
    <div class="ac-btns"><button class="btn" id="obAiYes">מסכים/ה – להפעיל סיכומים</button><button class="btn ghost" id="obAiNo">לא עכשיו</button></div>
    <div class="row" style="margin-top:8px"><button class="btn ghost" id="obBack">→ חזרה</button></div>
  </div>`;
  $("#obBack").onclick = () => onboarding(onboardingQuestions.length, answers);
  $("#obAiNo").onclick = () => { aiAskDay.set(); miluimStep(answers); };   // "לא עכשיו" = כבר שאלנו היום – החלון לא קופץ שוב שניות אחר כך
  $("#obAiYes").onclick = async () => {
    const b = $("#obAiYes"); b.disabled = true; b.textContent = "שומרים…";
    try { await api.giveAiConsent(); api.track("ai_consent"); toast("✓ הסיכומים האוטומטיים פועלים"); } catch (e) { toast(e.message); }
    miluimStep(answers);
  };
}

// המסך האחרון של השאלון (גיא, 13.12.2026 – כמו באפליקציה): "עשית מילואים?". "כן" מסביר את החודש להעלאת הטופס ומתחיל אותו
function miluimStep(answers, pick = null) {
  view.innerHTML = `<div class="page">
    <p class="eyebrow">עוד שאלה אחת</p>
    <h2 style="font-size:28px">🎖️ עשית מילואים?</h2>
    <p class="muted">15 ימים ומעלה מ-1.1.2025</p>
    <div class="options" style="grid-template-columns:1fr 1fr">${[["yes", "כן, עשיתי"], ["no", "לא"]].map(([k, l]) => `<button class="opt" data-k="${k}" aria-pressed="${pick === k}" style="justify-content:center;text-align:center;font-weight:700">${l}</button>`).join("")}</div>
    ${pick === "yes" ? `<section class="soft" style="display:grid;gap:4px"><b>תודה על השירות! 💙 ככה זה עובד:</b><p class="small">1. יש לך <b>חודש</b> להעלות אישור תקופות שירות.</p><p class="small">2. אנחנו בודקים את הטופס, בדרך כלל עד יומיים.</p><p class="small">3. אחרי האישור: <b>הטבת מילואים</b> שמורה לך.</p><p class="small muted">נזכיר לך פעם ב-3 ימים עד שהטופס עולה.</p></section>` : ""}
    <div class="row" style="margin-top:18px"><button class="btn" id="obDone" ${pick ? "" : "disabled"}>סיום</button><button class="btn ghost" id="obBack">→ חזרה</button></div>
  </div>`;
  view.querySelectorAll(".opt").forEach((b) => (b.onclick = () => miluimStep(answers, b.dataset.k)));
  $("#obBack").onclick = () => (api.aiConsented() ? onboarding(onboardingQuestions.length, answers) : consentStep(answers));
  $("#obDone").onclick = async () => {
    const b = $("#obDone"); b.disabled = true;
    if (pick === "yes") { b.textContent = "שומרים…"; await api.reservistDeclare().catch(() => { /* הצד בשרת עוד לא קיים */ }); rsvCache.at = 0; }
    onboardingDone(answers);
  };
}

// סוף השאלון: אין יותר שלב "כתבו קורסים" – הקורסים מגיעים מהמודל ומערכת השעות
function onboardingDone(answers) {
  // מילוי השאלון מחדש: שומרים מה שכבר היה (תיקיות שנמחקו, קורסים, לוח מבחנים ומערכת שנערכו ידנית) – 9.12.2026
  const old = prefs.get() || {};
  const keep = Object.fromEntries(["hiddenCourses", "exams", "examsEdited", "timetable", "timetableEdited", "levels", "uid"].filter((k) => old[k] !== undefined).map((k) => [k, old[k]]));
  prefs.set({ ...keep, ...answers, courses: old.courses?.length ? old.courses : [], createdAt: old.createdAt || new Date().toISOString() });
  social.pushPrefs(); api.track("onboarding_done");
  // אם הכתובת כבר #home – אין "מעבר", אז מציירים את הבית ידנית
  if (location.hash === "#home") route(); else location.hash = "home";
  toast("מעולה! הפרופיל נשמר");
  serverSync(true);   // מביאים מיד קורסים ומערכת שעות מהשרת (אם המודל כבר מחובר), ושולחים אותם גם לפרופיל
}

// ---------- 🏠 הבית (14.12.2026): בדיוק כמו בית האפליקציה (העיצוב של גיא, סבב 3 – אושר 12.12; Clearly-app home.tsx) ----------
// מלמעלה: התאריך; "שלום, <שם>" עם הפעמון והפרופיל; "מה בא לך ללמוד היום?" עם שורת חיפוש/שאלה והצעות מוכנות;
// השיעורים של היום; המחברת של השיעור הנוכחי או הבא; ההגשות הבאות; ו"📋 מה חסר לי" (עד 3).
const H_MONTHS = ["ינו׳", "פבר׳", "מרץ", "אפר׳", "מאי", "יוני", "יולי", "אוג׳", "ספט׳", "אוק׳", "נוב׳", "דצמ׳"];
const H_DN = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];
const hInTime = (m) => { if (m < 60) return `בעוד ${m} דקות`; const h = Math.floor(m / 60), r = m % 60; return `בעוד ${h === 1 ? "שעה" : h === 2 ? "שעתיים" : `${h} שעות`}${r ? ` ו-${r} דק׳` : ""}`; };
async function home() {
  const p = prefs.get();
  const items = await store.listItems();
  const lessonsStore = await store.listLessons();
  const connected = isAdmin || await api.moodleConnected().catch(() => true);   // לא ידוע = לא מציגים אזהרה
  const rsv = await reservist();
  const now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes();
  const todayK = now.toLocaleDateString("en-CA");
  const lessons = (await planner.eventsBetween(now, now).catch(() => [])).filter((e) => e.kind === "lesson").sort((a, b) => toMin(a.time) - toMin(b.time));
  const later = (await planner.eventsBetween(new Date(now.getTime() + 864e5), new Date(now.getTime() + 21 * 864e5)).catch(() => [])).filter((e) => e.kind === "lesson");
  // השיעור שהמחברת שלו בשורה: עכשיו, אחרת הבא היום, אחרת (אחרי האחרון, עד חצות) האחרון של היום; ביום בלי שיעורים – הבא במערכת
  let row = null;
  const cur = lessons.find((e) => nowMin >= toMin(e.time) && nowMin < toMin(e.end || e.time));
  const nxt = lessons.find((e) => toMin(e.time) > nowMin), last = lessons[lessons.length - 1];
  if (cur) row = { e: cur, when: `עכשיו בשיעור · עד ${cur.end || ""}` };
  else if (nxt) row = { e: nxt, when: `היום ${nxt.time} · ${hInTime(toMin(nxt.time) - nowMin)}` };
  else if (last) row = { e: last, when: `היום ${last.time}` };
  else if (later[0]) { const n = later[0], d = new Date(`${n.date}T00:00`), days = Math.round((d - new Date(`${todayK}T00:00`)) / 864e5); row = { e: n, when: `${days === 1 ? "מחר" : `יום ${H_DN[d.getDay()]}`} ${n.time}${days > 1 ? ` · בעוד ${days === 2 ? "יומיים" : `${days} ימים`}` : ""}` }; }
  const nbOf = (e) => lessonsStore.find((l) => l.course === e.course && String(l.date || "").slice(0, 10) === e.date);
  const rowNb = row ? nbOf(row.e) : null;
  const dues = (await extras.upcoming()).slice(0, 3);
  const missing = (await practice.missing().catch(() => [])).slice(0, 3);
  const sums = items.filter((x) => x.type === "summary" && x.kind !== "formulas" && !x.demo).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const courses = p.courses || [];
  const sugg = [sums[0] ? `תסביר לי ${sums[0].title}` : null, courses[0] ? `מבחן על ${courses[0]}` : null, courses[1] ? `מה חשוב ב${courses[1]}?` : null, "סכם לי את השבוע"].filter(Boolean);
  const dueRow = (x) => {
    const d = new Date(x.when), n = extras.daysTo ? extras.daysTo(x.when) : Math.round((new Date(x.when) - now) / 864e5);
    const hh = String(x.when).slice(11, 16), left = n <= 0 ? `היום, ${hh}` : n === 1 ? `מחר, ${hh}` : `בעוד ${n} ימים`;
    const col = n <= 2 ? "var(--red, #DC2626)" : n <= 7 ? "#B45309" : "var(--ink-soft)";
    const href = x.key ? `#assign-${encodeURIComponent(x.key)}` : "#deadlines";
    return `<a class="h-due" href="${href}" aria-label="${esc(x.title)}, ${esc(x.course || "")}, ${left}"><span class="h-date"><b>${d.getDate()}</b><small>${H_MONTHS[d.getMonth()]}</small></span><i class="h-sep"></i><span class="h-txt"><b>${esc(x.title)}</b><small>${esc(x.course || "")}</small></span><span class="h-left" style="color:${col}">${left}</span></a>`;
  };
  view.innerHTML = `<div class="page home-page home2">
    <div class="h-top">
      <p class="h-date-line">${now.toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long" })}</p>
      <div class="h-hello"><span class="h-name">שלום${p.name ? ", " + esc(String(p.name).split(" ")[0]) : ""}</span><span class="row home-tools"><a href="#messages" class="tool bell" aria-label="הודעות מחברים">${svg("send")}<span class="dm-n bell-x" hidden></span></a><a href="#inbox" class="tool bell" aria-label="התראות">${svg("bell")}<span class="bell-n" hidden></span></a><a href="#profile" class="h-me" aria-label="הפרופיל והחברים">${meAvatar(p)}<span class="prof-n bell-x" hidden></span></a></span></div>
      <h1 class="h-q">מה בא לך ללמוד היום?</h1>
    </div>
    ${rsvRow(rsv)}
    <form class="h-ask" id="hAsk" role="search"><input id="hQ" name="q" type="search" placeholder="חיפוש בחומר, או שאלה לעוזר…" aria-label="חיפוש בחומר, או שאלה לעוזר" autocomplete="off"><button type="submit" aria-label="שליחה"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form>
    <div class="h-sugg">${sugg.map((x) => `<button type="button" class="h-chip" data-q="${esc(x)}">${esc(x)}</button>`).join("")}</div>
    ${connected && !api.aiConsented() ? '<button type="button" class="h-consent" id="hConsent">✨ סיכומים אוטומטיים כבויים – לחיצה להפעלה</button>' : ""}
    ${connected ? "" : '<a class="h-warn" href="#connect">🔗 חיבור למודל – הקורסים, המטלות והסיכומים מגיעים לבד ←</a>'}
    <section class="h-sec"><p class="h-today">היום</p>
      ${lessons.length ? lessons.map((e) => { const st = nowMin >= toMin(e.end || e.time) ? "past" : nowMin >= toMin(e.time) ? "now" : ""; return `<button type="button" class="h-les ${st}" data-c="${esc(e.course)}" data-d="${e.date}" aria-label="${esc(e.time)} ${esc(e.course)}${st === "now" ? ", עכשיו" : ""}"><i></i><b class="t">${esc(e.time)}</b><b class="c">${esc(e.course)}</b>${st ? `<small>${st === "now" ? "עכשיו" : "עבר"}</small>` : ""}</button>`; }).join("") : '<div class="h-les none">אין שיעורים היום</div>'}
    </section>
    <hr class="h-hr">
    <section class="h-sec"><div class="h-head"><h2>המחברת לשיעור</h2><a href="#notebooks">כל המחברות ←</a></div>
      ${row ? `<button type="button" class="h-nb" id="hNb" data-c="${esc(row.e.course)}" data-d="${row.e.date}" aria-label="${rowNb ? "להמשיך" : "מחברת חדשה"}: ${esc(row.e.course)}"><span class="h-page" aria-hidden="true"></span><span class="h-txt"><b>${esc(rowNb?.title || row.e.course)}</b><small>${rowNb ? esc(row.e.course) + " · " : ""}${esc(row.when)}</small></span><span class="h-pill ${rowNb ? "" : "blue"}">${rowNb ? "להמשיך" : "＋ חדשה"}</span></button>`
        : '<a class="h-box" href="#timetable">כדי שהמחברת של השיעור תופיע כאן, צריך מערכת שעות ←</a>'}
    </section>
    <section class="h-sec"><div class="h-head"><h2>הגשת עבודות</h2><a href="#deadlines">הכול ←</a></div>
      <div class="h-list">${dues.length ? dues.map(dueRow).join("") : '<p class="h-empty">אין הגשות או מבחנים קרובים</p>'}</div>
    </section>
    <section class="h-sec"><h2 class="h-h2">📋 מה חסר לי</h2>
      <div class="h-list">${missing.length ? missing.map((m) => { const href = m.kind === "quiz" ? `#quiz-${esc(m.id)}` : "#"; const title = m.kind === "quiz" ? (items.find((x) => x.id === m.id)?.title || m.course) : `${m.course} · יום ${H_DN[new Date(m.date + "T00:00").getDay()]} ${new Date(m.date + "T00:00").getDate()}.${new Date(m.date + "T00:00").getMonth() + 1}`; return `<a class="h-miss" href="${href}" ${m.kind === "lesson" ? `data-c="${esc(m.course)}" data-d="${m.date}"` : ""}><span class="h-ic">${m.kind === "quiz" ? "✅" : "📓"}</span><span class="h-txt"><b>${esc(title)}</b><small>${m.kind === "quiz" ? "עוד לא עשית את המבחן על הסיכום" : "אין במחברת כתב, הקלדה או הקלטה"}</small></span><span class="h-pill">${m.kind === "quiz" ? "למבחן" : "להשלים"}</span></a>`; }).join("") : '<p class="h-empty">אין פערים. כל הכבוד! 🎉</p>'}</div>
    </section>
  </div>`;
  const ask = (t) => { const v = String(t || "").trim(); if (v) location.hash = "search-" + encodeURIComponent(v); };
  $("#hAsk").onsubmit = (ev) => { ev.preventDefault(); ask($("#hQ").value); };
  view.querySelectorAll(".h-chip").forEach((b) => (b.onclick = () => ask(b.dataset.q)));
  const openNb = async (course, date) => { const l = await lessonForToday(course, date); location.hash = "lesson-" + l.id; };
  view.querySelectorAll(".h-les[data-c], #hNb, .h-miss[data-c]").forEach((b) => (b.onclick = (ev) => { ev.preventDefault(); openNb(b.dataset.c, b.dataset.d); }));
}

// ----- משוב מהבודקים: מה עבד, כמה זה שווה, האם ימליצו -----
const feedbackQs = [
  { id: "rec", q: "איך עבדה ההקלטה בשיעור?", options: ["הקליטה את כל השיעור", "נקטעה באמצע", "לא עבדה בכלל", "עוד לא ניסיתי"] },
  { id: "useful", q: "כמה סיכום כזה היה עוזר לך ללמוד למבחן?", options: ["מאוד", "די הרבה", "קצת", "לא ממש"] },
  { id: "pay", q: "כמה היית מוכן/ה לשלם בחודש על סיכום ומבחן לכל שיעור?", options: ["לא הייתי משלם/ת", "עד 15 ₪", "בין 15 ל-30 ₪", "בין 30 ל-50 ₪", "יותר מ-50 ₪"] },
  { id: "nps", q: "מ-0 עד 10, כמה סביר שתמליץ/י לחבר מהתואר?", options: ["0 עד 4", "5 עד 6", "7 עד 8", "9 עד 10"] },
];
function feedback() {
  const ans = {};
  view.innerHTML = `<div class="page">
    <h1 style="font-size:32px">משוב על הגרסה</h1>
    <p class="muted">ארבע שאלות ושורה חופשית. המשוב נשלח ישר אלינו.</p>
    ${feedbackQs.map((q) => `<fieldset class="soft fs"><legend>${q.q}</legend><div class="options">${q.options.map((o, i) => `<button type="button" class="opt" data-q="${q.id}" data-i="${i}" aria-pressed="false">${o}</button>`).join("")}</div></fieldset>`).join("")}
    <label class="field">מה הכי חסר, או מה הכי הפריע?<textarea id="free" name="free" rows="4" autocomplete="off" placeholder="למשל: הייתי רוצה שהסיכום יגיע גם למייל…"></textarea></label>
    <div class="row"><button class="btn" id="send">שליחת המשוב</button></div>
  </div>`;
  view.querySelectorAll(".opt").forEach((b) => (b.onclick = () => {
    const q = feedbackQs.find((x) => x.id === b.dataset.q);
    ans[q.id] = q.options[+b.dataset.i];
    view.querySelectorAll(`.opt[data-q="${q.id}"]`).forEach((o) => o.setAttribute("aria-pressed", o === b));
  }));
  $("#send").onclick = async () => {
    const p = prefs.get(); const s = support();
    const recs = await store.listRecordings();
    const longest = recs.reduce((m, r) => Math.max(m, r.durationMs || 0), 0);
    const text = ["משוב על Clearly (גרסת בדיקה)", `מוסד: ${p.inst || "–"}`,
      ...feedbackQs.map((q) => `${q.q} ${ans[q.id] || "–"}`),
      `חופשי: ${$("#free").value.trim() || "–"}`,
      `הקלטות: ${recs.length}, הארוכה: ${fmtTime(longest)}, קטיעות: ${recs.reduce((a, r) => a + (r.interruptions?.length || 0), 0)}`,
      `מכשיר: ${/iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1 ? "iPad" : /iPhone/.test(navigator.userAgent) ? "iPhone" : /Android/.test(navigator.userAgent) ? "Android" : "מחשב"}, מותקן: ${s.standalone ? "כן" : "לא"}`].join("\n");
    try { await api.sendFeedback({ ...ans, free: $("#free").value.trim(), text }); toast("תודה! המשוב נשלח ועוזר לנו מאוד 🙏"); location.hash = "#home"; }
    catch (e) { toast("המשוב לא נשלח: " + e.message); }
  };
}

// הסבר התקנה למסך הבית, רק למי שעוד לא התקין (אפשר לסגור)
function installHint() {
  const s = support();
  let hidden = false;
  try { hidden = localStorage.getItem("sikumon-hide-install") === "1"; } catch { /* */ }
  if (s.standalone || hidden) return "";
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const how = ios
    ? '<ol class="steps small" style="margin:6px 0 0"><li>לוחצים על <b>כפתור השיתוף</b> למעלה <span aria-hidden="true">(ריבוע עם חץ ⬆️)</span>.</li><li>גוללים קצת ובוחרים <b>"הוסף למסך הבית"</b>.</li><li>לוחצים <b>"הוסף"</b>. זהו – Clearly מופיע במסך הבית כמו כל אפליקציה.</li></ol>'
    : '<ol class="steps small" style="margin:6px 0 0"><li>בשורת הכתובת למעלה, בצד ימין, לוחצים על הסמל <b>⊕</b> או <b>"התקנה"</b>.</li><li>לוחצים <b>"התקנה"</b>. זהו.</li></ol>';
  return `<div class="notice install"><div><b>📲 התקן/י את Clearly כמו אפליקציה (חצי דקה):</b>${how}</div><button class="link" id="hideInstall">הבנתי</button></div>`;
}

function recItem(r) {
  const st = r.status === "done" ? '<span class="chip ok">נשמר</span>' : r.status === "paused" ? '<span class="chip warn">נקטע</span>' : '<span class="chip warn">מקליט</span>';
  return `<a class="item" href="#rec-${r.id}"><span><span class="t">${esc(r.course)}</span><br><span class="small muted"><bdi>${fmtDate(r.startedAt)}</bdi> · <bdi>${fmtTime(r.durationMs || 0)}</bdi></span></span>${st}</a>`;
}

// ----- מערכת שעות: לפי היום והשעה יודעים איזה שיעור עכשיו -----
const DAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
const toMin = (t) => { const [h, m] = String(t || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
// השיעור שמתקיים עכשיו (כולל רבע שעה לפני ו-10 דקות אחרי)
function currentSlot(d = new Date()) {
  const now = d.getHours() * 60 + d.getMinutes();
  return (prefs.get().timetable || []).find((x) => +x.day === d.getDay() && now >= toMin(x.start) - 15 && now <= toMin(x.end) + 10) || null;
}

// ----- 💬 שאל את השיעור + 🪄 הסבר נוסף (AI) -----
async function attachAI(id) {
  const sum = await store.getItem(id);
  const page = view.querySelector(".page"); if (!sum || !page) return;
  const lessonText = ai.htmlToText(sum.html);
  const hasKey = ai.hasAI();
  page.insertAdjacentHTML("beforeend", `<section class="card chat" id="chat">
    <h2 style="font-size:21px">💬 שאל את השיעור</h2>
    ${hasKey ? `<p class="small muted">שואלים כל שאלה על השיעור הזה, ומקבלים הסבר לפי החומר. אפשר גם לסמן משפט בסיכום ולבקש הסבר נוסף.</p>
    <div class="chat-log" id="chatLog" aria-live="polite"></div>
    <div class="chips-row" id="chatSugg">${["לא הבנתי את הנושא המרכזי, תסביר שוב", "תן לי דוגמה מספרית", "מה הכי חשוב לזכור מהשיעור למבחן?", "תשאל אותי שאלה לבדוק שהבנתי"].map((q) => `<button class="chip-btn" data-q="${q}">${q}</button>`).join("")}</div>
    <form class="chat-form" id="chatForm"><textarea id="chatIn" name="question" rows="2" placeholder="למשל: מה ההבדל בין עלות שולית לעלות ממוצעת…" autocomplete="off"></textarea><button class="btn" id="chatSend">שליחה</button></form>`
    : `<p class="notice">כדי להשתמש, מחברים פעם אחת AI חינמי בהגדרות. <a href="#settings-ai">לחיבור</a></p>`}
  </section>`);
  // כפתור "הסבר נוסף" ליד כל כותרת בסיכום
  view.querySelectorAll(".md-body h2").forEach((h) => h.insertAdjacentHTML("beforeend", ` <button class="explain-btn" aria-label="הסבר נוסף על החלק הזה">🪄 הסבר נוסף</button>`));
  const history = [];
  let ctrl = null;
  const send = async (question) => {
    if (!hasKey) { location.hash = "settings-ai"; toast("קודם מחברים AI בהגדרות"); return; }
    if (ctrl) return;
    const log = $("#chatLog");
    log.insertAdjacentHTML("beforeend", `<div class="bubble me">${esc(question)}</div><div class="bubble bot"><span class="typing">חושב…</span></div>`);
    const bot = log.lastElementChild;
    // גוללים לשאלה החדשה, כך שהשאלה והתשובה שלה מול העיניים
    bot.previousElementSibling.scrollIntoView({ behavior: "smooth", block: "start" });
    let text = "";
    ctrl = new AbortController();
    $("#chatSend").textContent = "עצירה";
    try {
      const full = await ai.ask({ lessonTitle: sum.title, course: sum.course, lessonText, history, question, signal: ctrl.signal, onText: (t) => { text += t; bot.innerHTML = ai.miniMd(text); } });
      history.push({ role: "user", content: question }, { role: "assistant", content: full });
      bot.innerHTML = ai.miniMd(full);
    } catch (e) {
      if (e.code === "net") {
        // החיבור נקטע: כפתור "לשלוח שוב" – מוחק את השאלה שנכשלה ושולח אותה מחדש
        bot.innerHTML = `<span class="err">${esc(e.message)}</span> <button type="button" class="link resend">↻ לשלוח שוב</button>`;
        bot.querySelector(".resend").onclick = () => { if (ctrl) return; bot.previousElementSibling?.remove(); bot.remove(); send(question); };
      } else if (e.code !== "abort") bot.innerHTML = `<span class="err">${esc(e.message)}</span>`;
      else if (text) history.push({ role: "user", content: question }, { role: "assistant", content: text });
    } finally { ctrl = null; $("#chatSend") && ($("#chatSend").textContent = "שליחה"); }
  };
  if (hasKey) {
    $("#chatForm").onsubmit = (e) => {
      e.preventDefault();
      if (ctrl) { ctrl.abort(); return; }
      const q = $("#chatIn").value.trim(); if (!q) { $("#chatIn").focus(); return toast("כתוב/י שאלה קודם"); }
      $("#chatIn").value = ""; send(q);
    };
    $("#chatIn").onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#chatForm").requestSubmit(); } };
    view.querySelectorAll("#chatSugg [data-q]").forEach((b) => (b.onclick = () => send(b.dataset.q)));
  }
  // "הסבר נוסף": ההסבר נפתח ממש מתחת לכותרת שנלחצה (לא בצ'אט בתחתית הדף, שם לא רואים שקרה משהו)
  view.querySelectorAll(".explain-btn").forEach((b) => (b.onclick = async (e) => {
    e.preventDefault(); e.stopPropagation();   // שלא ייתפס כלחיצה של ההקראה על הכותרת
    if (!hasKey) { location.hash = "settings-ai"; toast("קודם מחברים AI בהגדרות"); return; }
    const h = b.closest("h2");
    // לחיצה שנייה: סוגרים את ההסבר (ועוצרים אם הוא עוד נכתב)
    const open = h.nextElementSibling?.classList.contains("explain-box") ? h.nextElementSibling : null;
    if (open) { open._ctrl?.abort(); open.remove(); return; }
    let t = h.textContent.replace("🪄 הסבר נוסף", "").trim() + "\n";
    for (let el = h.nextElementSibling; el && el.tagName !== "H2"; el = el.nextElementSibling) t += el.textContent + "\n";
    const question = "תסביר לי את החלק הזה מהשיעור בצורה פשוטה יותר, עם דוגמה:\n\n" + t.trim().slice(0, 2500);
    h.insertAdjacentHTML("afterend", `<div class="explain-box" role="status" aria-live="polite"><div class="explain-head"><b>🪄 הסבר נוסף</b><button type="button" class="link explain-x" aria-label="סגירת ההסבר">✕</button></div><div class="explain-text"><span class="typing">חושב…</span></div></div>`);
    const box = h.nextElementSibling, out = box.querySelector(".explain-text");
    const c = (box._ctrl = new AbortController());
    box.querySelector(".explain-x").onclick = () => { c.abort(); box.remove(); };
    box.scrollIntoView({ behavior: "smooth", block: "nearest" });   // שרואים מיד שההסבר נפתח
    let text = "";
    try {
      const full = await ai.ask({ lessonTitle: sum.title, course: sum.course, lessonText, history: [], question, signal: c.signal, onText: (x) => { text += x; out.innerHTML = ai.miniMd(text); } });
      out.innerHTML = ai.miniMd(full);
    } catch (err) {
      if (err.code !== "abort") out.innerHTML = `<span class="err">${esc(err.message)}</span>`;
    }
  }));
  // סימון טקסט בסיכום -> סרגל "הסבר נוסף"
  const bar = document.createElement("div"); bar.className = "sel-bar"; bar.hidden = true;
  bar.innerHTML = `<button class="btn small-btn" data-m="simple">🪄 תסביר פשוט יותר</button><button class="btn ghost small-btn" data-m="example">📝 תן דוגמה</button>`;
  document.body.appendChild(bar);
  let picked = "";
  const onSel = () => {
    const sel = getSelection(); const t = sel?.toString().trim() || "";
    const inside = sel?.rangeCount && view.querySelector(".md-body")?.contains(sel.getRangeAt(0).commonAncestorContainer);
    picked = inside && t.length > 3 ? t : ""; bar.hidden = !picked;
  };
  document.addEventListener("selectionchange", onSel);
  bar.querySelectorAll("button").forEach((b) => (b.onpointerdown = (e) => {
    e.preventDefault(); if (!picked) return;
    const q = b.dataset.m === "simple" ? `תסביר לי בפשטות את זה מהשיעור: "${picked}"` : `תן לי דוגמה פשוטה (אם אפשר עם מספרים) ל: "${picked}"`;
    bar.hidden = true; getSelection().removeAllRanges(); send(q);
  }));
  window.addEventListener("hashchange", () => { document.removeEventListener("selectionchange", onSel); bar.remove(); ctrl?.abort(); view.querySelectorAll(".explain-box").forEach((x) => x._ctrl?.abort()); }, { once: true });
}

// ----- 🎧 פודקאסטים: שני מגישים (נועה ואיתי) משוחחים על כל שיעור -----
async function podcastsList(course = null) { return ((await store.getItem("podcasts"))?.items || []).filter((p) => !course || p.course === course); }
const podMin = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
function podCard(p, withCourse = true) {
  return `<div class="pod" data-pod="${esc(p.id)}"><button class="pod-play" aria-label="השמעה">▶</button><span style="min-width:0;flex:1"><span class="t">${esc(p.title)}</span><br><span class="small muted">${withCourse ? esc(p.course) + " · " : ""}🎧 <bdi>${podMin(p.seconds || 0)}</bdi> · נועה ואיתי</span></span></div>`;
}
// נגן אחד לכל האפליקציה: נשאר למטה גם כשעוברים מסך
let podAudio = null;
async function playPodcast(p) {
  try {
    toast("טוען את הפרק…");
    const blob = await study.podcastAudio(p);
    if (!podAudio) { podAudio = new Audio(); }
    podAudio.src = URL.createObjectURL(blob);
    $("#podBar")?.remove();
    document.body.insertAdjacentHTML("beforeend", `<div class="pod-bar" id="podBar"><span class="t">🎧 ${esc(p.title)}</span><audio controls id="podEl"></audio><select id="podRate" aria-label="מהירות"><option value="1">1x</option><option value="1.25">1.25x</option><option value="1.5">1.5x</option></select><button class="tool" id="podX" aria-label="סגירה">✕</button></div>`);
    const el = $("#podEl"); el.src = podAudio.src; podAudio = el;
    $("#podRate").onchange = () => (el.playbackRate = +$("#podRate").value);
    $("#podX").onclick = () => { el.pause(); $("#podBar").remove(); };
    await el.play().catch(() => {});
  } catch (e) { toast(e.message); }
}
function bindPods(list) {
  view.querySelectorAll("[data-pod]").forEach((el) => (el.querySelector(".pod-play").onclick = () => { const p = list.find((x) => x.id === el.dataset.pod); if (p) playPodcast(p); }));
}
async function podcastsPage() {
  const fold = takeFolder();   // מדף קורס: רק הפרקים של הקורס
  const list = (await podcastsList()).filter((p) => inFolder(p.course, fold, prefs.get()?.courses));
  const by = list.reduce((m, p) => ((m[p.course] = m[p.course] || []).push(p), m), {});
  view.innerHTML = `<div class="page">
    <h1 style="font-size:30px">${fold ? "🎧 פודקאסטים · " + esc(fold) : "🎧 פודקאסטים על השיעורים"}</h1>
    <p class="muted">פרק קצר על כל שיעור (5–7 דקות): נועה ואיתי מסבירים אחד לשני את החומר, עם דוגמאות. מושלם לאוטובוס לאוניברסיטה.</p>
    ${Object.entries(by).sort((a, b) => byCourseOrder(a[0], b[0])).map(([c, l]) => `<section class="soft"><h2 style="font-size:20px">${esc(c)}</h2><div class="list" style="margin-top:8px">${l.map((p) => podCard(p, false)).join("")}</div></section>`).join("") || '<p class="muted">עוד אין פודקאסטים. פרק חדש נוצר לבד לכל סיכום חדש.</p>'}
    ${list.length ? `<details class="soft"><summary><b>התסריט של הפרק האחרון</b></summary><div class="pod-script">${list[list.length - 1].lines.map((ln) => `<p><b>${esc((list[list.length - 1].hosts || {})[ln.s] || ln.s)}:</b> ${esc(ln.t)}</p>`).join("")}</div></details>` : ""}
  </div>`;
  bindPods(list);
}

// ----- מחיקה (עם אישור) -----
async function removeRecording(id) {
  const r = await store.getRecording(id);
  await store.deleteRecording(id);
  if (r?.lessonId) {
    const l = await store.getLesson(r.lessonId);
    if (l) { l.recIds = (l.recIds || []).filter((x) => x !== id); await store.saveLesson(l); }
  }
}
async function removeLesson(l) {
  const recs = (l.recIds || []).length;
  if (!confirm(`למחוק את "${lessonTitle(l)}"? אי אפשר לבטל.`)) return false;
  if (recs && confirm(`בשיעור יש ${recs === 1 ? "הקלטה אחת" : recs + " הקלטות"}. למחוק גם אותן?\n(ביטול = ההקלטות נשארות ב"כל ההקלטות")`)) {
    for (const id of l.recIds) await store.deleteRecording(id);
  }
  await store.deleteLesson(l.id);
  api.nbDel(l.id).catch(() => {});
  toast("השיעור נמחק");
  return true;
}
async function removeCourse(i) {
  const p = prefs.get();
  const course = (p.courses || [])[i];
  const lessons = (await store.listLessons()).filter((l) => l.course === course);
  if (!confirm(`למחוק את התיקייה "${course}"${lessons.length ? ` ואת ${lessons.length} השיעורים שבה` : ""}? אי אפשר לבטל.`)) return;
  const recIds = lessons.flatMap((l) => l.recIds || []);
  const delRecs = recIds.length && confirm(`למחוק גם ${recIds.length} הקלטות של הקורס?\n(ביטול = ההקלטות נשארות ב"כל ההקלטות")`);
  for (const l of lessons) { await store.deleteLesson(l.id); api.nbDel(l.id).catch(() => {}); }
  if (delRecs) for (const id of recIds) await store.deleteRecording(id);
  // הקורס לא יחזור בסנכרון הבא מהמודל, וגם יוצא ממערכת השעות
  p.courses = p.courses.filter((c) => c !== course);
  p.hiddenCourses = [...new Set([...(p.hiddenCourses || []), course])];
  p.timetable = (p.timetable || []).filter((x) => x.course !== course);
  prefs.set(p);
  toast(`התיקייה "${course}" נמחקה`);
  location.hash = "notebooks";
}

// ----- הקלטה -----
let recorder = null;
function record() {
  const p = prefs.get(); const s = support();
  const problems = [];
  if (!s.secure) problems.push("האפליקציה חייבת לרוץ בכתובת מאובטחת (https) כדי להשתמש במיקרופון.");
  if (!s.mic || !s.recorder) problems.push("הדפדפן הזה לא תומך בהקלטה. באייפד ובאייפון צריך iOS 14.3 ומעלה, בדפדפן Safari.");
  const active = recorder?.rec && recorder.rec.status !== "done";
  const slot = currentSlot();
  if (slot && !(p.courses || []).includes(slot.course)) p.courses = [...(p.courses || []), slot.course];
  const paused = recorder?.rec?.status === "paused";
  view.innerHTML = `<div class="page">
    <h1 style="font-size:32px">הקלטת שיעור</h1>
    ${problems.map((x) => `<p class="notice alert">${x}</p>`).join("")}
    <label class="field">איזה קורס?<select id="course" name="course" ${active ? "disabled" : ""}><option value="" ${(recorder?.rec?.course || slot?.course) ? "" : "selected"} disabled>בחר/י קורס…</option>${(p.courses || []).map((c) => `<option ${(recorder?.rec?.course || slot?.course) === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></label>
    ${(p.courses || []).length ? "" : '<p class="notice">עוד אין קורסים. מוסיפים אותם ב<a href="#settings-study">הגדרות ← לימודים</a>.</p>'}
    <p class="small ${slot ? "" : "muted"}" style="margin-top:-12px">${active ? "" : slot ? `🕘 זוהה לפי מערכת השעות: <b>${esc(slot.course)}</b> (${DAYS[slot.day]} <bdi>${slot.start}–${slot.end}</bdi>). ההקלטה תיכנס למחברת שלו, לשיעור של היום.` : `אין שיעור במערכת השעות עכשיו, אז בוחרים קורס. <a href="#timetable">למערכת השעות</a>`}</p>
    ${s.display && !active ? `<label class="field">מה להקליט?<select id="recSrc" name="recSrc">
      <option value="mic">🎤 מיקרופון – שיעור בכיתה</option>
      <option value="system">💻 הקול מהמחשב – שיעור בזום / וידאו</option>
      <option value="both">🎤 ➕ 💻 גם וגם</option>
    </select></label>
    <p class="small muted" id="recSrcHint" style="margin-top:-10px"></p>` : ""}
    <div class="card rec-stage">
      <div class="clock" id="clock" role="timer">${fmtTime(recorder?.elapsedMs || 0)}</div>
      <div class="meter" aria-hidden="true"><i id="lvl"></i></div>
      <button class="rec-btn ${recorder?.running ? "on" : ""}" id="recBtn" ${problems.length ? "disabled" : ""}>
        ${recorder?.running ? svg("stop") + "<span>סיום</span>" : svg("mic") + "<span>" + (paused ? "המשך" : "הקלט") + "</span>"}
      </button>
      <p class="saved-line" id="savedLine" aria-live="polite">${savedLine()}</p>
      ${recorder?.running ? `<button class="btn star-btn" id="starBtn">⭐ רגע חשוב <span id="starN">${(recorder.rec.marks || []).length || ""}</span></button><p class="small muted">לוחצים כשהמרצה אומר משהו חשוב. אחרי השיעור כל כוכב הופך לקטע של דקה ב"רילס".</p>` : ""}
      ${recorder?.running && recorder.rec.slotEnd ? `<p class="small muted">🕘 ההקלטה תיעצר לבד בסוף השיעור (<bdi>${new Date(recorder.rec.slotEnd).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" })}</bdi>), אחרי שתאשר/י.</p>` : ""}
      ${paused ? '<p class="notice alert" style="text-align:right">ההקלטה נעצרה. לחץ/י "המשך" כדי להמשיך מאותה נקודה, או סיים/י ושמור/י את מה שכבר הוקלט.</p><button class="btn ghost" id="finishPaused">לסיים ולשמור</button>' : ""}
    </div>
    <div class="notice"><strong>כדי שההקלטה תחזיק את כל השיעור:</strong>
      <ul class="tips"><li>השאר/י את Clearly פתוח על המסך. אפשר לכתוב במקביל במסך מפוצל.</li><li>לא לנעול את המסך. ${s.wakeLock ? "האפליקציה מנסה להשאיר אותו דלוק לבד." : "כדאי לכבות נעילה אוטומטית בהגדרות."}</li><li>חבר/י למטען אם השיעור ארוך.</li></ul>
    </div>
    <p class="small muted">ההקלטה נכנסת אוטומטית למחברת של הקורס, לשיעור של היום. מקליטים רק כשזה מותר לפי מדיניות המרצה והמוסד. ההקלטה נשמרת רק במכשיר שלך.</p>
  </div>`;
  // הכפתור הכי חשוב – למעלה, עם מה שהיה בדף הבית ("מתחיל שיעור?")
  { const st = view.querySelector(".rec-stage"), h1 = view.querySelector(".page > h1");
    if (st && h1) { h1.after(st); st.insertAdjacentHTML("afterbegin", `<div style="text-align:center"><h2 style="font-size:24px">${slot ? "עכשיו: " + esc(slot.course) : "מתחיל שיעור?"}</h2><p class="muted">${slot ? `<bdi>${slot.start}–${slot.end}</bdi> · לחיצה אחת, וההקלטה נכנסת ישר למחברת של הקורס.` : "לחיצה אחת ומתחילים להקליט. ההקלטה נכנסת למחברת של השיעור."}</p></div>`); } }
  $("#recBtn").onclick = onRecClick;
  // כפתור ההקלטה כבוי עד שבוחרים קורס (כדי שההקלטה תיכנס למחברת הנכונה)
  $("#course").onchange = () => $("#course").classList.remove("need");
  const srcSel = $("#recSrc");
  if (srcSel) { const srcHint = () => { $("#recSrcHint").textContent = srcSel.value === "mic" ? "" : 'כשתלחץ/י "הקלט", ייפתח חלון של כרום — בחר/י את חלון/לשונית הזום, וסמן/י למטה את "שיתוף אודיו". אפשר אז לעבור לזום, ההקלטה ממשיכה.'; }; srcSel.onchange = srcHint; srcHint(); }
  $("#starBtn") && ($("#starBtn").onclick = starNow);
  $("#finishPaused") && ($("#finishPaused").onclick = finish);
  bindRecorderUi();
}

// שורת המצב מתחת לכפתור: מה כבר שמור במכשיר
function savedLine() {
  if (!recorder?.rec) return "לחץ/י כשהשיעור מתחיל. ההקלטה נשמרת במכשיר כל דקה.";
  const mins = recorder.chunkCount;
  const saved = mins ? `✓ ${mins === 1 ? "נשמרה דקה אחת" : "נשמרו " + mins + " דקות"}` : "החתיכה הראשונה תישמר אחרי דקה";
  return recorder.running ? `מקליט · ${saved}` : saved;
}

// ⭐ סימון רגע חשוב בהקלטה הפעילה
function starNow() {
  const m = recorder?.mark();
  if (!m) return;
  navigator.vibrate?.(30);
  const n = recorder.rec.marks.length;
  $("#starN") && ($("#starN").textContent = n);
  $("#lstar") && ($("#lstar").lastElementChild.textContent = n);
  toast(`⭐ נשמר רגע חשוב (${fmtTime(m.at)})`);
}

// סוף השיעור לפי מערכת השעות: שואלים אם לסיים, ואם אין תשובה תוך 3 דקות – מסיימים ושומרים לבד
let endPrompt = null;
function beep() {
  try { const a = new (window.AudioContext || window.webkitAudioContext)(); const o = a.createOscillator(); o.frequency.value = 880; o.connect(a.destination); o.start(); o.stop(a.currentTime + 0.25); setTimeout(() => a.close(), 600); } catch { /* */ }
}
setInterval(async () => {
  const r0 = recorder;
  if (r0?.running && r0.rec.slotEnd && !r0.rec.warned15) {
    const e0 = new Date(r0.rec.slotEnd).getTime();
    if (Date.now() >= e0 - 15 * 60e3 && Date.now() < e0) { r0.rec.warned15 = true; toast("🕘 השיעור נגמר בעוד ~15 דקות. ההקלטה תיעצר לבד בסוף, ותוכל/י להאריך."); }
  }
  const end = recorder?.running && recorder.rec.slotEnd ? new Date(recorder.rec.slotEnd) : null;
  if (!end || Date.now() < end || endPrompt) return;
  beep(); navigator.vibrate?.([200, 100, 200]);
  try { const reg = await navigator.serviceWorker?.getRegistration(); if (Notification?.permission === "granted") reg?.showNotification("השיעור נגמר", { body: "לסיים את ההקלטה? היא תיעצר לבד בעוד 3 דקות.", tag: "lesson-end" }); } catch { /* */ }
  let left = 180;
  document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="endModal" role="alertdialog" aria-labelledby="endT"><div class="card"><h2 id="endT">השיעור ב${esc(recorder.rec.course)} נגמר</h2>
    <p class="muted">לפי מערכת השעות. לסיים ולשמור את ההקלטה? אם לא תענה/י, היא תיעצר ותישמר לבד בעוד <b id="endLeft">3:00</b>.</p>
    <div class="row"><button class="btn" id="endYes">סיום ושמירה</button><button class="btn ghost" id="endMore">להמשיך עוד 15 דק׳</button></div></div></div>`);
  const close = () => { clearInterval(endPrompt); endPrompt = null; $("#endModal")?.remove(); };
  endPrompt = setInterval(async () => {
    left -= 1; $("#endLeft") && ($("#endLeft").textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`);
    if (left <= 0) { close(); if (recorder) await finish(true); }
  }, 1000);
  $("#endYes").onclick = async () => { close(); if (recorder) await finish(true); };
  $("#endMore").onclick = () => { recorder.rec.slotEnd = new Date(Date.now() + 15 * 60e3).toISOString(); close(); toast("ממשיכים להקליט עוד 15 דקות"); };
}, 20000);

// מתחיל הקלטה ומשייך אותה לשיעור (של היום בקורס הזה, או לשיעור שפתוח במחברת)
async function startRecording(course, lessonId = null, source = "mic") {
  const lesson = lessonId ? await store.getLesson(lessonId) : await lessonForToday(course);
  const r = new LessonRecorder();
  bindRecorder(r);
  await r.start(course, lesson.id, { source });
  recorder = r; wireMenuTab(); // רק אחרי שהמיקרופון באמת נפתח
  // אם השיעור במערכת השעות – זוכרים מתי הוא נגמר, כדי להציע לעצור לבד
  const slot = currentSlot();
  if (slot && slot.course === course) {
    const [h, m] = slot.end.split(":").map(Number); const end = new Date(); end.setHours(h, m, 0, 0);
    r.rec.slotEnd = end.toISOString();
    try { if (window.Notification && Notification.permission === "default") Notification.requestPermission(); } catch { /* */ }
  }
  lesson.recIds = [...(lesson.recIds || []), r.rec.id];
  await store.saveLesson(lesson);
  toast("ההקלטה התחילה");
}

let busy = false;
async function onRecClick() {
  if (busy) return; // מונע לחיצה כפולה
  // לפני הקלטה חדשה צריך לבחור קורס – אומרים את זה בבירור
  if ((!recorder || !recorder.rec || recorder.rec.status === "done") && !$("#course")?.value) {
    const c = $("#course"); c.classList.add("need"); c.focus(); c.scrollIntoView({ behavior: "smooth", block: "center" });
    toast("☝️ קודם בוחרים קורס למעלה, ואז מקליטים");
    return;
  }
  busy = true; $("#recBtn").disabled = true;
  try {
    if (!recorder || recorder.rec?.status === "done" || !recorder.rec) {
      await startRecording($("#course").value, null, $("#recSrc")?.value || "mic");
    } else if (recorder.rec.status === "paused") {
      await recorder.resume();
      toast("ההקלטה ממשיכה");
    } else {
      busy = false;
      await finish();
      return;
    }
    busy = false;
    record();
  } catch (e) {
    busy = false;
    if ($("#recBtn")) $("#recBtn").disabled = false;
    toast(e.code === "noaudio" ? e.message : e.name === "NotAllowedError" ? "צריך לאשר גישה למיקרופון/לשיתוף. באייפון: הגדרות ← Safari ← מיקרופון ← לאפשר." : "לא הצלחתי להתחיל להקליט (" + e.name + "). נסה/י שוב.");
  }
}

async function finish(navigate = true) {
  if (busy) return;
  busy = true;
  toast("שומר…");
  const rec = await recorder.stop();
  busy = false;
  recorder = null; wireMenuTab();
  toast("ההקלטה נשמרה ✓ מתמללים ומסכמים אותה עכשיו, לבד");
  if (navigate) location.hash = rec.lessonId ? "lesson-" + rec.lessonId : "rec-" + rec.id;
  setTimeout(autoTranscribe, 800);
  return rec;
}
function bindRecorder(r) {
  r.addEventListener("interrupted", (e) => { toast(e.detail + ". לחץ/י 'המשך' כדי להמשיך להקליט."); if (location.hash === "#record") record(); });
}
let uiTimer = null;
function bindRecorderUi() {
  clearInterval(uiTimer);
  if (!recorder) return;
  const update = () => {
    if (location.hash !== "#record") return clearInterval(uiTimer);
    $("#clock") && ($("#clock").textContent = fmtTime(recorder?.elapsedMs || 0));
    const line = savedLine();
    if ($("#savedLine") && $("#savedLine").textContent !== line) $("#savedLine").textContent = line;
    $("#lvl") && ($("#lvl").style.width = Math.round((recorder?.level || 0) * 100) + "%");
  };
  uiTimer = setInterval(update, 250);
}

// ----- רשימת הקלטות ופרטי הקלטה -----
async function recordings() {
  const recs = (await store.listRecordings()).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  view.innerHTML = `<div class="page">
    <h1 style="font-size:32px">ההקלטות שלי</h1>
    <p class="muted">ההקלטות נשמרות כרגע רק במכשיר הזה. בגרסה הבאה הן יעלו לענן ויהפכו לסיכום לבד.</p>
    <div class="list">${recs.length ? recs.map((r) => `<div class="rec-row">${recItem(r)}<button class="link del-rec" data-id="${r.id}" aria-label="מחיקת ההקלטה">${svg("trash")}</button></div>`).join("") : '<p class="muted">עוד אין הקלטות.</p>'}</div>
  </div>`;
  view.querySelectorAll(".del-rec").forEach((b) => (b.onclick = async () => {
    if (!confirm("למחוק את ההקלטה? אי אפשר לבטל.")) return;
    await removeRecording(b.dataset.id); toast("ההקלטה נמחקה"); recordings();
  }));
}

// ---------- מספר השיעור: כמה פעמים הקורס נפגש מתחילת הסמסטר, לפי מערכת השעות ----------
function lessonNo(course, dateISO) {
  const p = prefs.get() || {};
  const start = (p.semester && p.semester.start) || "2026-10-18";
  const days = [...new Set((p.timetable || []).filter((x) => x.course === course).map((x) => x.day))];
  if (!days.length || !dateISO) return null;
  const end = new Date(String(dateISO).slice(0, 10) + "T12:00");
  let n = 0;
  for (const t = new Date(start + "T12:00"); t <= end; t.setDate(t.getDate() + 1)) if (days.includes(t.getDay())) n++;
  return n || null;
}
function lessonLabel(course, dateISO, fixedNo = null) {
  const n = fixedNo || lessonNo(course, dateISO);
  return (n ? `שיעור ${n} · ` : "") + new Date(String(dateISO).slice(0, 10) + "T12:00").toLocaleDateString("he-IL");
}

// ---------- תמלול וסיכום אוטומטיים: ברגע שהקלטה נגמרת, וגם הקלטות שחיכו (למשל בלי אינטרנט) ----------
const trProgress = new Map(); // recId -> "מתמלל חלק 2 מתוך 6…"
// הקלטה ארוכה מ-5 שעות היא כמעט תמיד טעות (למשל מרצה ששכח לעצור) וקשה מדי לסכם: לא מתמללים ולא מסכמים אותה
const MAX_TRANSCRIBE_MS = 5 * 3600 * 1000;
const tooLongMsg = "ההקלטה ארוכה מ-5 שעות (כנראה טעות הקלטה), ולכן לא מסכמים אותה. אפשר למחוק אותה.";
async function autoTranscribe() {
  if (!api.user() || transcribing || !navigator.onLine) return;
  const today = new Date().toLocaleDateString("en-CA");
  const waiting = (await store.listRecordings())
    .filter((r) => r.status === "done" && !r.summaryId && (r.durationMs || 0) >= 45000 && (r.durationMs || 0) <= MAX_TRANSCRIBE_MS && r.autoPausedDay !== today && (r.autoTries || 0) < 3)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  for (const r of waiting) {
    try {
      await transcribeRecording(r, (m) => { trProgress.set(r.id, m); paintTrProgress(r.id); });
      trProgress.delete(r.id);
      toast(`✅ ${r.course}: התמלול והסיכום מוכנים`);
      refreshInbox();
      if ([`#rec-${r.id}`, "#summaries", "#notebooks"].includes(location.hash) || location.hash.startsWith("#course-") || location.hash.startsWith("#lesson-")) route();
    } catch (e) {
      trProgress.set(r.id, "❌ " + e.message); paintTrProgress(r.id);
      const fresh = await store.getRecording(r.id);
      if (e.code === "limit" || e.code === "global_cap") { fresh.autoPausedDay = today; await store.saveRecording(fresh); break; } // ממשיכים מחר מאותו מקום
      fresh.autoTries = (fresh.autoTries || 0) + 1; await store.saveRecording(fresh);
    }
  }
}
function paintTrProgress(id) {
  document.querySelectorAll(`[data-trlive="${id}"]`).forEach((el) => (el.textContent = trProgress.get(id) || ""));
}

// ---------- 📝 תמלול וסיכום של הקלטה (גם שיעור של שעתיים) ----------
// כל קטע של ההקלטה עולה בשלמותו לאחסון זמני, השרת מעביר אותו לספק ה-AI (עד 2GB לקובץ) ומוחק אותו מאצלנו,
// ואז מתמללים חלונות של 15 דקות מתוך הקובץ. ההתקדמות נשמרת: אם נגמרה המכסה או האינטרנט – ממשיכים מאותו חלון.
const PIECE_MAX = 45 * 1024 * 1024; // מגבלת האחסון לקובץ אחד היא 50MB
const WINDOW_SEC = 12 * 60; // 15 דקות לקחו 92 שניות – קרוב מדי למגבלת השרת (150)
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
async function recordingPieces(r) {
  const chunks = (await store.chunksOf(r.id)).sort((a, b) => a.segment - b.segment || a.seq - b.seq);
  const bySeg = new Map();
  for (const c of chunks) { if (!bySeg.has(c.segment)) bySeg.set(c.segment, []); bySeg.get(c.segment).push(c); }
  const pieces = [];
  for (const [seg, list] of bySeg) {
    const size = list.reduce((n, c) => n + c.blob.size, 0);
    if (size <= PIECE_MAX) { pieces.push({ key: `s${seg}`, blob: new Blob(list.map((c) => c.blob), { type: r.mime }), headSec: 0, estSec: list.length * 60 }); continue; }
    // קטע ענק (הקלטה ישנה בלי חלוקה): מפצלים לפי חתיכות. חלק שלא מתחיל בהתחלה מקבל את החתיכה הראשונה ("הראש" של הקובץ)
    let group = [], bytes = 0, n = 0;
    const flush = () => {
      if (!group.length) return;
      const head = n > 0 ? [list[0]] : [];
      pieces.push({ key: `s${seg}p${n}`, blob: new Blob([...head, ...group].map((c) => c.blob), { type: r.mime }), headSec: n > 0 ? 60 : 0, estSec: group.length * 60 });
      n++; group = []; bytes = list[0].blob.size;
    };
    for (const c of list) {
      if (c.blob.size > PIECE_MAX) throw new Error("חלק מההקלטה גדול מדי (מעל 45MB בחתיכה אחת). הקלטות חדשות מתחלקות לבד, כך שזה לא יקרה שוב");
      if (bytes + c.blob.size > PIECE_MAX) flush();
      group.push(c); bytes += c.blob.size;
    }
    flush();
  }
  return pieces;
}
let transcribing = null; // רק תמלול אחד בכל פעם
async function transcribeRecording(r, onStep) {
  if ((r.durationMs || 0) > MAX_TRANSCRIBE_MS) throw new Error(tooLongMsg);
  if (transcribing) throw new Error("כבר מתמללים הקלטה אחרת. רגע…");
  transcribing = r.id;
  try {
    if (!r.transcript) {
      const pieces = await recordingPieces(r);
      if (!pieces.length) throw new Error("לא נשמר אודיו בהקלטה הזו");
      await api.ensureAiConsent();   // קודם הסכמה, ורק אז מעלים את ההקלטה לאחסון
      r.tr = r.tr || { files: {}, texts: {} };
      const base = (r.mime || "audio/mp4").split(";")[0];
      const ext = { "audio/mp4": "m4a", "audio/webm": "webm", "audio/ogg": "ogg", "audio/mpeg": "mp3", "audio/wav": "wav" }[base] || "m4a";
      const totalSec = Math.round((r.durationMs || 0) / 1000) || pieces.reduce((n, p) => n + p.estSec, 0);
      const order = [];
      let offset = 0; // שניות מתחילת השיעור
      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i];
        // מעלים את הקטע (אם עוד לא, או אם הקובץ אצל ספק ה-AI כבר פג – אחרי יותר מ-40 שעות)
        const prepare = async () => {
          onStep?.(`⬆️ מעלה את חלק ${i + 1} מתוך ${pieces.length} של ההקלטה…`);
          const path = await api.uploadRecording(`${r.id}-${p.key}-${Date.now()}.${ext}`, p.blob, base);
          onStep?.(`🔄 מכין את חלק ${i + 1} מתוך ${pieces.length}…`);
          const f = await api.transcribeStep({ action: "prepare", path });
          r.tr.files[p.key] = { file: f.file, seconds: f.seconds || p.estSec, at: Date.now() };
          await store.saveRecording(r);
        };
        const fresh = (st) => st && st.file && Date.now() - st.at < 40 * 3600_000;
        const pending = () => { for (let from = p.headSec; from < (r.tr.files[p.key]?.seconds || p.estSec); from += WINDOW_SEC) if (!r.tr.texts[`${p.key}:${from}`]) return true; return false; };
        if (pending() && !fresh(r.tr.files[p.key])) await prepare();
        const seconds = r.tr.files[p.key]?.seconds || p.estSec;
        for (let from = p.headSec; from < seconds; from += WINDOW_SEC) {
          const key = `${p.key}:${from}`, to = Math.min(from + WINDOW_SEC, seconds);
          order.push(key);
          if (r.tr.texts[key]) continue; // חלון שכבר תומלל (למשל אחרי שנגמרה המכסה אתמול)
          const at = offset + (from - p.headSec);
          onStep?.(`🎧 מתמלל דקה ${mmss(at)}–${mmss(at + to - from)} מתוך ${mmss(Math.max(totalSec, at + to - from))}…`);
          const call = () => api.transcribeStep({ action: "window", file: r.tr.files[p.key].file, from, to, total: seconds, offsetMin: Math.max(0, Math.floor((offset - p.headSec) / 60)) });
          let res;
          try { res = await call(); } catch (e) { if (e.code !== "not_found") throw e; await prepare(); res = await call(); }
          r.tr.texts[key] = res.text || "";
          await store.saveRecording(r);
        }
        offset += seconds - p.headSec;
      }
      r.transcript = order.map((k) => r.tr.texts[k]).filter(Boolean).join("\n\n");
      // ניקוי: הקבצים נמחקים מספק ה-AI (בלי לחכות)
      for (const st of Object.values(r.tr.files)) api.transcribeStep({ action: "cleanup", file: st.file }).catch(() => {});
      r.tr = null;
    }
    await store.saveRecording(r);
    onStep?.("✨ כותב סיכום אישי…");
    const title = `${r.course} · ${lessonLabel(r.course, r.startedAt)}`;
    const res = await api.summarizeText(r.transcript.slice(0, 280000), title, r.course, "rec:" + r.id);
    await social.syncSummaries();
    r.summaryId = "srv-" + res.id;
    await store.saveRecording(r);
    api.track("transcribe");
    return r;
  } finally { transcribing = null; }
}
// כרטיס "תמלול וסיכום" (בדף ההקלטה ובדף השיעור)
function transcriptCard(r) {
  const done = !!r.transcript, partial = Object.values(r.tr?.texts || {}).filter(Boolean).length;
  const tooLong = !done && (r.durationMs || 0) > MAX_TRANSCRIBE_MS;   // הקלטה ארוכה מדי: רק הסבר, בלי כפתור ובלי "מתומלל לבד"
  return `<section class="soft tr-card" data-trcard="${esc(r.id)}">
    <div class="row" style="justify-content:space-between"><h3>📝 תמלול וסיכום</h3>${r.summaryId ? `<a class="btn small-btn" href="#sum-${esc(r.summaryId)}">📚 לסיכום</a>` : ""}</div>
    ${tooLong ? `<p class="notice">⏱ ${tooLongMsg}</p>` : done ? "" : transcribing === r.id ? '<p class="small muted">⏳ מתמלל ומסכם עכשיו, אוטומטית. אפשר להמשיך לעבוד באפליקציה.</p>' : `<p class="small muted">${partial ? `תומללו ${partial} חלקים. ממשיכים מאיפה שעצרנו.` : "ההקלטה מתומללת ומסוכמת לבד כשיש אינטרנט. אפשר גם להתחיל עכשיו."}</p>
    <button class="btn" type="button" data-trgo="${esc(r.id)}">✨ ${partial ? "להמשיך לתמלל" : "לתמלל ולסכם עכשיו"}</button>`}
    ${done && !r.summaryId ? `<button class="btn" type="button" data-trgo="${esc(r.id)}">✨ ליצור סיכום מהתמלול</button>` : ""}
    <p class="small" data-trstate data-trlive="${esc(r.id)}" aria-live="polite">${esc(trProgress.get(r.id) || "")}</p>
    ${done ? `<details><summary><b>התמלול המלא</b> <span class="small muted">(${r.transcript.split(/\s+/).length} מילים)</span></summary><div class="transcript">${esc(r.transcript).replace(/\[(\d{1,3}:\d{2})\]/g, '<b class="ts">$1</b>').replace(/\n/g, "<br>")}</div>
      <div class="row" style="margin-top:8px"><button class="btn ghost small-btn" type="button" data-trcopy="${esc(r.id)}">העתקת התמלול</button></div></details>` : ""}
  </section>`;
}
function bindTranscript(after) {
  view.querySelectorAll("[data-trgo]").forEach((b) => (b.onclick = async () => {
    const r = await store.getRecording(b.dataset.trgo); if (!r) return;
    const st = b.closest("[data-trcard]").querySelector("[data-trstate]");
    b.disabled = true;
    try { await transcribeRecording(r, (m) => (st.textContent = m)); toast("✅ התמלול והסיכום מוכנים"); after(); }
    catch (e) { st.textContent = "❌ " + e.message; b.disabled = false; }
  }));
  view.querySelectorAll("[data-trcopy]").forEach((b) => (b.onclick = async () => {
    const r = await store.getRecording(b.dataset.trcopy);
    try { await navigator.clipboard.writeText(r.transcript); toast("התמלול הועתק"); } catch { toast("לא הצלחתי להעתיק"); }
  }));
}

async function transcriptPage(id) {
  const t = await store.getItem(id);
  if (!t) { view.innerHTML = '<div class="page"><p>התמלול לא נמצא.</p><a href="#notebooks">למחברות</a></div>'; return; }
  const ci = courseIndex(t.course);
  view.innerHTML = `<div class="page">
    <a href="${ci >= 0 ? "#course-" + ci : "#notebooks"}" class="small">→ ${esc(t.course)}</a>
    <h1 style="font-size:30px">📹 ${esc(t.course)}</h1>
    <p class="chip" style="justify-self:start">${esc(lessonLabel(t.course, t.date))} · מהזום</p>
    <section class="soft tr-card">
      <div class="row" style="justify-content:space-between"><h3>📝 התמלול</h3>${t.summaryId ? `<a class="btn small-btn" href="#sum-${esc(t.summaryId)}">📚 לסיכום של השיעור</a>` : '<span class="small muted">⏳ הסיכום ייכנס לבד בעדכון הבא</span>'}</div>
      <div class="transcript">${esc(t.text).replace(/\[(\d{1,3}:\d{2}(?::\d{2})?)\]/g, '<b class="ts">$1</b>').replace(/\n/g, "<br>")}</div>
      <div class="row"><button class="btn ghost small-btn" type="button" id="trCopy">העתקת התמלול</button></div>
    </section></div>`;
  $("#trCopy").onclick = async () => { try { await navigator.clipboard.writeText(t.text); toast("התמלול הועתק"); } catch { toast("לא הצלחתי להעתיק"); } };
}

async function recordingDetail(id) {
  const r = await store.getRecording(id);
  if (!r) { view.innerHTML = '<div class="page"><p>ההקלטה לא נמצאה.</p></div>'; return; }
  const segs = await segmentsOf(r);
  const urls = segs.map((s) => URL.createObjectURL(s.blob));
  const ext = r.mime.includes("mp4") ? "m4a" : "webm";
  view.innerHTML = `<div class="page">
    <a href="${r.lessonId ? "#lesson-" + r.lessonId : "#recordings"}" class="small">→ ${r.lessonId ? "חזרה לשיעור" : "כל ההקלטות"}</a>
    <h1 style="font-size:30px">🎙️ ${esc(r.course)}</h1>
    <p class="chip" style="justify-self:start">${esc(lessonLabel(r.course, r.startedAt))}</p>
    <p class="muted"><bdi>${fmtDate(r.startedAt)}</bdi> · משך <bdi>${fmtTime(r.durationMs || 0)}</bdi> · <bdi>${fmtMB(r.bytes || 0)}</bdi></p>
    ${segs.map((s, i) => `<div class="soft"><div class="row" style="justify-content:space-between"><b>${segs.length > 1 ? "חלק " + (i + 1) + " מתוך " + segs.length : "ההקלטה"}</b></div><audio controls preload="metadata" src="${urls[i]}" style="margin-top:10px"></audio>
      <div class="row" style="margin-top:10px"><button class="btn ghost" data-share="${i}">${svg("share")} שיתוף / שמירה</button></div></div>`).join("") || '<p class="notice alert">לא נשמר אודיו בהקלטה הזו.</p>'}
    ${segs.length ? transcriptCard(r) : ""}
    ${(r.marks || []).length ? `<a class="item" href="#reels-${r.id}"><span><span class="t">🎬 ${r.marks.length} רגעים חשובים</span><br><span class="small muted">${r.marks.map((m) => "⭐ " + fmtTime(m.at)).join(" · ")}</span></span></a>` : ""}
    ${r.interruptions.length ? `<div class="soft"><h3>קטיעות</h3><ul>${r.interruptions.map((x) => `<li>${fmtDate(x.at)}: ${esc(x.what)}</li>`).join("")}</ul></div>` : ""}
    <details class="soft"><summary><b>פרטים טכניים</b> <span class="muted small">(אם משהו לא עבד)</span></summary>
      <pre id="report" style="white-space:pre-wrap;font:13px/1.5 var(--font-mono);direction:ltr;text-align:left;margin:10px 0 0">${esc(JSON.stringify({ duration: fmtTime(r.durationMs || 0), size: fmtMB(r.bytes || 0), segments: segs.length, chunks: segs.reduce((a, s) => a + s.chunks, 0), interruptions: r.interruptions.length, mime: r.mime, support: support(), device: r.device }, null, 1))}</pre>
      <div class="row" style="margin-top:12px"><button class="btn ghost" id="copy">העתקת הדוח</button></div></details>
    <div class="row"><button class="btn danger" id="del">${svg("trash")} מחיקת ההקלטה</button></div>
  </div>`;
  view.querySelectorAll("[data-share]").forEach((b) => (b.onclick = async () => {
    const s = segs[+b.dataset.share];
    const file = new File([s.blob], `${r.course}-${r.startedAt.slice(0, 10)}-${+b.dataset.share + 1}.${ext}`, { type: r.mime });
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: r.course });
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); }
    } catch { /* המשתמש ביטל */ }
  }));
  bindTranscript(() => recordingDetail(id));
  $("#copy").onclick = async () => {
    try { await navigator.clipboard.writeText($("#report").textContent); toast("הדוח הועתק"); }
    catch { getSelection().selectAllChildren($("#report")); toast("סמן/י והעתק/י את הדוח"); }
  };
  $("#del").onclick = async () => {
    if ($("#del").dataset.sure) { await removeRecording(id); toast("ההקלטה נמחקה"); location.hash = r.lessonId ? "lesson-" + r.lessonId : "recordings"; }
    else { $("#del").dataset.sure = "1"; $("#del").lastChild.textContent = " לחץ/י שוב למחיקה"; }
  };
}

// ----- מחברות: תיקייה לכל קורס, דף לכל שיעור -----
const FOLDER_COLORS = ["#4649CF", "#6D28D9", "#DB2777", "#16A34A", "#EA580C", "#0891B2", "#CA8A04", "#475569"];
const todayKey = (d = new Date()) => d.toLocaleDateString("en-CA"); // YYYY-MM-DD לפי השעון המקומי
const fmtDay = (key) => new Date(key + "T12:00").toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "numeric" });
const courseIndex = (name) => (prefs.get().courses || []).indexOf(name);

function newLesson(course, date = todayKey()) {
  return { id: "les-" + Date.now() + Math.random().toString(36).slice(2, 5), course, date, title: "", text: "", pages: [], recIds: [], createdAt: new Date().toISOString() };
}
// השיעור של היום בקורס (אם עוד אין, נפתח חדש)
async function lessonForToday(course, date = todayKey()) {
  const all = await store.listLessons();
  const found = all.filter((l) => l.course === course && l.date === date).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  if (found) return found;
  const l = newLesson(course, date);
  await store.saveLesson(l);
  return l;
}
const lessonTitle = (l) => l.title || "שיעור " + new Date(l.date + "T12:00").toLocaleDateString("he-IL", { day: "numeric", month: "numeric" });

function lessonItem(l, withCourse = false) {
  const strokes = (l.pages || []).reduce((a, p) => a + p.strokes.length + (p.image || p.images?.length ? 1 : 0), 0);
  const chips = [strokes ? `<span class="chip">${svg("pen")} כתב יד</span>` : "", l.text?.trim() ? `<span class="chip">${svg("type")} הקלדה</span>` : "", l.recIds?.length ? `<span class="chip">${svg("mic")} ${l.recIds.length > 1 ? l.recIds.length + " הקלטות" : "הקלטה"}</span>` : ""].join("");
  return `<a class="item" href="#lesson-${l.id}"><span style="min-width:0"><span class="t">${esc(lessonTitle(l))}</span><br><span class="small muted">${withCourse ? esc(l.course) + " · " : ""}${fmtDay(l.date)}</span></span><span class="chips">${chips || '<span class="chip">ריק</span>'}</span></a>`;
}

// מסך המחברות בסגנון Notability: תיקיות צבעוניות בצד, חיפוש, וכרטיסים עם תצוגה מקדימה של כל שיעור
const fmtCardDate = (key) => new Date(key + "T12:00").toLocaleDateString("he-IL", { day: "numeric", month: "short", year: "numeric" });

// כל השיעורים המוקלטים של קורס: הקלטות מהאפליקציה + שיעורים מהזום, מהחדש לישן, עם מספר שיעור ומצב
async function courseRecordings(course) {
  const recs = (await store.listRecordings()).filter((r) => r.course === course).map((r) => ({ kind: "rec", id: r.id, date: r.startedAt, r }));
  const zoom = (await store.listItems()).filter((x) => x.type === "transcript" && x.course === course).map((t) => ({ kind: "zoom", id: t.id, date: t.date, t }));
  const all = [...recs, ...zoom].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  if (!all.length) return "";
  const row = (x) => {
    if (x.kind === "zoom") return `<a class="item" href="#tr-${esc(x.id)}"><span style="min-width:0"><span class="t">📹 ${esc(lessonLabel(course, x.date))}</span><br><span class="small muted">מהזום · ${x.t.summaryId ? "✅ תמלול וסיכום" : "📝 תמלול"}</span></span>${x.t.summaryId ? `<span class="chip ok">סוכם</span>` : ""}</a>`;
    const r = x.r;
    const st = r.summaryId ? "✅ תמלול וסיכום" : transcribing === r.id ? "⏳ מתמלל ומסכם…" : r.transcript ? "📝 תומלל, הסיכום בדרך" : r.status === "done" ? "⏳ ממתין לתמלול" : "🔴 בהקלטה";
    return `<a class="item" href="#rec-${esc(r.id)}"><span style="min-width:0"><span class="t">🎙️ ${esc(lessonLabel(course, r.startedAt))}</span><br><span class="small muted">הקלטה · <bdi>${fmtTime(r.durationMs || 0)}</bdi> · <span data-trlive="${esc(r.id)}">${st}</span></span></span>${r.summaryId ? `<span class="chip ok">סוכם</span>` : ""}</a>`;
  };
  return `<section class="soft"><h3>🎙️ הקלטות ותמלולים (${all.length})</h3><div class="list" style="margin-top:8px">${all.map(row).join("")}</div></section>`;
}

// חלון קטן: לאיזו תיקייה (קורס) להכניס את הקובץ. מחזיר את שם הקורס, או null אם ביטלו
function pickCourse(courses, what) {
  return new Promise((done) => {
    document.getElementById("pickModal")?.remove();
    document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="pickModal" role="dialog" aria-modal="true" aria-labelledby="pickT"><div class="card" style="max-width:460px">
      <h2 id="pickT" style="margin:0;font-size:20px">📥 לאיזה קורס להכניס?</h2><p class="small muted" style="margin:0">${esc(what)}</p>
      <div class="list">${courses.map((c, i) => `<button type="button" class="item" data-i="${i}" style="text-align:right;width:100%;cursor:pointer"><span class="t">${esc(c)}</span></button>`).join("")}</div>
      <button type="button" class="btn ghost" id="pickX">ביטול</button></div></div>`);
    const m = document.getElementById("pickModal");
    const back = document.activeElement;
    // Escape סוגר, ו-Tab נשאר בתוך החלון (לא בורח לדף שמאחור)
    const key = (e) => {
      if (e.key === "Escape") { e.preventDefault(); end(null); return; }
      if (e.key !== "Tab") return;
      const f = [...m.querySelectorAll("button")]; const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    };
    const end = (v) => { removeEventListener("keydown", key, true); m.remove(); back?.focus?.(); done(v); };
    addEventListener("keydown", key, true);
    m.querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => end(courses[+b.dataset.i])));
    m.querySelector("#pickX").onclick = () => end(null);
    m.onclick = (e) => { if (e.target === m) end(null); };
    m.querySelector("[data-i]")?.focus();
  });
}
async function notebooks(sel = null) { // sel = אינדקס הקורס, או null = כל השיעורים
  const p = prefs.get();
  const courses = p.courses || [];
  const course = sel === null ? null : courses[sel];
  if (sel !== null && !course) { location.hash = "notebooks"; return; }
  const all = await store.listLessons();
  const pods = await podcastsList();
  const newBy = {};
  for (const it of (await study.moodleNew()) || []) newBy[it.course] = (newBy[it.course] || 0) + 1;
  const color = (i) => FOLDER_COLORS[i % FOLDER_COLORS.length];
  const list = (course ? all.filter((l) => l.course === course) : all)
    .sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.createdAt || "").localeCompare(a.createdAt || ""));
  const card = (l) => {
    const snippet = !l.thumb && l.text?.trim() ? `<span class="snip">${esc(l.text.trim().slice(0, 160))}</span>` : "";
    return `<a class="ncard" href="#lesson-${l.id}" data-id="${l.id}" data-q="${esc((lessonTitle(l) + " " + l.course + " " + (l.text || "")).toLowerCase())}">
      <button class="card-del" data-del="${l.id}" aria-label="מחיקת השיעור">${svg("trash")}</button>
      <div class="thumb">${l.thumb ? `<img src="${l.thumb}" alt="" loading="lazy">` : snippet}${l.recIds?.length ? `<span class="rec-dot" title="יש הקלטה">${svg("mic")}</span>` : ""}</div>
      <b>${esc(lessonTitle(l))}</b><span class="small muted">${course ? "" : esc(l.course) + " · "}${fmtCardDate(l.date)}</span></a>`;
  };
  view.innerHTML = `<div class="nb">
    <aside class="nb-side" aria-label="תיקיות">
      <label class="nb-search">${svg("search")}<input type="search" id="nbSearch" name="search" placeholder="חיפוש…" autocomplete="off" aria-label="חיפוש בשיעורים"></label>
      <a class="nb-f ${sel === null ? "on" : ""}" href="#notebooks"><i style="background:var(--ink)"></i><span>כל השיעורים</span><b>${all.length || ""}</b></a>
      <div class="nb-h"><span>תיקיות</span><button class="link" id="addCourse" aria-label="תיקייה חדשה">${svg("plus")}</button></div>
      ${courses.map((c, i) => {
        const n = all.filter((l) => l.course === c).length;
        return `<a class="nb-f ${sel === i ? "on" : ""}" href="#course-${i}"><i style="background:${color(i)}"></i><span>${esc(c)}</span>${newBy[c] ? `<span class="chip new">${newBy[c]}</span>` : ""}<b>${n || ""}</b><button class="folder-del" data-i="${i}" aria-label="מחיקת התיקייה ${esc(c)}">${svg("trash")}</button></a>`;
      }).join("")}
      <a class="nb-f" href="#recordings"><i style="background:var(--red)"></i><span>כל ההקלטות</span></a>
    </aside>
    <section class="nb-main">
      <div class="row" style="justify-content:space-between">
        <div><h1 style="font-size:clamp(24px,3.5vw,32px)${course ? `;color:${color(sel)}` : ""}">${course ? esc(course) : "כל השיעורים"}</h1>${course ? `<a href="#deadlines" class="cd-row">${(await extras.upcoming(course)).slice(0, 2).map(extras.chip).join("")}</a>` : ""}</div>
        <div class="row" style="gap:8px">
          ${courses.length ? `<label class="btn ghost small-btn" id="pdfInBtn" tabindex="0" role="button">${svg("download")} ייבוא PDF למחברת (Pages / Notability / קבצים)<input type="file" id="pdfIn" accept="application/pdf,.pdf" multiple hidden></label>` : ""}
          <button class="btn ghost small-btn" id="editNb" aria-pressed="false">עריכה</button>
          <button class="btn small-btn" id="newLesson">${svg("plus")} חדש</button>
        </div>
      </div>
      ${course ? await courseRecordings(course) : ""}
      <div class="cards" id="cards">${list.map(card).join("") || `<p class="muted">${course ? 'עוד אין שיעורים בתיקייה הזו. לחץ/י "חדש" כדי לפתוח דף, או "ייבוא מ-Notability" כדי להכניס את מה שכתבת בעבר.' : "עוד אין שיעורים. בחר/י תיקייה מהרשימה ולחץ/י \"חדש\"."}</p>`}</div>
      ${!course && list.length === 0 ? "" : ""}
      ${course ? extras.pastExamsBlock(await extras.pastExams(course), course) : ""}
      ${course ? study.moodleSection(await study.moodleCourse(course)) : ""}
    </section>
  </div>`;

  extras.bindPastExams(() => notebooks(sel));
  bindPods(pods);
  // מצב עריכה: מופיעים כפתורי מחיקה על כל שיעור ועל כל תיקייה
  $("#editNb").onclick = () => {
    const on = !view.querySelector(".nb").classList.toggle("editing") ? false : true;
    $("#editNb").setAttribute("aria-pressed", on); $("#editNb").textContent = on ? "סיום" : "עריכה";
    if (on) toast("לחץ/י על פח האשפה כדי למחוק שיעור או תיקייה");
  };
  view.querySelectorAll(".card-del").forEach((b) => (b.onclick = async (e) => {
    e.preventDefault(); e.stopPropagation();
    const l = list.find((x) => x.id === b.dataset.del);
    if (l && await removeLesson(l)) notebooks(sel).then(() => $("#editNb")?.click());
  }));
  view.querySelectorAll(".folder-del").forEach((b) => (b.onclick = async (e) => {
    e.preventDefault(); e.stopPropagation();
    await removeCourse(+b.dataset.i);
  }));
  // בטלפון: התיקייה שנבחרה נגללת לתוך השורה
  if (innerWidth <= 820) $(".nb-f.on")?.scrollIntoView({ inline: "center", block: "nearest" });
  // חיפוש מיידי בכרטיסים
  $("#nbSearch").oninput = (e) => {
    const q = e.target.value.trim().toLowerCase();
    view.querySelectorAll(".ncard").forEach((c) => (c.hidden = !!q && !c.dataset.q.includes(q)));
  };
  $("#addCourse").onclick = () => {
    const name = (prompt("שם התיקייה (הקורס) החדשה:") || "").trim();
    if (!name) return;
    const pr = prefs.get();
    if ((pr.courses || []).includes(name)) return toast("התיקייה הזו כבר קיימת");
    pr.courses = [...(pr.courses || []), name];
    if (Array.isArray(pr.hiddenCourses)) pr.hiddenCourses = pr.hiddenCourses.filter((c) => c !== name);   // תיקייה שנמחקה ונוצרה שוב – כבר לא "מחוקה" (מסונכרן לכל המכשירים)
    prefs.set(pr);
    location.hash = "course-" + (pr.courses.length - 1);
    toast("נוספה תיקייה: " + name);
  };
  $("#newLesson").onclick = async () => {
    const target = course || (sel === null && courses.length === 1 ? courses[0] : null);
    if (!target) { toast("בחר/י קודם תיקייה מהרשימה, ואז \"חדש\""); return; }
    const l = newLesson(target);
    await store.saveLesson(l);
    location.hash = "lesson-" + l.id;
  };
  // ייבוא קובצי PDF מ-Notability: כל קובץ הופך לשיעור בתיקייה הזו
  // גם מהמקלדת: Enter / רווח על הכפתור פותחים את בחירת הקבצים
  $("#pdfInBtn") && ($("#pdfInBtn").onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("#pdfIn").click(); } });
  $("#pdfIn") && ($("#pdfIn").onchange = async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = "";
    if (!files.length) return;
    // מ"כל השיעורים": קודם בוחרים לאיזו תיקייה (קורס) הקובץ נכנס
    const target = course || (await pickCourse(courses, files.length === 1 ? files[0].name : `${files.length} קבצים`));
    if (!target) return;
    let done = 0;
    for (const f of files) {
      try {
        toast(`מייבא ${done + 1} מתוך ${files.length}: ${f.name}`);
        const pages = await pdfToPages(f);
        const date = todayKey(new Date(f.lastModified || Date.now()));
        const l = { ...newLesson(target, date), title: f.name.replace(/\.pdf$/i, "").trim(), pages, source: "notability" };
        l.thumb = await makeThumb(pages[0]);
        await store.saveLesson(l);
        done += 1;
      } catch (err) { toast(`לא הצלחתי לייבא את ${f.name}: ${err.message}`); }
    }
    toast(`יובאו ${done} שיעורים ל"${target}". אפשר להמשיך לכתוב עליהם`);
    if (course) notebooks(sel); else location.hash = "#course-" + courses.indexOf(target);
  });
  // תצוגה מקדימה לשיעורים ישנים שעוד אין להם (נוצרת פעם אחת ונשמרת)
  for (const l of list.filter((x) => !x.thumb && (x.pages || []).some((pg) => pg.strokes.length || pg.image || pg.images?.length))) {
    const first = l.pages.find((pg) => pg.strokes.length || pg.image || pg.images?.length);
    l.thumb = await makeThumb(first);
    await store.saveLesson(l);
    const box = view.querySelector(`.ncard[data-id="${l.id}"] .thumb`);
    if (box) box.insertAdjacentHTML("afterbegin", `<img src="${l.thumb}" alt="">`);
  }
}
const courseFolder = (i) => notebooks(i);

// ----- דף השיעור: כתב יד / הקלדה / הקלטות -----
let editor = null, editingLesson = null, saveTimer = null, lessonTimer = null;
function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(() => flushLesson(), 700); }
async function flushLesson(withThumb = false) {
  clearTimeout(saveTimer);
  const l = editingLesson, ed = editor; // שומרים הפניה – הסגירה מאפסת את המשתנים
  if (!l) return;
  if (ed) l.pages = ed.pages;
  if (withThumb) {
    const first = (l.pages || []).find((pg) => pg.strokes.length || pg.image || pg.images?.length);
    l.thumb = first ? await makeThumb(first) : null;
  }
  await store.saveLesson(l);
}
function closeSplit() { document.body.classList.remove("split"); $("#splitPane")?.remove(); setTimeout(() => editor?.layout(), 200); }
function closeLesson() {
  closeSplit();
  document.body.classList.remove("focus");
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  if (editingLesson) flushLesson(true).then(() => setTimeout(syncNotebooks, 300));
  editor?.destroy(); editor = null; editingLesson = null; clearInterval(lessonTimer);
}

async function lessonPage(id) {
  const l = await store.getLesson(id);
  if (!l) { view.innerHTML = '<div class="page"><p>השיעור לא נמצא.</p><a href="#notebooks">חזרה למחברות</a></div>'; return; }
  editingLesson = l;
  let mode = "ink";
  try { mode = localStorage.getItem("sikumon-note-mode") || "ink"; } catch { /* */ }
  const ci = courseIndex(l.course);
  const recs = (await Promise.all((l.recIds || []).map((r) => store.getRecording(r)))).filter(Boolean);

  view.innerHTML = `<div class="page lesson">
    <a href="${ci >= 0 ? "#course-" + ci : "#notebooks"}" class="back-btn round" aria-label="חזרה ל${esc(l.course)}" title="חזרה ל${esc(l.course)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></a>
    <div class="lesson-head">
      <input class="title-input" id="ltitle" name="title" autocomplete="off" value="${esc(l.title)}" placeholder="${esc(lessonTitle(l))}" aria-label="שם השיעור">
      <span class="small muted">${fmtDay(l.date)}</span>
    </div>
    <div class="row" style="justify-content:space-between">
      <div class="seg" role="tablist" aria-label="סוג הכתיבה">
        <button role="tab" data-mode="ink" aria-selected="${mode === "ink"}">${svg("pen")} כתב יד</button>
        <button role="tab" data-mode="text" aria-selected="${mode === "text"}">${svg("type")} הקלדה</button>
      </div>
      <div class="row" style="gap:8px">
        <button class="btn ghost small-btn" id="lrec">${svg("mic")} <span>הקלטה</span></button>
        <button class="btn ghost small-btn" id="lstar" hidden>⭐ <span></span></button>
        <button class="btn ghost small-btn" id="ltq">🙋 <span>שאלה למתרגל</span></button>
        <button class="btn ghost small-btn" id="lshare">${svg("share")} <span>שיתוף</span></button>
        <button class="btn ghost small-btn" id="lsplit">${svg("split")} <span>מסך מפוצל</span></button>
        <button class="btn small-btn" id="lfull">${svg("expand")} <span>מסך מלא</span></button>
      </div>
    </div>
    ${recs.length ? `<section class="soft" id="lrecs"><h3>🎙️ ההקלטות של השיעור</h3>
      ${recs.map((r) => `<div class="item lrec" style="margin-top:10px"><a href="#rec-${r.id}" style="flex:1;min-width:0;color:inherit;text-decoration:none"><span class="t">הקלטה מ-<bdi>${new Date(r.startedAt).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" })}</bdi> · <bdi>${fmtTime(r.durationMs || 0)}</bdi></span><br><span class="small muted">${r.summaryId ? "✅ תומלל וסוכם" : r.transcript ? "📝 תומלל" : "עוד לא תומלל"}</span></a>
        ${r.summaryId ? `<a class="btn small-btn" href="#sum-${esc(r.summaryId)}">📚 סיכום</a>` : `<a class="btn ghost small-btn" href="#rec-${r.id}">✨ תמלול וסיכום</a>`}</div>`).join("")}
    </section>` : ""}
    <div id="inkArea" ${mode === "ink" ? "" : "hidden"}>
      <div class="toolbar" role="toolbar" aria-label="כלי כתיבה">
        <div class="tgroup">
          <button class="tool" data-tool="pen" aria-label="עט">${svg("pen")}</button>
          <button class="tool" data-tool="marker" aria-label="מרקר">${svg("marker")}</button>
          <button class="tool" data-tool="eraser" aria-label="מחק">${svg("eraser")}</button>
          <button class="tool" data-tool="lasso" aria-label="לאסו: סימון והזזה">${svg("lasso")}</button>
          <button class="tool" data-tool="pick" aria-label="בחירת תמונה: נוגעים בתמונה כדי להזיז, להגדיל, לסובב או לחתוך">${svg("image")}</button>
        </div>
        <div class="tgroup">
          <button class="tool" data-tool="line" aria-label="קו ישר (סרגל)">${svg("line")}</button>
          <button class="tool" data-tool="rect" aria-label="מלבן">${svg("rect")}</button>
          <button class="tool" data-tool="ellipse" aria-label="עיגול">${svg("ellipse")}</button>
          <button class="tool" data-tool="arrow" aria-label="חץ">${svg("arrow")}</button>
        </div>
        <div class="tgroup" id="selBox" hidden><button class="tool sel-del" id="selDel" aria-label="מחיקת הבחירה">${svg("trash")}</button></div>
        <div class="tgroup">
          <label class="tool" aria-label="צילום הלוח">${svg("camera")}<input type="file" id="camIn" accept="image/*" capture="environment" hidden></label>
        </div>
        <div class="tgroup">
          <select id="paperSel" aria-label="סוג הדף" class="paper-sel"><option value="blank">דף חלק</option><option value="lines">שורות</option><option value="grid">משבצות</option></select>
        </div>
        <div class="tgroup">
          <button class="tool" id="zoomOut" aria-label="הקטנה">−</button>
          <span class="small zoom-val" id="zoomVal">100%</span>
          <button class="tool" id="zoomIn" aria-label="הגדלה">+</button>
        </div>
        <div class="tgroup" id="swatches"></div>
        <div class="tgroup">${[0, 1, 2].map((k) => `<button class="tool size" data-size="${k}" aria-label="עובי ${["דק", "בינוני", "עבה"][k]}"><i style="width:${[4, 7, 11][k]}px;height:${[4, 7, 11][k]}px"></i></button>`).join("")}</div>
        <div class="tgroup">
          <button class="tool" id="undo" aria-label="בטל">${svg("undo")}</button>
          <button class="tool" id="redo" aria-label="בצע שוב">${svg("redo")}</button>
          <button class="tool" id="penOnly" aria-label="רק עט כותב, האצבע גוללת">${svg("hand")}</button>
          <button class="tool" id="fullExit" aria-label="יציאה ממסך מלא">${svg("shrink")}</button>
        </div>
      </div>
      ${(l.pages || []).some((pg) => pg.image || pg.images?.length) ? "" : `<div class="notice slide-cta"><span>📄 <b>יש מצגת לשיעור?</b> מוסיפים אותה לכאן וכותבים עליה בעט, ישר על השקפים.</span><label class="btn small-btn">הוספת המצגת<input type="file" class="slidesIn" accept="application/pdf,.pdf,image/*" multiple hidden></label></div>`}
      <div class="sheets-wrap"><div class="sheets" id="sheets"></div></div>
      <div class="row" style="justify-content:center;margin-top:14px">
        <button class="btn ghost" data-add="blank">${svg("plus")} עמוד חלק</button>
        <button class="btn ghost" data-add="lines">${svg("plus")} עמוד שורות</button>
        <button class="btn ghost" data-add="grid">${svg("plus")} עמוד משבצות</button>
        <label class="btn ghost">📄 מצגת / PDF של השיעור<input type="file" class="slidesIn" accept="application/pdf,.pdf,image/*" multiple hidden></label>
        <label class="btn ghost">${svg("image")} תמונה<input type="file" id="addImg" accept="image/*" hidden></label>
      </div>
    </div>
    <div id="textArea" ${mode === "text" ? "" : "hidden"}>
      <textarea id="ltext" name="notes" class="note-text" dir="auto" autocomplete="off" placeholder="מקלידים כאן את הסיכום של השיעור…">${esc(l.text)}</textarea>
      <p class="small muted">באייפד אפשר לכתוב כאן גם בעט, ו-Scribble יהפוך את זה לטקסט.</p>
    </div>
    <div class="row"><button class="btn danger" id="ldel">${svg("trash")} <span>מחיקת השיעור</span></button></div>
  </div>`;

  // --- כתב יד ---
  // כשכותבים בעט והיד נחה על המסך: אייפד מסמן בטעות טקסט של כפתורים ("עמוד חלק"). במחברת מבטלים סימון טקסט, חוץ מבשדות הקלדה
  if (window.__inkSel) document.removeEventListener("selectionchange", window.__inkSel);
  window.__inkSel = () => {
    if (!document.querySelector(".page.lesson")) return;
    const sel = document.getSelection(); if (!sel || sel.isCollapsed) return;
    const n = sel.anchorNode?.nodeType === 1 ? sel.anchorNode : sel.anchorNode?.parentElement;
    if (n?.closest?.("input, textarea, [contenteditable], .md-body")) return;
    sel.removeAllRanges();
  };
  document.addEventListener("selectionchange", window.__inkSel);
  editor = new InkEditor($("#sheets"), l.pages || []);
  l.pages = editor.pages;
  const paintTools = () => {
    view.querySelectorAll("[data-tool]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.tool === editor.tool));
    view.querySelectorAll("[data-size]").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.size === editor.size));
    const list = editor.tool === "marker" ? MARKER_COLORS : COLORS, curC = editor.tool === "marker" ? editor.markerColor : editor.color;
    $("#swatches").innerHTML = editor.tool === "lasso" ? '<span class="small muted" style="padding:0 6px">מקיפים כדי לסמן</span>' : editor.tool === "eraser" ? '<span class="small muted" style="padding:0 6px">נוגעים בקו כדי למחוק אותו</span>' :
      list.map((c) => `<button class="tool swatch" data-color="${c}" aria-label="צבע" aria-pressed="${c === curC}"><i style="background:${c}"></i></button>`).join("");
    $("#swatches").querySelectorAll("[data-color]").forEach((b) => (b.onclick = () => {
      if (editor.tool === "marker") editor.markerColor = b.dataset.color; else editor.color = b.dataset.color;
      paintTools();
    }));
    $("#undo").disabled = !editor.canUndo; $("#redo").disabled = !editor.canRedo;
    $("#penOnly").setAttribute("aria-pressed", editor.penOnly);
  };
  view.querySelectorAll("[data-tool]").forEach((b) => (b.onclick = () => {
    editor.tool = b.dataset.tool;
    if (editor.tool !== "lasso") editor.clearSelection();
    if (editor.tool === "lasso") toast("מקיפים בעט את מה שרוצים לסמן, ואז גוררים או מוחקים");
    paintTools();
  }));
  editor.addEventListener("selection", () => { $("#selBox").hidden = !(editor.sel || editor.isel); });
  $("#selDel").onclick = () => editor.deleteSelection();
  // צילום הלוח: התמונה נכנסת כעמוד חדש שאפשר לכתוב עליו
  $("#camIn").onchange = async (e) => {
    const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
    try { await editor.addImage(f); toast("📷 התמונה נוספה. גוררים, מגדילים בפינות, מסובבים או חותכים"); }
    catch { toast("לא הצלחתי לפתוח את התמונה"); }
  };
  view.querySelectorAll("[data-size]").forEach((b) => (b.onclick = () => { editor.size = +b.dataset.size; paintTools(); }));
  $("#undo").onclick = () => editor.undo();
  $("#redo").onclick = () => editor.redo();
  $("#penOnly").onclick = () => { editor.setPenOnly(!editor.penOnly); toast(editor.penOnly ? "רק העט כותב. האצבע גוללת את הדף." : "עכשיו גם האצבע כותבת."); };
  editor.addEventListener("change", () => { paintTools(); l.pages = editor.pages; saveSoon(); });
  editor.addEventListener("penonly", () => { paintTools(); toast("זוהה עט: מעכשיו האצבע גוללת והעט כותב"); });
  view.querySelectorAll("[data-add]").forEach((b) => (b.onclick = () => { if (performance.now() - (editor._penAt || 0) < 900) return; /* כף יד בזמן כתיבה – לא לחיצה */ editor.addPage(b.dataset.add).scrollIntoView({ behavior: "smooth", block: "start" }); }));
  // מצגת/PDF של השיעור: כל שקף נכנס כעמוד שאפשר לכתוב עליו (כמו ב-Notability)
  view.querySelectorAll(".slidesIn").forEach((inp) => (inp.onchange = async (e) => {
    const files = [...(e.target.files || [])]; e.target.value = "";
    if (!files.length) return;
    let first = null, n = 0;
    for (const f of files) {
      try {
        if (/\.(pptx?|key|docx?)$/i.test(f.name)) { toast("מצגת PowerPoint/Keynote: פותחים אותה, בוחרים שיתוף/ייצוא ← PDF, ומוסיפים את ה-PDF"); continue; }
        if (f.type.startsWith("image/")) { const el = await editor.addImagePage(f); first ||= el; n += 1; continue; }
        toast(`טוען את ${f.name}…`);
        for (const pg of await pdfToPages(f)) { const el = editor.addPage("blank", pg.image); first ||= el; n += 1; }
      } catch (err) { toast(`לא הצלחתי לפתוח את ${f.name}: ${err.message}`); }
    }
    if (n) { view.querySelector(".slide-cta")?.remove(); first?.scrollIntoView({ behavior: "smooth", block: "start" }); toast(`✓ נוספו ${n} שקפים. אפשר לכתוב עליהם בעט`); }
  }));
  $("#addImg").onchange = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    try { await editor.addImage(f); toast("התמונה נוספה. גוררים, מגדילים בפינות, מסובבים או חותכים"); }
    catch { toast("לא הצלחתי לפתוח את התמונה"); }
    e.target.value = "";
  };
  paintTools();

  // --- סוג הדף: משנה את העמוד שמול העיניים (וגם העמודים החדשים יהיו כאלה) ---
  const syncPaper = () => { if (!editor || !$("#paperSel")) return; $("#paperSel").value = editor.pages[editor.currentIndex()]?.bg || "lines"; };
  syncPaper();
  $("#paperSel").onchange = () => { editor.setPageBg(editor.currentIndex(), $("#paperSel").value); toast("סוג הדף עודכן"); };
  // מאזין אחד בלבד (כל פתיחה של שיעור מחליפה את הקודם)
  if (window.__paperSync) window.removeEventListener("scroll", window.__paperSync);
  window.__paperSync = syncPaper; window.addEventListener("scroll", syncPaper, { passive: true });
  // --- הגדלה / הקטנה ---
  let zoom = 1;
  try { zoom = +localStorage.getItem("sikumon-zoom") || 1; } catch { /* */ }
  const setZoom = (z) => { zoom = editor.setZoom(z); $("#zoomVal").textContent = Math.round(zoom * 100) + "%"; try { localStorage.setItem("sikumon-zoom", zoom); } catch { /* */ } };
  setZoom(zoom);
  $("#zoomIn").onclick = () => setZoom((editor.zoom || zoom) + 0.25);
  $("#zoomOut").onclick = () => setZoom((editor.zoom || zoom) - 0.25);
  // הגדלה בצביטה של שתי אצבעות
  editor.addEventListener("zoom", () => { zoom = editor.zoom; $("#zoomVal").textContent = Math.round(zoom * 100) + "%"; try { localStorage.setItem("sikumon-zoom", zoom); } catch { /* */ } });

  // --- מסך מלא: רק הדף וסרגל הכלים, בלי תפריטים ---
  const setFull = async (on) => {
    document.body.classList.toggle("focus", on);
    try {
      const el = document.documentElement;
      if (on && !document.fullscreenElement) await (el.requestFullscreen?.() || el.webkitRequestFullscreen?.());
      if (!on && (document.fullscreenElement || document.webkitFullscreenElement)) await (document.exitFullscreen?.() || document.webkitExitFullscreen?.());
    } catch { /* באייפון אין מסך מלא של הדפדפן – מסתירים רק את התפריטים */ }
    if (on && mode !== "ink") view.querySelector('[data-mode="ink"]').click();
    setTimeout(() => editor?.layout(), 250);
    window.scrollTo(0, 0);
  };
  $("#lfull").onclick = () => setFull(true);
  $("#ltq").onclick = () => tools.quickQuestion(l.course, l.id);
  $("#lsplit").onclick = async () => {
    if (document.body.classList.contains("split")) { closeSplit(); return; }
    const sums = (await store.listItems()).filter((x) => x.type === "summary").sort((a, b) => (b.course === l.course) - (a.course === l.course) || (a.kind === "formulas") - (b.kind === "formulas") || b.date.localeCompare(a.date));
    if (!sums.length) { toast("עוד אין סיכומים להציג לצד המחברת"); return; }
    document.body.classList.add("split");
    document.body.insertAdjacentHTML("beforeend", `<aside class="split-pane" id="splitPane"><div class="row" style="justify-content:space-between;gap:8px"><select id="splitSel" name="splitSel" style="flex:1">${sums.map((x) => `<option value="${esc(x.id)}">${x.kind === "formulas" ? "📐 " : ""}${esc(x.course)} – ${esc(x.title)}</option>`).join("")}</select><button class="tool" id="splitX" aria-label="סגירת המסך המפוצל">✕</button></div><article class="md-body" id="splitBody"></article></aside>`);
    const show = () => { const it = sums.find((x) => x.id === $("#splitSel").value); $("#splitBody").innerHTML = it?.html || ""; };
    $("#splitSel").onchange = show; $("#splitX").onclick = closeSplit; show();
    setTimeout(() => editor?.layout(), 200);
  };
  $("#fullExit").onclick = () => setFull(false);
  document.onfullscreenchange = () => { if (!document.fullscreenElement && document.body.classList.contains("focus")) setFull(false); };

  // --- הקלדה ושם ---
  const grow = (t) => { t.style.height = "auto"; t.style.height = Math.max(320, t.scrollHeight + 4) + "px"; };
  $("#ltext").oninput = (e) => { l.text = e.target.value; grow(e.target); saveSoon(); };
  $("#ltitle").oninput = (e) => { l.title = e.target.value.trim(); saveSoon(); };
  view.querySelectorAll("[data-mode]").forEach((b) => (b.onclick = () => {
    mode = b.dataset.mode;
    try { localStorage.setItem("sikumon-note-mode", mode); } catch { /* */ }
    view.querySelectorAll("[data-mode]").forEach((x) => x.setAttribute("aria-selected", x === b));
    $("#inkArea").hidden = mode !== "ink"; $("#textArea").hidden = mode !== "text";
    if (mode === "ink") editor.layout(); else grow($("#ltext"));
  }));
  if (mode === "text") grow($("#ltext"));

  // --- הקלטה מתוך הדף ---
  const paintRec = () => {
    const b = $("#lrec"); if (!b) return clearInterval(lessonTimer);
    const mine = recorder?.rec?.lessonId === l.id;
    b.classList.toggle("live", !!(mine && recorder.running));
    const st = $("#lstar"); if (st) { st.hidden = !(mine && recorder.running); st.onclick = starNow; st.lastElementChild.textContent = (recorder?.rec?.marks || []).length || "רגע חשוב"; }
    b.lastElementChild.textContent = !recorder ? "הקלטה" : !mine ? "מקליט בשיעור אחר" : recorder.running ? "עצירה · " + fmtTime(recorder.elapsedMs) : "המשך הקלטה";
  };
  $("#lrec").onclick = async () => {
    if (busy) return;
    try {
      if (!recorder) { busy = true; await startRecording(l.course, l.id); busy = false; l.recIds = (await store.getLesson(l.id)).recIds; }
      else if (recorder.rec.lessonId !== l.id) { location.hash = "record"; return; }
      else if (recorder.rec.status === "paused") { busy = true; await recorder.resume(); busy = false; }
      else { await flushLesson(); await finish(false); route(); return; }
    } catch (e) {
      busy = false;
      toast(e.name === "NotAllowedError" ? "צריך לאשר גישה למיקרופון. באייפון: הגדרות ← Safari ← מיקרופון." : "לא הצלחתי להקליט (" + e.name + ")");
    }
    paintRec();
  };
  paintRec(); clearInterval(lessonTimer); lessonTimer = setInterval(paintRec, 1000);

  // --- שיתוף: כל העמודים כתמונות + הטקסט ---
  $("#lshare").onclick = async () => {
    await flushLesson();
    const name = `${l.course} - ${lessonTitle(l)}`;
    const files = [];
    for (const [i, pg] of editor.pages.entries()) {
      if (!pg.strokes.length && !pg.image && !pg.images?.length) continue;
      files.push(new File([await editor.pageToBlob(pg)], `${name} - עמוד ${i + 1}.png`, { type: "image/png" }));
    }
    const text = l.text?.trim() ? `${name}\n\n${l.text}` : name;
    try {
      if (files.length && navigator.canShare?.({ files })) await navigator.share({ files, title: name, text });
      else if (navigator.share) await navigator.share({ title: name, text });
      else if (files.length) files.forEach((f) => { const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); });
      else { await navigator.clipboard.writeText(text); toast("הטקסט הועתק"); }
    } catch (e) { if (e.name !== "AbortError") toast("השיתוף לא הצליח"); }
  };

  // --- מחיקה (לחיצה שנייה לאישור) ---
  $("#ldel").onclick = async () => {
    const b = $("#ldel");
    if (!(await removeLesson(l))) return;
    editingLesson = null;
    location.hash = ci >= 0 ? "course-" + ci : "notebooks";
  };
}

// הקלטות ישנות (מלפני המחברות) נכנסות לשיעור לפי הקורס והתאריך
async function migrateRecordings() {
  for (const r of await store.listRecordings()) {
    if (r.lessonId) continue;
    const l = await lessonForToday(r.course, todayKey(new Date(r.startedAt)));
    l.recIds = [...new Set([...(l.recIds || []), r.id])];
    await store.saveLesson(l);
    r.lessonId = l.id;
    await store.saveRecording(r);
  }
}

// ----- סיכומים, סיכום ומבחן -----
function summary() {
  const s = demoSummary;
  view.innerHTML = `<div class="page summary">
    <a href="#summaries" class="small">→ כל הסיכומים</a>
    <div class="row"><span class="chip demo">דוגמה</span><span class="chip">${new Date(s.date).toLocaleDateString("he-IL")}</span></div>
    <h1 style="font-size:clamp(26px,4vw,36px)">${s.course}: ${s.title}</h1>
    <section class="card"><h2 style="margin-top:0">הנקודות המרכזיות</h2><ol style="margin-top:10px">${s.keyPoints.map((k) => `<li>${k}</li>`).join("")}</ol></section>
    ${s.sections.map((x) => `<section class="soft"><h3>${x.h}</h3><div style="margin-top:8px">${x.body}</div></section>`).join("")}
    <section class="soft"><h3>הודעות מהמרצה</h3><ul style="margin-top:8px">${s.announcements.map((a) => `<li>${a}</li>`).join("")}</ul></section>
    ${s.mathFormat ? `<section class="card"><h2 style="margin-top:0">דף הנוסחאות</h2><div class="list" style="margin-top:10px">${s.formulas.map((f) => `<div><div class="small"><b>${f.name}</b> ${f.today ? '<span class="star">⭐ השיעור</span>' : ""}</div><div class="formula">${f.f}</div></div>`).join("")}</div></section>` : ""}
    <a class="btn" href="#quiz">למבחן הקצר על השיעור</a>
  </div>`;
}

// ----- בדיקת מכשיר: בודק לבד את כל מה שהאפליקציה צריכה, ומפיק דוח לשליחה -----
// 🎁 הטבות לחברים (גיא אישר 11.12.2026; 13.12: רק "חבר מביא חבר" + מילואים גלויים. "הנחת חזרה" 50% קיימת רק מאחורי הקלעים, בלי להציג; כיתה ושגריר בוטלו): עד השקת האפליקציה רק "בקרוב" – בלי קודים ובלי כפתורים פעילים.
// ביום ההשקה: הקוד האישי, ההתקדמות של כל קורס, מילואים וקוד קופון (בחודש החינמי), לפי server/supabase/pending/rewards_draft.sql
function benefitsPage() {
  const soon = (t) => `<button class="btn ghost" type="button" disabled aria-disabled="true">${t} – ייפתח כשהאפליקציה תופץ לכולם</button>`;
  view.innerHTML = `<div class="page" style="max-width:760px">
    <a href="#profile" class="small">→ פרופיל</a>
    <h1 style="font-size:30px">🎁 הטבות לחברים</h1>
    <div class="soon-box"><b>ההטבות ייפתחו כשהאפליקציה תופץ לכולם.</b> <span class="small">ההטבות נפתחות יחד עם המנויים, בהשקת האפליקציה. עד אז הכול בחינם.</span></div>
    <p class="muted">מזמינים חברים ומקבלים הנחה. כל ההטבות דורשות חיבור למודל.</p>
    <section class="card"><h2>👋 חבר מביא חבר</h2><p class="small">החבר מקבל 75% הנחה על החודש הראשון שהוא משלם. את/ה מקבל/ת 75% על חודש, אחרי שהוא משלם 3 חודשים. פעם אחת לכל אחד.</p>${soon("שיתוף הקוד שלי")}</section>
    <section class="card"><h2>🎖️ מילואים</h2><p class="small">משרתי מילואים פעילים: פרמיום במחיר של המנוי הרגיל.</p>${soon("אני משרת/ת מילואים")}</section>
    <p class="small muted">כללים: קוד אחד לכל חשבון, ההטבות לא מצטברות, ונספר רק מי שמחובר למודל.</p>
  </div>`;
}
async function diag() {
  const rows = [];
  view.innerHTML = `<div class="page">
    <a href="#profile" class="small">→ פרופיל</a>
    <h1 style="font-size:30px">בדיקת מכשיר</h1>
    <p class="muted">לחיצה אחת בודקת את כל מה ש-Clearly צריך במכשיר הזה. בסוף שולחים את הדוח, וככה אפשר לראות מרחוק מה עובד ומה לא.</p>
    <div class="row"><button class="btn" id="runDiag">התחלת בדיקה</button></div>
    <div class="list" id="diagList"></div>
    <section class="soft" id="penBox" hidden><h3>בדיקת עט / אצבע</h3><p class="small muted">כתוב/י קו קטן בתוך המסגרת, עם העט ואחר כך עם האצבע.</p>
      <div id="penPad" class="pen-pad"></div><p class="small" id="penOut">עוד לא נגעת</p></section>
    <div class="row" id="diagShare" hidden><button class="btn" id="sendDiag">${svg("share")} שליחת הדוח</button><button class="btn ghost" id="copyDiag">העתקה</button></div>
  </div>`;
  const list = $("#diagList");
  const add = (name, ok, detail) => {
    rows.push({ name, ok, detail });
    list.insertAdjacentHTML("beforeend", `<div class="item"><span style="min-width:0"><span class="t">${ok === true ? "✅" : ok === false ? "❌" : "⚠️"} ${esc(name)}</span><br><span class="small muted">${esc(detail)}</span></span></div>`);
  };
  const pen = { pen: 0, touch: 0, mouse: 0, maxP: 0, minP: 1 };
  const report = () => {
    const ua = navigator.userAgent;
    const dev = /iPad|Macintosh/.test(ua) && navigator.maxTouchPoints > 1 ? "iPad" : /iPhone/.test(ua) ? "iPhone" : /Android/.test(ua) ? "Android" : "מחשב";
    const ios = (ua.match(/OS (\d+)_(\d+)/) || ua.match(/Version\/(\d+)\.(\d+)/) || []).slice(1, 3).join(".");
    let errs = [];
    try { errs = JSON.parse(localStorage.getItem("sikumon-errors") || "[]"); } catch { /* */ }
    return [`דוח בדיקת מכשיר – Clearly (${new Date().toLocaleString("he-IL")})`, `מכשיר: ${dev}, גרסה ${ios || "?"}, מסך ${screen.width}×${screen.height}`,
      ...rows.map((r) => `${r.ok === true ? "✅" : r.ok === false ? "❌" : "⚠️"} ${r.name}: ${r.detail}`),
      `עט: נגיעות עט ${pen.pen}, אצבע ${pen.touch}, לחץ ${pen.pen ? pen.minP.toFixed(2) + "–" + pen.maxP.toFixed(2) : "-"}`,
      `תקלות אחרונות: ${errs.length ? errs.slice(-5).map((x) => `[${x.at.slice(5, 16)}] ${x.where}: ${x.msg.split("\n")[0]}`).join(" | ") : "אין"}`,
      `UA: ${ua}`].join("\n");
  };

  // משטח לבדיקת העט: מזהה עט / אצבע ורגישות ללחץ
  const pad = $("#penPad");
  pad.addEventListener("pointerdown", (e) => { e.preventDefault(); pad.setPointerCapture(e.pointerId); });
  pad.addEventListener("pointermove", (e) => {
    if (!e.buttons && e.pointerType === "mouse") return;
    pen[e.pointerType] = (pen[e.pointerType] || 0) + 1;
    if (e.pointerType === "pen" && e.pressure) { pen.maxP = Math.max(pen.maxP, e.pressure); pen.minP = Math.min(pen.minP, e.pressure); }
    $("#penOut").textContent = pen.pen ? `✅ עט זוהה. לחץ בין ${pen.minP.toFixed(2)} ל-${pen.maxP.toFixed(2)} ${pen.maxP - pen.minP > 0.15 ? "(רגישות ללחץ עובדת)" : "(נסה/י ללחוץ חזק ואז חלש)"}` : `זוהתה ${e.pointerType === "touch" ? "אצבע" : "עכבר"}. נסה/י גם עם העט.`;
  });

  $("#runDiag").onclick = async () => {
    $("#runDiag").disabled = true; $("#runDiag").textContent = "בודק…";
    list.innerHTML = ""; rows.length = 0;
    const s = support();
    add("כתובת מאובטחת", s.secure, s.secure ? "https – המיקרופון מותר" : "לא https – המיקרופון ייחסם");
    add("מותקן כאפליקציה", s.standalone ? true : null, s.standalone ? "נפתח ממסך הבית" : "נפתח בדפדפן. מומלץ: שיתוף ← הוסף למסך הבית");
    // אחסון
    try {
      const id = "diag-" + Date.now();
      await store.putItem({ id, type: "diag" }); const back = await store.getItem(id); await store.deleteItem(id);
      const est = await navigator.storage?.estimate?.();
      const persisted = await navigator.storage?.persisted?.();
      add("שמירה במכשיר", !!back, `${back ? "כתיבה וקריאה עובדות" : "לא נקרא בחזרה"}${est ? ` · בשימוש ${fmtMB(est.usage || 0)} מתוך ${fmtMB(est.quota || 0)}` : ""} · ${persisted ? "מוגן ממחיקה אוטומטית" : "לא מוגן ממחיקה (נשמר עדיין)"}`);
    } catch (e) { add("שמירה במכשיר", false, e.message); }
    // מיקרופון והקלטה של 4 שניות
    if (!s.mic || !s.recorder) add("מיקרופון והקלטה", false, "הדפדפן לא תומך בהקלטה");
    else if (recorder) add("מיקרופון והקלטה", null, "יש הקלטה פעילה – מדלגים כדי לא להפריע לה");
    else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mr = new MediaRecorder(stream, s.mime ? { mimeType: s.mime } : undefined);
        const parts = [];
        mr.ondataavailable = (e) => e.data.size && parts.push(e.data);
        const stopped = new Promise((r) => (mr.onstop = r));
        mr.start(1000); await new Promise((r) => setTimeout(r, 4000)); mr.stop(); await stopped;
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(parts, { type: mr.mimeType });
        const dur = await new Promise((res) => { const a = new Audio(); a.preload = "metadata"; a.onloadedmetadata = () => res(a.duration); a.onerror = () => res(NaN); a.src = URL.createObjectURL(blob); setTimeout(() => res(NaN), 4000); });
        add("מיקרופון והקלטה", blob.size > 1000, `${parts.length} חתיכות, ${(blob.size / 1024).toFixed(0)} KB, ${mr.mimeType || "?"}${isFinite(dur) ? `, ${dur.toFixed(1)} שניות` : ""}`);
      } catch (e) { add("מיקרופון והקלטה", false, e.name === "NotAllowedError" ? "אין אישור למיקרופון (הגדרות ← Safari ← מיקרופון)" : e.name + ": " + e.message); }
    }
    // מסך דלוק
    try { const w = await navigator.wakeLock.request("screen"); await w.release(); add("השארת המסך דלוק", true, "עובד – המסך לא ייכבה בזמן הקלטה"); }
    catch (e) { add("השארת המסך דלוק", null, "לא נתמך כאן. בזמן שיעור: הגדרות ← תצוגה ← נעילה אוטומטית ← אף פעם"); }
    // חיבור למודל דרך המחשב
    if (!study.getCode()) add("חיבור למודל", null, "עוד לא הוזן קוד צימוד (סיכומים ← חיבור אוטומטי)");
    else {
      try { const r = await study.syncNow(); const p = prefs.get(); add("חיבור למודל", true, `התקבל עדכון מהמחשב: ${r.summaries} סיכומים, ${r.quizzes} מבחנים${p.lastSyncPack ? ` · נוצר ${new Date(p.lastSyncPack).toLocaleString("he-IL", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })}` : ""}`); }
      catch (e) { add("חיבור למודל", false, e.message); }
    }
    // מה יש במכשיר
    const [recs, lessons, items] = await Promise.all([store.listRecordings(), store.listLessons(), store.listItems()]);
    add("תוכן באפליקציה", true, `${recs.length} הקלטות, ${lessons.length} שיעורים במחברות, ${items.filter((x) => x.type === "summary").length} סיכומים, ${items.filter((x) => x.type === "quiz").length} מבחנים`);
    $("#penBox").hidden = false; $("#diagShare").hidden = false;
    $("#runDiag").disabled = false; $("#runDiag").textContent = "בדיקה חוזרת";
  };
  $("#sendDiag").onclick = async () => {
    const text = report();
    try { if (navigator.share) { await navigator.share({ title: "דוח בדיקת מכשיר – Clearly", text }); return; } } catch (e) { if (e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(text); toast("הדוח הועתק"); } catch { toast("לא הצלחתי לשתף. צלם/י מסך"); }
  };
  $("#copyDiag").onclick = async () => { try { await navigator.clipboard.writeText(report()); toast("הדוח הועתק. שלח/י אותו לתמיכה"); } catch { toast("לא הצלחתי להעתיק"); } };
}

function timetable() {
  const p = prefs.get();
  const rows = [...(p.timetable || [])].sort((a, b) => a.day - b.day || toMin(a.start) - toMin(b.start));
  const courses = p.courses || [];
  const row = (x, k) => `<div class="tt-row" data-k="${k}">
    <select class="tt-day" aria-label="יום">${DAYS.slice(0, 6).map((d, i) => `<option value="${i}" ${+x.day === i ? "selected" : ""}>${d}</option>`).join("")}</select>
    <input type="time" class="tt-start" value="${x.start}" aria-label="שעת התחלה"><span>עד</span><input type="time" class="tt-end" value="${x.end}" aria-label="שעת סיום">
    <select class="tt-course" aria-label="קורס">${courses.map((c) => `<option ${c === x.course ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>
    <input type="text" class="tt-place" maxlength="40" placeholder="מיקום (חדר/בניין)" value="${esc(x.place || "")}" aria-label="מיקום השיעור">
    <input type="text" class="tt-lect" maxlength="60" placeholder="שם המרצה" value="${esc(x.lecturer || "")}" aria-label="שם המרצה">
    <button class="link tt-del" aria-label="מחיקת השיעור מהמערכת">${svg("trash")}</button></div>`;
  view.innerHTML = `<div class="page">
    <a href="#calendar" class="small">→ יומן</a>
    <h1 style="font-size:30px">עריכת שעות מערכת</h1>
    <p class="small muted">באוניברסיטת אריאל (עם חדר ומרצה) ובבן-גוריון (עם חדר) המערכת מתמלאת לבד מהתוסף. בשאר המוסדות אפשר להוסיף כאן שיעורים ידנית, כולל חדר ומרצה.</p>
    <p class="muted">לפי המערכת, כשלוחצים "הקלט" האפליקציה יודעת לבד איזה שיעור עכשיו, וההקלטה נכנסת ישר למחברת של אותו קורס.</p>
    <div class="list" id="ttList">${rows.map(row).join("") || '<p class="muted">עוד אין שיעורים במערכת.</p>'}</div>
    <div class="row"><button class="btn ghost" id="ttAdd">${svg("plus")} שיעור במערכת</button><button class="btn" id="ttSave">שמירה</button></div>
  </div>`;
  $("#ttAdd").onclick = () => {
    if (!courses.length) { toast("צריך קודם קורס אחד לפחות במחברות"); return; }
    const k = Date.now();
    $("#ttList").querySelector("p")?.remove();
    $("#ttList").insertAdjacentHTML("beforeend", row({ day: new Date().getDay() % 6, start: "09:00", end: "12:00", course: courses[0] }, k));
    bindDel();
  };
  const bindDel = () => view.querySelectorAll(".tt-del").forEach((b) => (b.onclick = () => b.closest(".tt-row").remove()));
  bindDel();
  $("#ttSave").onclick = () => {
    const pr = prefs.get();
    const tt = [...view.querySelectorAll(".tt-row")].map((r) => {
      const x = { day: +r.querySelector(".tt-day").value, start: r.querySelector(".tt-start").value, end: r.querySelector(".tt-end").value, course: r.querySelector(".tt-course").value };
      const place = r.querySelector(".tt-place").value.trim(), lecturer = r.querySelector(".tt-lect").value.trim();   // מה שרשום בשדה הוא מה שנשמר
      if (place) x.place = place;
      if (lecturer) x.lecturer = lecturer;
      return x;
    }).filter((x) => x.start && x.end && toMin(x.end) > toMin(x.start));
    pr.timetable = tt; pr.timetableEdited = true; prefs.set(pr);
    toast("מערכת השעות נשמרה"); timetable();
  };
}

async function profile() {
  const { hero, bio } = await social.myProfile();
  const ownAI = ai.provider() && ai.provider() !== "sikumon";
  view.innerHTML = `<div class="page hero-page" style="max-width:760px">
    ${hero}<div class="phero-sheet">${bio}
    <div class="quad">
      <a class="card" href="#social-friends"><b class="card-t">👥 חברים <span class="prof-n chip new" hidden></span></b><p class="small muted">בקשות חברות, הוספת חברים ואנשים שאולי תכיר/י</p><span class="small go">לחברים ←</span></a>
      <a class="card" href="#scholarships"><b class="card-t">🎓 מלגות</b><p class="small muted">מלגות שמתאימות לך, עם ציון התאמה ומתי מגישים</p><span class="small go">למלגות ←</span></a>
      <a class="card" href="#rights"><b class="card-t">⚖️ הזכויות שלי</b><p class="small muted">מילואים, הריון ולידה, מפונים ועוד – לפי המוסד שלך</p><span class="small go">לזכויות ←</span></a>
      <a class="card" href="#benefits"><b class="card-t">🎁 הטבות לחברים</b><p class="small muted">חבר מביא חבר ומילואים – ייפתחו כשהאפליקציה תופץ לכולם.</p><span class="small go">להטבות ←</span></a>
      ${ownAI ? "" : "<!--"}<a class="card ai-row" href="#settings-ai"><b class="card-t">🤖 ${ownAI ? "ה-AI שלך מחובר" : "חבר/י את ה-AI שלך"}</b><p class="small muted">${ownAI ? `✓ ${esc(ai.PROVIDERS[ai.provider()]?.name || "")} – בלי הגבלה` : "רוצה בלי הגבלה? חבר/י את ה-AI שלך (גם בחינם)"}</p><span class="small go">${ownAI ? "להגדרות ←" : "לחבר ←"}</span></a>${ownAI ? "" : "-->"}
    </div>
    <section class="my-content" aria-label="התוכן שלי"><h2 style="font-size:20px;margin:0 0 8px">התוכן שלי</h2>
      <nav class="snav" aria-label="התוכן שלי">${[["posts", "📝 שפרסמתי"], ["liked", "❤️ אהבתי"], ["saved", "🔖 שמורים"]].map(([k, l], i) => `<a href="#profile" data-ct="${k}" ${i ? "" : 'aria-current="page"'}>${l}</a>`).join("")}</nav>
      <p class="small muted" id="ctNote" hidden>🔒 רק את/ה רואה את הרשימה הזו</p>
      <div class="feed" id="meFeed"><p class="muted small">טוען…</p></div>
    </section>
    <div class="row" style="margin-top:8px"><button class="btn danger" id="profLogout" type="button">↪ יציאה מהחשבון</button></div>
  </div></div>`;
  $("#profLogout").onclick = settings.logout;
  await social.bindMyProfile();
  // התוכן שלי – לשוניות בתוך הפרופיל (בלי לעבור דף)
  const ct = (k) => { view.querySelectorAll("[data-ct]").forEach((a) => (a.dataset.ct === k ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"))); $("#ctNote").hidden = k === "posts"; social.bindMyContent(k); };
  view.querySelectorAll("[data-ct]").forEach((a) => (a.onclick = (e) => { e.preventDefault(); ct(a.dataset.ct); }));
  ct("posts");
}
// מה שפרסמתי / אהבתי / שמורים – נכנסים אליהם מההגדרות
async function myContent(tab) {
  const T = { posts: "📝 מה שפרסמתי", liked: "❤️ מה שאהבתי", saved: "🔖 שמורים" };
  view.innerHTML = `<div class="page" style="max-width:760px"><h1 style="font-size:28px">${T[tab]}</h1>${tab !== "posts" ? '<p class="small muted">🔒 רק את/ה רואה את הרשימה הזו</p>' : ""}<div class="feed" id="meFeed"><p class="muted small">טוען…</p></div></div>`;
  await social.bindMyContent(tab);
}

// ---------- ניתוב ----------
// הודעה על עדכון תנאי השימוש: למי שהסכים לגרסה קודמת. נסגרת ב"הבנתי" (נזכר במכשיר)
// מי שעוד לא אישר: החלון קופץ פעם ביום (גיא 14.12.2026; קודם – פעם בכל כניסה). בלי אישור גם הסיכומים מהתוסף ברקע נעצרים
let aiAsked = false;
const aiAskDay = { get() { try { return localStorage.getItem("clearly-ai-ask-day"); } catch { return null; } }, set() { try { localStorage.setItem("clearly-ai-ask-day", new Date().toLocaleDateString("en-CA")); } catch { /* מצב פרטי */ } } };
function aiConsentNotice() {
  if (aiAskDay.get() === new Date().toLocaleDateString("en-CA")) return;
  if (aiAsked || api.aiConsented() || !api.user() || !api.profile() || api.profile().access === "waitlist" || !prefs.get()) return;
  if (document.querySelector(".modal") || /signup|login|legal/.test(location.hash)) return;
  aiAsked = true; aiAskDay.set();
  api.ensureAiConsent().then(() => toast("✓ תודה! הסיכומים ממשיכים")).catch(() => {});
}
// ---------- הסכמה לשליחה ל-AI (אפל 5.1.2, גיא 10.12.2026): חלון חד-פעמי לפני הסיכום/השאלה/התמלול הראשונים ----------
api.setConsentPrompt(() => new Promise((resolve) => {
  document.getElementById("aiConsent")?.remove();
  const back = document.activeElement;
  // אותו חלון כמו באפליקציה (14.12.2026): "✨ סיכומים אוטומטיים", הטקסט בכרטיס, ושני כפתורים לכל הרוחב
  document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="aiConsent" role="dialog" aria-modal="true" aria-labelledby="acT"><div class="card ac-card">
    <h2 id="acT">✨ סיכומים אוטומטיים</h2>
    <div class="ac-box"><p>כדי לסכם לך שיעורים לבד, לתמלל ולענות על שאלות, Clearly שולחת את <b>הקבצים, ההקלטות, הצילומים (לוח ומחברת) והשאלות שלך</b> ל-<b>Google (Gemini)</b> – לעיבוד בלבד.</p>
    <ul>
      <li>המידע לא משמש לפרסום ולא נמכר</li>
      <li>לא נשמר אצל Google אחרי העיבוד (לכל המאוחר 48 שעות), אצלנו רק הסיכום (וצילום לוח שבחרת לשמור)</li>
      <li><a href="#legal-privacy">מדיניות הפרטיות</a></li>
    </ul></div>
    <p class="small muted">אפשר לבטל בכל רגע בהגדרות ← AI</p>
    <button class="btn" type="button" id="acYes">מסכים/ה – להפעיל סיכומים</button>
    <button class="btn ghost" type="button" id="acNo">לא עכשיו</button>
  </div></div>`);
  const m = document.getElementById("aiConsent");
  const done = (v) => { m.remove(); back?.focus?.(); if (v) api.track("ai_consent"); resolve(v); };
  m.querySelector("#acYes").onclick = () => done(true);
  m.querySelector("#acNo").onclick = () => done(false);
  m.querySelector("a").onclick = () => done(false);
  // נגישות: הפוקוס בתוך החלון (גם אם הדף מאחור צויר אחרי שהחלון נפתח), Tab נשאר בתוכו, Escape = "לא עכשיו"
  const focusIn = () => { if (document.body.contains(m) && !m.contains(document.activeElement)) m.querySelector("#acYes").focus(); };
  focusIn(); setTimeout(focusIn, 400); setTimeout(focusIn, 1500);
  m.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.preventDefault(); done(false); return; }
    if (e.key !== "Tab") return;
    const f = [...m.querySelectorAll("a[href], button")], i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  });
}));

// ---------- חומר מהעבר (8.12.2026): אחרי החיבור הראשון למודל – מה הגיע מהכיתה, ומה לעשות עם השאר ----------
let bkAt = 0;
async function backlogNotice() {
  if (Date.now() - bkAt < 10 * 60 * 1000 || document.getElementById("learnModal") || document.getElementById("bkModal")) return;
  if (!prefs.get() || api.profile()?.access === "waitlist") return;
  bkAt = Date.now();
  const b = await api.myBacklog().catch(() => null);
  if (!b || b.mode !== "new" || b.choice || !b.reported || !b.no_shared) return;
  const back = document.activeElement;
  document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="bkModal" role="dialog" aria-modal="true" aria-labelledby="bkT"><div class="card" style="max-width:520px">
    <h2 id="bkT">🎓 החומר שכבר היה בקורסים שלך</h2>
    <p class="small muted">חיברת את המודל. ככה זה עובד עם מה שהמרצים העלו לפני שהצטרפת:</p>
    <ul class="small" style="margin:6px 0 10px;padding-inline-start:20px;display:grid;gap:4px">
      ${b.shared_got ? `<li>✅ <b>${b.shared_got} סיכומים הגיעו מהכיתה</b> – מחברים מהקורס שכבר סיכמו (בלי שמות), מותאמים לסגנון שלך. הם כבר אצלך.</li>` : ""}
      <li>📄 <b>ל-${b.no_shared} קבצים עוד אין סיכום</b> אצל אף אחד מהכיתה.</li>
    </ul>
    <p style="margin:0 0 8px"><b>מה לעשות עם הקבצים האלה?</b></p>
    <div class="options">
      <button class="opt" type="button" data-bk="last2"><b>2 השיעורים האחרונים בכל קורס</b></button>
      <button class="opt" type="button" data-bk="new_only"><b>רק חומר חדש</b><br><span class="small muted">מעכשיו כל קובץ חדש מסוכם לבד.</span></button>
    </div>
    <p class="small muted" style="margin-top:10px">בכל מקרה: אם מישהו מהכיתה יסכם בהמשך קובץ ישן, הסיכום יגיע אלייך לבד.</p>
    <button class="link small" type="button" id="bkLater">אחליט אחר כך</button>
  </div></div>`);
  const m = document.getElementById("bkModal");
  m.querySelector("#bkLater").onclick = () => { bkAt = Date.now() + 6 * 3600 * 1000; m.remove(); back?.focus?.(); };
  m.querySelectorAll("[data-bk]").forEach((x) => (x.onclick = async () => {
    m.querySelectorAll("[data-bk]").forEach((y) => (y.disabled = true));
    try {
      await api.setBacklogChoice(x.dataset.bk); api.track("backlog_" + x.dataset.bk);
      m.remove(); back?.focus?.();
      toast(x.dataset.bk === "last2" ? "✓ נסכם את 2 השיעורים האחרונים בכל קורס, בבדיקה הבאה של המחבר" : "✓ מעכשיו רק חומר חדש");
    } catch (e) { toast(e.message); m.querySelectorAll("[data-bk]").forEach((y) => (y.disabled = false)); }
  }));
  m.querySelector("[data-bk]").focus();
}

// ---------- 9 שאלות (8.12.2026): משתמש ותיק שענה על 5 השאלות הישנות – חלון חד-פעמי עם השאלות החדשות ----------
function learnNotice() {
  social.restorePrefs();   // קודם משלימים מהשרת תשובות שנענו במכשיר אחר
  const p = prefs.get(); if (!p || !api.user() || !api.profile() || document.getElementById("learnModal") || api.profile().access === "waitlist" || /signup|login/.test(location.hash)) return;   // רק מחובר/ת, לא במסך ההרשמה/כניסה
  if (!onboardingQuestions.some((q) => q.id === "style" && p.style)) return;   // עוד לא עבר את השאלון בכלל
  const qs = onboardingQuestions.filter((q) => newLearnIds.includes(q.id) && !p[q.id]);
  if (!qs.length) return;
  try { if (localStorage.getItem("clearly-learn9") === "later" && Date.now() - +localStorage.getItem("clearly-learn9-at") < 3 * 864e5) return; } catch { /* */ }
  const answers = {};
  const back = document.activeElement;
  document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="learnModal" role="dialog" aria-modal="true" aria-labelledby="lmT"><div class="card" id="lmCard"></div></div>`);
  const m = document.getElementById("learnModal"), card = m.querySelector("#lmCard");
  const close = () => { m.remove(); back?.focus?.(); };
  const step = (i) => {
    if (i === -1) {
      card.innerHTML = `<h2 id="lmT">${qs.length} שאלות חדשות, כדי שהסיכומים יתאימו לך עוד יותר</h2>
        <p class="small muted">איך להציג נוסחאות, מה לשים בסוף כל סיכום ועוד. לוקח חצי דקה, ואפשר לשנות אחר כך בהגדרות.</p>
        <div class="row"><button class="btn" type="button" id="lmGo">לענות עכשיו</button><button class="btn ghost" type="button" id="lmLater">לא עכשיו</button></div>`;
      card.querySelector("#lmGo").onclick = () => step(0);
      card.querySelector("#lmLater").onclick = () => { try { localStorage.setItem("clearly-learn9", "later"); localStorage.setItem("clearly-learn9-at", String(Date.now())); } catch { /* */ } close(); };
      card.querySelector("#lmGo").focus();
      return;
    }
    const q = qs[i];
    if (!q) {
      prefs.set({ ...prefs.get(), ...answers }); social.pushPrefs(); api.track("learn9_done");
      card.innerHTML = `<h2 id="lmT">תודה! ✓</h2><p class="small muted">מהסיכום הבא, הסיכומים ייכתבו גם לפי התשובות האלה.</p><div class="row"><button class="btn" type="button" id="lmOk">סגירה</button></div>`;
      card.querySelector("#lmOk").onclick = close; card.querySelector("#lmOk").focus();
      return;
    }
    card.innerHTML = `<div class="progress" aria-hidden="true"><i style="width:${((i + 1) / qs.length) * 100}%"></i></div>
      <p class="eyebrow">שאלה ${i + 1} מתוך ${qs.length}</p><h2 id="lmT" style="font-size:24px">${esc(q.q)}</h2>
      <div class="options">${q.options.map((o, k) => `<button class="opt" type="button" data-k="${k}">${esc(o)}</button>`).join("")}</div>
      <div class="row" style="margin-top:12px">${i ? '<button class="btn ghost" type="button" id="lmBack">→ חזרה</button>' : ""}</div>`;
    card.querySelectorAll(".opt").forEach((b) => (b.onclick = () => { answers[q.id] = q.options[+b.dataset.k]; step(i + 1); }));
    card.querySelector("#lmBack") && (card.querySelector("#lmBack").onclick = () => step(i - 1));
    card.querySelector(".opt").focus();
  };
  step(-1);
}

function termsNotice() {
  const p = api.profile();
  if (!p || p.access === "waitlist" || !prefs.get()) return;
  if ((p.terms_version || "") >= api.TERMS_VERSION) return;
  let seen = ""; try { seen = localStorage.getItem("clearly-terms-seen") || ""; } catch { /* */ }
  if (seen >= api.TERMS_VERSION || view.querySelector("#termsNotice")) return;
  view.insertAdjacentHTML("afterbegin", `<div class="notice" id="termsNotice" role="status" style="margin:12px auto;max-width:900px">
    <b>עדכנו את מדיניות הפרטיות (15.12.2026).</b> צילומי לוח נשלחים לכלי ה-AI להסבר בלבד, ונשמרים רק אם בחרתם. פירטנו גם את הספקים, אימות המילואים ודף <a href="/cancel/">ביטולים והחזרים</a>.
    <div class="row" style="margin-top:8px"><a class="btn ghost" href="#legal-terms">לתנאי השימוש</a><a class="btn ghost" href="#legal-privacy">למדיניות הפרטיות</a><button class="btn" id="termsOk">מאשר</button></div></div>`);
  // "מאשר" (גיא 17.12.2026): נשמר בדפדפן מיד, וגם בפרופיל בשרת – כך ההודעה נעלמת לתמיד, בכל המכשירים
  $("#termsOk").onclick = () => {
    try { localStorage.setItem("clearly-terms-seen", api.TERMS_VERSION); } catch { /* */ }
    $("#termsNotice")?.remove();
    api.acceptTerms().catch((e) => logError("acceptTerms", e));
  };
}

async function route() {
  try { await routeInner(); termsNotice(); learnNotice(); backlogNotice(); aiConsentNotice(); }
  catch (e) {
    // במקום מסך ריק: הודעה ברורה, כפתור רענון, ופרטים לדוח תקלה
    logError("route " + location.hash, e);
    view.innerHTML = `<div class="page"><h1 style="font-size:28px">משהו השתבש במסך הזה</h1>
      <p class="muted">הנתונים שלך שמורים. אפשר לנסות שוב, ואם זה חוזר – שלח/י לנו את הפרטים מ"בדיקת מכשיר" בפרופיל.</p>
      <div class="row"><button class="btn" onclick="location.reload()">רענון</button><a class="btn ghost" href="#home">למסך הבית</a></div>
      <pre class="small muted" style="white-space:pre-wrap;direction:ltr;text-align:left">${esc(e?.message || e)}</pre></div>`;
  }
  // כותרת הלשונית לפי המסך (קורא מסך מקריא אותה במעבר בין מסכים)
  const h1 = view.querySelector("h1")?.textContent.trim();
  document.title = h1 ? `${h1.slice(0, 60)} · Clearly` : "Clearly: העוזר החכם ללימודים";
  alignGrid();
}
// רקע המשבצות (30.11): נגלל עם הדף ומיושר לקצה התוכן – כך שהכותרת, התאריך והאייקונים בבית יושבים בדיוק על המשבצות.
// לרוחב: לפי קצה התוכן של הדף. לגובה: לפי ראש הכותרת בבית (או ראש הדף בשאר המסכים).
const GRID = 28;
function alignGrid() {
  try {
    const pg = view.querySelector(".page"); if (!pg) return;
    const z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
    const anchor = pg.querySelector(".home-head") || pg;
    const r = pg.getBoundingClientRect(), a = anchor.getBoundingClientRect(), cs = getComputedStyle(pg);
    const x = (r.left + scrollX) / z + parseFloat(cs.paddingLeft || 0);
    const y = (a.top + scrollY) / z + (anchor === pg ? parseFloat(cs.paddingTop || 0) : 0);
    const mod = (v) => ((v % GRID) + GRID) % GRID;
    document.body.style.setProperty("--gx", mod(x).toFixed(2) + "px");
    document.body.style.setProperty("--gy", mod(y).toFixed(2) + "px");
  } catch { /* רק עיצוב */ }
}
addEventListener("resize", () => alignGrid());
async function routeInner() {
  let hash = location.hash.slice(1) || "home";
  try { hash = decodeURIComponent(hash); } catch { /* כתובת לא תקינה */ }
  // משתמש חדש: קודם פותחים פרופיל, ורק אז השאלון ("איך אני לומד/ת")
  // בלי חשבון (או לפני שנוצר פרופיל): הרשמה / כניסה
  // מסמכים משפטיים ותמיכה: פתוחים גם לפני ההרשמה (צריך לקרוא את התנאים לפני שמסכימים להם)
  if (hash.startsWith("legal-") && !api.profile()) { renderTabs(null); settings.legal(hash.slice(6)); view.querySelector(".page")?.insertAdjacentHTML("afterbegin", '<a class="back-btn" href="#home">→ חזרה</a>'); return; }
  if (!api.user() || !api.profile()) {
    renderTabs(null); assistant.mount(null);
    // הגיעו מקישור במייל שלא עבד: מסך כניסה (לא יצירת חשבון) עם הסבר
    const ae = !api.user() && api.authError();
    if (ae) { api.clearAuthError(); return social.signup("login", /expired|otp|invalid|not found/i.test(ae.code + ae.desc) ? "הקישור מהמייל כבר לא בתוקף. כל קישור עובד פעם אחת, ורק הקישור האחרון ששלחנו. אם ביקשת איפוס סיסמה – כתוב/י את המייל ולחץ/י שוב \"שכחתי סיסמה\", ופתח/י את המייל החדש ביותר. אם אימתת מייל – פשוט נכנסים כאן." : "לא הצלחנו להשלים את הפעולה מהקישור במייל. נסה/י שוב."); }
    return social.signup(api.user() ? "signup" : undefined);
  }
  if (api.profile().access === "waitlist") { renderTabs(null); assistant.mount(null); return waitlistPage(); }
  if (!prefs.get()) return onboarding(0);
  if (!hash.startsWith("lesson-")) closeLesson();
  if (hash === "social-missed") hash = "missed-lesson";
  if (hash !== prevHashCur) { prevHash = prevHashCur; prevHashCur = hash; }
  // סימון "באתי מהתראה" תקף רק לדף שנפתח מההתראה. עוברים לדף אחר ← נמחק
  try { const b = JSON.parse(sessionStorage.getItem("clearly-back-inbox") || "null"); if (b && decodeURIComponent(b.to) !== hash && hash !== "inbox") sessionStorage.removeItem("clearly-back-inbox"); } catch { /* */ }
  const tab = hash === "missed-lesson" || hash === "upload" ? "summaries" : hash === "connect" ? "home" : hash.startsWith("share-") ? "social" : hash.startsWith("messages") || hash.startsWith("dm-") || hash === "groups" || hash.startsWith("g-") ? "messages" : hash.startsWith("settings") || hash.startsWith("legal-") || hash.startsWith("profile") || hash === "social-friends" || hash === "friends-list" ? "profile" : hash.startsWith("social") || hash.startsWith("u-") ? "social" : hash.startsWith("calendar") ? "calendar" : hash === "inbox" || hash === "weekly" || hash.startsWith("msg-") ? "home" : hash === "deadlines" ? "quizzes" : hash.startsWith("sum") || hash === "summary" || hash === "exam-focus" ? "summaries" : hash.startsWith("reels") ? "notebooks" : hash === "podcasts" ? "summaries" : hash.startsWith("cards") || hash === "progress" || hash === "sim" ? "quizzes" : hash.startsWith("search") || hash === "questions" ? "home" : hash === "missing" ? "home" : hash.startsWith("sum") || hash === "summary" ? "summaries" : hash.startsWith("quiz") ? "quizzes" : hash.startsWith("rec-") || hash.startsWith("tr-") || hash.startsWith("mf-") || hash.startsWith("course-") || hash.startsWith("lesson-") || hash === "recordings" ? "notebooks" : hash === "summary" || hash === "quiz" ? "summaries" : hash === "timetable" ? "calendar" : hash === "feedback" || hash === "diag" || hash === "reservist" || hash === "rights" || hash === "benefits" || hash === "scholarships" ? "profile" : hash.startsWith("assign-") ? "assignments" : hash.startsWith("materials-") ? "calendar" : hash === "admin" ? "profile" : hash;
  curTab = tab;
  renderTabs(tab === "profile" ? "" : MERGED[tab] || tab);
  if (hash === "home") { await home(); planner.inboxStore().then(planner.paintBadge); paintMoodlePaused(); const hc = $("#hConsent"); if (hc) hc.onclick = () => api.ensureAiConsent().then(() => { toast("✓ תודה! הסיכומים יוכנו כבר עכשיו"); hc.remove(); }).catch(() => {}); }
  else if (hash === "record") record();
  else if (hash === "recordings") await recordings();
  else if (hash.startsWith("rec-")) await recordingDetail(hash.slice(4));
  else if (hash.startsWith("tr-")) await transcriptPage(hash.slice(3));
  else if (hash === "assignments") await assignments.page();
  else if (hash.startsWith("assign-")) await assignments.detail(decodeURIComponent(hash.slice(7)));
  else if (hash.startsWith("materials-")) await planner.materials(decodeURIComponent(hash.slice(10)));
  else if (hash.startsWith("mf-")) { await study.moodleFilePage(decodeURIComponent(hash.slice(3))); tools.attachReader?.(); }
  else if (hash === "extras") await planner.lessonExtras();
  else if (hash === "reservist") await reservistPage();
  else if (hash === "summaries") await study.summaries();   // תיקיות קורסים, כמו באפליקציה (13.12.2026)
  else if (hash.startsWith("sumc-")) await study.coursePage(decodeURIComponent(hash.slice(5)));
  else if (hash.startsWith("sumsh-")) await study.sharedPage(decodeURIComponent(hash.slice(6)));
  else if (hash === "summary") summary();
  else if (hash.startsWith("sum-")) {
    await study.summaryPage(hash.slice(4)); tools.attachReader();
    const pods = (await podcastsList()).filter((p) => p.summaryId === hash.slice(4));
    if (pods.length) { view.querySelector(".reader")?.insertAdjacentHTML("afterend", podCard(pods[0], false)); bindPods(pods); }
    await attachAI(hash.slice(4));
  }
  else if (hash === "podcasts") await podcastsPage();
  else if (hash === "sim") await tools.simSetup();
  else if (hash === "search") await tools.search();
  else if (hash.startsWith("search-")) await tools.search(hash.slice(7));
  else if (hash === "questions") await tools.questions();
  else if (hash === "calendar") await planner.calendar();
  else if (hash.startsWith("calendar-")) await planner.calendar(hash.slice(9));
  else if (hash === "inbox") await planner.inbox();
  else if (hash === "weekly") await planner.weekly();
  else if (hash.startsWith("msg-")) await planner.message(hash.slice(4), ai.miniMd);
  else if (hash === "quizzes") await study.quizzes();   // "התרגול שלי" (13.12.2026): הכרטיסים כבר בתוך העמוד
  else if (hash === "quiz-new") study.quizEditor();
  else if (hash.startsWith("quiz-mixc-")) await study.mixQuizCourse(decodeURIComponent(hash.slice(10)));
  else if (hash.startsWith("quiz-mix-")) await study.mixQuiz(+hash.slice(9));
  else if (hash === "quiz") await study.quizById("demo");
  else if (hash.startsWith("quiz-")) await study.quizById(hash.slice(5));
  else if (hash === "social") await social.feed();
  else if (hash === "social-friends") await social.friendsPage();
  else if (hash === "friends-list") await social.friendsListPage();
  else if (hash === "missed-lesson") await social.missed();
  else if (hash === "upload") uploadPage();
  else if (hash === "connect") connectPage();
  else if (hash.startsWith("share-")) await social.shareFrom(hash.slice(6));
  else if (hash === "messages") await social.messages();
  else if (hash === "messages-req") await social.messages("req");
  else if (hash === "groups") await social.groups();
  else if (hash.startsWith("g-")) await social.group(hash.slice(2));
  else if (hash.startsWith("dm-")) await social.dm(hash.slice(3));
  else if (hash === "admin") { if (await adminCheck()) await adminPage(); else location.hash = "#home"; }
  else if (hash === "settings") await settings.page();
  else if (hash.startsWith("settings-")) await settings.page(hash.slice(9));
  else if (hash.startsWith("legal-")) settings.legal(hash.slice(6));
  else if (hash === "profile-posts" || hash === "profile-liked" || hash === "profile-saved") await myContent(hash.slice(8));
  else if (hash.startsWith("u-")) await social.profile(hash.slice(2));
  else if (hash === "profile") await profile();
  else if (hash === "profile-view") await social.viewAs();   // "איך רואים אותי"
  else if (hash === "rights") rights.page();
  else if (hash === "benefits") benefitsPage();
  else if (hash === "scholarships") scholarships.page();
  else if (hash === "feedback") feedback();
  else if (hash === "diag") await diag();
  else if (hash === "timetable") timetable();
  else if (hash === "deadlines") await extras.deadlinesScreen();
  else if (hash === "cards") await practice.cardsScreen();
  else if (hash.startsWith("cards-")) await practice.cardsScreen(hash.slice(6));
  else if (hash === "missing") await practice.missingScreen();
  else if (hash === "progress") await practice.progressScreen();
  else if (hash === "exam-focus") await extras.examFocus();
  else if (hash === "reels") await extras.reels();
  else if (hash.startsWith("reels-")) await extras.reels(hash.slice(6));
  else if (hash === "notebooks") { await notebooks(); syncNotebooks(); }
  else if (hash.startsWith("course-")) await courseFolder(+hash.slice(7));
  else if (hash.startsWith("lesson-")) { closeLesson(); await lessonPage(hash.slice(7)); }
  else await home();
  if (hash.startsWith("settings") && await adminCheck()) view.querySelector(".settings h1")?.insertAdjacentHTML("afterend", '<a class="btn" href="#admin" style="justify-self:start">🛠️ ניהול Early Access – אישור נרשמים</a>');
  if (hash === "settings" && view.querySelector('.settings a[href="#admin"]')) moodleKillBox().catch((e) => logError("moodleKill", e));
  assistant.mount(tab);
  if (!seenTabs.has(tab)) { seenTabs.add(tab); api.track("open:" + tab); }
  paintCounts();
  if (hash !== "home" && !hash.startsWith("lesson-")) {
    const pg = view.querySelector(".page") || view.querySelector(".nb-main") || view.querySelector(".nb");
    // קישור חזרה ישן ("→ ...") בתחילת הדף – מוחלף בעיגול, והחזרה הולכת לאותו מקום שהקישור הוביל אליו
    const own = pg && [...pg.children].filter((el) => !el.matches(".back-btn.round")).slice(0, 2).find((el) => el.matches("a.small, a.back-btn") && /^\s*→/.test(el.textContent));
    if (pg && !pg.hasAttribute("data-noback")) {   // בתצוגה "איך רואים אותי" יש כפתור "חזרה" משלה
      if (!pg.querySelector(":scope > .back-btn.round")) pg.insertAdjacentHTML("afterbegin", BACK_BTN);
      const bb = pg.querySelector(".back-btn.round");
      if (own) { const to = own.getAttribute("href"); own.remove(); bb.onclick = () => { if (to) location.hash = to; else goBack(); }; } else bb.onclick = goBack;
    }
  }
  if (hash === "quizzes") {   // "התרגול שלי": כפתור החזרה באותה שורה עם הכותרת ו"מבחן חדש"
    const bb = view.querySelector(".page > .back-btn"), row = view.querySelector(".prac .top3");
    if (bb && row) row.prepend(bb);
  }
  {   // כרטיסיות / פספסתי שיעור (15.12.2026): כפתור החזרה באותה שורה עם הכותרת, כמו באפליקציה
    const bb = view.querySelector(".page > .back-btn"), row = view.querySelector(".page > .cd-top");
    if (bb && row) row.prepend(bb);
  }
  if (hash.startsWith("calendar")) {
    const bb = view.querySelector(".page > .back-btn");
    if (bb) { bb.insertAdjacentHTML("beforebegin", '<div class="row page-top"></div>'); const row = bb.previousElementSibling; row.append(bb); row.insertAdjacentHTML("beforeend", '<a class="pill-link" href="#notebooks">📓 מחברת</a><a class="pill-link" href="#timetable">✏️ עריכת שעות מערכת</a>'); }
  }
  if (hash === "home" && $("#homeFeed")) social.latestPosts($("#homeFeed"), 3).then((n) => { const s = $("#homeFeedSec"); if (s) s.hidden = !n; }).catch(() => {});
  view.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  // חזרה מהתראה ← לאותו מקום ברשימת ההתראות (17.12.2026)
  if (hash === "inbox") { try { const y = JSON.parse(sessionStorage.getItem("clearly-back-inbox-y") || "null"); sessionStorage.removeItem("clearly-back-inbox-y"); if (y) window.scrollTo(0, y); } catch { /* */ } }
  if (renderFriendsAnchor) { renderFriendsAnchor = false; document.getElementById("profFriends")?.scrollIntoView(); }
}
const studyCtx = { view, $, esc, svg, toast, prefs, store, demoQuiz, lessonLabel };
const study = initStudy(studyCtx);
// דף קורס: 4 הריבועים נפתחים בחלון מלמטה (15.12.2026, כמו CourseSheet באפליקציה). אותם מסכים בדיוק, מסוננים לקורס:
// הדף של הקורס נשמר בצד, ו-#view עצמו עובר לתוך החלון – כך כל מסך עובד בדיוק כרגיל. בסגירה הכול חוזר למקום.
const SHEET_SCREENS = { "#upload": () => uploadPage(), "#exam-focus": () => extras.examFocus(), "#podcasts": () => podcastsPage(), "#extras": () => planner.lessonExtras() };
studyCtx.courseSheet = async (to, title, course) => {
  const fn = SHEET_SCREENS[to]; if (!fn) { location.hash = to; return; }
  const opener = document.activeElement;   // הריבוע שנלחץ – הפוקוס חוזר אליו בסגירה (לפני ש-#view זז)
  const hold = document.createElement("div"); hold.className = "view-hold";
  while (view.firstChild) hold.append(view.firstChild);
  view.before(hold);
  const keepY = scrollY;
  const { body } = openSheet({ title: `${title} · ${course}`, height: "74%", cls: "course-sheet wide", opener, onClose: () => {
    view.innerHTML = ""; view.classList.remove("in-sheet"); hold.after(view);
    while (hold.firstChild) view.append(hold.firstChild); hold.remove(); scrollTo(0, keepY);
  } });
  view.classList.add("in-sheet"); body.append(view);
  try { sessionStorage.setItem("clearly-folder", course); } catch { /* בלי סינון */ }
  try { await fn(); } catch (e) { logError("courseSheet", e); }
};
const practice = initPractice({ view, $, esc, svg, toast, prefs, store });
studyCtx.onQuizDone = () => practice.bumpStreak();
studyCtx.api = api;
studyCtx.pushPrefs = () => social.pushPrefs();
studyCtx.syncSummaries = () => social.syncSummaries();
studyCtx.htmlToMd = (h) => social.summaryHtmlToMd(h);
const extras = initExtras({ view, $, esc, svg, toast, prefs, store, segmentsOf, fmtTime });
const tools = initTools({ view, $, esc, svg, toast, prefs, store, lessonTitle, onQuizDone: () => practice.bumpStreak() });
const social = initSocial({ view, $, esc, toast, prefs, store, api, socialItems: () => planner.socialItems(), markSocialRead: () => planner.markSocialRead() });
const assignments = initAssignments({ view, $, esc, toast, store, api, onChange: () => paintCounts() });
const rights = initRights({ view, $, esc, prefs, api });
const scholarships = initScholarships({ view, $, esc, toast, prefs, api });
const settings = initSettings({ view, $, esc, toast, prefs, store, ai, social, api, rsvCard, reservist, onboardingQuestions: [...onboardingQuestions, quizQuestion], version: () => APP_VERSION });
const seenTabs = new Set();
// מספרים: בקשות חברות על לשונית "חברים", הודעות שלא נקראו על "הודעות"
async function paintCounts() {
  const put = (sel, n) => document.querySelectorAll(sel).forEach((el) => { el.textContent = n || ""; el.hidden = !n; });
  // מונים רק במקום אחד לכל דבר (25.11.2026): הודעות על 💬, בקשות חברות בתוך הפרופיל, עבודות פתוחות בתוך "תרגול" – בלי מספרים על הלשוניות
  // עבודות פתוחות – מהמכשיר, עובד גם בלי אינטרנט
  try { put(".asg-n", await assignments.openCount()); } catch { /* */ }
  try {
    const c = await social.counts();
    put(".soc-n", c.requests); put(".dm-n", c.unread);
    put(".prof-n", await planner.socialUnread());
  } catch { /* בלי אינטרנט */ }
}
// סנכרון מהשרת: התראות (🔔) וסיכומים (שלי + של חברים מאותה כיתה)
// ---------- מחברות בענן: מה שכותבים באייפד מופיע גם במחשב (וההפך) ----------
// כל שיעור נשמר כקובץ פרטי בשרת. שיעור ששונה במכשיר עולה; שיעור ששונה במכשיר אחר יורד.
// אם שניהם השתנו – מיזוג בטוח (nbmerge.js, כמו באפליקציה): קווים ועמודים משני המכשירים נשמרים (9.12.2026).
// syncBase = העותק שהמכשיר הזה התחיל ממנו (מה שירד או עלה בסנכרון האחרון). לא עולה לשרת.
let nbSyncing = false;
async function syncNotebooks() {
  if (!api.user() || nbSyncing) return 0;
  nbSyncing = true;
  let changed = 0;
  try {
    const remote = new Map((await api.nbList()).map((f) => [f.name, f.updated_at || f.created_at]));
    const local = await store.listLessons();
    const fname = (l) => encodeURIComponent(l.id) + ".json";
    const bare = (l) => { const { syncedAt, remoteAt, syncBase, ...x } = l; return x; };   // מה שעולה לשרת (ומה שנשמר כבסיס)
    const uploaded = [];
    for (const l of local) {
      if (l.id === editingLesson?.id) continue;   // השיעור הפתוח עכשיו: עולה כשסוגרים אותו
      const r = remote.get(fname(l));
      const dirty = !l.syncedAt || (l.updatedAt || "0") > l.syncedAt;
      const remoteChanged = r && (!l.remoteAt || r > l.remoteAt);
      if (!r && l.remoteAt && !dirty) { await store.deleteLesson(l.id); changed++; continue; }   // נמחק במכשיר אחר
      if (remoteChanged) {
        const theirs = await api.nbGet(fname(l));
        if (!dirty) { await store.putLessonRaw({ ...theirs, syncedAt: theirs.updatedAt, remoteAt: r, syncBase: bare(theirs) }); changed++; continue; }
        // השתנה גם כאן וגם במכשיר אחר: ממזגים ולא דורסים (בלי בסיס – איחוד, כלום לא נמחק)
        const merged = mergeNotebooks(l.syncBase || null, bare(l), bare(theirs));
        await store.putLessonRaw({ ...merged, syncedAt: l.syncedAt, remoteAt: l.remoteAt, syncBase: l.syncBase });
        await api.nbPut(merged); uploaded.push(merged); changed++;
        continue;
      }
      if (dirty || !r) { await api.nbPut(bare(l)); uploaded.push(bare(l)); }
    }
    for (const [name, at] of remote) {   // שיעורים שנכתבו רק במכשיר אחר
      if (local.some((l) => fname(l) === name)) continue;
      const theirs = await api.nbGet(name);
      if (!theirs?.id) continue;
      await store.putLessonRaw({ ...theirs, syncedAt: theirs.updatedAt, remoteAt: at, syncBase: bare(theirs) });
      changed++;
    }
    if (uploaded.length) {
      const after = new Map((await api.nbList()).map((f) => [f.name, f.updated_at || f.created_at]));
      for (const l of uploaded) { const cur = await store.getLesson(l.id); if (cur && cur.updatedAt === l.updatedAt) await store.putLessonRaw({ ...cur, syncedAt: l.updatedAt || "0", remoteAt: after.get(fname(l)) || null, syncBase: bare(l) }); }
    }
  } catch { /* ננסה בסנכרון הבא */ } finally { nbSyncing = false; }
  if (changed && location.hash === "#notebooks") route();
  return changed;
}

// סנכרון עם השרת (חיסכון בתעבורה, גיא 13.12.2026):
// התראות – כל 2 דקות כשהלשונית פתוחה. כל השאר (סיכומים, חומרים, מחברות…) – בפתיחה, בחזרה ללשונית וכל 15 דקות.
// כשהלשונית מוסתרת – לא בודקים בכלל. force: "login" = הורדה מלאה של הסיכומים, true = פתיחה, "return" = חזרה ללשונית
let lastServerSync = 0, lastHeavySync = 0;
const HEAVY_EVERY = 15 * 60e3;
async function serverSync(force = false) {
  if (!api.user() || (!force && Date.now() - lastServerSync < 60e3)) return;
  if (force === "return" && Date.now() - lastServerSync < 60e3) return;
  lastServerSync = Date.now();
  try {
    const fresh = await social.syncNotifications();
    planner.inboxStore().then(planner.paintBadge);
    if (location.hash === "#social-friends") social.paintProfNotes().catch(() => {});   // ההתראות הגיעו אחרי שהדף כבר הוצג
    const bellFresh = fresh.filter((x) => planner.isBell(x));   // הודעות – ב-💬, התראות חברים – בפרופיל: לא קופצות עם 🔔
    if (bellFresh.length && location.hash !== "#inbox" && api.profile()?.access !== "waitlist") toast(`🔔 ${bellFresh[0].title}${bellFresh.length > 1 ? ` (+${bellFresh.length - 1})` : ""}`);
    if (!force && Date.now() - lastHeavySync < HEAVY_EVERY) return;
    lastHeavySync = Date.now();
    const sched = await applyUniSchedule(), dls = await applyServerDeadlines();
    await applyReferral();
    extUpdateCheck();
    if ((sched || dls) && ["#calendar", "#timetable", "#deadlines", "#home", "#assignments", ""].includes(location.hash)) route();
    await applyCourseMaterials();
    await syncNotebooks();
    await syncItems({ api, store, prefs }).catch(() => {});   // מבחנים שלי, כרטיסיות, תאריכים ידניים… גם בשרת (8.12.2026)
    const onSum = () => location.hash === "#summaries" || location.hash.startsWith("#sumc-");
    if (onSum()) syncLine("loading");
    let n = 0;
    try { n = await social.syncSummaries({ full: force === "login" }); } finally { if (onSum() && !n) syncLine(null); }
    autoTranscribe();
    const first = !!social.syncSummaries.firstLoad;   // מכשיר חדש / כניסה ראשונה: רק מציגים, בלי הודעת "חדש"
    if (n && !first && location.hash !== "#summaries") newSumBanner(n);   // "✨ נוספו N סיכומים חדשים" בראש כל מסך, כמו באפליקציה
    if (n && (["#summaries", "#quizzes", "#home", ""].includes(location.hash) || location.hash.startsWith("#sumc-"))) { await route(); if (onSum() && !first) { syncLine("done", n); for (const id of social.syncSummaries.lastFresh || []) view.querySelector(`[href="#sum-${CSS.escape(id)}"]`)?.classList.add("is-new"); } }
    if (onSum() && first) syncLine(null);
    if (n && !onSum() && !first) toast(`📚 ${n === 1 ? "נוסף סיכום חדש" : `נוספו ${n} סיכומים חדשים`} – בעמוד הסיכומים`);
    paintCounts();
  } catch (e) { logError("serverSync", e); }
}
setInterval(() => { if (document.visibilityState === "visible") serverSync(); }, 2 * 60e3);
// שורת "סיכומים חדשים נטענים…" בעמוד הסיכומים (סקיצה שגיא אישר 12.12): כחולה בזמן הבדיקה; אם נמצאו – ירוקה ל-3 שניות ונעלמת תוך שנייה
function syncLine(state, n = 0) {
  document.querySelectorAll(".sync-line").forEach((x) => x.remove());
  if (!state) return;
  const el = document.createElement("div");
  el.className = "sync-line" + (state === "done" ? " done" : "");
  el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite");
  el.innerHTML = state === "done" ? `✓ ${n === 1 ? "נוסף סיכום חדש" : `נוספו ${n} סיכומים חדשים`}<span class="sub">מסומנים בירוק</span>` : `<i class="spin" aria-hidden="true"></i>סיכומים חדשים נטענים…<span class="sub">אפשר להמשיך לקרוא</span>`;
  const page = view.querySelector(".page"); const h1 = page?.querySelector(".sf-head") || page?.querySelector("h1");
  if (h1) h1.after(el); else if (page) page.prepend(el); else return;
  if (state === "done") { setTimeout(() => el.classList.add("bye"), 3000); setTimeout(() => el.remove(), 4000); }
}
// נגישות (ת"י 5568): בקבוצת כפתורי בחירה (role=radiogroup) – חיצים עוברים ובוחרים, כמו ברדיו רגיל
document.addEventListener("keydown", (e) => {
  if (!["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"].includes(e.key)) return;
  const b = e.target.closest?.('[role="radiogroup"] [role="radio"]'); if (!b) return;
  const all = [...b.closest('[role="radiogroup"]').querySelectorAll('[role="radio"]')], i = all.indexOf(b);
  const next = all[(i + (e.key === "ArrowLeft" || e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length];   // RTL: שמאלה = הבא
  e.preventDefault(); next.focus(); next.click();
});
// "✨ נוספו N סיכומים חדשים" (גיא 13.12.2026, כמו NewSummariesBanner באפליקציה): פס קטן למעלה בכל מסך חוץ מהסיכומים.
// לחיצה – לעמוד הסיכומים. נעלם לבד אחרי 6 שניות, או ב-✕.
function newSumBanner(n) {
  document.querySelector(".nsb")?.remove();
  const el = document.createElement("div");
  el.className = "nsb"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite");
  el.innerHTML = `<a href="#summaries" aria-label="${n === 1 ? "נוסף סיכום חדש" : `נוספו ${n} סיכומים חדשים`}, לעמוד הסיכומים"><span class="ic" aria-hidden="true">✨</span><span class="tx"><b>${n === 1 ? "נוסף סיכום חדש" : `נוספו ${n} סיכומים חדשים`}</b><small>לעמוד הסיכומים ←</small></span></a><button type="button" aria-label="סגירה">✕</button>`;
  document.body.append(el);
  const bye = () => el.remove();
  el.querySelector("a").onclick = bye; el.querySelector("button").onclick = bye;
  setTimeout(bye, 6000);
}
// אחרי כניסה במסך הכניסה (לא בפתיחת האפליקציה): סנכרון מלא מיד, כמו בפתיחה
addEventListener("clearly-login", () => { ai.loadQuota(); serverSync("login"); adminCheck(); });
// מערכת השעות והמבחנים מהמידע האישי (דרך המחבר) – נכנסים לבד, כל עוד לא שינית אותם בעצמך.
// קורסים שעוד לא במחברות נוספים, כדי שההקלטה תדע לבד לאיזה קורס להיכנס.
// חומרים לכל קורס + קישור לזום (מהמחבר בכרום) – נשמרים במכשיר
async function applyCourseMaterials() {
  const rows = await api.courseMaterials().catch(() => null);
  if (!rows?.length) return;
  const map = {};
  for (const r of rows) map[r.course] = { zoom: r.zoom || "", items: r.items || [], at: r.updated_at };
  await store.putItem({ id: "course-materials", type: "course-materials", map });
  // קורסים מהמודל נכנסים למחברות גם בלי מערכת שעות (למשל בבן-גוריון, שאין לו עדיין חיבור לפורטל).
  // לא מוסיפים "קורסים" שהם בעצם לומדות/הדרכות של המוסד, ולא קורס שהמשתמש מחק בעצמו.
  const p = prefs.get();
  if (!p) return;
  const hidden = p.hiddenCourses || [];
  const notCourse = /הטרדה|harassment|לומדה|הכרת הספרייה|הדרכה לקראת|instructions for|בטיחות ב|safety/i;
  const add = rows.map((r) => r.course).filter((c) => c && !notCourse.test(c) && !(p.courses || []).includes(c) && !hidden.includes(c));
  if (add.length) {
    p.courses = [...(p.courses || []), ...add];
    prefs.set(p);
    social.pushPrefs();   // הקורסים נשלחים גם לשרת (בשביל "אנשים שאולי תכיר/י" ושיתוף קורסים)
    if (["#notebooks", "#home", "", "#summaries", "#record", "#calendar"].includes(location.hash)) route();
  }
}
// קישור הזמנה: ?ref=<שם משתמש>. נשמר עד שנכנסים לחשבון, ואז נשלחת בקשת חברות למי שהזמין/ה (והוא/היא מאשר/ת).
// בכוונה בקשה ולא חברות אוטומטית: אחרת כל אחד היה יכול לצרף את עצמו כחבר של מישהו בלי הסכמה.
// ---------- "יש עדכון לתוסף": חלון שקופץ בכניסה לאפליקציה (עד שהתוסף יהיה בחנות של כרום ויתעדכן לבד) ----------
// הגרסה האחרונה: extension/latest.json באתר. הגרסה אצל המשתמש: מה שהתוסף דיווח לשרת (report_ext).
// מוצג רק למי שחיבר מודל, פעם אחת בכל פתיחה של האפליקציה, עד שהתוסף מעודכן.
const verLt = (a, b) => { const x = String(a || "0").split(".").map(Number), y = String(b || "0").split(".").map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0); } return false; };
const fmtStep = (t) => esc(t).replace(/\[\[(.+?)\]\]/g, '<code dir="ltr">$1</code>');
let extChecked = false;
async function extUpdateCheck() {
  if (extChecked || !api.user() || document.getElementById("extModal")) return;
  extChecked = true;
  try {
    if (!(await api.moodleConnected())) return;   // מי שלא חיבר מודל עוד לא התקין תוסף
    const latest = await (await fetch("extension/latest.json?x=" + Date.now(), { cache: "no-store" })).json();
    const info = await api.myExtInfo(), mine = info?.ext_version || null;
    const storeLink = /^https:\/\/chromewebstore\.google\.com\//.test(latest.store || "");
    if (storeLink) {
      // מעבר לחנות: לכל מי שאין לו עותק מהחנות (לא לפי מספר גרסה). מי שכבר מהחנות – מתעדכן לבד, לא מציגים
      if (info?.ext_store_seen_at && Date.now() - new Date(info.ext_store_seen_at).getTime() < 14 * 864e5) return;
      try { if (Number(localStorage.getItem("ext-store-later")) > Date.now()) return; } catch { /* */ }
    } else {
      if (mine && !verLt(mine, latest.version)) return;
      try { if (sessionStorage.getItem("ext-later") === latest.version) return; } catch { /* */ }
    }
    // קישור לחנות של כרום (מופיע ב-latest.json רק אחרי שהגרסה אושרה שם): מתקינים משם פעם אחת ומאז מתעדכן לבד
    const store = /^https:\/\/chromewebstore\.google\.com\//.test(latest.store || "") ? latest.store : "";
    const desktop = !/iPad|iPhone|Android/i.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
    document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="extModal" role="dialog" aria-labelledby="extT"><div class="card" style="max-width:520px;display:grid;gap:10px">
      ${store ? `<h2 id="extT" style="margin:0">⭐ התוסף של Clearly עכשיו בחנות של כרום</h2>
      <p class="small muted" style="margin:0">מתקינים משם פעם אחת – ומאז כל עדכון מגיע לבד, בלי להוריד קבצים.</p>` : `<h2 id="extT" style="margin:0">🔄 יש עדכון לתוסף של Clearly</h2>
      <p class="small muted" style="margin:0">גרסה <bdi>${esc(latest.version)}</bdi>${mine ? ` (אצלך מותקנת <bdi>${esc(mine)}</bdi>)` : ""}. מה חדש:</p>
      <ul class="tips" style="margin:0">${(latest.notes || []).map((n) => `<li>${esc(n)}</li>`).join("")}</ul>`}
      ${desktop ? "" : '<p class="notice" style="margin:0">💻 את העדכון עושים <b>במחשב</b> שבו מותקן התוסף (בכרום). אפשר לסגור כאן ולעשות את זה כשתגיע/י למחשב.</p>'}
      ${store ? `<section class="soft" style="display:grid;gap:6px"><b>⭐ מעכשיו בלי להוריד קבצים: מתקינים מהחנות של כרום (פעם אחת)</b>
        <ol style="margin:0;padding-inline-start:20px;display:grid;gap:6px"><li><b>מתקינים:</b> הכפתור הכחול ← "הוספה ל-Chrome".</li><li><b>מתחברים:</b> לוחצים על סמל התוסף 🧩, מתחברים עם המייל והסיסמה של Clearly ובוחרים את המודל.</li><li><b>מסירים את הישן:</b> ב-<code dir="ltr">chrome://extensions</code> מסירים את "המחבר של Clearly" שכתוב בו "נטען מתיקייה" (או בחלון של התוסף הישן: "הסרת הגרסה הישנה").</li></ol>
        <p class="small" style="margin:0"><b>מאז כל עדכון מגיע לבד. מה שכבר סוכם לא הולך לאיבוד.</b></p>
      </section>` : `<section class="soft" style="display:grid;gap:6px"><b>איך מעדכנים (במחשב, פעם אחת, כ-2 דקות)</b>
        <ol style="margin:0;padding-inline-start:20px;display:grid;gap:6px">${(latest.steps || []).map((x) => `<li>${typeof x === "string" ? fmtStep(x) : `<b>${esc(x.t)}:</b> ${fmtStep(x.d)}`}</li>`).join("")}</ol>
        ${latest.fix ? `<p class="notice" style="margin:0">${fmtStep(latest.fix)}</p>` : ""}
        ${latest.after ? `<p class="small" style="margin:0"><b>${fmtStep(latest.after)}</b></p>` : ""}
      </section>`}
      <div class="row">${desktop ? (store ? `<a class="btn" href="${esc(store)}" target="_blank" rel="noopener">⭐ התקנה מהחנות של כרום</a>` : `<a class="btn" href="${esc(latest.setup)}" download>⬇️ הורדת חבילת ההתקנה</a>`) : ""}<a class="btn ghost" href="${esc(latest.guide)}" target="_blank" rel="noopener">▶ סרטון: טעינת התוסף והתחברות</a><button class="btn ghost" type="button" id="extLater">אחר כך</button></div>
    </div></div>`);
    // "אחר כך": עדכון רגיל – עד שסוגרים את הלשונית; מעבר לחנות – 3 ימים
    const close = () => { try { if (store) localStorage.setItem("ext-store-later", String(Date.now() + 3 * 864e5)); else sessionStorage.setItem("ext-later", latest.version); } catch { /* */ } document.getElementById("extModal")?.remove(); };
    document.getElementById("extLater").onclick = close;
    document.getElementById("extModal").addEventListener("click", (e) => { if (e.target.id === "extModal") close(); });
    api.track("ext_update_prompt");
  } catch { extChecked = false; /* ננסה בסנכרון הבא */ }
}

async function applyReferral() {
  let ref = null;
  try { ref = localStorage.getItem("clearly-ref"); } catch { return false; }
  if (!ref || !api.user()) return false;
  const done = () => { try { localStorage.removeItem("clearly-ref"); } catch { /* */ } };
  try {
    const p = await api.findUser(ref);
    if (!p || p.id === api.user().id) { done(); return false; }
    const fr = await api.friendships();
    if (fr.some((f) => f.requester === p.id || f.addressee === p.id)) { done(); return false; }
    await api.requestFriend(p.id);
    done();
    toast(`שלחנו בקשת חברות ל${p.full_name}, שהזמינ/ה אותך ל-Clearly`);
    api.track("invite_joined");
    return true;
  } catch { return false; }   // למשל עוד לא אושרה כניסה: ננסה שוב בסנכרון הבא (הקישור נשאר שמור)
}
// מטלות ובחנים שהמחבר מצא במודל (עם מועד) נכנסים ללוח המבחנים וההגשות, ליומן ולמסך הבית.
// עד עכשיו הם הופיעו רק ב"הגשת עבודות", כי היומן קרא רק מה שנשמר במכשיר.
async function applyServerDeadlines() {
  let rows; try { rows = await api.deadlineItems(); } catch { return false; }
  const pad = (n) => String(n).padStart(2, "0");
  const localIso = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const cm = (u) => String(u || "").match(/[?&]id=(\d+)/)?.[1] || "";
  const cur = (await store.getItem("deadlines")) || { id: "deadlines", events: [] };
  const mine = (cur.events || []).filter((e) => !String(e.id).startsWith("srv-"));
  const have = new Set(mine.map((e) => cm(e.url)).filter(Boolean));   // מה שכבר הגיע מ"חיבור אוטומטי" לא כפול
  const srv = (rows || []).filter((r) => r.note && !isNaN(new Date(r.note)) && ["new", "done"].includes(r.status) && !have.has(cm(r.url)))
    .map((r) => ({ id: "srv-" + r.item_key, name: r.kind === "quiz" ? `בוחן · ${r.name}` : r.name, course: r.course, due: localIso(r.note), url: r.url, done: r.status === "done", type: r.kind }));
  srv.sort((p, q) => p.id.localeCompare(q.id));   // סדר קבוע, כדי שההשוואה לא תזהה "שינוי" סתם ולא יהיה רינדור חוזר
  const next = [...mine, ...srv];
  if (JSON.stringify(next) === JSON.stringify(cur.events || [])) return false;
  await store.putItem({ ...cur, id: "deadlines", events: next });
  return true;
}
async function applyUniSchedule() {
  const row = await api.uniSchedule().catch(() => null);
  const p = prefs.get();
  if (!row || !p) return false;
  // משלימים מיקום ומרצה מהאוניברסיטה לשיעורים שחסר להם. רץ תמיד, גם אם העדכון כבר נקלט
  const filled = fillFromUni(p.timetable, row.timetable);
  if (p.uniScheduleAt === row.updated_at) { if (filled) prefs.set(p); return filled; }
  const hidden = p.hiddenCourses || [];
  if (!p.timetableEdited && row.timetable?.length) p.timetable = row.timetable.filter((x) => !hidden.includes(x.course));
  if (!p.examsEdited && row.exams?.length) p.exams = row.exams.filter((x) => !hidden.includes(x.course));
  const add = [...new Set((row.timetable || []).map((x) => x.course))].filter((c) => c && !(p.courses || []).includes(c) && !hidden.includes(c));
  p.courses = [...(p.courses || []), ...add];
  p.uniScheduleAt = row.updated_at;
  prefs.set(p);
  if (add.length) social.pushPrefs();   // קורסים חדשים ממערכת השעות נשלחים גם לשרת
  return true;
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") serverSync("return"); });

// ---------- 📄 העלאת מצגת / PDF -> סיכום אישי ----------
function ownSummaryModal(course) {
  document.getElementById("ownModal")?.remove();
  document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="ownModal" role="dialog" aria-labelledby="ownT"><div class="card" style="max-width:560px;display:grid;gap:10px">
    <h2 id="ownT" style="margin:0">📝 העלאת סיכום שלי · ${esc(course)}</h2>
    <p class="small muted" style="margin:0">סיכום שכתבת בעצמך (וורד, PDF, מצגת או טקסט) נכנס לסיכומים כמו שהוא, בלי AI ובלי מכסה, ומופיע בכל מכשיר.</p>
    <label>כותרת<input type="text" id="myT" maxlength="200" placeholder="למשל: סיכום שיעור 4 – עקומת התמורה"></label>
    <label>הקובץ<input type="file" id="myF" accept=".pdf,.docx,.pptx,.txt,.md,application/pdf"></label>
    <details><summary class="small">או מדביקים את הטקסט כאן</summary><textarea id="myText" rows="7" dir="auto" placeholder="הטקסט של הסיכום…"></textarea></details>
    <div class="row"><button class="btn" type="button" id="myGo">📥 הוספה לסיכומים</button><button class="btn ghost" type="button" id="myNo">ביטול</button></div>
    <p class="small" id="myState" aria-live="polite"></p>
  </div></div>`);
  const m = document.getElementById("ownModal"), close = () => m.remove();
  $("#myNo").onclick = close;
  m.addEventListener("click", (e) => { if (e.target === m) close(); });
  $("#myGo").onclick = async () => {
    const f = $("#myF").files[0], pasted = $("#myText").value.trim();
    if (!f && !pasted) return toast("בחר/י קובץ או הדבק/י טקסט");
    const title = $("#myT").value.trim() || (f ? f.name.replace(/\.[^.]+$/, "") : "הסיכום שלי");
    $("#myGo").disabled = true; $("#myState").textContent = "⏳ שומר…";
    try {
      const md = (f ? await fileToText(f) : pasted).trim();
      if (md.length < 20) throw new Error("לא מצאתי טקסט בקובץ. סיכום בכתב יד? אפשר להוסיף אותו כתמונה במחברת.");
      const id = await api.backupSummary({ ref: "local:mine-" + Date.now(), course, title, md: md.slice(0, 300000), date: new Date().toLocaleDateString("en-CA"), quiz: [] });
      await social.syncSummaries();
      api.track("upload_own_summary");
      close(); toast("✅ הסיכום נוסף");
      location.hash = "#sum-srv-" + id;
    } catch (e) { $("#myState").textContent = "❌ " + e.message; $("#myGo").disabled = false; }
  };
}
studyCtx.ownSummary = (course) => ownSummaryModal(course);

function uploadPage() {
  const courses = prefs.get()?.courses || [], fold = takeFolder();   // מדף קורס: הקורס כבר בחור
  view.innerHTML = `<div class="page" style="max-width:640px">
    <h1 style="font-size:30px">📄 סיכום ממצגת או PDF</h1>
    <p class="muted">מעלים קובץ של שיעור (מצגת מהמודל, PDF, וורד או צילום של הלוח), ומקבלים סיכום אישי לפי איך שאת/ה לומד/ת, עם מבחן קצר בסוף.</p>
    <section class="card" style="display:grid;gap:12px">
      <label>קורס<select id="upC"><option value="">אבחר אחרי הסיכום</option>${courses.map((c) => `<option${fold && c === fold ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></label>
      <label>הקובץ<input type="file" id="upF" accept=".pdf,.pptx,.docx,.txt,.md,image/*,application/pdf"></label>
      <p class="small muted">PDF, מצגת (pptx), וורד (docx), תמונה או טקסט · עד 15MB · עד 5 סיכומים ביום</p>
      <button class="btn" type="button" id="upGo">✨ סכם לי</button>
      <p class="small" id="upState" aria-live="polite"></p>
    </section>
    <p class="small muted">🔒 הקובץ נשלח לסיכום ולא נשמר אצלנו – רק הסיכום נשמר בחשבון שלך. משתמשים רק בחומר שקיבלת כסטודנט/ית בקורס.</p>
  </div>`;
  $("#upGo").onclick = async () => {
    const f = $("#upF").files[0]; if (!f) return toast("בחר/י קובץ");
    $("#upGo").disabled = true; $("#upState").textContent = "⏳ קורא את הקובץ וכותב סיכום… (חצי דקה עד דקה)";
    try {
      const r = await social.upload(f, $("#upC").value || "כללי");
      api.track("upload");
      $("#upState").textContent = "✅ הסיכום מוכן!";
      location.hash = "#sum-srv-" + r.id;
    } catch (e) { $("#upState").textContent = "❌ " + e.message; $("#upGo").disabled = false; }
  };
}

// ---------- Early Access ----------
let isAdmin = false, adminP = null;
// בודקים מול השרת אם המשתמש מנהל (פעם אחת), ומחכים לתשובה לפני שמחליטים להציג את הניהול
function adminCheck() {
  if (isAdmin) return Promise.resolve(true);
  if (!api.user()) return Promise.resolve(false);
  adminP ??= api.amAdmin().then((v) => (isAdmin = v)).catch(() => { adminP = null; return false; });
  return adminP;
}
function waitlistPage() {
  view.innerHTML = `<div class="page" style="max-width:560px;text-align:center;justify-items:center">
    <img src="icons/logo-mark.png" alt="" width="72" height="72">
    <p class="eyebrow">Early Access</p>
    <h1 style="font-size:32px">נרשמת – את/ה ברשימה 🎉</h1>
    <p class="muted">אנחנו פותחים את Clearly בהדרגה, כדי שהכול יעבוד מצוין לכל מי שנכנס. כשיגיע תורך נשלח מייל ל-<b dir="ltr">${esc(api.user()?.email || "")}</b>, ואז פשוט נכנסים.</p>
    <section class="card" id="wlMoodle" style="text-align:right;display:grid;gap:8px;width:100%;border-color:var(--blue)"><p class="small muted" style="margin:0">בודק אם המודל מחובר…</p></section>
    <section class="soft" style="text-align:right;display:grid;gap:6px;width:100%"><b>בינתיים:</b><ul class="tips" style="margin:0"><li>אפשר לקרוא <a href="welcome/">איך Clearly עובד</a>.</li><li>ספר/י לחברים מהכיתה, כדי שגם הם יירשמו.</li></ul></section>
    <div class="row" style="justify-content:center"><button class="btn" type="button" id="wlCheck">בדיקה אם כבר נפתח</button><button class="btn ghost" type="button" id="wlOut">יציאה מהחשבון</button></div>
  </div>`;
  // חיבור למודל כבר בזמן ההמתנה (גיא, 10.12.2026): ככה הוא מאשר מהר יותר, והסיכומים מוכנים כשנפתח.
  // עד שהאפליקציה יוצאת – מהמחשב, עם התוסף. "מחובר" = יש שורה ב-course_materials (כמו בדף האישור).
  const card = $("#wlMoodle");
  const paint = async () => {
    let n = 0; try { n = (await api.courseMaterials()).length; } catch { /* בלי אינטרנט */ }
    const consent = api.aiConsented() ? "" : `<div class="row" style="gap:8px;align-items:center"><span class="small" style="flex:1">כדי שהסיכומים יוכנו כבר עכשיו – צריך לאשר פעם אחת שליחה ל-AI.</span><button class="btn ghost small-btn" type="button" id="wlAi">אישור</button></div>`;
    card.innerHTML = n
      ? `<b style="color:var(--green,#16A34A)">✓ המודל מחובר – ${n} קורסים</b><span class="small muted">${esc(api.profile()?.uni || "")} · הקורסים והסיכומים שלך יחכו לך מוכנים. נעדכן במייל כשנפתח לך הכול.</span>${consent}`
      : `<b>🔗 חבר/י את המודל כבר עכשיו</b><span class="small muted">ככה נאשר אותך מהר יותר, והקורסים שלך יחכו לך מוכנים. עד שהאפליקציה לטלפון יוצאת – מחברים מהמחשב, עם תוסף קטן לכרום (פעם אחת, 2 דקות).</span>
         <div class="row" style="gap:8px"><a class="btn" href="https://clearlyapp.io/guide/" target="_blank" rel="noopener">חיבור למודל</a><a class="btn ghost" href="https://clearlyapp.io/installer/Clearly-setup.zip">הורדת התוסף</a></div>${consent}`;
    const ai = card.querySelector("#wlAi");
    if (ai) ai.onclick = () => api.ensureAiConsent().then(() => { toast("✓ תודה! הסיכומים יוכנו כבר עכשיו"); paint(); }).catch(() => {});
  };
  paint();
  $("#wlCheck").onclick = () => location.reload();
  $("#wlOut").onclick = async () => { await api.signOut(); location.href = "welcome/"; };
}
// קוד מהטלפון לפני דף הניהול (פעם ראשונה בכל מכשיר). השרת עצמו דורש את זה לפני שהוא מחזיר נתוני מנהל.
async function adminMfa() {
  const st = await api.mfaState();
  if (st.ok) return true;
  let factorId = st.factorId, enroll = null;
  if (!factorId) { try { enroll = await api.mfaEnroll(); factorId = enroll.factorId; } catch (e) { view.innerHTML = `<div class="page"><p class="notice alert">לא הצלחתי להתחיל את האימות: ${esc(e.message)}</p></div>`; return false; } }
  view.innerHTML = `<div class="page" style="max-width:460px"><section class="card" style="display:grid;gap:10px">
    <h1 style="font-size:24px;margin:0">🔐 ${enroll ? "הגדרת קוד מהטלפון (פעם אחת)" : "קוד מהטלפון"}</h1>
    ${enroll ? `<ol class="small" style="margin:0;padding-inline-start:18px;display:grid;gap:6px"><li>מתקינים בטלפון <b>Google Authenticator</b> או <b>Microsoft Authenticator</b>.</li><li>באפליקציה: <b>+</b> ← "סריקת קוד QR", וסורקים:</li></ol>
      <img src="${esc(enroll.qr)}" alt="קוד QR להוספת Clearly לאפליקציית האימות" width="200" height="200" style="justify-self:center;background:#fff;padding:8px;border-radius:12px">
      <p class="small muted" style="margin:0">אי אפשר לסרוק? מקלידים את המפתח: <code dir="ltr" style="user-select:all;word-break:break-all">${esc(enroll.secret)}</code></p>
      <p class="small" style="margin:0">3. מקלידים כאן את הקוד שמופיע באפליקציה:</p>`
      : '<p class="small muted" style="margin:0">דף הניהול מוגן: פותחים את אפליקציית האימות ומקלידים את הקוד של Clearly (6 ספרות). במכשיר הזה צריך את זה רק פעם אחת.</p>'}
    <label>הקוד<input id="mfaCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" dir="ltr" placeholder="123456"></label>
    <button class="btn" type="button" id="mfaGo">אישור</button><p class="small" id="mfaErr" role="alert" style="color:var(--red);margin:0"></p>
  </section></div>`;
  $("#mfaCode").focus();
  return new Promise((resolve) => {
    const go = async () => {
      const code = $("#mfaCode").value.replace(/\D/g, "");
      if (code.length !== 6) { $("#mfaErr").textContent = "הקוד הוא 6 ספרות"; return; }
      $("#mfaGo").disabled = true;
      try { await api.mfaVerify(factorId, code); resolve(true); }
      catch (e) { $("#mfaErr").textContent = e.message; $("#mfaGo").disabled = false; $("#mfaCode").select(); }
    };
    $("#mfaGo").onclick = go;
    $("#mfaCode").onkeydown = (e) => { if (e.key === "Enter") go(); };
  });
}
// בדף הבית: אם המוסד של המשתמש מושהה – שורה כתומה (נבדק פעם בשעה, תוצאה נשמרת בזיכרון)
let pausedCache = { at: 0, host: null };
// 🎖️ מילואים: הסטטוס שלי (שמור 10 דקות), השורה בבית, הכרטיס בהגדרות והדף #reservist – כמו האפליקציה (13.12.2026)
var rsvCache = { at: 0, v: null };
async function reservist(force = false) {
  if (force || Date.now() - rsvCache.at > 600e3) rsvCache = { at: Date.now(), v: await api.reservistStatus().catch(() => null) };
  return rsvCache.v;
}
function rsvRow(st) {
  if (!st || (st.state !== "declared" && st.state !== "rejected")) return "";
  const rej = st.state === "rejected";
  return `<a class="h-rsv" href="#reservist"><span class="ic" aria-hidden="true">🎖️</span><span class="tx"><b>${rej ? "טופס המילואים לא אושר" : "עוד לא העלית את אישור המילואים"}</b><small>${rej ? "אפשר להעלות טופס מתוקן" : `נשארו ${api.reservistDaysLeft(st.deadline)} ימים`}</small></span><span class="go">להעלאה</span></a>`;
}
function rsvCard(st) {
  if (!st || st.state === "none") return "";
  return `<a class="rsv-card${st.state === "approved" ? " ok" : ""}" href="#reservist"><b>${st.state === "approved" ? "🎖️ מאומת/ת כמילואימניק/ית" : st.state === "pending" ? "⏳ טופס המילואים בבדיקה" : "🎖️ צריך להעלות טופס מילואים"}</b><span class="small muted">לפרטים ←</span></a>`;
}
async function reservistPage() {
  const st = await reservist(true), state = st?.state || "none", left = api.reservistDaysLeft(st?.deadline);
  const card = (cls, inner) => `<section class="rsv-box ${cls}">${inner}</section>`;
  view.innerHTML = `<div class="page sumf" data-noback>
    <div class="sf-head"><div class="sf-title"><a class="back-btn round" href="#settings" aria-label="חזרה להגדרות" title="חזרה"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></a><h1>🎖️ אישור מילואים</h1></div><p class="sf-sub">הטבה למשרתי מילואים</p></div>
    ${card("", `<h3>${state === "approved" ? "הטבת מילואים · מאושרת" : "הטבת מילואים · עד האישור"}</h3><p class="small muted">${state === "approved" ? "ההטבה שמורה לך. כרגע הכול בחינם." : "כרגע הכול בחינם. אחרי האישור ההטבה שמורה לך."}</p>`)}
    ${state === "approved" ? card("ok", `<h3>🎖️ מאומת/ת כמילואימניק/ית</h3><p class="small muted">עד ${st?.verified_until ? esc(new Date(st.verified_until).toLocaleDateString("he-IL")) : "סוף שנת הלימודים"}. הטופס נמחק מהשרת אחרי הבדיקה.</p>`)
      : state === "pending" ? card("", `<h3>⏳ הטופס נשלח – בבדיקה</h3><p class="small muted">בדרך כלל עד יומיים. נעדכן אותך כשיאושר.</p>`)
      : card("warn", `<h3>${state === "rejected" ? "❌ הטופס לא אושר" : "🎖️ הטבת מילואים – צריך להעלות טופס"}</h3>
        <p class="small muted">${state === "rejected" ? `${st?.reason ? esc(st.reason) + " · " : ""}אפשר להעלות טופס מתוקן.` : `נשארו ${left} ימים להעלות אישור על 15 ימי שירות ומעלה מ-1.1.2025.`}</p>
        ${state !== "rejected" ? `<div class="rsv-bar" aria-hidden="true"><i style="width:${Math.round((left / 30) * 100)}%"></i></div>` : ""}
        <div class="rsv-how"><b class="small">איך מעלים</b>
          <p class="small">1. מורידים "אישור תקופות שירות" מאתר "מילואים בקליק" (או מהיחידה).</p>
          <p class="small">2. <b>מסתירים את מספר תעודת הזהות</b> (אפשר לצלם ולכסות).</p>
          <p class="small">3. מעלים כאן – PDF או צילום.</p>
          <div class="row"><label class="btn" id="rsvUp">📎 העלאת הטופס<input type="file" id="rsvFile" class="vh" accept="application/pdf,image/jpeg,image/png"></label></div>
          <p class="small muted">הטופס נבדק ידנית ונמחק מיד אחרי הבדיקה. נשמר רק "מאומת עד". פרטים ב<a href="/privacy/" target="_blank" rel="noopener">מדיניות הפרטיות</a>.</p></div>`)}
    <p class="small muted">אם לא מעלים טופס תוך חודש, נשארים במסלול הרגיל. אפשר להעלות גם אחר כך.</p>
  </div>`;
  const inp = view.querySelector("#rsvFile");
  if (inp) inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    if (f.size > 10 * 1024 * 1024) { toast("הקובץ גדול מדי (עד 10MB)"); return; }
    const lb = view.querySelector("#rsvUp"); lb.firstChild.textContent = "שולח…"; lb.style.pointerEvents = "none";
    try { await api.reservistSubmit(f); toast("📎 הטופס נשלח לבדיקה"); await reservistPage(); }
    catch (e) { toast(e.message); lb.firstChild.textContent = "📎 העלאת הטופס"; lb.style.pointerEvents = ""; }
  };
}

async function paintMoodlePaused() {
  if (Date.now() - pausedCache.at > 3600e3) pausedCache = { at: Date.now(), host: await api.myMoodlePaused() };
  const host = pausedCache.host; if (!host || location.hash.replace("#", "") !== "home" || view.querySelector(".mpaused")) return;
  let name = host;
  try { const { MOODLES } = await import("./extension/institutions.js"); name = Object.keys(MOODLES).find((n) => { try { return new URL(MOODLES[n]).host === host; } catch { return false; } }) || host; } catch { /* */ }
  const top = view.querySelector(".page .h-top");
  (top ? top : view.querySelector(".page"))?.insertAdjacentHTML(top ? "afterend" : "afterbegin", `<div class="mpaused" role="status">⏸️ <b>החיבור למודל של ${esc(name)} מושהה זמנית.</b> כל מה שכבר יש לך נשאר.</div>`);
}
// 🔌 כיבוי חיבור למודל לפי מוסד (גיא אישר 13.12.2026) – רק למנהל, בהגדרות מתחת ל"🛠️ ניהול".
// כיבוי = האפליקציה והתוסף לא שולחים אף בקשה למודל של המוסד (moodle_enabled בשרת). מה שכבר יש לסטודנטים נשאר.
async function moodleKillBox() {
  const anchor = view.querySelector('.settings a[href="#admin"]'); if (!anchor || view.querySelector(".ks")) return;
  const box = document.createElement("section"); box.className = "card ks"; anchor.after(box);
  const head = `<h2>🔌 חיבור למודל לפי מוסד</h2><p class="why">כיבוי עוצר מיד, מהשרת, כל פנייה של האפליקציה והתוסף למודל של המוסד – בלי גרסה חדשה. הסיכומים והחומרים שכבר יש נשארים. הדלקה מחזירה הכול כרגיל. רק את/ה רואה את זה.</p>`;
  let MOODLES = {};
  try { ({ MOODLES } = await import("./extension/institutions.js")); } catch { /* בלי שמות – מציגים את הכתובת */ }
  const nameOf = (h) => Object.keys(MOODLES).find((n) => { try { return new URL(MOODLES[n]).host === h; } catch { return false; } }) || h;
  const when = (t) => { const d = new Date(t); return `${d.getDate()}.${d.getMonth() + 1} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
  const paint = async () => {
    let rows;
    try { rows = await api.adminMoodleHosts(); }
    catch { box.innerHTML = head + `<p class="small muted">כדי לראות ולשנות: פותחים קודם את <a href="#admin">🛠️ ניהול</a> ומקלידים את הקוד מהטלפון, וחוזרים לכאן.</p>`; return; }
    box.innerHTML = head + (rows.length ? rows.map((r) => `<div class="ksr ${r.off ? "off" : ""}"><div class="t"><b>${esc(nameOf(r.host))}</b><small>${esc(r.host)} · ${r.students} ${r.students === 1 ? "סטודנט/ית" : "סטודנטים"}</small>${r.off ? `<small class="st">כבוי מ-${when(r.updated_at)} · אף בקשה לא נשלחת למודל שלהם</small>` : ""}</div><button class="sw ${r.off ? "off" : ""}" type="button" role="switch" aria-checked="${!r.off}" aria-label="${esc(nameOf(r.host))}: ${r.off ? "כבוי" : "פעיל"}" data-h="${esc(r.host)}"></button></div>`).join("") : '<p class="small muted">עוד אין מוסדות מחוברים.</p>');
    box.querySelectorAll(".sw").forEach((b) => { b.onclick = () => ask(rows.find((r) => r.host === b.dataset.h)); });
  };
  const ask = (r) => {
    if (!r) return;
    const name = nameOf(r.host), off = !r.off;
    document.getElementById("ksModal")?.remove();
    document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="ksModal" role="alertdialog" aria-modal="true" aria-labelledby="ksT"><div class="card" style="max-width:440px;display:grid;gap:10px">
      <h2 id="ksT" style="margin:0;font-size:20px">${off ? `לכבות את החיבור ל${esc(name)}?` : `להדליק שוב את החיבור ל${esc(name)}?`}</h2>
      <p style="margin:0">${off ? `${r.students} ${r.students === 1 ? "סטודנט/ית יפסיק/תפסיק" : "סטודנטים יפסיקו"} לקבל קבצים חדשים, מטלות ומערכת שעות מהמודל, עד שתדליק/י שוב. מה שכבר יש להם נשאר.` : "האפליקציה והתוסף יחזרו לסנכרן את המודל בסנכרון הבא."}</p>
      ${off ? `<p class="small muted" style="margin:0">הם יראו: "החיבור למודל של ${esc(name)} מושהה זמנית. כל מה שכבר יש לך נשאר."</p>` : ""}
      <div class="row"><button class="btn ${off ? "red" : ""}" id="ksYes">${off ? "כן, לכבות" : "כן, להדליק"}</button><button class="btn ghost" id="ksNo">ביטול</button></div></div></div>`);
    const m = document.getElementById("ksModal");
    m.querySelector("#ksNo").onclick = () => m.remove();
    m.querySelector("#ksYes").onclick = async () => {
      m.querySelector("#ksYes").disabled = true;
      try { await api.adminMoodleKill(r.host, off); toast(off ? `⏸️ ${name} כבוי` : `▶️ ${name} פעיל שוב`); }
      catch (e) { toast("לא נשמר: " + e.message); }
      m.remove(); await paint();
    };
  };
  await paint();
}
async function adminPage() {
  if (!(await adminMfa())) return;
  view.innerHTML = '<div class="page"><p class="muted">טוען…</p></div>';
  let r;
  try { r = await api.notifyEmail({ action: "waitlist" }); }
  catch (e) { view.innerHTML = `<div class="page"><p class="notice alert">${esc(e.message)}</p></div>`; return; }
  const list = r.waitlist || [];
  const flags = new Map();
  try { for (const f of await api.adminSignups()) flags.set(f.id, f); } catch { /* בלי סימונים אם הפונקציה עוד לא בשרת */ }
  // הבודקים (מהטופס clearlyapp.io/testers) – לסימון ולכפתור "אשר את כל הבודקים" (10.12.2026)
  const testerMails = new Set();
  const testerIds = new Set();   // בודקים שנרשמו עם Gmail והחשבון עם מייל מוסדי – מזוהים לפי החשבון
  try { for (const t of await api.adminTesters() || []) { testerMails.add(String(t.email || "").toLowerCase()); if (t.user_id) testerIds.add(t.user_id); } } catch { /* */ }
  const isTester = (p) => testerIds.has(p.id) || testerMails.has(String(p.email || "").toLowerCase());
  // כל הפרטים שמילאו בהרשמה (8.12.2026) – אם ה-SQL עוד לא רץ, פשוט לא מוצגים
  const det = new Map();
  try { for (const d of await api.adminWaitlistDetails() || []) det.set(d.id, d); } catch { /* */ }
  const details = (p) => {
    const d = det.get(p.id); if (!d) return "";
    const row = (k, v) => (v ? `<span><b>${k}:</b> ${v}</span>` : "");
    const cs = Array.isArray(d.courses) ? d.courses.filter(Boolean) : [];
    return `<div class="small muted" style="display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:4px">
      ${row("שנה", d.study_year ? esc(api.STUDY_YEARS?.[d.study_year - 1] || String(d.study_year)) : "")}
      ${row("מייל מוסדי", d.uni_email ? `<span dir="ltr">${esc(d.uni_email)}</span>` : "")}
      ${row("אישר/ה את המייל", d.email_confirmed ? "כן" : "עוד לא")}
      ${row("יום הולדת", d.birthday ? new Date(d.birthday).toLocaleDateString("he-IL") : "")}
      ${row("הוזמן/ה על ידי", d.invited_by ? esc(d.invited_by) : "")}
      ${row("קורסים", cs.length ? esc(cs.slice(0, 12).join(" · ")) + (cs.length > 12 ? ` ועוד ${cs.length - 12}` : "") : "")}
      ${row("על עצמו/ה", d.bio ? esc(String(d.bio).slice(0, 140)) : "")}
    </div>`;
  };
  const chip = (ok, yes, no) => `<span class="chip ${ok ? "ok" : ""}">${ok ? "✅ " + yes : no}</span>`;
  const badge = (p) => {
    const f = flags.get(p.id), d = det.get(p.id); if (!f) return "";
    const n = d?.moodle_courses ?? (f.moodle_connected ? "" : 0);
    return ` ${chip(f.domain_ok, "מייל תואם למוסד", p.uni === "אחר" ? "⚠️ מוסד אחר, בדיקה ידנית" : "⚠️ המייל לא תואם למוסד")} ${chip(f.moodle_connected, `מודל ✓${n ? " " + n : ""}`, "מודל ✗")}${d?.signup_source === "app" ? ' <span class="chip">📱 מהאפליקציה</span>' : ""}${isTester(p) ? ' <span class="chip ok">🧪 בודק/ת</span>' : ""}`;
  };
  const good = list.filter((p) => flags.get(p.id)?.domain_ok && flags.get(p.id)?.moodle_connected);
  const testersWaiting = list.filter(isTester);
  const rest = list.filter((p) => !good.includes(p));
  const item = (p) => `<div class="item"><span style="min-width:0;flex:1"><span class="t">${esc(p.full_name)} <span class="small muted" dir="ltr">@${esc(p.username)}</span></span><br><span class="small muted">${esc(p.uni)}${p.degree ? " · " + esc(p.degree) : ""} · <span dir="ltr">${esc(p.email)}</span> · נרשם/ה ב-${new Date(p.created_at).toLocaleDateString("he-IL")}</span>${details(p)}<br>${badge(p)}</span><button class="btn small-btn" type="button" data-ok="${esc(p.id)}">אישור</button></div>`;
  view.innerHTML = `<div class="page" style="max-width:820px">
    <h1 style="font-size:30px">🛠️ ניהול Early Access</h1>
    ${r.smtp ? `<p class="notice">📧 המיילים מוגדרים לצאת מ-<b dir="ltr">${esc(r.from || "")}</b> (תשובות מגיעות ל-clearlyappsupport@gmail.com). כדי לוודא שהם באמת יוצאים: <button class="link" type="button" id="adTest">שליחת מייל בדיקה אליי</button></p>` : '<p class="notice alert"><b>המיילים עוד לא מחוברים.</b> אפשר לאשר אנשים, אבל המייל "Clearly פתוח בשבילך" לא יישלח עד שמוסיפים בשרת את סיסמת האפליקציה של Gmail.</p>'}
    <p class="muted">${list.length} ממתינים. <b>"אישור"</b> פותח את Clearly לאדם אחד ושולח לו מייל. <b>"השקה"</b> פותח לכולם ושולח מייל לכולם.</p>
    <section class="soft" style="display:grid;gap:8px" id="adClass"><h2 style="font-size:20px;margin:0">🎓 הכיתה שלי: לשתף את הסיכומים שלי</h2><p class="small muted" style="margin:0">מי שמסומן רואה את כל הסיכומים שלך (גם חדשים), בלי מכסת AI. מסומן בירוק: אריאל + כלכלה. בודקים ואז לוחצים.</p><p class="small muted">טוען…</p></section>
    <section class="soft" style="display:grid;gap:8px"><h2 style="font-size:20px;margin:0">🔄 עדכון לתוסף</h2><p class="small muted" style="margin:0">שולח לכל המשתמשים המאושרים מייל עם מה חדש בגרסה האחרונה (extension/latest.json), קישור להורדה והוראות, וסרטון ההדרכה. באפליקציה עצמה קופץ להם חלון עדכון לבד.</p>
      <div class="row"><button class="btn ghost" type="button" id="adExtTest">📧 מייל לדוגמה אליי</button><button class="btn" type="button" id="adExtAll">📧 שליחה לכל המשתמשים</button></div>
      <form class="row" id="adExtOneF" style="gap:8px;align-items:end"><label class="field" style="flex:1;min-width:200px;margin:0">או רק לאדם אחד (שם משתמש או מייל)<input id="adExtOne" name="ext-one" dir="ltr" autocomplete="off" placeholder="@username או name@mail.com"></label><button class="btn ghost" type="submit" id="adExtOneB">📧 שליחה רק אליו/ה</button></form></section>
    <div class="row"><button class="btn" type="button" id="adLaunch" ${list.length ? "" : "disabled"}>🚀 השקה: לפתוח לכולם (${list.length}) ולשלוח מייל</button>${testersWaiting.length ? `<button class="btn ghost" type="button" id="adTesters">🧪 אשר את כל הבודקים (${testersWaiting.length})</button>` : ""}</div>
    ${good.length ? `<section class="soft" style="display:grid;gap:10px;border:2px solid #16a34a"><h2 style="font-size:20px;margin:0">✅ אישור נרשמים (${good.length})</h2><p class="small muted" style="margin:0">המייל המוסדי שלהם תואם למוסד שבחרו, והם חיברו את המודל ויש להם קורסים. זה הסימן החזק ביותר שהם סטודנטים אמיתיים.</p><div class="list">${good.map(item).join("")}</div><div class="row"><button class="btn" type="button" id="adApproveGood">✅ אשרו את כולם (${good.length}) ושלחו להם מייל</button></div></section>` : ""}
    <h2 style="font-size:18px;margin:14px 0 6px">${good.length ? "שאר הממתינים" : "ממתינים"} (${rest.length})</h2>
    <div class="list">${rest.map(item).join("") || '<p class="muted">אין אף אחד ברשימת ההמתנה.</p>'}</div>
  </div>`;
  view.querySelectorAll("[data-ok]").forEach((b) => (b.onclick = async () => {
    b.disabled = true; b.textContent = "מאשר…";
    try { const x = await api.notifyEmail({ action: "approve", user_id: b.dataset.ok }); toast(x.mailed ? "✓ אושר ונשלח מייל" : "✓ אושר (המייל לא נשלח)"); adminPage(); }
    catch (e) { toast(e.message); b.disabled = false; b.textContent = "אישור"; }
  }));
  // ממתינים שנרשמו גם בטופס בודקי האפליקציה (לפי המייל) – אישור לכולם בלחיצה, עם מייל "נפתח לך"
  $("#adTesters") && ($("#adTesters").onclick = async (ev) => {
    if (!confirm(`לאשר את ${testersWaiting.length} הבודקים שממתינים ולשלוח להם מייל?`)) return;
    ev.target.disabled = true; let okN = 0, mailed = 0;
    for (const p of testersWaiting) { try { const x = await api.notifyEmail({ action: "approve", user_id: p.id }); okN++; if (x.mailed) mailed++; } catch (e) { toast(e.message); } }
    toast(`✓ אושרו ${okN} בודקים, נשלחו ${mailed} מיילים`); adminPage();
  });
  $("#adApproveGood") && ($("#adApproveGood").onclick = async (ev) => {
    if (!confirm(`לאשר את ${good.length} הנרשמים המאומתים ולשלוח להם מייל?`)) return;
    ev.target.disabled = true; let ok = 0, mailed = 0;
    for (const p of good) { try { const x = await api.notifyEmail({ action: "approve", user_id: p.id }); ok++; if (x.mailed) mailed++; } catch (e) { toast(e.message); } }
    toast(`✓ אושרו ${ok}, נשלחו ${mailed} מיילים`); adminPage();
  });
  // "הכיתה שלי": רשימת המאושרים, וכפתור לשיתוף/ביטול לכל אחד
  const paintClass = async () => {
    const box = $("#adClass"); if (!box) return;
    try {
      const list = await api.adminClassmates();
      const econ = (p) => /אריאל/.test(p.uni || "") && /כלכל/.test(p.degree || "");
      list.sort((a, b) => econ(b) - econ(a));
      box.querySelector("p.small.muted:last-child")?.remove();
      box.insertAdjacentHTML("beforeend", `<div class="list">${list.map((p) => `<div class="item"${econ(p) ? ' style="border-color:#16a34a"' : ""}><span style="min-width:0;flex:1"><span class="t">${esc(p.full_name)} <span class="small muted" dir="ltr">@${esc(p.username)}</span></span><br><span class="small muted">${esc(p.uni || "")}${p.degree ? " · " + esc(p.degree) : ""}${econ(p) ? " · ✅ כלכלה באריאל" : ""}</span></span><button class="btn small-btn ${p.shared ? "ghost" : ""}" type="button" data-cg="${esc(p.id)}" data-on="${p.shared ? "0" : "1"}">${p.shared ? "✓ משותף · ביטול" : "שיתוף הסיכומים שלי"}</button></div>`).join("")}</div>`);
      box.querySelectorAll("[data-cg]").forEach((b) => (b.onclick = async () => {
        b.disabled = true;
        try { await api.adminSetClassGrant(b.dataset.cg, b.dataset.on === "1"); toast(b.dataset.on === "1" ? "✓ הסיכומים שלך משותפים" : "השיתוף בוטל"); box.querySelector(".list")?.remove(); paintClass(); }
        catch (e) { toast(e.message); b.disabled = false; }
      }));
    } catch (e) { box.insertAdjacentHTML("beforeend", `<p class="notice alert">${esc(e.message)}</p>`); }
  };
  paintClass();
  $("#adExtTest").onclick = async () => {
    try { const x = await api.notifyEmail({ action: "ext_update", test: true }); toast(`✓ נשלח מייל לדוגמה (גרסה ${x.version}) ל-${x.to}`); } catch (e) { toast(e.message); }
  };
  // מייל העדכון רק לאדם אחד (למשל מי שנתקע בהתקנה)
  $("#adExtOneF").onsubmit = async (ev) => {
    ev.preventDefault();
    const who = $("#adExtOne").value.trim();
    if (!who) { toast("כתוב/י שם משתמש או מייל"); $("#adExtOne").focus(); return; }
    if (!confirm(`לשלוח את מייל עדכון התוסף רק ל-${who}?`)) return;
    const b = $("#adExtOneB"); b.disabled = true; b.textContent = "שולח…";
    try { const x = await api.notifyEmail({ action: "ext_update", to_user: who }); toast(`✓ נשלח ל-${x.name || who} (${x.to}), גרסה ${x.version}`); $("#adExtOne").value = ""; }
    catch (e) { toast(e.message === "no_user" ? `לא מצאתי משתמש "${who}"` : e.message === "no_email" ? "למשתמש הזה אין מייל" : e.message); }
    b.disabled = false; b.textContent = "📧 שליחה רק אליו/ה";
  };
  $("#adExtAll").onclick = async (ev) => {
    if (!confirm("לשלוח לכל המשתמשים המאושרים מייל על עדכון התוסף?")) return;
    ev.target.disabled = true; ev.target.textContent = "שולח…";
    try { const x = await api.notifyEmail({ action: "ext_update" }); toast(`✓ נשלחו ${x.sent} מיילים על גרסה ${x.version}${x.failed ? ` (${x.failed} נכשלו)` : ""}`); }
    catch (e) { toast(e.message); }
    ev.target.disabled = false; ev.target.textContent = "📧 שליחה לכל המשתמשים";
  };
  $("#adTest") && ($("#adTest").onclick = async () => {
    try { const x = await api.notifyEmail({ action: "test" }); toast(`✓ נשלח מייל בדיקה ל-${x.to}`); } catch (e) { toast(e.message); }
  });
  $("#adLaunch").onclick = async () => {
    if (!confirm(`לפתוח את Clearly לכל ${list.length} הממתינים ולשלוח לכולם מייל?`)) return;
    $("#adLaunch").disabled = true; $("#adLaunch").textContent = "פותח ושולח…";
    try { const x = await api.notifyEmail({ action: "launch" }); toast(`🚀 נפתח ל-${x.approved}, נשלחו ${x.mailed} מיילים`); adminPage(); }
    catch (e) { toast(e.message); $("#adLaunch").disabled = false; }
  };
}

// ---------- 🔗 חיבור למודל: תוסף לכרום במחשב ----------
function connectPage() {
  view.innerHTML = `<div class="page" style="max-width:680px">
    <h1 style="font-size:30px">🔗 חיבור למודל</h1>
    <p class="muted">עושים את זה <b>פעם אחת, במחשב</b> (כ-3 דקות). אחר כך הסיכומים, המטלות ומערכת השעות מגיעים לבד – גם לאייפד.</p>
    <section class="card ios-install">
      <h2>📲 באייפון ובאייפד: מתקינים את Clearly כמו אפליקציה</h2>
      <ol class="steps big-steps">
        <li>פותחים את <b dir="ltr">clearlyapp.io</b> ב-<b>Safari</b>.</li>
        <li>לוחצים על <b>כפתור השיתוף</b> <span aria-hidden="true">(ריבוע עם חץ למעלה ⬆️)</span>.</li>
        <li>גוללים ובוחרים <b>"הוסף למסך הבית"</b>, ואז <b>"הוסף"</b>.</li>
      </ol>
      <p class="small muted">מעכשיו Clearly נפתחת מהמסך הראשי, במסך מלא, בדיוק כמו אפליקציה.</p>
    </section>
    <p><a class="btn" href="guide/" target="_blank" rel="noopener">🎬 סרטון הדרכה קצר (דקה וחצי)</a></p>
    <section class="card" style="display:grid;gap:12px">
      <ol class="steps big-steps">
        <li><b>מורידים את התוסף:</b><br><a class="btn" href="extension/sikumon-connector.zip" download style="margin-top:6px">⬇️ הורדת התוסף</a><br><span class="small muted">יורד קובץ בשם sikumon-connector.zip</span></li>
        <li><b>פותחים את הקובץ:</b> בתיקיית "הורדות", לוחצים על הקובץ <b>בכפתור הימני של העכבר</b> ← <b>"חלץ הכול"</b> ← <b>"חלץ"</b>. נוצרת תיקייה רגילה.</li>
        <li><b>נכנסים לדף התוספים של כרום:</b> מעתיקים את הכתובת, מדביקים בשורת הכתובת למעלה, ולוחצים Enter.<br><span class="row" style="margin-top:6px"><code dir="ltr">chrome://extensions</code><button class="btn ghost small-btn" type="button" id="cpExt">📋 העתקה</button></span></li>
        <li><b>מדליקים את המתג "מצב פיתוח"</b> (Developer mode) – בפינה העליונה של הדף.</li>
        <li><b>לוחצים "טעינת פריט לא ארוז"</b> (Load unpacked), בוחרים את התיקייה מצעד 2, ולוחצים "בחירת תיקייה".</li>
        <li><b>מתחברים:</b> לוחצים על סמל הפאזל 🧩 למעלה בכרום ← "המחבר של Clearly" ← מתחברים עם <b>אותו מייל וסיסמה של Clearly</b>.</li>
        <li><b>בוחרים את המוסד שלך</b> מהרשימה ← "שמירה" ← "פתיחת המודל", ומתחברים למודל כרגיל. מוסד אחר? בוחרים "מוסד אחר" ומדביקים את הכתובת שמופיעה למעלה כשאת/ה בתוך המודל.</li>
      </ol>
      <p class="notice">✅ <b>זהו!</b> מעכשיו הכול מגיע לבד. כשהמחשב דלוק וכרום פתוח, התוסף בודק את המודל כל כמה שעות.</p>
    </section>
    <p class="small muted">🔒 התוסף לא רואה ולא שומר את הסיסמה שלך למודל. נתקעת? כתוב/י ל-<a href="mailto:clearlyappsupport@gmail.com">clearlyappsupport@gmail.com</a> ונעזור. אין מחשב? אפשר תמיד <a href="#upload">להעלות מצגת</a> מהאייפד.</p>
  </div>`;
  $("#cpExt").onclick = async () => { try { await navigator.clipboard.writeText("chrome://extensions"); toast("הועתק ✓ עכשיו מדביקים בשורת הכתובת"); } catch { toast("סמן/י את הכתובת והעתק/י אותה ידנית"); } };
}
const assistant = initAssistant({ store, esc, ai, prefs });
settings.applyUI();
// מסירים את "קורס כללי" הישן (ברירת מחדל מגרסאות קודמות) – אם אין בו שיעורים
(async () => {
  const p = prefs.get(); if (!p?.courses?.includes("קורס כללי")) return;
  if ((await store.listLessons()).some((l) => l.course === "קורס כללי")) return;
  p.courses = p.courses.filter((c) => c !== "קורס כללי"); prefs.set(p);
})().catch(() => {});
// חזרה דף אחד אחורה: אם נכנסו ישר לדף (בלי היסטוריה באפליקציה) – לבית
let navDepth = 0, goingBack = false, curTab = "home", renderFriendsAnchor = false, prevHash = "", prevHashCur = "";
window.addEventListener("hashchange", () => { if (goingBack) { navDepth = Math.max(0, navDepth - 1); goingBack = false; } else navDepth++; });
// "חזרה": מתוך דף פנימי – לדף הראשי של אותה לשונית (למשל מסיכום -> לכל הסיכומים). מדף ראשי של לשונית – לבית.
// כפתור החזרה (העיגול). מסך שמצייר את עצמו מחדש בלי לעבור בניווט (למשל "סימון הכול כנקרא" בהודעות)
// היה מאבד אותו – לכן גם אחרי ציור מחדש מחזירים אותו (באג 9.12.2026).
const BACK_BTN = '<button class="back-btn round" type="button" aria-label="חזרה לדף הקודם" title="חזרה"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>';
new MutationObserver(() => {
  const hash = location.hash.slice(1) || "home";
  if (hash === "home" || hash.startsWith("lesson-") || !api.user()) return;
  const pg = view.querySelector(".page") || view.querySelector(".nb-main") || view.querySelector(".nb");   // כמו בניווט
  if (!pg || pg.hasAttribute("data-noback") || view.querySelector(".back-btn")) return;
  pg.insertAdjacentHTML("afterbegin", BACK_BTN);
  pg.querySelector(":scope > .back-btn.round").onclick = goBack;
}).observe(view, { childList: true });

// נכנסו לדף מהתראה ← כל כפתור "חזרה" בדף (גם קישורי חזרה של מסכים מסוימים) מחזיר לרשימת ההתראות, לאותו מקום (גיא 17.12.2026)
function backToInbox() {
  try {
    const b = JSON.parse(sessionStorage.getItem("clearly-back-inbox") || "null");
    sessionStorage.removeItem("clearly-back-inbox");
    if (b && b.to === (location.hash.slice(1) || "home")) { sessionStorage.setItem("clearly-back-inbox-y", JSON.stringify(b.y || 0)); location.hash = "#inbox"; return true; }
  } catch { /* */ }
  return false;
}
document.addEventListener("click", (e) => {
  if (e.target.closest?.(".back-btn") && backToInbox()) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
function goBack() {
  const h = (location.hash.slice(1) || "home").split("?")[0];
  if (/^profile-(posts|liked|saved)$/.test(h)) { location.hash = "#settings-account"; return; }
  if (h === "social-friends") { location.hash = prevHash === "profile" ? "#profile" : "#home"; return; }
  location.hash = h === curTab ? "#" + (MERGED[curTab] || "home") : curTab === "home" || !curTab ? "#home" : "#" + curTab;
}
const planner = initPlanner({ view, $, esc, toast, prefs, store, extras, study, lessonForToday, rerender: () => route() });
// 📸 צילום הלוח ← סיכום (15.12.2026)
const board = initBoard({ api, esc, toast, prefs, planner, mdToHtml });
studyCtx.boardExtras = (page, s) => board.summaryExtras(page, s);
// הודעות: בודקים בפתיחה, אחרי סנכרון, וכל 10 דקות
async function refreshInbox() { try { const f = await planner.refresh(); if (f.length && location.hash !== "#inbox" && api.profile()?.access !== "waitlist") toast(`🔔 ${f[0].title}${f.length > 1 ? ` (+${f.length - 1})` : ""}`); } catch (e) { logError("inbox", e); } }
setTimeout(async () => { await refreshInbox(); morningPopup(); }, 2500);

// ☀️ פעם ביום, בכניסה הראשונה: חלון "מה עושים היום" (מההודעה של סוכן הבוקר)
async function morningPopup() {
  const p = prefs.get(); if (!p) return;
  const today = new Date().toLocaleDateString("en-CA");
  if (p.briefShown === today || document.getElementById("briefModal")) return;
  const m = ((await store.getItem("pack-messages"))?.items || []).find((x) => x.id === "brief-" + today);
  if (!m) return;
  p.briefShown = today; prefs.set(p);
  document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="briefModal" role="dialog" aria-labelledby="briefT"><div class="card brief-card">
    <h2 id="briefT">${m.icon || "☀️"} ${esc(m.title)}</h2><article class="md-body">${ai.miniMd(m.md || "")}</article>
    <div class="row"><button class="btn" id="briefOk">יאללה, מתחילים 💪</button><a class="btn ghost" href="#inbox" id="briefInbox">לכל ההודעות</a></div></div></div>`);
  const close = async () => {
    document.getElementById("briefModal")?.remove();
    const box = await planner.inboxStore(); box.items.forEach((x) => x.id === "pm-" + m.id && (x.read = true)); await store.putItem(box); planner.paintBadge(box);
  };
  $("#briefOk").onclick = close; $("#briefInbox").onclick = close;
}
setInterval(refreshInbox, 10 * 60e3);
window.addEventListener("hashchange", route);
// אזהרה לפני סגירה באמצע הקלטה
window.addEventListener("beforeunload", (e) => { if (recorder?.running) { e.preventDefault(); e.returnValue = ""; } });
// אם האפליקציה נסגרה באמצע הקלטה בפעם הקודמת, מסמנים אותה כנקטעה ואז מציגים
// שמירה לפני יציאה מהאפליקציה (באייפד: מעבר לאפליקציה אחרת)
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushLesson(true); });
window.addEventListener("pagehide", () => flushLesson());
// חזרה מההתחברות ל-OpenRouter: מחליפים את הקוד במפתח של המשתמש
ai.finishOpenRouterLogin().then((k) => k && toast("OpenRouter חובר ✓ בחר/י מודל")).catch((e) => toast(e.message));
recoverOrphans().then(migrateRecordings).catch(() => {})
  .then(() => api.init().catch((e) => logError("api.init", e)))
  .then(() => { social.restorePrefs(); api.touch(); ai.loadQuota(); serverSync(true); adminCheck(); })
  .finally(async () => { await route(); if (api.isRecovery()) social.newPasswordModal(); });
let lastAutoSync = 0;
async function autoSync() {
  if (!study.getCode() || Date.now() - lastAutoSync < 10 * 60e3 || editingLesson || recorder?.running) return;
  lastAutoSync = Date.now();
  try {
    const r = await study.syncNow();
    refreshInbox().then(morningPopup);
    if (r?.fresh && ["#home", "#summaries", "#quizzes", "#notebooks", "#calendar", "#deadlines", "#inbox", ""].includes(location.hash)) { route(); toast("עודכן מהמודל"); }
  } catch { /* בלי אינטרנט – ננסה בפעם הבאה */ }
}
setTimeout(autoSync, 1500);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") autoSync(); });

try { const r = new URLSearchParams(location.search).get("ref"); if (r && /^[a-z0-9_.]{2,30}$/i.test(r)) localStorage.setItem("clearly-ref", r.toLowerCase()); } catch { /* בלי אחסון – אין הזמנה */ }
const APP_VERSION = "112";
if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((reg) => {
    reg.update();
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update(); });
  });
  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (reloading) return;
    if (recorder?.running || editingLesson) { toast("יש גרסה חדשה – היא תיכנס בפעם הבאה שתפתח/י את האפליקציה"); return; }
    reloading = true; location.reload();
  });
}
// בלי מספר גרסה בממשק (גיא, 25.11.2026) – המספר רק בקוד, כדי שהאפליקציה תתעדכן ברענון
