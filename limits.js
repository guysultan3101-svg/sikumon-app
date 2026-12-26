// עד 50 מבחנים בחודש (24.12.2026, כמו בשרת). מבחן נוסף נפתח אחרי ששיתפת את Clearly עם חבר/ה (כל שיתוף = עוד מבחן אחד החודש).
// מ-8.12.2026 נספר בשרת (quiz_left / quiz_take / quiz_bonus) – אותה מגבלה באתר, בטאבלט ובאפליקציה.
// אם השרת לא עונה (אין אינטרנט, או שה-SQL עוד לא רץ) – נספר במכשיר כמו קודם. מבחן לדוגמה לא נספר.
import * as api from "./api.js";
const online = () => !!api.user() && !api.isDemo?.();
const KEY = "sikumon-quiz-month";
const FREE = 50;
const LINK = "https://clearlyapp.io";
const today = () => new Date().toLocaleDateString("en-CA").slice(0, 7);   // החודש

function load() {
  try { const v = JSON.parse(localStorage.getItem(KEY) || "{}"); if (v.d === today()) return v; } catch { /* */ }
  return { d: today(), n: 0, bonus: 0 };
}
function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* */ } }

export function quizzesLeft() { const v = load(); return Math.max(0, FREE + v.bonus - v.n); }

// לפני שמתחילים מבחן: true = מתחילים (והמבחן נספר), false = לא עכשיו
let pending = false;
// נקרא בתשובה הראשונה במבחן: רק אז המבחן נספר מהמכסה החודשית
export function markQuizStarted() { if (!pending) return; pending = false; const v = load(); v.n += 1; save(v); if (online()) api.quizTake().catch(() => {}); }
export async function takeQuizSlot() {
  const v = load();
  let left = FREE + v.bonus - v.n;
  if (online()) { try { const s = await api.quizLeft(); if (typeof s === "number") left = s; } catch { /* כמו קודם, לפי המכשיר */ } }
  if (left > 0) { pending = true; return true; }   // נספר רק כשעונים על השאלה הראשונה (markQuizStarted)
  return unlockModal();
}

function unlockModal() {
  return new Promise((resolve) => {
    document.getElementById("qlModal")?.remove();
    document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="qlModal" role="dialog" aria-modal="true" aria-labelledby="qlT"><div class="card" style="display:grid;gap:12px;max-width:440px">
      <h2 id="qlT">🎯 הגעת למכסת המבחנים של החודש</h2>
      <p>רוצה עוד מבחן? שתף/י את Clearly עם חבר/ה מהכיתה, וכל שיתוף פותח לך מבחן נוסף. ב-1 בחודש המכסה מתחדשת.</p>
      <p class="small muted" id="qlMsg" aria-live="polite"></p>
      <div class="row"><button class="btn" type="button" id="qlShare">📤 שיתוף עם חבר/ה</button><button class="btn ghost" type="button" id="qlNo">לא עכשיו</button></div></div></div>`);
    const m = document.getElementById("qlModal");
    const done = (ok) => { m.remove(); document.removeEventListener("keydown", esc); resolve(ok); };
    const esc = (e) => { if (e.key === "Escape") done(false); };
    document.addEventListener("keydown", esc);
    const grant = () => { const v = load(); v.bonus += 1; save(v); pending = true; if (online()) api.quizBonus().catch(() => {}); };
    document.getElementById("qlNo").onclick = () => done(false);
    document.getElementById("qlShare").onclick = async () => {
      const text = "מצאתי אפליקציה שמסכמת שיעורים מהקלטה ועושה מבחנים. נסה/י:";
      if (navigator.share) {
        try { await navigator.share({ title: "Clearly", text, url: LINK }); grant(); done(true); }
        catch { /* ביטלו את השיתוף – לא נפתח מבחן */ }
        return;
      }
      try { await navigator.clipboard.writeText(`${text} ${LINK}`); } catch { /* */ }
      document.getElementById("qlMsg").textContent = "הקישור הועתק. שלח/י אותו לחבר/ה בוואטסאפ, והמבחן נפתח.";
      grant();
      setTimeout(() => done(true), 1800);
    };
    document.getElementById("qlShare").focus();
  });
}
