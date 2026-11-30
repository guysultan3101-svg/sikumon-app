// חיפוש ברשימת המוסדות (30.11.2026): תיבה מעל הבחירה, מסננת תוך כדי הקלדה.
// "בן גוריון" מוצא גם "בן־גוריון", "ברל" / "Beit Berl" / "מכללת בית ברל" מוצאים את "המכללה האקדמית בית ברל".
// - בונים מחדש את האפשרויות (ולא מסתירים) – באייפון אפשרות מוסתרת עדיין מופיעה ברשימה.
// - התיבה אחרי הרשימה בתוך התווית, כדי שקורא מסך ימשיך להקריא את שם הרשימה ("מוסד לימודים").
// - ניקוי החיפוש מחזיר את הבחירה שהייתה (לא נשאר "אחר" אחרי חיפוש בלי תוצאה – אחרת שמירה דורסת את המוסד).
export const normUni = (s) => String(s || "").toLowerCase().replace(/[־\-–"'׳״().]/g, " ").replace(/\s+/g, " ").trim();
// מילים כלליות ("מכללת", "אוניברסיטת"...) לא מסננות – אחרת "מכללת שנקר" לא מוצא את "שנקר"
const GENERIC = new Set(["מכללת", "מכללה", "המכללה", "האקדמית", "אקדמית", "האקדמי", "אוניברסיטת", "אוניברסיטה", "האוניברסיטה", "מכון", "המכון", "המרכז", "מרכז", "college", "university", "academic"]);
export function uniMatches(name, q, aliases = {}) {
  const all = normUni(q).split(" ").filter(Boolean), specific = all.filter((w) => !GENERIC.has(w));
  const words = specific.length ? specific : all;
  const hay = [name, ...(aliases[name] || [])].map(normUni);
  return words.every((w) => hay.some((h) => h.includes(w)));
}
export function addUniSearch(select, list, { always = ["אחר"], aliases = {} } = {}) {
  if (!select || select.dataset.search) return;
  select.dataset.search = "1";
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const input = document.createElement("input");
  input.type = "search"; input.className = "uni-search"; input.autocomplete = "off";
  input.placeholder = "🔍 חיפוש מוסד לימודים (למשל: בית ברל)";
  input.setAttribute("aria-label", "חיפוש מוסד לימודים");
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") e.preventDefault(); });
  // בתוך התווית אבל אחרי הרשימה: התווית ממשיכה לשייך את שמה לרשימה (הפקד הראשון בה),
  // ובתצוגה (flex + order ב-CSS) התיבה מופיעה בין הכותרת לרשימה
  const wrap = select.closest("label") || select;
  if (wrap !== select) { wrap.classList.add("uni-label"); select.after(input); } else select.before(input);
  const note = document.createElement("span");
  note.className = "small muted"; note.setAttribute("aria-live", "polite");
  wrap.after(note);
  // base = הבחירה האמיתית. משתנה רק כשבוחרים בעצמם מהרשימה – לא מהקלדה בחיפוש (אחרת אות באמצע ההקלדה
  // "בוחרת" מוסד, וחיפוש שבסוף לא מצא כלום משאיר אותו – ושמירה דורסת את המוסד של המשתמש).
  let base = select.value;
  let own = false;   // האירוע ששולחים בעצמנו אחרי סינון – לא נחשב "בחירה"
  select.addEventListener("change", () => { if (!own) base = select.value; });
  input.addEventListener("input", () => {
    const q = normUni(input.value);
    const hits = q ? list.filter((n) => always.includes(n) || uniMatches(n, q, aliases)) : list;
    const real = hits.filter((n) => !always.includes(n));
    // אין תוצאה: נשארת הבחירה הקודמת (ולא "אחר"), כדי ששמירה בטעות לא תדרוס את המוסד
    let pick = !q ? base : real.includes(base) ? base : real[0] ?? base;
    select.innerHTML = hits.map((n) => `<option>${esc(n)}</option>`).join("");
    if (pick !== null && !hits.includes(pick)) { select.insertAdjacentHTML("afterbegin", `<option>${esc(pick)}</option>`); }
    if (pick !== null) select.value = pick;
    else select.value = always[0] ?? "";   // אין תוצאה: מוצג "אחר", אבל base לא משתנה – ניקוי מחזיר את הקודם
    note.textContent = !q ? "" : real.length ? (real.length === 1 ? "נמצא מוסד אחד" : `נמצאו ${real.length} מוסדות`) : "לא נמצא. אפשר לבחור \"אחר\"";
    own = true; select.dispatchEvent(new Event("change", { bubbles: true })); own = false;
  });
}
