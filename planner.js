// יומן הסמסטר (שיעורים בירוק בהיר, הגשות בכתום, מבחנים באדום),
// ותיבת הודעות באפליקציה במקום מיילים: תזכורות למבחנים ולהגשות, סיכומים חדשים, חדש במודל, וסיכום שבועי.

import { takeFolder, inFolder } from "./folders.js";
import { matchCourse } from "./uni-merge.js";
import { openSheet, centerOnOpen } from "./sheet.js";

export function initPlanner(ctx) {
  const { view, $, esc, toast, prefs, store, extras, study } = ctx;
  const DAY = 864e5;
  const daysTo = (iso) => { const t = new Date(iso); if (t < Date.now()) return -1; const a = new Date(t), b = new Date(); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); return Math.round((a - b) / DAY); };   // ימים לפי לוח השנה; מה שכבר עבר = -1
  const key = (d) => d.toLocaleDateString("en-CA");
  const DAYS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];
  const semester = () => ({ start: "2026-10-18", end: "2027-01-29", ...(prefs.get().semester || {}) });

  // כל האירועים ביום מסוים: שיעורים לפי מערכת השעות (בתוך הסמסטר), הגשות מהמודל, ומבחנים
  async function eventsBetween(from, to) {
    const p = prefs.get(); const sem = semester();
    const dl = (await store.getItem("deadlines"))?.events || [];
    const out = [];
    for (let d = new Date(from); d <= to; d = new Date(d.getTime() + DAY)) {
      const k = key(d);
      if (k >= sem.start && k <= sem.end && !holiday(d)?.off) {   // בתוך הסמסטר, ולא בחג מלא (13.12.2026)
        for (const s of (p.timetable || []).filter((x) => +x.day === d.getDay())) out.push({ date: k, kind: "lesson", time: s.start, end: s.end, title: s.course, course: s.course, place: s.place || "", lecturer: s.lecturer || "", uniCourse: s.uniCourse || "" });
      }
    }
    for (const x of dl) { const k = x.due.slice(0, 10); if (k >= key(from) && k <= key(to)) out.push({ date: k, kind: "deadline", time: x.due.slice(11, 16), title: x.name, course: x.course, url: x.url, done: x.done }); }
    for (const e of p.exams || []) if (e.date >= key(from) && e.date <= key(to)) out.push({ date: e.date, kind: "exam", time: e.time || "09:00", title: `${e.label ? e.label + " · " : "מבחן "}${e.course}${e.moed ? " – מועד " + e.moed : ""}`, course: e.course });
    // בכל יום: קודם מבחנים, אחר כך הגשות, ובסוף שיעורים (ובתוך כל סוג – לפי השעה)
    const rank = { exam: 0, deadline: 1, lesson: 2 };
    return out.sort((a, b) => a.date.localeCompare(b.date) || rank[a.kind] - rank[b.kind] || a.time.localeCompare(b.time));
  }

  // ---------- חגים (13.12.2026, גיא אישר) ----------
  // מחושב מהלוח העברי של הדפדפן (Intl), בלי רשימה לתחזק. בימי חג מלא – אין שיעורים; בחנוכה ובפורים – רק תווית (בדרך כלל לומדים).
  const hebFmt = new Intl.DateTimeFormat("en-u-ca-hebrew", { day: "numeric", month: "long" });
  const heb = (d) => { const parts = hebFmt.formatToParts(d); return { day: +parts.find((x) => x.type === "day").value, month: parts.find((x) => x.type === "month").value }; };
  function holiday(d) {
    const { day, month } = heb(d);
    const off = (name) => ({ name, off: true }), tag = (name) => ({ name, off: false });
    if (month === "Tishri" && (day === 1 || day === 2)) return off("ראש השנה");
    if (month === "Tishri" && day === 10) return off("יום כיפור");
    if (month === "Tishri" && day === 15) return off("סוכות");
    if (month === "Tishri" && day === 22) return off("שמיני עצרת");
    if (month === "Nisan" && day === 15) return off("פסח");
    if (month === "Nisan" && day === 21) return off("שביעי של פסח");
    if (month === "Sivan" && day === 6) return off("שבועות");
    // יום העצמאות: ה' באייר, ומוזז כשהוא נופל בשישי/שבת (לחמישי) או בשני (לשלישי)
    if (month === "Iyar" && day >= 3 && day <= 6) {
      const dow = d.getDay();
      const ok = (day === 5 && dow >= 2 && dow <= 4) || (day === 4 && dow === 4) || (day === 3 && dow === 4) || (day === 6 && dow === 2);
      if (ok) return off("יום העצמאות");
    }
    // חנוכה: 8 ימים מכ"ה בכסלו (נגמר ב-ב' או ג' בטבת, לפי אורך כסלו)
    if (month === "Kislev" || month === "Tevet") for (let k = 0; k < 8; k++) { const x = heb(new Date(d.getTime() - k * DAY)); if (x.month === "Kislev" && x.day === 25) return tag("חנוכה"); }
    if ((month === "Adar" || month === "Adar II") && day === 14) return tag("פורים");
    return null;
  }

  // ---------- 📅 "השבוע שלי" (סקיצה שגיא אישר 13.12.2026) ----------
  // שבוע אחד עם נקודות (עד 2, מימין: מבחן ← הגשה ← שיעור), "כל החודש" כקישור, שיעור נפתח רק בלחיצה,
  // ויום ריק = "מה הבא" + החודש פתוח לבד. בלי גלילה לצדדים.
  // ---------- "＋ מבחן או הגשה" (15.12.2026, 1:1 כמו ExamAddSheet באפליקציה) ----------
  // נשמר ב"תאריכי המבחנים שלי" (prefs.exams → user_items exams/mine), עם label ("בוחן"/"הגשה") ו-note אופציונליים
  function addExam(day, done) {
    const p = prefs.get();
    const courses = [...new Set([...(p.courses || []), ...(p.timetable || []).map((x) => x.course)].filter(Boolean))];
    const TYPES = [["מבחן", "🎯", ""], ["בוחן", "📝", "בוחן"], ["הגשה", "📤", "הגשה"]];
    const toText = (iso) => iso.slice(0, 10).split("-").reverse().join("/");
    const parse = (s) => { const m = s.trim().match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2,4})$/); if (!m) return null; const y = m[3].length === 2 ? "20" + m[3] : m[3]; const iso = `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; const d = new Date(`${iso}T00:00`); return Number.isNaN(d.getTime()) || d.getDate() !== +m[1] ? null : iso; };
    let type = 0;
    openSheet({ title: "＋ מבחן או הגשה", handleFirst: true, cls: "ex-sheet", html: `
      <div class="set-chips ex-types" role="radiogroup" aria-label="סוג">${TYPES.map(([k, ic], i) => `<button type="button" role="radio" class="set-chip" aria-checked="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-t="${i}">${ic} ${k}</button>`).join("")}</div>
      <label class="exf">קורס<select id="exC">${courses.length ? courses.map((c) => `<option>${esc(c)}</option>`).join("") : '<option value="">עוד אין קורסים</option>'}</select></label>
      <div class="ex-two"><label class="exf"><span id="exDL">תאריך</span><input id="exD" inputmode="numeric" autocomplete="off" placeholder="15/02/2027" value="${toText(day)}" aria-describedby="exErr"></label>
        <label class="exf">שעה<input id="exT" inputmode="numeric" autocomplete="off" placeholder="09:00" value="09:00" aria-describedby="exErr"></label></div>
      <label class="exf">הערה (לא חובה)<input id="exN" maxlength="200" autocomplete="off" placeholder="למשל: המרצה אמר פרקים 1–4"></label>
      <p class="ex-err" id="exErr" role="alert"></p>
      <button type="button" class="btn ex-save" id="exSave2">שמירה ביומן</button>
      <p class="small muted" style="text-align:center;margin:0">יופיע ביומן, בלוח המבחנים ובבית.</p>`,
      onOpen: (b, close) => {
        const dn = () => { const iso = parse(b.querySelector("#exD").value); b.querySelector("#exDL").textContent = iso ? `תאריך · יום ${DAYS[new Date(iso + "T00:00").getDay()]}` : "תאריך"; };
        dn(); b.querySelector("#exD").oninput = dn;
        b.querySelector(".ex-types").onclick = (e) => { const x = e.target.closest("[role=radio]"); if (!x) return; type = +x.dataset.t; b.querySelectorAll(".ex-types [role=radio]").forEach((r) => { r.setAttribute("aria-checked", String(r === x)); r.tabIndex = r === x ? 0 : -1; }); };
        b.querySelector("#exSave2").onclick = () => {
          const err = (t) => { b.querySelector("#exErr").textContent = t; };
          const course = b.querySelector("#exC").value, iso = parse(b.querySelector("#exD").value), t = b.querySelector("#exT").value.trim(), note = b.querySelector("#exN").value.trim();
          if (!course) return err("צריך לבחור קורס");
          if (!iso) return err("תאריך לא תקין (למשל 15/02/2027)");
          if (!/^\d{1,2}:\d{2}$/.test(t) || +t.split(":")[0] > 23 || +t.split(":")[1] > 59) return err("שעה לא תקינה (למשל 09:00)");
          const label = TYPES[type][2];
          const q = prefs.get();
          q.exams = [...(q.exams || []), { course, moed: "", date: iso, time: t.padStart(5, "0"), ...(label ? { label } : {}), ...(note ? { note: note.slice(0, 200) } : {}) }];
          q.examsEdited = true; prefs.set(q);
          close(false);
          toast(`✓ נשמר ביומן: ${label || "מבחן"} · ${course}`);
          done?.(iso);
        };
      } });
  }

  async function calendar(ym = null) {
    const p = prefs.get(); const sem = semester();
    const dl = (await store.getItem("deadlines"))?.events || [];
    const mats = (await store.getItem("course-materials"))?.map || {};
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const pad = (n) => String(n).padStart(2, "0");
    const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const DN = ["א'", "ב'", "ג'", "ד'", "ה'", "ו'", "ש'"];
    const lessonsOn = (d) => { const k = key(d); if (k < sem.start || k > sem.end || holiday(d)?.off) return []; return (p.timetable || []).filter((x) => +x.day === d.getDay()).sort((a, b) => a.start.localeCompare(b.start)); };
    const assignsOn = (d) => dl.filter((x) => x.due && key(new Date(x.due)) === key(d));
    const examsOn = (d) => (prefs.get().exams || []).filter((e) => e.date === key(d));   // טרי: אחרי "＋ מבחן או הגשה" רואים מיד
    const dotsFor = (d) => [...examsOn(d).map(() => "var(--EXM)"), ...assignsOn(d).map(() => "var(--SUB)"), ...lessonsOn(d).map(() => "var(--LES)")].slice(0, 2);
    const dts = (cs) => `<span class="dts">${cs.map((c) => `<i style="background:${c}"></i>`).join("")}</span>`;
    const weekStart = (d) => { const x = new Date(d); x.setDate(x.getDate() - x.getDay()); return x; };
    const courseKey = (l) => (l.uniCourse && mats[l.uniCourse] ? l.uniCourse : null) || matchCourse(l.course, Object.keys(mats)) || (l.uniCourse && matchCourse(l.uniCourse, Object.keys(mats))) || l.course;
    const open = (it) => it.type === "resource" ? it.url + (it.url.includes("?") ? "&" : "?") + "redirect=1" : it.url;
    let sel = new Date(today), monthState = null, openLesson = null;
    if (ym) { const [yy, mm] = ym.split("-").map(Number); sel = new Date(yy, mm - 1, 1); monthState = true; }
    let monthView = new Date(sel.getFullYear(), sel.getMonth(), 1);
    view.innerHTML = `<div class="page cal-page wkcal"><div id="wkBody"></div>
      <details class="soft small"><summary><b>תאריכי הסמסטר</b> <span class="muted">(<bdi>${sem.start}</bdi> עד <bdi>${sem.end}</bdi>)</span></summary>
        <div class="row" style="margin-top:8px"><label class="field" style="flex:1">התחלה<input type="date" id="semS" value="${sem.start}"></label><label class="field" style="flex:1">סוף<input type="date" id="semE" value="${sem.end}"></label><button class="btn ghost" id="semSave">שמירה</button></div>
        <p class="muted" style="margin-top:6px">שיעורים מוצגים רק בתוך הסמסטר, ולא בימי חג (ראש השנה, כיפור, סוכות, פסח, שבועות, יום העצמאות). בחנוכה ובפורים יש רק תווית. השיעורים מ<a href="#timetable">מערכת השעות</a>, ההגשות מהמודל, והמבחנים מ<a href="#deadlines">לוח המבחנים</a>.</p></details>
    </div>`;
    const body = $("#wkBody");
    const render = () => {
      const ws = weekStart(sel); const wk = [...Array(7)].map((_, i) => { const d = new Date(ws); d.setDate(ws.getDate() + i); return d; });
      const isToday = key(sel) === key(today);
      const hol = holiday(sel);
      const empty = !lessonsOn(sel).length && !examsOn(sel).length && !assignsOn(sel).length;
      const monthOpen = monthState === null ? empty : monthState;
      const label = sel.toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long" });
      let h = `<div class="wk-head"><div class="t"><small>${label}${hol ? ` · ${hol.name}` : ""}</small><h1>השבוע שלי</h1></div><button class="mlink" type="button" id="mT" aria-expanded="${monthOpen}">${monthOpen ? "סגירת החודש ▴" : "📅 כל החודש"}</button></div>
      <button type="button" class="ex-add-btn" id="exAddBtn" aria-haspopup="dialog">＋ מבחן או הגשה</button>
      <div class="legend"><span><i class="ev lesson"></i>שיעורים</span><span><i class="ev deadline"></i>הגשות</span><span><i class="ev exam"></i>מבחנים</span></div>
      <div class="days" role="group" aria-label="ימי השבוע">${wk.map((d) => `<button type="button" class="day${key(d) === key(sel) ? " on" : ""}${key(d) === key(today) ? " today" : ""}" data-k="${key(d)}" aria-pressed="${key(d) === key(sel)}" aria-label="${d.toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long" })}"><small>${DN[d.getDay()]}</small><b>${d.getDate()}</b>${dts(dotsFor(d))}</button>`).join("")}</div>`;
      if (empty) {
        const now = new Date(); const nx = [];
        for (let i = 1; i < 60; i++) { const d = new Date(sel); d.setDate(sel.getDate() + i); const l = lessonsOn(d)[0]; if (l) { const z = mats[courseKey(l)]?.zoom; nx.push({ d, html: `🟢 <span><b>השיעור הבא:</b> ${esc(l.course)}<small>${DN[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1} · ${esc(l.start)}${z ? " · 🎥 זום" : ""}</small></span>` }); break; } }
        const a = dl.filter((x) => !x.done && new Date(x.due) > now).sort((x, y) => String(x.due).localeCompare(String(y.due)))[0];
        if (a) { const d = new Date(a.due); const d0 = new Date(d); d0.setHours(0, 0, 0, 0); nx.push({ d: d0, html: `🟠 <span><b>ההגשה הבאה:</b> ${esc(a.name)} · ${esc(a.course || "")}<small>${DN[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1} עד ${hm(d)}</small></span>` }); }
        const e = (prefs.get().exams || []).filter((x) => x.date >= key(today)).sort((x, y) => x.date.localeCompare(y.date))[0];
        if (e) { const [yy, mm, dd] = e.date.split("-").map(Number); const d = new Date(yy, mm - 1, dd); const days = Math.round((d - today) / DAY); nx.push({ d, html: `🔴 <span><b>המבחן הבא:</b> ${esc(e.course)}<small>${dd}.${mm}${e.time ? ` · ${esc(e.time)}` : ""} · ${days === 0 ? "היום" : days === 1 ? "מחר" : `בעוד ${days} ימים`}</small></span>` }); }
        h += `<div class="card restday">🌿 ${hol?.off ? `חג – אין לימודים: ${hol.name}` : `${isToday ? "היום" : "ביום הזה"} אין שיעורים, הגשות או מבחנים`}</div>${nx.length ? `<h2 class="wk-sub">מה הבא</h2><div class="next">${nx.map((x) => `<button type="button" class="item" data-nx="${key(x.d)}">${x.html}<span class="go">›</span></button>`).join("")}</div>` : ""}`;
      }
      if (monthOpen) {
        const y = monthView.getFullYear(), m = monthView.getMonth(); const first = new Date(y, m, 1); const n = new Date(y, m + 1, 0).getDate();
        const cells = []; for (let i = 0; i < first.getDay(); i++) cells.push(null); for (let i = 1; i <= n; i++) cells.push(new Date(y, m, i));
        const wks = new Set(wk.map(key));
        h += `<div class="card mcard"><div class="mhead"><b>${first.toLocaleDateString("he-IL", { month: "long", year: "numeric" })}</b><button class="pill-link" type="button" id="mPrev" aria-label="חודש קודם">›</button><button class="pill-link" type="button" id="mNext" aria-label="חודש הבא">‹</button></div>
          <div class="mg">${["א", "ב", "ג", "ד", "ה", "ו", "ש"].map((x) => `<span class="h">${x}</span>`).join("")}${cells.map((d) => d ? `<button type="button" data-k="${key(d)}" class="${key(d) === key(sel) ? "on" : wks.has(key(d)) ? "wk" : ""}${key(d) === key(today) ? " today" : ""}${holiday(d)?.off ? " hol" : ""}" aria-label="${d.toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long" })}${holiday(d) ? " – " + holiday(d).name : ""}">${d.getDate()}${dts(dotsFor(d))}</button>` : "<span></span>").join("")}</div>
          <p class="small muted" style="margin:8px 0 0">לוחצים על יום כדי לראות מה יש בו</p></div>`;
      }
      const ex = examsOn(sel), as = assignsOn(sel);
      if (ex.length || as.length) h += `<div class="flags">${ex.map((e) => `<a class="flag exm" href="#deadlines">📝 <span><b>${esc(e.label || "מבחן")}${e.time ? ` ב-${esc(e.time)}` : ""}:</b> ${esc(e.course)}${e.note ? ` · ${esc(e.note)}` : ""}</span><span class="go">ללוח המבחנים ›</span></a>`).join("")}${as.map((a) => `<a class="flag sub" href="#assignments">📌 <span><b>הגשה עד ${hm(new Date(a.due))}:</b> ${esc(a.name)}${a.course ? ` · ${esc(a.course)}` : ""}${a.done ? " ✓" : ""}</span><span class="go">לעבודות ›</span></a>`).join("")}</div>`;
      const ls = lessonsOn(sel);
      if (ls.length) {
        h += `<h2 class="wk-sub">${isToday ? "היום" : esc(label)}${hol && !hol.off ? ` · ${hol.name}` : ""}</h2>`;
        const nowHM = hm(new Date()); let nowDone = !isToday;
        h += `<div class="tl">`;
        ls.forEach((l, i) => {
          if (!nowDone && l.start > nowHM) { h += `<div class="now"><span>עכשיו ${nowHM}</span></div>`; nowDone = true; }
          const past = sel < today || (isToday && l.end <= nowHM); const id = `${key(sel)}-${i}`; const op = openLesson === id;
          const mk = courseKey(l), z = mats[mk]?.zoom, items = (mats[mk]?.items || []).filter((it) => it.url !== z && ["resource", "folder", "url"].includes(it.type)).slice(-3).reverse();
          const kind = /תרגיל|תרגול/.test(l.course) ? "תרגול" : "שיעור";
          h += `<div class="ls${past ? " past" : ""}${op ? " open" : ""}" role="button" tabindex="0" aria-expanded="${op}" data-l="${id}" data-i="${i}"><i class="dot"></i>
            <div class="top"><b>${esc(l.course)}</b><span class="tm">${esc(l.start)}–${esc(l.end)}</span></div>
            <div class="sub2"><span>${kind}${l.place ? ` · ${esc(l.place)}` : ""}${z ? ' · <span class="zi">🎥 זום</span>' : ""}</span><span class="ar">${op ? "▴" : "▾"}</span></div>
            ${op ? `<div class="det"><span>📍 <b>${l.place ? esc(l.place) : "לא צוין חדר"}</b></span><span>👤 ${esc(l.lecturer || "לא צוין מרצה")}</span>
              <span>📎 חומרים לשיעור:</span>${items.length ? `<div class="list">${items.map((it) => `<a class="item" href="${esc(open(it))}" target="_blank" rel="noopener">${it.type === "folder" ? "📁" : it.type === "url" ? "🔗" : "📄"} ${esc(it.name)}</a>`).join("")}<a class="item" href="#materials-${encodeURIComponent(mk)}">📚 כל החומרים של הקורס ›</a></div>` : `<span class="muted">עוד לא עלו חומרים לקורס הזה במודל</span>`}
              ${z ? `<a class="btn" href="${esc(z)}" target="_blank" rel="noopener" style="justify-content:center">🎥 כניסה לזום</a>` : `<span class="muted small">אין קישור לזום בקורס הזה במודל</span>`}
              <button type="button" class="btn ghost nb-open" data-course="${esc(l.course)}" data-date="${key(sel)}">📓 מחברת השיעור</button></div>` : ""}</div>`;
        });
        if (!nowDone) h += `<div class="now"><span>עכשיו ${nowHM}</span></div>`;
        h += `</div>`;
      } else if (!empty) h += `<div class="card empty">${hol?.off ? `חג – אין לימודים: ${hol.name}` : "אין שיעורים ביום הזה"}</div>`;
      body.innerHTML = h;
      $("#exAddBtn").onclick = () => addExam(key(sel), (d) => { const [y, m, dd] = d.split("-").map(Number); sel = new Date(y, m - 1, dd); openLesson = null; monthState = null; render(); });
      $("#mT").onclick = () => { monthState = !monthOpen; monthView = new Date(sel.getFullYear(), sel.getMonth(), 1); render(); };
      body.querySelectorAll("[data-k],[data-nx]").forEach((b) => (b.onclick = () => { const k = b.dataset.k || b.dataset.nx; const [y, m, d] = k.split("-").map(Number); sel = new Date(y, m - 1, d); openLesson = null; monthState = b.closest(".mg") ? true : null; monthView = new Date(y, m - 1, 1); render(); }));
      $("#mPrev")?.addEventListener("click", () => { monthView = new Date(monthView.getFullYear(), monthView.getMonth() - 1, 1); render(); });
      $("#mNext")?.addEventListener("click", () => { monthView = new Date(monthView.getFullYear(), monthView.getMonth() + 1, 1); render(); });
      // שיעור שנפתח זז לאמצע המסך (15.12.2026, כמו באפליקציה)
      body.querySelectorAll("[data-l]").forEach((c) => { const t = () => { const was = openLesson === c.dataset.l; openLesson = was ? null : c.dataset.l; render(); const el = body.querySelector(`[data-l="${c.dataset.l}"]`); if (!was) centerOnOpen(el); el?.focus(); }; c.onclick = (e) => { if (e.target.closest("a,.nb-open")) return; t(); }; c.onkeydown = (e) => { if (e.target !== c) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); t(); } }; });
      body.querySelectorAll(".nb-open").forEach((btn) => (btn.onclick = async (ev) => { ev.preventDefault(); ev.stopPropagation(); const l = await ctx.lessonForToday(btn.dataset.course, btn.dataset.date); location.hash = "lesson-" + l.id; }));
    };
    render();
    $("#semSave").onclick = () => {
      const q = prefs.get(); q.semester = { start: $("#semS").value, end: $("#semE").value }; prefs.set(q);
      toast("תאריכי הסמסטר נשמרו"); (ctx.rerender ? ctx.rerender() : calendar(ym));   // דרך הניתוב – כדי שהשורה העליונה (מחברת / עריכת שעות) תיבנה שוב
    };
  }

  // ---------- חומרים לשיעור (לכל קורס) ----------
  // חלוקת חומרי הקורס לקבוצות לפי שם הקובץ: רק השיעורים מסוכמים; כל השאר (תרגילים, פתרונות, סילבוס, נוסחאות...) נשארים כאן, ישר מהמודל
  const CATS = [
    { id: "lessons", icon: "🎓", title: "שיעורים והרצאות", note: "הסיכומים שלהם בלשונית סיכומים", open: true },
    { id: "exercises", icon: "✍️", title: "תרגילים ודפי עבודה", open: true },
    { id: "solutions", icon: "✅", title: "פתרונות", open: true },
    { id: "formulas", icon: "🧮", title: "דפי נוסחאות ועזר", open: true },
    { id: "syllabus", icon: "📋", title: "סילבוס והנחיות", open: true },
    { id: "exams", icon: "📝", title: "מבחנים ובחנים (גם משנים קודמות)", open: false },
    { id: "tasks", icon: "📤", title: "מטלות ובחנים במודל", open: false },
    { id: "other", icon: "📎", title: "קבצים נוספים וקישורים", open: false },
  ];
  const re = {
    solutions: /פתרון|פתרונות|תשובות|solutions?|answers?/i,
    exams: /בחינה|מבחן|מועד [אבג]|\bexam|בוחן|quiz|midterm|שנים קודמות|שנה שעברה/i,
    formulas: /נוסחאות|formulas?|דף עזר|חומר עזר|טבלת|טבלה|פוטנציאלי|cheat|מחשבון/i,
    syllabus: /סילבוס|syllabus|לוח זמנים|הנחיות|instructions|outline|תכנית הקורס|מערכת הקורס/i,
    exercises: /תרגיל|דף עבודה|דפי עבודה|worksheet|homework|exercise|שיעורי בית|assignment sheet/i,
    lessons: /הרצאה|שיעור|מצגת|תרגול|lecture|slides?|presentation|\btopic ?\d|נושא ?\d|\bCB\d|\bIC\.|\bL\d|פרק|שבוע|week|רישומים/i,
  };
  const catOf = (it) => {
    if (it.type === "assign" || it.type === "quiz") return "tasks";
    if (["url", "lti", "zoom", "page", "book", "forum"].includes(it.type)) return "other";
    const n = it.name || "";
    // שם שמתחיל ב"הרצאה/שיעור" הוא שיעור, גם אם מופיעה בו מילה כמו "הנחיות" או "מבחן" (חוץ מפתרון/תרגיל)
    if (/^s*(הרצאה|שיעור|lecture)(?![א-תa-z])/i.test(n) && !re.solutions.test(n) && !re.exercises.test(n)) return "lessons";
    for (const k of ["solutions", "formulas", "syllabus", "exams", "exercises"]) if (re[k].test(n)) return k;
    if (/example|sample|דוגמ|data ?set|.xlsx|.csv|.bas/i.test(n)) return "other";
    return "lessons";   // כמו בתוסף: כל מה שלא תרגיל/פתרון/סילבוס/נוסחאות/בחינה נחשב חומר שיעור (ואותו מסכמים)
  };
  const ICON = { resource: "📄", folder: "📁", url: "🔗", assign: "📝", quiz: "✅", forum: "💬", lti: "🎥", zoom: "🎥", page: "📃", book: "📘" };
  async function materials(course) {
    const all = (await store.getItem("course-materials"))?.map || {};
    const m = all[course] || all[matchCourse(course, Object.keys(all))] || null;
    const slots = (prefs.get().timetable || []).filter((x) => x.course === course || x.uniCourse === course || matchCourse(x.course, [course]) === course).sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
    const open = (it) => it.type === "resource" ? it.url + (it.url.includes("?") ? "&" : "?") + "redirect=1" : it.url;
    const items = (m?.items || []).filter((it) => !(m.zoom && it.url === m.zoom));
    setTimeout(() => study?.bindLevels?.(view), 0);
    const groups = CATS.map((c) => ({ ...c, items: items.filter((it) => catOf(it) === c.id) })).filter((g) => g.items.length);
    view.innerHTML = `<div class="page" style="max-width:760px">
      <h1 style="font-size:28px">📚 חומרים לשיעור</h1>
      <p class="muted" style="margin-top:-6px">${esc(course)}</p>
      ${study?.levelPicker ? study.levelPicker(course) : ""}
      ${m?.zoom ? `<a class="btn" href="${esc(m.zoom)}" target="_blank" rel="noopener" style="justify-self:start">🎥 כניסה לזום של הקורס</a>` : ""}
      <a class="btn ghost" href="#search" id="matSearch" style="justify-self:start">🔍 חיפוש בתוך החומרים של הקורס</a>
      ${slots.length ? `<section class="soft" style="display:grid;gap:6px"><h2 style="font-size:18px;margin:0">🕘 מתי ואיפה</h2>
        ${slots.map((x) => `<p style="margin:0">יום ${DAYS[x.day]} · <bdi>${x.start}–${x.end}</bdi>${x.place ? ` · 📍 <b>${esc(x.place)}</b>` : ""}${x.lecturer ? ` · 👤 ${esc(x.lecturer)}` : ""}</p>`).join("")}</section>` : ""}
      <section class="soft" style="display:grid;gap:8px"><h2 style="font-size:18px;margin:0">📂 החומרים מהמודל</h2>
        ${items.length ? groups.map((g) => `<details class="mat-group" ${g.open ? "open" : ""}><summary><b>${g.icon} ${g.title}</b> <span class="muted">(${g.items.length})</span></summary>${g.note ? `<p class="small muted" style="margin:4px 0">${g.note}: <a href="#summaries">סיכומים</a></p>` : ""}<div class="list">${g.items.map((it) => `<a class="item" href="${esc(open(it))}" target="_blank" rel="noopener"><span class="t">${ICON[it.type] || "•"} ${esc(it.name)}</span></a>`).join("")}</div></details>`).join("")
          : '<p class="muted">החומרים של הקורס יגיעו לכאן מהמודל בבדיקה הבאה של המחבר בכרום (צריך שהמחשב יהיה דלוק פעם אחת).</p>'}
        <p class="small muted">הקבצים נפתחים במודל. רק חומר השיעור מסוכם: הסיכומים נמצאים ב<a href="#summaries">סיכומים</a>, והשאר (תרגילים, פתרונות, סילבוס ונוסחאות) נשאר כאן.</p></section>
    </div>`;
    // החיפוש נפתח כבר מסונן לקורס הזה (בשם שלו במודל, כמו שהתוסף שומר)
    $("#matSearch").onclick = () => { try { sessionStorage.setItem("clearly-search-course", matchCourse(course, Object.keys(all)) || course); } catch { /* בלי סינון */ } };
  }

  // ---------- 🧩 תוספים מהמודל: דפי עבודה, תרגילים, פתרונות, סילבוס ודפי נוסחאות – לפי קורס ----------
  async function lessonExtras() {
    const map = (await store.getItem("course-materials"))?.map || {};
    const formulas = (await store.listItems()).filter((x) => x.type === "summary" && x.kind === "formulas" && !x.from);
    const open = (it) => it.type === "resource" ? it.url + (it.url.includes("?") ? "&" : "?") + "redirect=1" : it.url;
    const keep = ["exercises", "solutions", "formulas", "syllabus", "exams", "other"];
    const fold = takeFolder();   // מדף קורס: רק הקורס הזה
    const courses = [...new Set([...Object.keys(map), ...formulas.map((f) => f.course)])].filter((c) => inFolder(c, fold, prefs.get()?.courses)).sort((a, b) => { const o = prefs.get()?.courses || []; return ((o.indexOf(a) + 1) || 99) - ((o.indexOf(b) + 1) || 99) || a.localeCompare(b, "he"); });
    const blocks = courses.map((course) => {
      const items = (map[course]?.items || []).filter((it) => !(map[course]?.zoom && it.url === map[course].zoom));
      const groups = CATS.filter((c) => keep.includes(c.id)).map((c) => ({ ...c, items: items.filter((it) => catOf(it) === c.id) })).filter((g) => g.items.length);
      const mine = formulas.filter((f) => f.course === course);
      const n = groups.reduce((a, g) => a + g.items.length, 0) + mine.length;
      if (!n) return "";
      return `<details class="mat-group"><summary><b>${esc(course)}</b> <span class="muted">(${n})</span></summary>
        ${mine.length ? `<p class="small" style="margin:8px 0 4px"><b>🧮 דפי הנוסחאות שלי</b></p><div class="list">${mine.map((f) => `<a class="item" href="#sum-${esc(f.id)}"><span class="t">📐 ${esc(f.title)}</span></a>`).join("")}</div>` : ""}
        ${groups.map((g) => `<p class="small" style="margin:10px 0 4px"><b>${g.icon} ${g.title}</b> <span class="muted">(${g.items.length})</span></p><div class="list">${g.items.map((it) => `<a class="item" href="${esc(open(it))}" target="_blank" rel="noopener"><span class="t">${ICON[it.type] || "•"} ${esc(it.name)}</span></a>`).join("")}</div>`).join("")}
      </details>`;
    }).filter(Boolean);
    view.innerHTML = `<div class="page" style="max-width:820px">
      <h1 style="font-size:30px">🧩 תוספים מהמודל${fold ? " · " + esc(fold) : ""}</h1>
      <p class="muted" style="margin-top:-6px">דפי עבודה, תרגילים, פתרונות, סילבוס, ודפי נוסחאות- והכל מהמודל.</p>
      ${blocks.length ? blocks.join("") : '<section class="soft"><p class="muted" style="margin:0">החומרים יגיעו לכאן מהמודל בבדיקה הבאה של המחבר בכרום (צריך לחבר את המודל פעם אחת).</p></section>'}
      <p class="small muted">הקבצים נפתחים במודל. הסיכומים של השיעורים נמצאים ב<a href="#summaries">סיכומים</a>.</p>
    </div>`;
  }

  // ---------- תיבת הודעות ----------
  // התראות של חברים (בקשות, לייקים, תגובות, שיתופים) – באייקון הפרופיל; הודעות – ב-💬. ב-🔔 נשארים המודל ו"פספסתי שיעור"
  const FRIEND_KINDS = new Set(["friend_request", "friend_accepted", "course_share", "comment", "like"]);
  // התראות שנשמרו במכשיר לפני 25.11.2026 – בלי kind: מזהים לפי האייקון והכותרת
  const kindOf = (x) => x.kind || (!String(x.id || "").startsWith("sn-") ? "" : x.icon === "👋" ? "friend_request" : x.icon === "🤝" ? "friend_accepted" : x.icon === "🎓" ? "course_share" : x.icon === "❤️" ? "like" : x.icon === "🙋" ? "missed" : x.icon === "💬" ? (/^הודעה מ/.test(x.title || "") ? "message" : "comment") : "");
  const notBell = (x) => FRIEND_KINDS.has(kindOf(x)) || kindOf(x) === "message";
  const isBell = (x) => !notBell(x);
  async function socialItems() { return ((await store.getItem("inbox"))?.items || []).filter((x) => FRIEND_KINDS.has(kindOf(x))); }
  async function socialUnread() { return (await socialItems()).filter((x) => !x.read).length; }
  async function markSocialRead() { const b = await inboxStore(); b.items.forEach((x) => { if (FRIEND_KINDS.has(kindOf(x))) x.read = true; }); await store.putItem(b); }
  async function inboxStore() { return (await store.getItem("inbox")) || { id: "inbox", type: "inbox", items: [], seenSummaries: null, seenMoodle: null }; }
  // מחשב הודעות חדשות ומוסיף לתיבה (כל הודעה פעם אחת)
  async function refresh() {
    if (!prefs.get()) return []; // עוד לפני שאלון הפתיחה
    const box = await inboxStore();
    const have = new Set(box.items.map((x) => x.id));
    const add = (m) => { if (!have.has(m.id)) { box.items.unshift({ ...m, at: new Date().toISOString(), read: false }); have.add(m.id); fresh.push(m); } };
    const fresh = [];
    // מבחנים: 14, 7, 3, יום ובאותו יום
    for (const e of prefs.get().exams || []) {
      const d = daysTo(`${e.date}T${e.time || "09:00"}`);
      const lvl = (prefs.get().levels || {})[e.course] || 0;   // קורס קשה (4-5): מתחילים להזכיר מוקדם יותר
      const bucket = (lvl >= 4 ? [0, 1, 3, 7, 10, 14, 21, ...(lvl >= 5 ? [28] : [])] : [0, 1, 3, 7, 14]).find((t) => d <= t);
      if (d >= 0 && bucket !== undefined) add({ id: `ex-${e.course}-${e.date}-${bucket}`, icon: "📝", title: `מבחן ב${e.course} ${d === 0 ? "היום" : d === 1 ? "מחר" : `בעוד ${d} ימים`}`, body: d <= 3 ? "זה הזמן לעבור על \"מה יהיה במבחן\" ולעשות מבחן חזרה." : "כדאי להתחיל חזרה: כרטיסיות ומבחנים קודמים מחכים.", link: "#deadlines" });
    }
    // הגשות: יומיים, יום, ובאותו יום
    for (const x of (await store.getItem("deadlines"))?.events || []) {
      const d = daysTo(x.due);
      if (!x.done && d >= 0 && d <= 2) add({ id: `dl-${x.id}-${d}`, icon: "📌", title: `${x.name} – ${d === 0 ? "היום" : d === 1 ? "מחר" : "בעוד יומיים"}`, body: `${x.course} · עד <bdi>${x.due.slice(11, 16)}</bdi>`, link: x.url, ext: true });
    }
    // סיכומים חדשים (בפעם הראשונה – רק זוכרים מה כבר קיים)
    // (סיכומים שלי מהשרת מקבלים התראה מהשרת עצמו – לא כופלים)
    const sums = (await store.listItems()).filter((x) => x.type === "summary" && !(x.server && !x.from));
    if (!Array.isArray(box.seenSummaries)) box.seenSummaries = sums.map((s) => s.id);
    for (const s of sums.filter((s) => !box.seenSummaries.includes(s.id))) { add({ id: "sum-" + s.id, icon: s.kind === "formulas" ? "📐" : "📄", title: `${s.kind === "formulas" ? "דף נוסחאות עודכן" : "סיכום חדש"}: ${s.course}`, body: s.title, link: "#sum-" + s.id }); box.seenSummaries.push(s.id); }
    // חדש במודל
    const news = (await ctx.study.moodleNew()) || [];
    if (!Array.isArray(box.seenMoodle)) box.seenMoodle = news.map((n) => n.url);
    for (const n of news.filter((n) => !box.seenMoodle.includes(n.url))) { add({ id: "md-" + n.url, icon: "🆕", title: `חדש במודל: ${n.course}`, body: n.name, link: "#mf-" + encodeURIComponent(n.url) }); box.seenMoodle.push(n.url); }
    // הודעות מסוכני הענן (למשל ☀️ הודעת הבוקר) שהגיעו עם העדכון מהמחשב
    for (const m of (await store.getItem("pack-messages"))?.items || []) add({ id: "pm-" + m.id, icon: m.icon || "☀️", title: m.title, body: esc(m.summary || ""), link: "#msg-" + encodeURIComponent(m.id) });
    // סיכום שבועי: ממוצאי שבת
    const now = new Date();
    if ((now.getDay() === 6 && now.getHours() >= 19) || now.getDay() === 0) {
      const sat = new Date(now.getTime() - ((now.getDay() + 1) % 7) * DAY);
      add({ id: "week-" + key(sat), icon: "📚", title: "השבוע שלך בלימודים", body: "מה למדת, מה מחכה לך, ובמה שווה לחזור", link: "#weekly" });
    }
    box.items = box.items.slice(0, 80);
    await store.putItem(box);
    if (fresh.length) {
      try { if (document.visibilityState === "hidden" && Notification?.permission === "granted") (await navigator.serviceWorker?.getRegistration())?.showNotification(fresh[0].title, { body: fresh[0].body.replace(/<[^>]+>/g, ""), tag: fresh[0].id }); } catch { /* */ }
    }
    paintBadge(box);
    return fresh;
  }
  function paintBadge(box) {
    const n = box.items.filter((x) => !x.read && !notBell(x)).length;
    document.querySelectorAll(".bell-n").forEach((el) => { el.textContent = n || ""; el.hidden = !n; });
  }
  async function inbox() {
    const box = await inboxStore();
    view.innerHTML = `<div class="page">
      <div class="row" style="justify-content:space-between"><h1 style="font-size:30px">🔔 הודעות</h1>${box.items.some((x) => !x.read && !notBell(x)) ? '<button class="btn ghost small-btn" id="readAll">סימון הכול כנקרא</button>' : ""}</div>
      <div class="list">${box.items.filter((x) => !notBell(x)).map((x) => `<a class="item msg ${x.read ? "" : "unread"}" data-id="${esc(x.id)}" href="${esc(x.link || "#inbox")}" ${x.ext ? 'target="_blank" rel="noopener"' : ""}><span class="micon">${x.icon}</span><span style="min-width:0;flex:1"><span class="t">${esc(x.title)}</span><br><span class="small muted">${x.body}</span></span><span class="small muted"><bdi>${new Date(x.at).toLocaleDateString("he-IL", { day: "numeric", month: "numeric" })}</bdi></span></a>`).join("") || '<p class="muted">אין הודעות כרגע. כאן יופיעו תזכורות למבחנים ולהגשות, סיכומים חדשים, חדש במודל, וסיכום שבועי במוצאי שבת.</p>'}</div>
    </div>`;
    const mark = async (ids) => { const b = await inboxStore(); b.items.forEach((x) => ids.includes(x.id) && (x.read = true)); await store.putItem(b); paintBadge(b); };
    // "חזרה" מהתראה שנפתחה ← חוזרים לכאן, לאותו מקום בגלילה (גיא 17.12.2026)
    view.querySelectorAll(".msg").forEach((a) => a.addEventListener("click", () => {
      const to = (a.getAttribute("href") || "").replace(/^#/, "");
      if (to && to !== "inbox" && !a.target) { try { sessionStorage.setItem("clearly-back-inbox", JSON.stringify({ to, y: scrollY })); } catch { /* */ } }
      mark([a.dataset.id]);
    }));
    $("#readAll") && ($("#readAll").onclick = async () => { await mark(box.items.filter((x) => !notBell(x)).map((x) => x.id)); inbox(); });
  }

  // ---------- סיכום שבועי (באפליקציה) ----------
  async function weekly() {
    const since = Date.now() - 7 * DAY;
    const sums = (await store.listItems()).filter((x) => x.type === "summary" && x.kind !== "formulas" && new Date(x.date) >= since);
    const lessons = (await store.listLessons()).filter((l) => new Date(l.date) >= since);
    const next = (await extras.upcoming()).filter((x) => extras.daysTo(x.when) <= 14);
    const at = await store.listAttempts();
    const last = Object.values(at.reduce((m, x) => ((m[x.quizId] = x), m), {}));
    const weak = last.filter((x) => x.score / x.total < 0.7).slice(0, 3);
    // על מה להתמקד: לפי רמת הקושי שהוגדרה לכל קורס וכמה זמן נשאר למבחן
    const lv = prefs.get().levels || {}, exs = prefs.get().exams || [];
    const prio = Object.keys(lv).map((c) => {
      const ds = exs.filter((e) => e.course === c).map((e) => daysTo(`${e.date}T${e.time || "23:59"}`)).filter((d) => d >= 0).sort((a, b) => a - b);
      return { c, level: lv[c], ex: ds[0], score: lv[c] * 10 + (ds[0] !== undefined ? Math.max(0, 45 - ds[0]) : 0) };
    }).sort((a, b) => b.score - a.score).slice(0, 3);
    const prioHtml = prio.length ? `<section class="card"><h2 style="font-size:20px">🎯 על מה להתמקד</h2><p class="small muted">לפי רמת הקושי שהגדרת ולפי המבחנים הקרובים.</p><div class="list" style="margin-top:8px">${prio.map((x, i) => `<div class="item"><span style="min-width:0"><span class="t">${i + 1}. ${esc(x.c)}</span><br><span class="small muted">קושי ${x.level} מתוך 5${x.ex !== undefined ? ` · מבחן בעוד ${x.ex} ימים` : ""}</span></span></div>`).join("")}</div></section>` : "";
    const byCourse = sums.reduce((m, s) => ((m[s.course] = m[s.course] || []).push(s), m), {});
    view.innerHTML = `<div class="page">
      <a href="#inbox" class="small">→ הודעות</a>
      <h1 style="font-size:30px">📚 השבוע שלך בלימודים</h1>
      <section class="card"><h2 style="font-size:20px">מה למדת השבוע</h2>
        ${Object.keys(byCourse).length ? `<div class="list" style="margin-top:8px">${Object.entries(byCourse).map(([c, l]) => `<div class="item"><span style="min-width:0"><span class="t">${esc(c)}</span><br><span class="small muted">${l.map((s) => `<a href="#sum-${esc(s.id)}">${esc(s.title)}</a>`).join(" · ")}</span></span></div>`).join("")}</div>` : '<p class="muted">לא נכנסו סיכומים חדשים השבוע.</p>'}
        <p class="small muted" style="margin-top:8px">כתבת ב-${lessons.filter((l) => (l.pages || []).some((p) => p.strokes.length) || l.text?.trim()).length} שיעורים והקלטת ${lessons.filter((l) => (l.recIds || []).length).length}. ${prefs.get().streak > 1 ? `🔥 ${prefs.get().streak} ימים ברצף.` : ""}</p></section>
      <section class="soft"><h2 style="font-size:20px">מה מחכה לך (שבועיים קדימה)</h2>
        <div class="list" style="margin-top:8px">${next.map((x) => `<a class="item" href="#deadlines"><span style="min-width:0"><span class="t">${esc(x.title)}</span><br><span class="small muted">${esc(x.course)}</span></span>${extras.chip(x)}</a>`).join("") || '<p class="muted">אין מבחנים או הגשות בשבועיים הקרובים.</p>'}</div></section>
      ${prioHtml}
      <section class="soft"><h2 style="font-size:20px">שווה לחזור על</h2>
        <div class="list" style="margin-top:8px">${weak.map((w) => `<a class="item" href="#quiz-${esc(w.quizId)}"><span class="t">${esc(w.title)}</span><b class="score"><bdi>${w.score}/${w.total}</bdi></b></a>`).join("") || '<a class="item" href="#cards"><span class="t">🃏 כרטיסיות של השבוע</span></a>'}</div></section>
      <p class="muted">שבוע טוב, ובהצלחה! 💪</p>
    </div>`;
  }

  // הודעה מלאה (Markdown) מסוכן ענן
  async function message(id, miniMd) {
    const m = ((await store.getItem("pack-messages"))?.items || []).find((x) => x.id === id);
    view.innerHTML = m ? `<div class="page"><a href="#inbox" class="small">→ הודעות</a><h1 style="font-size:28px">${m.icon || "☀️"} ${esc(m.title)}</h1><p class="small muted"><bdi>${esc(m.date || "")}</bdi></p><article class="card md-body">${miniMd(m.md || "")}</article></div>` : '<div class="page"><p>ההודעה לא נמצאה.</p><a href="#inbox">להודעות</a></div>';
  }

  return { isBell, socialItems, socialUnread, markSocialRead, lessonExtras, message, calendar, materials, inbox, weekly, refresh, paintBadge, inboxStore, eventsBetween };
}
