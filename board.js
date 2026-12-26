// 📸 צילום הלוח ← סיכום (15.12.2026, 1:1 כמו board.tsx + lessonExtras.ts + LessonExtrasView.tsx באפליקציה).
// תפריט ← "צילום הלוח" ← מצלמים (בטלפון: המצלמה; במחשב: בחירת קובץ) ← ה-AI מסביר ← "📥 להכניס לסיכום" או "סגור".
// נכנס רק לסיכום של השיעור הנכון: לפי השעה ומערכת השעות (שיעור עכשיו מ-10 דק' לפני, או שהסתיים לפני עד 30 דק'),
// אחרת בוחרים קורס (השיעור של היום). נשמר בתיקייה הפרטית notebooks/<uid>/lesson-extras/<date>_<hash>.json –
// אותו קובץ בדיוק כמו באפליקציה. בסיכום של השיעור: הצילומים, "✍️ מהמחברת שלך" (מה שהאפליקציה סיכמה), ו"📸 סיכום תמונות".
import { courseKey } from "./search-he.js";
import { openSheet } from "./sheet.js";

export function initBoard(ctx) {
  const { api, esc, toast, prefs, planner, mdToHtml } = ctx;
  const PHOTO_MAX = 1600;
  const DAY = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];
  const key = (d) => d.toLocaleDateString("en-CA");
  const shortDay = (k) => { const d = new Date(`${k}T00:00`); return `יום ${DAY[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}`; };
  const shortDate = (k) => { const d = new Date(`${k}T00:00`); return `${d.getDate()}.${d.getMonth() + 1}`; };
  // FNV-1a (base36) של courseKey – אותו שם קובץ כמו באפליקציה
  const hash = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); };
  const fileOf = (course, date) => `${date}_${hash(courseKey(course))}.json`;
  const cache = new Map();   // date|courseKey → {…} / null
  const ck = (course, date) => `${date}|${courseKey(course)}`;

  async function load(course, date) {
    const k = ck(course, date);
    if (cache.has(k)) return cache.get(k);
    const x = await api.extrasGet(fileOf(course, date));
    cache.set(k, x); return x;
  }
  async function save(x) { cache.set(ck(x.course, x.date), x); await api.extrasPut(fileOf(x.course, x.date), x); }
  async function fresh(course, date) { cache.delete(ck(course, date)); return (await load(course, date)) || { v: 1, course, date, photos: [] }; }
  async function addPhoto(course, date, p) { const x = await fresh(course, date); await save({ ...x, photos: [...x.photos, { ...p, id: "p" + Date.now().toString(36), at: new Date().toISOString() }] }); }
  async function removePhoto(course, date, id) { const x = await fresh(course, date); await save({ ...x, photos: x.photos.filter((p) => p.id !== id) }); }

  const mins = (t) => { const [h, m] = String(t || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
  // השיעור של הצילום: עכשיו (מ-10 דקות לפני), או שהסתיים לפני עד 30 דקות
  async function lessonAt(at) {
    const day = new Date(at); day.setHours(0, 0, 0, 0);
    const today = (await planner.eventsBetween(day, day)).filter((e) => e.kind === "lesson" && e.date === key(at));
    const m = at.getHours() * 60 + at.getMinutes();
    const now = today.find((e) => m >= mins(e.time) - 10 && m < mins(e.end || e.time));
    if (now) return now;
    const ended = today.filter((e) => m >= mins(e.end || e.time) && m < mins(e.end || e.time) + 30);
    return ended[ended.length - 1] || null;
  }
  // השיעור של סיכום: אותו קורס, השיעור האחרון ב-7 הימים שעד יצירת הסיכום
  async function lessonOfSummary(course, createdAt) {
    const made = new Date(createdAt); if (Number.isNaN(made.getTime())) return null;
    const from = new Date(made); from.setDate(from.getDate() - 7); from.setHours(0, 0, 0, 0);
    const k = courseKey(course);
    const ls = (await planner.eventsBetween(from, made)).filter((e) => e.kind === "lesson" && courseKey(e.course) === k && e.date <= key(made));
    return ls.length ? ls[ls.length - 1].date : null;
  }

  // צד ארוך עד 1600px, JPEG 0.7 – קריא ל-AI וקטן לשמירה
  function shrink(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const s = Math.min(1, PHOTO_MAX / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", 0.7));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("לא הצלחתי לפתוח את התמונה")); };
      img.src = url;
    });
  }

  // ---------- המסך של צילום הלוח ----------
  function open() {
    const input = document.createElement("input");
    input.type = "file"; input.accept = "image/*"; input.setAttribute("capture", "environment"); input.hidden = true;
    document.body.append(input);
    input.onchange = async () => { const f = input.files?.[0]; input.remove(); if (f) run(f); };
    input.addEventListener("cancel", () => input.remove());
    input.click();
  }
  async function run(file) {
    const back = document.activeElement;
    const at = new Date();
    let src = null, phase = { t: "loading" }, picked = null, auto = null, busy = false;
    const courses = [...new Set([...(prefs.get().timetable || []).map((s) => s.course), ...(prefs.get().courses || [])].filter(Boolean))];
    document.body.insertAdjacentHTML("beforeend", `<div class="board" id="boardV" role="dialog" aria-modal="true" aria-labelledby="bdPill">
      <div class="bd-top"><span class="bd-pill" id="bdPill">📸 צילום הלוח</span><button type="button" class="bd-x" id="bdX" aria-label="סגירה">✕</button></div>
      <div class="bd-scroll"><img class="bd-img" id="bdImg" alt="הצילום של הלוח" hidden><div id="bdCard" aria-live="polite"></div></div></div>`);
    document.documentElement.classList.add("sheet-open");
    const V = document.getElementById("boardV"), card = document.getElementById("bdCard");
    const leave = () => { V.remove(); document.documentElement.classList.remove("sheet-open"); removeEventListener("keydown", key2, true); back?.focus?.(); };
    const close = () => { toast("נסגר · הצילום לא נשמר"); leave(); };
    const key2 = (e) => {
      if (!V.isConnected) return;
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key !== "Tab") return;
      const f = [...V.querySelectorAll("button:not([disabled]),a[href]")]; const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1]?.focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0]?.focus(); }
    };
    addEventListener("keydown", key2, true);
    document.getElementById("bdX").onclick = close;
    document.getElementById("bdX").focus();
    const lesson = () => (auto ? { course: auto.course, date: auto.date } : picked ? { course: picked, date: key(at) } : null);
    const hhmm = `${String(at.getHours()).padStart(2, "0")}:${String(at.getMinutes()).padStart(2, "0")}`;
    const paint = () => {
      const L = lesson();
      document.getElementById("bdPill").textContent = L ? `📸 ${L.course} · ${shortDay(L.date)}` : "📸 צילום הלוח";
      if (phase.t === "loading") { card.innerHTML = `<div class="bd-card bd-load"><span class="spin" aria-hidden="true"></span><b>✨ מסכמים ומסבירים את הצילום…</b></div>`; return; }
      if (phase.t === "error") {
        card.innerHTML = `<div class="bd-card"><p>${esc(phase.msg)}</p>${!phase.consent && !phase.unreadable && src ? '<button type="button" class="btn" id="bdRetry">לנסות שוב</button>' : ""}<button type="button" class="btn ghost" id="bdAgain">↺ צילום מחדש</button></div>`;
        document.getElementById("bdRetry") && (document.getElementById("bdRetry").onclick = () => explain());
        document.getElementById("bdAgain").onclick = () => { leave(); open(); };
        return;
      }
      const ex = phase.ex;
      card.innerHTML = `<div class="bd-card">
        ${ex.title ? `<h2>✨ ${esc(ex.title)}</h2>` : ""}
        <p><b class="bd-k">בקצרה: </b>${esc(ex.text)}</p>
        ${ex.board ? `<p class="bd-board">✍️ על הלוח: ${esc(ex.board)}</p>` : ""}
        ${ex.missing ? `<p class="small muted">⚠️ לא נקרא: ${esc(ex.missing)}</p>` : ""}
        ${L ? `<div class="bd-where"><p>להכניס לסיכום של <b>${esc(L.course)} · ${shortDay(L.date)}</b>?${auto ? ` (לפי השעה ${hhmm} ומערכת השעות שלך)` : ""}</p>${auto ? "" : '<button type="button" class="link" id="bdSwap">החלפת קורס</button>'}</div>`
          : `<div class="bd-where"><p id="bdQ">אין עכשיו שיעור במערכת השעות. לאיזה קורס זה שייך? (השיעור של היום)</p><div class="bd-courses" role="group" aria-labelledby="bdQ">${courses.map((c, i) => `<button type="button" class="bd-c" data-i="${i}">${esc(c)}</button>`).join("") || '<span class="small muted">עוד אין קורסים. אחרי החיבור למודל הם יופיעו כאן.</span>'}</div></div>`}
        <div class="bd-btns"><button type="button" class="btn" id="bdAdd" ${!L || busy ? "disabled" : ""}>${busy ? "שומר…" : "📥 להכניס לסיכום"}</button><button type="button" class="btn ghost" id="bdClose">סגור</button></div></div>`;
      card.querySelectorAll(".bd-c").forEach((b) => (b.onclick = () => { picked = courses[+b.dataset.i]; paint(); document.getElementById("bdAdd")?.focus(); }));
      document.getElementById("bdSwap") && (document.getElementById("bdSwap").onclick = () => { picked = null; paint(); card.querySelector(".bd-c")?.focus(); });
      document.getElementById("bdClose").onclick = close;
      document.getElementById("bdAdd").onclick = async () => {
        const L2 = lesson(); if (!L2 || busy) return;
        busy = true; paint();
        try { await addPhoto(L2.course, L2.date, { src, title: ex.title, text: ex.text, board: ex.board, ...(ex.missing ? { missing: ex.missing } : {}) }); api.track?.("board_add"); toast(`📥 נכנס לסיכום של ${L2.course} · ${shortDay(L2.date)}`); leave(); }
        catch (e) { busy = false; paint(); toast("לא הצלחתי לשמור. בדוק/י את החיבור ונסה/י שוב" + (e?.message ? ` (${e.message})` : "")); }
      };
    };
    const explain = async () => {
      phase = { t: "loading" }; paint();
      try {
        const j = await api.askVision({ kind: "board", images: [src], course: lesson()?.course || "" });
        phase = { t: "ready", ex: { title: String(j.title || ""), text: String(j.text || ""), board: String(j.board || ""), missing: String(j.missing || "") } };
      } catch (e) { phase = { t: "error", msg: e.message || "משהו השתבש", consent: e.code === "ai_consent_required", unreadable: e.code === "unreadable" }; }
      paint();
    };
    paint();
    try {
      src = await shrink(file);
      const im = document.getElementById("bdImg"); im.src = src; im.hidden = false;
      auto = await lessonAt(at).catch(() => null);
      await explain();
    } catch (e) { phase = { t: "error", msg: e.message || "משהו השתבש", consent: false }; paint(); }
  }

  // ---------- בתוך סיכום של שיעור: הצילומים, "✍️ מהמחברת שלך", ו"📸 סיכום תמונות" ----------
  async function summaryExtras(page, s) {
    if (!s?.course || s.demo || !api.user?.()) return;
    const date = await lessonOfSummary(s.course, s.created_at || s.createdAt || s.date);
    if (!date) return;
    let x; try { x = await load(s.course, date); } catch { return; }
    if (!page.isConnected) return;
    page.querySelector(".lx-wrap")?.remove(); page.querySelector("#lxPhotos")?.remove();
    const photos = x?.photos || [], nbMd = x?.notebook?.md;
    if (!photos.length && !nbMd) return;
    const fig = (p) => `<figure class="lx-fig"><img src="${esc(p.src)}" alt="${esc(p.title || "צילום של הלוח")}" loading="lazy">
      <figcaption><b>📸 מהלוח בשיעור ${shortDate(date)}${p.title ? `: ${esc(p.title)}` : ""}</b><p><b class="bd-k">מה קורה כאן: </b>${esc(p.text)}</p>${p.board ? `<p class="bd-board">✍️ מה שהיה כתוב בלוח: ${esc(p.board)}</p>` : ""}${p.missing ? `<p class="small muted">⚠️ לא נקרא: ${esc(p.missing)}</p>` : ""}</figcaption></figure>`;
    // 18.12.2026: מתחת לשקפים / לטקסט (מקום משותף לשתי התצוגות); בדפים ישנים – בתוך הסיכום
    (page.querySelector(".vzs-extras") || page.querySelector(".md-body"))?.insertAdjacentHTML("beforeend", `<div class="lx-wrap">${photos.map(fig).join("")}${nbMd ? `<section class="lx-nb"><h2>✍️ מהמחברת שלך · ${shortDate(date)}</h2><p class="small muted">מה שכתבת והקלדת במחברת של השיעור, מסוכם ונכנס לכאן</p><div class="md-body">${mdToHtml(nbMd)}</div></section>` : ""}</div>`);
    if (photos.length) {
      page.querySelector("#sumPdf")?.insertAdjacentHTML("afterend", '<button class="btn ghost" id="lxPhotos" type="button" aria-haspopup="dialog">📸 סיכום תמונות</button>');
      page.querySelector("#lxPhotos").onclick = () => photoSheet(s, date, page);
    }
  }
  // לאן הפוקוס חוזר: "📸 סיכום תמונות", ואם כבר אין תמונות – כותרת הסיכום
  const backTo = (page) => page.querySelector("#lxPhotos") || ((h) => (h?.setAttribute("tabindex", "-1"), h))(page.querySelector("h1"));
  function photoSheet(s, date, page) {
    const x = cache.get(ck(s.course, date)); const photos = x?.photos || [];
    openSheet({ title: `📸 התמונות מהשיעור (${photos.length})`, handleFirst: true, html: `<div class="lx-grid">${photos.map((p) => `<button type="button" class="lx-th" data-id="${esc(p.id)}" aria-label="פתיחת התמונה: ${esc(p.title || "צילום של הלוח")}"><img src="${esc(p.src)}" alt=""><span>${esc(p.title || "צילום של הלוח")}</span></button>`).join("") || '<p class="muted">עוד אין צילומים לשיעור הזה. מצלמים מהתפריט ← ״צילום הלוח״.</p>'}</div>`,
      opener: () => backTo(page),
      onOpen: (body, close) => body.querySelectorAll(".lx-th").forEach((b) => (b.onclick = () => {
        const p = photos.find((q) => q.id === b.dataset.id); if (!p) return;
        close(false);
        openSheet({ title: `📸 ${p.title || "צילום של הלוח"}`, cls: "lx-big", opener: () => backTo(page), html: `<img class="lx-bigimg" src="${esc(p.src)}" alt="${esc(p.title || "צילום של הלוח")}"><p>${esc(p.text)}</p>${p.missing ? `<p class="small muted">⚠️ לא נקרא: ${esc(p.missing)}</p>` : ""}<p class="small muted">${esc(s.course)} · ${shortDate(date)}</p><div class="bd-btns" id="lxDelBox"><button type="button" class="btn ghost" id="lxDel">🗑️ מחיקת התמונה</button></div>`,
          onOpen: (b2, close2) => { b2.querySelector("#lxDel").onclick = () => {
            b2.querySelector("#lxDelBox").innerHTML = '<button type="button" class="btn danger" id="lxYes">למחוק</button><button type="button" class="btn ghost" id="lxNo">ביטול</button>';
            b2.querySelector("#lxYes").focus();
            b2.querySelector("#lxNo").onclick = () => { close2(false); photoSheet(s, date, page); };   // חזרה לרשימת התמונות
            b2.querySelector("#lxYes").onclick = async () => {
              try { await removePhoto(s.course, date, p.id); toast("🗑️ התמונה נמחקה"); close2(false); await summaryExtras(page, s); (backTo(page))?.focus(); }
              catch (e) { toast("לא הצלחתי למחוק: " + (e?.message || e)); }
            };
          }; } });
      })) });
  }

  return { open, summaryExtras, lessonAt, lessonOfSummary, fileOf };
}
