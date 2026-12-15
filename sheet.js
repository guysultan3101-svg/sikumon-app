// חלון מלמטה (15.12.2026) – 1:1 כמו InSheet / ExamAddSheet באפליקציה: רקע כהה שקוף, חלון מעוגל למעלה,
// כותרת + × (או ידית), Escape סוגר, Tab נשאר בתוך החלון, והפוקוס חוזר למה שפתח אותו.
// openSheet({ title, html, height, onOpen, onClose, handleFirst }) → { el, close }
export function openSheet({ title, html = "", height = "", onOpen, onClose, handleFirst = false, cls = "", opener: back = null }) {
  closeSheet();
  const opener = back || document.activeElement;   // opener: אלמנט או פונקציה שמחזירה אותו (כשמה שפתח את החלון נבנה מחדש)
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const wrap = document.createElement("div");
  wrap.className = "sheet-wrap"; wrap.id = "sheetWrap";
  wrap.innerHTML = `<div class="sheet-dim" data-close></div>
    <section class="sheet ${cls}" role="dialog" aria-modal="true" aria-labelledby="sheetT" ${height ? `style="height:${height}"` : ""}>
      ${handleFirst ? '<span class="sheet-grip" aria-hidden="true"></span>' : ""}
      <div class="sheet-head"><h2 id="sheetT">${esc(title)}</h2><button type="button" class="sheet-x" data-close aria-label="סגירה">×</button></div>
      ${handleFirst ? "" : '<span class="sheet-grip" aria-hidden="true"></span>'}
      <div class="sheet-body">${html}</div>
    </section>`;
  document.body.append(wrap);
  document.documentElement.classList.add("sheet-open");
  const sheet = wrap.querySelector(".sheet");
  let done = false;
  const close = (refocus = true) => {
    if (done) return; done = true;
    wrap.remove(); document.documentElement.classList.remove("sheet-open");
    removeEventListener("hashchange", onHash, true);
    onClose?.();
    const to = typeof opener === "function" ? opener() : opener;
    if (refocus && to?.isConnected) to.focus();
  };
  const onHash = () => close(false);   // יציאה מהדף (למשל פתיחת סיכום מתוך החלון) סוגרת אותו
  addEventListener("hashchange", onHash, true);   // capture: נסגר לפני שהניתוב מצייר את הדף הבא
  wrap.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) close(); });
  wrap.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key !== "Tab") return;
    const f = [...sheet.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex="0"]')].filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  });
  current = close;
  onOpen?.(sheet.querySelector(".sheet-body"), close);
  (sheet.querySelector("[autofocus]") || sheet.querySelector(".sheet-x")).focus();
  return { el: sheet, body: sheet.querySelector(".sheet-body"), close };
}
let current = null;
export function closeSheet() { if (current) { const c = current; current = null; c(false); } }

/** גלילה עדינה של פריט שנפתח לאמצע המסך (כמו centerOnOpen באפליקציה). "פחות אנימציות" / הפחתת תנועה → בלי אנימציה. */
export function centerOnOpen(el) {
  if (!el) return;
  const calm = document.documentElement.classList.contains("calm") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  setTimeout(() => {
    const r = el.getBoundingClientRect();
    el.scrollIntoView({ block: r.height > innerHeight * 0.85 ? "start" : "center", behavior: calm ? "auto" : "smooth" });
  }, 80);
}
