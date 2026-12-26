// סיכום ויזואלי "3 לצד – מציצים לצדדים" (גיא אישר 18.12.2026, סקיצה: drafts/visual-summary-1218/live/s36peek.html)
// שקף פתיחה ("השיעור במספרים") ואחריו שקף לכל חלק. השקפים הסמוכים מציצים מהצדדים, מטושטשים.
// גובה המצגת = גובה השקף הנוכחי, כך שהדף נגמר איפה שהשקף נגמר.
//
// מקור הנתונים:
//  1. summary.viz (גרסה 1, החוזה ב-server/supabase/viz-schema.md) – 13 סוגי שקפים, הציורים נבנים כאן בקוד.
//  2. אין viz – בונים שקפים מהסיכום עצמו: כל ## הוא שקף. כך גם הסיכומים הישנים מוצגים בעיצוב החדש, בלי AI.
//
// אבטחה: כל טקסט שמגיע מה-viz עובר esc() לפני שהוא נכנס ל-HTML/SVG. לא סומכים על HTML מה-AI.
// נוסחאות: KaTeX נטען מ-jsdelivr רק כשיש נוסחה בסיכום (טעינה עצלה, עם SRI).
import { mdToHtml } from "./md.js";

// ---------- כלים בסיסיים ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const str = (v, max = 600) => (v == null || typeof v === "object" ? "" : String(v).trim().slice(0, max));
const arr = (a, max = 8) => (Array.isArray(a) ? a.slice(0, max) : []);
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// מילים באנגלית, קבצים ומספרים בתוך משפט בעברית: עטופים ב-bdi משמאל לימין, כדי שלא יתהפכו ("הצעה 3.pdf", "6.1.2027", "AI Audit")
// נוסחה שלמה ("Qd = 100 - 2P", "P(A) ≤ 0.5") היא קטע אחד: כל איבר לבדו היה גורם לסדר האיברים להתהפך בתוך משפט בעברית
const ATOM = String.raw`[A-Za-zÀ-ɏͰ-Ͽ0-9∞√∛][A-Za-zÀ-ɏͰ-Ͽ0-9₀-₉⁰-⁹²³¹ᵐⁿ¼½¾.,:/_%^+'’*!√∛∞\-]*(?:\((?:[^()\u0590-\u05FF]|\([^()\u0590-\u05FF]{0,60}\)){1,60}\)[⁰¹²³⁴-⁹ᵐⁿ]*%?)*`;
const PAREN = String.raw`\((?=[^\u0590-\u05FF()]*[A-Za-zͰ-Ͽ0-9])(?:[^()\u0590-\u05FF]|\([^()\u0590-\u05FF]{0,60}\)){1,120}\)[⁰¹²³⁴-⁹ᵐⁿ]*`;
const UNIT = `(?:${ATOM}|${PAREN})`;
const LTR_RUN = new RegExp(String.raw`(?:(?<=^|[\s(])[-−+])?${ATOM}(?:(?:\s*[=+\-−–×·÷*/<>≤≥≠≈→±|]\s*|\s+)[-−]?${UNIT})*|(?:(?<=^|[\s(])[-−+])?(?:${PAREN})+(?:\s*[=+\-−×·÷*/<>≤≥≠≈±]\s*[-−]?${UNIT})+`, "g");
function txt(s) {
  const t = String(s ?? ""); let out = "", last = 0;
  // a whole line in English (a rule, a sentence) – one left-to-right run, so "+", "/" and the final "." stay in place
  if (/[A-Za-z0-9]/.test(t) && !/[\u0590-\u05FF]/.test(t)) return `<bdi dir="ltr">${esc(t)}</bdi>`;
  for (const m of t.matchAll(LTR_RUN)) {
    const core = m[0].replace(/[.,:'’\-]+$/, ""); if (!core) continue;
    out += esc(t.slice(last, m.index)) + `<bdi dir="ltr">${esc(core)}</bdi>`; last = m.index + core.length;
  }
  return out + esc(t.slice(last));
}
// ---------- נוסחה בשורה משלה (גיא, 24.12.2026) ----------
// "משוואה מהצורה ax² + bx + c = 0 – פתרון בנוסחה" => שלוש שורות: המילים, הנוסחה, המילים.
// The same rules live in the app's src/core/mathLines.ts (native text). Change both together.
const HEB = /[\u0590-\u05FF]/;
const UNIT_AFTER = /^\s*(?:₪|%|ש["״]ח|שקלים|שקל|אג['׳]|אלף|מיליון|יחידות)(?:\s+(?:לשנה|לחודש|ליום|לשעה|ליחידה))?(?=[\s,.;:)]|$)/;
// a formula or a calculation. Not: "x²", "2a", "24/7", "10-20", and a given value or a comparison inside a sentence ("P = 10", "MC > ATC")
function isMath(r) {
  if (/^[\wͰ-Ͽ₀-₉]+\s*[<>≤≥]\s*[\wͰ-Ͽ₀-₉.,]+%?$/.test(r)) return false;
  if (/[=≤≥≠≈<>]/.test(r)) return !/^[A-Za-zͰ-Ͽ][\wͰ-Ͽ₀-₉]*\s*[=<>≤≥≈]\s*[-−]?[\d.,]+%?$/.test(r);
  if (/^(?:Ctrl|Cmd|Alt|Shift|Fn|Win)\b/i.test(r)) return false;   // a keyboard shortcut, "Ctrl+A"
  if (r.length <= 5 || /(?:^|\s)[A-Za-z]{5,}/.test(r)) return false;   // "x − 2" stays in the sentence
  return /\S\s*[+−×·÷*±]\s*\S/.test(r) || (/\S\s+[-–/]\s+\S/.test(r) && /[A-Za-zͰ-Ͽ²³√]/.test(r));
}
// "x₁ = … , x₂ = …": long ones go one under the other, short ones ("a = 1, b = −3") stay together
function splitList(r) {
  const short = r.length <= 24;
  const out = []; let depth = 0, from = 0;
  for (let i = 0; i < r.length; i++) {
    if (r[i] === "(") depth++; else if (r[i] === ")") depth--;
    else if ((r[i] === ":" || r[i] === "." || (r[i] === "," && !short)) && !depth && /\s/.test(r[i + 1] || "") && /=/.test(r.slice(from, i)) && /=/.test(r.slice(i))) { out.push(r.slice(from, i).trim()); from = i + 1; }
  }
  out.push(r.slice(from).trim());
  return out;
}
// text => [{ t, f }]: f "ltr" = a formula, "rtl" = a formula written in Hebrew words ("רווח = הכנסות − הוצאות"), "" = words
export function mathParts(s) {
  const text = String(s ?? "");
  if (!HEB.test(text)) return isMath(text.trim().replace(/[.,:]+$/, "")) ? splitList(text.trim()).map((t) => ({ t, f: "ltr" })) : [{ t: text, f: "" }];
  const runs = [...text.matchAll(LTR_RUN)].map((m) => { const core = m[0].replace(/[.,:'’\-\s]+$/, ""); return { a: m.index, b: m.index + core.length, r: core }; }).filter((x) => x.r);
  // "**MC** = 10/2 = 5": the text starts in the middle of a formula, so its first clause stays with the bold word
  const mid = /^\s*[=≈≤≥<>×·+]/.test(text) ? (text.match(/^.*?[^\s](?=[.;:,](?:\s|$)|$)/)?.[0].length ?? 0) : 0;
  const inRun = (i) => runs.some((x) => i >= x.a && i < x.b);
  const cuts = [];
  // 1. formulas in Hebrew words: the whole clause around the "="
  for (let i = 0, depth = 0, from = 0; i <= text.length; i++) {
    const ch = text[i];
    if (ch === "(") depth++; else if (ch === ")") depth = Math.max(0, depth - 1);
    if (i === text.length || (!depth && !inRun(i) && /[:;.,]/.test(ch) && /\s/.test(text[i + 1] || " "))) {
      const cl = text.slice(from, i);
      const rel = /[\u0590-\u05FF]["״)%₪]*\s*[=≈]\s*\S|\S\s*[=≈]\s*\(?[\u0590-\u05FF]/.test(cl);
      if (rel && from >= mid && !/=\s*$/.test(cl)) {   // "רווח = 62 − 25 =" goes on in the next (bold) run
        const lead = cl.length - cl.trimStart().length; cuts.push({ a: from + lead, b: from + cl.trimEnd().length, f: "rtl" }); }
      from = i + 1;
    }
  }
  // 2. formulas in letters and numbers
  for (const x of runs) {
    if (!isMath(x.r) || x.a < mid || /^\s*=\s*$/.test(text.slice(x.b)) || cuts.some((k) => x.a < k.b && x.b > k.a)) continue;
    const u = text.slice(x.b).match(UNIT_AFTER);
    cuts.push({ a: x.a, b: x.b + (u ? u[0].length : 0), f: "ltr" });
  }
  if (!cuts.length) return [{ t: text, f: "" }];
  cuts.sort((p, q) => p.a - q.a);
  const out = []; let last = 0;
  const words = (t) => { if (t.trim()) out.push({ t, f: "" }); };   // spaces are kept: a bold word may come right after
  for (const k of cuts) { words(text.slice(last, k.a)); (k.f === "ltr" ? splitList(text.slice(k.a, k.b)) : [text.slice(k.a, k.b)]).forEach((t) => out.push({ t, f: k.f })); last = k.b; }
  words(text.slice(last));
  // 3. what is left of the sentence around the formula: no orphan brackets, dashes and commas
  for (let i = 0; i < out.length; i++) {
    if (out[i].f) continue;
    if (out[i - 1]?.f) {
      const before = out.slice(0, i - 1).reverse().find((x) => !x.f);
      if (/^\s*\)/.test(out[i].t) && before && before.t.lastIndexOf("(") > before.t.lastIndexOf(")")) {
        const at = before.t.lastIndexOf("("); before.t = before.t.slice(0, at).replace(/([^\s,.:;])\s+$/, "$1, ") + before.t.slice(at + 1); out[i].t = out[i].t.replace(/^\s*\)/, "");
      }
      if (/^\s*\?/.test(out[i].t)) { out[i - 1].t += "?"; out[i].t = out[i].t.replace(/^\s*\?/, ""); }
      out[i].t = out[i].t.replace(/^[\s.,;:]*(?:[–—\-]\s+)?/, "");
    }
    if (out[i + 1]?.f) out[i].t = out[i].t.replace(/[\s,;]*(?:(?:^|\s)ו-?)?\s*$/, "").replace(/\s+[–—\-]$/, "").trimEnd();
  }
  return out.filter((x) => x.f || /[\p{L}\p{N}]/u.test(x.t));
}
// the same, as HTML: every formula is a block of its own
function lines(s) {
  const ps = mathParts(s);
  if (!ps.some((p) => p.f)) return txt(s);
  return ps.map((p) => (p.f ? `<span class="vzs-ml" dir="${p.f}">${HEB.test(p.t) ? txt(p.t) : esc(p.t)}</span>` : txt(p.t))).join("");
}
// אותו דבר בתוך SVG, שאין בו bdi: תווי בידוד של יוניקוד. רק כשהנוסחה מעורבת בעברית
const iso = (l) => (/[\u0590-\u05FF]/.test(l) ? String(l).replace(LTR_RUN, (r) => { const core = r.replace(/[.,:'’\-]+$/, ""); return core ? `\u2066${core}\u2069${r.slice(core.length)}` : r; }) : l);
// טקסט עם נוסחאות: $...$ (בתוך שורה) או $$...$$ (שורה נפרדת). הנוסחה נשמרת ב-data-tex (מוברח) ומצוירת אחר כך ב-KaTeX
const texSpan = (tex, display) => `<span class="vzs-tex${display ? " d" : ""}" dir="ltr" data-tex="${esc(tex)}">${esc(plainTex(tex))}</span>`;
function rich(s, own = true) {   // own: formulas get a line of their own (not inside table cells)
  const t = str(s, 1200), txt_ = own ? lines : txt; let out = "", last = 0;
  const re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g; let m;
  while ((m = re.exec(t))) { const tex = m[1] ?? m[2]; out += txt_(t.slice(last, m.index)) + texSpan(tex, !!m[1] || (own && texMath(tex) && t.trim() !== m[0])); last = re.lastIndex; }
  return out + txt_(t.slice(last));
}
// $...$ inside a sentence that is a real formula (not just "$x^2$")
const texMath = (tex) => /=|\\(?:leq|le|geq|ge|neq|approx|frac|sum|int|lim)\b/.test(tex) || /\S\s*[+\-]\s*\S/.test(tex.replace(/[_^]\{[^}]*\}/g, "")) && tex.length > 6;
// לפני ש-KaTeX נטען (או בלי רשת): הנוסחה כטקסט קריא
const plainTex = (s) => String(s).replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, "($1)/($2)").replace(/\\sqrt\{([^}]*)\}/g, "√($1)").replace(/\\(?:text|mathrm)\{([^}]*)\}/g, "$1")
  .replace(/\\times/g, "×").replace(/\\cdot/g, "·").replace(/\\pm/g, "±").replace(/\\(?:leq|le)\b/g, "≤").replace(/\\(?:geq|ge)\b/g, "≥").replace(/\\neq/g, "≠").replace(/\\approx/g, "≈")
  .replace(/\\Delta/g, "Δ").replace(/\\alpha/g, "α").replace(/\\beta/g, "β").replace(/\\sigma/g, "σ").replace(/\\mu/g, "μ").replace(/\\sum/g, "Σ").replace(/\\infty/g, "∞").replace(/\\to/g, "→").replace(/\\lim/g, "lim")
  .replace(/\\(left|right)/g, "").replace(/\\[,;!]/g, " ").replace(/[{}]/g, "");

// ---------- אייקונים (lucide-static 0.460, רישיון ISC) – מוטמעים, בלי תלות ברשת ----------
const ICONS = {"search": "<circle cx=\"11\" cy=\"11\" r=\"8\"/><path d=\"m21 21-4.3-4.3\"/>", "flask": "<path d=\"M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2\"/><path d=\"M8.5 2h7\"/><path d=\"M7 16h10\"/>", "chart": "<path d=\"M3 3v16a2 2 0 0 0 2 2h16\"/><path d=\"M18 17V9\"/><path d=\"M13 17V5\"/><path d=\"M8 17v-3\"/>", "flag": "<path d=\"M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z\"/><line x1=\"4\" x2=\"4\" y1=\"22\" y2=\"15\"/>", "users": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"/><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"/>", "clock": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><polyline points=\"12 6 12 12 16 14\"/>", "file": "<path d=\"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z\"/><path d=\"M14 2v4a2 2 0 0 0 2 2h4\"/><path d=\"M10 9H8\"/><path d=\"M16 13H8\"/><path d=\"M16 17H8\"/>", "target": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><circle cx=\"12\" cy=\"12\" r=\"6\"/><circle cx=\"12\" cy=\"12\" r=\"2\"/>", "layers": "<path d=\"m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z\"/><path d=\"m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65\"/><path d=\"m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65\"/>", "book": "<path d=\"M12 7v14\"/><path d=\"M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z\"/>", "lightbulb": "<path d=\"M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5\"/><path d=\"M9 18h6\"/><path d=\"M10 22h4\"/>", "calendar": "<path d=\"M8 2v4\"/><path d=\"M16 2v4\"/><rect width=\"18\" height=\"18\" x=\"3\" y=\"4\" rx=\"2\"/><path d=\"M3 10h18\"/>", "alert": "<path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\"/><path d=\"M12 9v4\"/><path d=\"M12 17h.01\"/>", "check": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m9 12 2 2 4-4\"/>", "help": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3\"/><path d=\"M12 17h.01\"/>", "scale": "<path d=\"m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z\"/><path d=\"m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z\"/><path d=\"M7 21h10\"/><path d=\"M12 3v18\"/><path d=\"M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2\"/>", "trending-up": "<polyline points=\"22 7 13.5 15.5 8.5 10.5 2 17\"/><polyline points=\"16 7 22 7 22 13\"/>", "list": "<path d=\"m3 17 2 2 4-4\"/><path d=\"m3 7 2 2 4-4\"/><path d=\"M13 6h8\"/><path d=\"M13 12h8\"/><path d=\"M13 18h8\"/>", "git-compare": "<path d=\"M8 3 4 7l4 4\"/><path d=\"M4 7h16\"/><path d=\"m16 21 4-4-4-4\"/><path d=\"M20 17H4\"/>", "map": "<path d=\"M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z\"/><path d=\"M15 5.764v15\"/><path d=\"M9 3.236v15\"/>", "message": "<path d=\"M7.9 20A9 9 0 1 0 4 16.1L2 22Z\"/>", "pen": "<path d=\"M12 20h9\"/><path d=\"M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z\"/>", "cog": "<path d=\"M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z\"/><path d=\"M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z\"/><path d=\"M12 2v2\"/><path d=\"M12 22v-2\"/><path d=\"m17 20.66-1-1.73\"/><path d=\"M11 10.27 7 3.34\"/><path d=\"m20.66 17-1.73-1\"/><path d=\"m3.34 7 1.73 1\"/><path d=\"M14 12h8\"/><path d=\"M2 12h2\"/><path d=\"m20.66 7-1.73 1\"/><path d=\"m3.34 17 1.73-1\"/><path d=\"m17 3.34-1 1.73\"/><path d=\"m11 13.73-4 6.93\"/>", "sparkles": "<path d=\"M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z\"/><path d=\"M20 3v4\"/><path d=\"M22 5h-4\"/><path d=\"M4 17v2\"/><path d=\"M5 18H3\"/>", "x": "<circle cx=\"12\" cy=\"12\" r=\"10\"/><path d=\"m15 9-6 6\"/><path d=\"m9 9 6 6\"/>", "ok": "<path d=\"M20 6 9 17l-5-5\"/>", "calc": "<rect width=\"16\" height=\"20\" x=\"4\" y=\"2\" rx=\"2\"/><line x1=\"8\" x2=\"16\" y1=\"6\" y2=\"6\"/><line x1=\"16\" x2=\"16\" y1=\"14\" y2=\"18\"/><path d=\"M16 10h.01\"/><path d=\"M12 10h.01\"/><path d=\"M8 10h.01\"/><path d=\"M12 14h.01\"/><path d=\"M8 14h.01\"/><path d=\"M12 18h.01\"/><path d=\"M8 18h.01\"/>", "filter": "<polygon points=\"22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3\"/>", "repeat": "<path d=\"m17 2 4 4-4 4\"/><path d=\"M3 11v-1a4 4 0 0 1 4-4h14\"/><path d=\"m7 22-4-4 4-4\"/><path d=\"M21 13v1a4 4 0 0 1-4 4H3\"/>", "sigma": "<path d=\"M18 7V5a1 1 0 0 0-1-1H6.5a.5.5 0 0 0-.4.8l4.5 6a2 2 0 0 1 0 2.4l-4.5 6a.5.5 0 0 0 .4.8H17a1 1 0 0 0 1-1v-2\"/>"};
const ICON_OK = new Set(Object.keys(ICONS));
const icon = (n, cls = "") => `<svg class="vzs-i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[ICON_OK.has(n) ? n : "sparkles"]}</svg>`;

// ---------- ציורי SVG ----------
function wrap(t, max, lines = 2) {
  const out = []; let line = "";
  String(t).split(/\s+/).filter(Boolean).forEach((w) => { if ((line + " " + w).trim().length > max && line) { out.push(line); line = w; } else line = (line + " " + w).trim(); });
  if (line) out.push(line);
  if (out.length > lines) { out.length = lines; out[lines - 1] = out[lines - 1].slice(0, max - 1) + "…"; }
  return out.map((l) => (l.length > max + 2 ? l.slice(0, max) + "…" : l));
}
const tx = (t, x, y, { size = 14, cls = "", max = 99, lines = 2, weight = 700 } = {}) => {
  const ls = wrap(t, max, lines), y0 = y - ((ls.length - 1) * size * 1.2) / 2;
  return `<text class="${cls}" x="${x}" y="${y0.toFixed(1)}" font-size="${size}" font-weight="${weight}" text-anchor="middle" dominant-baseline="middle">${ls.map((l, i) => `<tspan x="${x}" dy="${i ? size * 1.2 : 0}">${esc(iso(l))}</tspan>`).join("")}</text>`;
};
const svg = (vb, body, label, cls = "") => `<svg class="vzs-svg ${cls}" viewBox="${vb}" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
function gear(cx, cy, r, teeth, cls, hub, hubCls) {
  let d = ""; const ri = r * 0.8;
  for (let i = 0; i < teeth * 2; i++) {
    const a0 = (i / (teeth * 2)) * Math.PI * 2, a1 = ((i + 1) / (teeth * 2)) * Math.PI * 2, rr = i % 2 ? ri : r;
    const p = (a, R) => `${(cx + R * Math.cos(a)).toFixed(1)} ${(cy + R * Math.sin(a)).toFixed(1)}`;
    d += (i ? "L" : "M") + p(a0 + (i % 2 ? 0 : 0.05), rr) + "L" + p(a1 - (i % 2 ? 0 : 0.05), rr);
  }
  return `<path class="${cls}" d="${d}Z"/><circle class="${hubCls}" cx="${cx}" cy="${cy}" r="${(r * hub).toFixed(1)}"/>`;
}
const ON = ["t-on0", "t-on1", "t-on2", "t-on3"];   // צבע טקסט שקריא על כל אחד מ-4 צבעי המילוי

// שרשרת גלגלי שיניים: הראשון מימין, כל גלגל מניע את הבא (סיבה ← תוצאה)
function drawChain(items) {
  const n = items.length, R = 46, gap = 84, W = gap * (n - 1) + R * 2 + 24;
  let b = "", t = "";
  items.forEach((it, i) => {
    const x = W - 12 - R - i * gap, y = i % 2 ? 106 : 62;
    b += gear(x, y, R, 11, `s-ink p${i % 4}`, 0.66, "s-ink f-card");
    t += tx(it.k, x, y, { size: 13.5, max: 8 });
  });
  b += `<path class="s-c" d="M${W - 24} 172H34" stroke-width="2.6" marker-end="url(#vzs-arr)"/>`;
  t += tx("כל גלגל מניע את הבא", W / 2, 192, { size: 12.5, cls: "t-soft", weight: 500 });
  return svg(`0 6 ${W} 196`, b + t, "שרשרת: " + items.map((x) => x.k).join(" ← "));
}
// שכבות: עד 4 – עיגולים קונצנטריים (מבחוץ פנימה); 5–6 – פירמידה (מלמעלה למטה)
function drawLayers(items) {
  const n = items.length;
  if (n <= 4) {
    const C = 160, R = 150, step = R / n; let b = "", t = "";
    items.forEach((it, i) => { b += `<circle cx="${C}" cy="${C}" r="${(R - i * step).toFixed(1)}" class="p${i % 4} s-card"/>`; });
    items.forEach((it, i) => {
      const r0 = R - i * step, r1 = r0 - step, y = i === n - 1 ? C : C - (r0 + r1) / 2;
      t += tx(it.k, C, y, { size: i === n - 1 ? 15 : 14, cls: ON[i % 4], max: i === n - 1 ? Math.max(6, Math.round(step / 6)) : 22, lines: i === n - 1 ? 2 : 1 });
    });
    return svg("0 0 320 320", b + t, "שכבות מבחוץ פנימה: " + items.map((x) => x.k).join(", "), "vzs-rings");
  }
  const W = 360, H = 52, gap = 6; let b = "", t = "";
  items.forEach((it, i) => {
    const y = i * (H + gap), w0 = W * (0.34 + (0.66 * i) / n), w1 = W * (0.34 + (0.66 * (i + 1)) / n);
    b += `<path class="p${i % 4} s-card" d="M${(W - w0) / 2} ${y}H${(W + w0) / 2}L${(W + w1) / 2} ${y + H}H${(W - w1) / 2}Z"/>`;
    t += tx(it.k, W / 2, y + H / 2, { size: 14.5, cls: ON[i % 4], max: Math.round(w0 / 9), lines: 1 });
  });
  return svg(`0 -2 ${W} ${n * (H + gap) + 2}`, b + t, "פירמידה מלמעלה למטה: " + items.map((x) => x.k).join(", "), "vzs-pyr");
}

// משפך: שלבים שמסננים מלמעלה למטה (בדיקות, סינון, צמצום)
function drawFunnel(items) {
  const n = items.length, W = 360, H = 50, gap = 6; let b = "", t = "";
  items.forEach((it, i) => {
    const y = i * (H + gap), w0 = W * (1 - (0.55 * i) / n), w1 = W * (1 - (0.55 * (i + 1)) / n);
    b += `<path class="p${i % 4} s-card" d="M${(W - w0) / 2} ${y}H${(W + w0) / 2}L${(W + w1) / 2} ${y + H}H${(W - w1) / 2}Z"/>`;
    t += tx(it.k, W / 2, y + H / 2, { size: 14.5, cls: ON[i % 4], max: Math.round(w1 / 9), lines: 1 });
  });
  return svg(`0 -2 ${W} ${n * (H + gap) + 2}`, b + t, "משפך מלמעלה למטה: " + items.map((x) => x.k).join(", "), "vzs-pyr");
}
// מעגל: תהליך שחוזר על עצמו – עיגולים על טבעת עם חצים ביניהם
function drawCycle(items) {
  const n = items.length, C = 170, R = 118, r = 44; let b = `<circle cx="${C}" cy="${C}" r="${R}" class="s-thin" fill="none"/>`, t = "";
  const pt = (i, rad = R) => { const a = -Math.PI / 2 + (i / n) * Math.PI * 2; return [C + rad * Math.cos(a), C + rad * Math.sin(a)]; };
  items.forEach((it, i) => {
    const a0 = -Math.PI / 2 + (i / n) * Math.PI * 2 + 0.42, a1 = -Math.PI / 2 + ((i + 1) / n) * Math.PI * 2 - 0.42;
    b += `<path class="s-c" fill="none" stroke-width="2.6" marker-end="url(#vzs-arr)" d="M${(C + R * Math.cos(a0)).toFixed(1)} ${(C + R * Math.sin(a0)).toFixed(1)}A${R} ${R} 0 0 1 ${(C + R * Math.cos(a1)).toFixed(1)} ${(C + R * Math.sin(a1)).toFixed(1)}"/>`;
  });
  items.forEach((it, i) => { const [x, y] = pt(i); b += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" class="p${i % 4} s-card"/>`; t += tx(it.k, x, y, { size: 13, cls: ON[i % 4], max: 9 }); });
  return svg("0 0 340 340", b + t, "מעגל שחוזר: " + items.map((x) => x.k).join(" ← "), "vzs-cyc");
}
// גרף תזוזה (כלכלה): עקומה לפני (רציפה) ואחרי (מקווקוות), וחץ לכיוון התזוזה. צירים כמו בספר: P למעלה, X ימינה
function drawShift(s) {
  const up = s.curve !== "down", right = s.dir !== "left", W = 320, H = 240, O = [44, 206], L = 140;
  const B = O[0] + 74;   // room on both sides, so a shifted line never crosses the axis
  const ln = (dx) => up ? `M${B + dx} ${O[1] - 12}L${B + L + dx} ${O[1] - 12 - L}` : `M${B + dx} ${O[1] - 12 - L}L${B + L + dx} ${O[1] - 12}`;
  const d = right ? 52 : -52, from = str(s.from, 12) || (up ? "S" : "D"), to = str(s.to, 12) || from + "′";
  const end = (dx) => up ? [B + L + dx, O[1] - 12 - L] : [B + L + dx, O[1] - 12 - 16];
  const [ex0, ey0] = end(0), [ex1, ey1] = end(d), mx = B + L / 2, my = O[1] - 12 - L / 2;
  let b = `<path class="s-ink" fill="none" d="M${O[0]} 18V${O[1]}H${W - 10}"/>`;
  b += `<path class="s-ink" fill="none" stroke-width="3.2" d="${ln(0)}"/><path class="s-c" fill="none" stroke-width="3.2" stroke-dasharray="8 6" d="${ln(d)}"/>`;
  b += `<path class="s-c" fill="none" stroke-width="2.6" marker-end="url(#vzs-arr)" d="M${mx + (right ? 6 : -6)} ${my}h${d * 0.7}"/>`;
  let t = `<text class="t-soft" x="${O[0] - 14}" y="26" font-size="14" font-weight="700" text-anchor="middle" direction="ltr">${esc(str(s.y, 6) || "P")}</text><text class="t-soft" x="${W - 14}" y="${O[1] + 18}" font-size="14" font-weight="700" text-anchor="middle" direction="ltr">${esc(str(s.x, 6) || "X")}</text>`;
  t += `<text x="${ex0 + 4}" y="${ey0 - 6}" font-size="15" font-weight="800" direction="ltr">${esc(from)}</text><text class="t-c" x="${ex1 + 4}" y="${ey1 - 6}" font-size="15" font-weight="800" direction="ltr">${esc(to)}</text>`;
  return svg(`0 0 ${W + 30} ${H}`, b + t, `גרף: העקומה ${from} זזה ${right ? "ימינה" : "שמאלה"} ל-${to}`, "vzs-shift");
}

// דיאגרמת ון: שתי קבוצות והחיתוך שלהן (AND = רק החיתוך, OR = הכול)
function drawVenn(s) {
  const a = str(s.a?.k ?? s.a, 18), b = str(s.b?.k ?? s.b, 18), mid = str(s.both, 18), hi = s.highlight === "both" || s.highlight === "all" ? s.highlight : "";
  const op = (x) => (hi === "all" || (hi === "both" && x === "m") ? 1 : 0.18);
  let g = `<circle cx="125" cy="105" r="80" class="p0" fill-opacity="${hi === "all" ? 0.85 : 0.35}"/><circle cx="215" cy="105" r="80" class="p1" fill-opacity="${hi === "all" ? 0.85 : 0.35}"/>`;
  if (hi === "both") g += `<path class="p2" d="M170 39 A80 80 0 0 1 170 171 A80 80 0 0 1 170 39Z"/>`;
  g += `<circle cx="125" cy="105" r="80" fill="none" class="s-ink"/><circle cx="215" cy="105" r="80" fill="none" class="s-ink"/>`;
  const t = tx(a, 92, 105, { size: 14, max: 9, cls: hi === "all" ? "t-on0" : "" }) + tx(b, 248, 105, { size: 14, max: 9, cls: hi === "all" ? "t-on1" : "" }) + (mid ? tx(mid, 170, 105, { size: 12.5, max: 7, cls: hi ? "t-on2" : "" }) : "");
  void op;
  return svg("0 0 340 210", g + t, `דיאגרמת ון: ${a}, ${b}${mid ? ", בחיתוך: " + mid : ""}`, "vzs-venn");
}
// טבלת 2×2: שתי שאלות כן/לא, ובכל משבצת מה קורה (משבצת עם x = "אי אפשר")
function drawMatrix(s) {
  const r = arr(s.rows, 2).map((x) => str(x, 16)), c = arr(s.cols, 2).map((x) => str(x, 16)), cells = arr(s.cells, 4).map((x) => (typeof x === "string" ? { k: x } : x || {}));
  let b = "", t = "";
  const Y0 = 44, W = 116, H = 70, TW = 340, colX = (j) => TW - 96 - W * (j + 1);   // right to left: labels on the right, column 1 next to them
  c.forEach((k, j) => (t += tx(k, colX(j) + W / 2, 22, { size: 13.5, max: 13 })));
  r.forEach((k, i) => (t += tx(k, TW - 46, Y0 + H * i + H / 2, { size: 13.5, max: 10 })));
  cells.forEach((cel, n) => {
    const i = Math.floor(n / 2), j = n % 2, x = colX(j), y = Y0 + H * i, no = !!cel.x;
    b += `<rect x="${x + 3}" y="${y + 3}" width="${W - 6}" height="${H - 6}" rx="12" class="${no ? "f-card s-thin" : "p" + (n % 4)}"/>`;
    t += tx((no ? "✕ " : "") + str(cel.k, 30), x + W / 2, y + H / 2, { size: 13, max: 14, lines: 2, cls: no ? "t-soft" : ON[n % 4] });
  });
  return svg(`0 0 ${TW} ${Y0 + H * 2 + 6}`, b + t, "טבלה 2 על 2: " + cells.map((x) => str(x.k, 30)).join(", "), "vzs-matrix");
}
// מפת מושגים: מושג במרכז וענפים סביבו
function drawMind(s) {
  const center = str(s.center, 20) || "", xs = arr(s.items, 6).map(kv), n = xs.length, C = [170, 150];
  let b = "", t = "";
  xs.forEach((it, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2, x = C[0] + 118 * Math.cos(a), y = C[1] + 108 * Math.sin(a);
    b += `<path d="M${C[0]} ${C[1]}L${x.toFixed(1)} ${y.toFixed(1)}" class="s-thin"/><rect x="${(x - 52).toFixed(1)}" y="${(y - 22).toFixed(1)}" width="104" height="44" rx="14" class="p${i % 4} s-card"/>`;
    t += tx(it.k, x, y, { size: 13, max: 12, lines: 2, cls: ON[i % 4] });
  });
  b += `<circle cx="${C[0]}" cy="${C[1]}" r="52" class="f-card s-ink"/>`;
  t += tx(center, C[0], C[1], { size: 15, max: 10, lines: 2, weight: 800 });
  return svg("0 0 340 300", b + t, `מפת מושגים: ${center} – ${xs.map((x) => x.k).join(", ")}`, "vzs-mind");
}
// ציר מספרים: נקודות על ציר (למשל הגמישות לאורך עקומה: 0 → 1 → ∞)
function drawLine(s) {
  const xs = arr(s.items, 6).map(kv), n = xs.length, L = 40, R = 300;
  let b = `<path d="M${L - 14} 70H${R + 14}" class="s-ink" stroke-width="2.4" marker-end="url(#vzs-arr)"/>`, t = "";
  xs.forEach((it, i) => {
    const x = n === 1 ? (L + R) / 2 : L + ((R - L) * i) / (n - 1);
    b += `<circle cx="${x}" cy="70" r="9" class="p${i % 4} s-card"/>`;
    t += `<text x="${x}" y="46" font-size="15" font-weight="800" text-anchor="middle" direction="ltr">${esc(str(it.k, 10))}</text>` + tx(it.v, x, 104, { size: 12.5, max: 11, lines: 2, cls: "t-soft", weight: 600 });
  });
  return svg("0 0 340 130", b + t, "ציר: " + xs.map((x) => x.k + " " + x.v).join(", "), "vzs-line");
}
// שטח מתחת לצפיפות אחידה: מלבן בגובה 1/(b−a), והחלק המסומן = ההסתברות בקטע
function drawArea(s) {
  const a = +s.a, bb = +s.b, c = +s.c, d = +s.d;
  if (![a, bb, c, d].every(Number.isFinite) || bb <= a) return "";
  const X = (v) => 40 + ((v - a) / (bb - a)) * 250, top = 50, base = 150;
  let g = `<path d="M24 ${base}H320" class="s-ink" stroke-width="2"/><rect x="${X(a)}" y="${top}" width="${X(bb) - X(a)}" height="${base - top}" class="p0" fill-opacity=".18" stroke="var(--vz-a)" stroke-width="2"/>`;
  g += `<rect x="${X(c)}" y="${top}" width="${X(d) - X(c)}" height="${base - top}" class="p2"/>`;
  let t = [a, c, d, bb].map((v) => `<text x="${X(v)}" y="${base + 20}" font-size="14" font-weight="700" text-anchor="middle" direction="ltr">${esc(String(v))}</text>`).join("");
  t += `<text x="${X(a)}" y="${top - 10}" font-size="13.5" font-weight="700" text-anchor="start" direction="ltr">f = ${esc(str(s.h, 14) || "1/(b−a)")}</text>`;
  t += tx(str(s.label, 24), (X(c) + X(d)) / 2, (top + base) / 2, { size: 15, max: 12, lines: 2, cls: "t-on2", weight: 800 });
  return svg("0 30 340 150", g + t, `שטח מתחת לצפיפות בין ${c} ל-${d}: ${str(s.label, 24)}`, "vzs-area");
}

// גרף עם כמה עקומות על אותם צירים, מנקודות שכתובות בסיכום (למשל MC, AVC והמחיר). הנקודות מחושבות בקוד, לא ציור של AI
function drawPlot(s) {
  const L = arr(s.lines, 4).filter((l) => arr(l?.pts, 40).length > 1), all = L.flatMap((l) => arr(l.pts, 40)); if (!L.length) return "";
  const num = (v, d) => (Number.isFinite(+v) && v !== undefined && v !== null ? +v : d);
  const x0 = num(s.x0, 0), x1 = num(s.x1, Math.max(...all.map((p) => p[0]))), y0 = num(s.y0, 0), y1 = num(s.y1, Math.max(...all.map((p) => p[1])));
  if (!(x1 > x0 && y1 > y0)) return "";
  const W = 340, H = 236, l = 34, r = 304, t = 24, b = 200, X = (v) => l + ((v - x0) / (x1 - x0)) * (r - l), Y = (v) => b - ((v - y0) / (y1 - y0)) * (b - t), base = Y(Math.max(0, y0));
  const COL = ["--vz-a", "--vz-c", "--vz-b", "--vz-d"], f = (n) => n.toFixed(1);
  // the anchor is a side of the drawing (start = left), also for Hebrew text
  const label = (k, x, y, st = "", a = "middle", z = 13) => { const rtl = /[\u0590-\u05FF]/.test(k), an = rtl && a !== "middle" ? (a === "start" ? "end" : "start") : a; return `<text x="${f(x)}" y="${f(y)}" font-size="${z}" font-weight="700" text-anchor="${an}" ${st} style="direction:${rtl ? "rtl" : "ltr"};paint-order:stroke;stroke:var(--vz-card);stroke-width:4px;stroke-linejoin:round">${esc(k)}</text>`; };
  let g = `<path d="M${l} ${t - 12}V${b}M${l} ${f(base)}H${r + 20}" class="s-ink" fill="none"/>`, q = "";
  if (s.h && Number.isFinite(+s.h.y)) { g += `<path d="M${l} ${f(Y(+s.h.y))}H${r}" class="s-ink" fill="none" stroke-dasharray="5 5"/>`; q += label(str(s.h.k, 16), l + 6, Y(+s.h.y) - 7, 'fill="currentColor"', "start"); }
  L.forEach((li, i) => {
    const p = arr(li.pts, 40).map((z) => [X(+z[0]), Y(+z[1])]);
    g += `<path d="M${p.map((z) => f(z[0]) + " " + f(z[1])).join("L")}" fill="none" stroke="var(${COL[i]})" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/>`;
    const e = p[li.at === "start" ? 0 : p.length - 1]; q += label(str(li.k, 14), e[0] + (li.dx ?? 0), e[1] + (li.dy ?? -9), 'fill="currentColor"');
  });
  arr(s.marks, 8).forEach((m) => { const x = X(+m.x), y = Y(+m.y); if (m.drop) g += `<path d="M${f(x)} ${f(y)}V${f(base)}" class="s-thin" fill="none" stroke-dasharray="3 4"/>`; g += `<circle cx="${f(x)}" cy="${f(y)}" r="6" class="p${m.c ?? 3} s-card"/>`; if (m.k) q += label(str(m.k, 18), x + (m.dx ?? 0), y + (m.dy ?? -12), 'fill="currentColor"'); });
  arr(s.ticks, 8).forEach((v) => { q += label(String(v), X(+v), base + 17, 'class="t-soft"', "middle", 12); });
  q += label(str(s.y, 14), l + 4, 10, 'class="t-soft"', "start", 12) + label(str(s.x, 18), r + 18, b + 32, 'class="t-soft"', "end", 12);
  return svg(`0 -4 ${W} ${H + 4}`, g + q, "גרף: " + (str(s.cap, 120) || L.map((z) => z.k).join(", ")), "vzs-plot");
}
// ציור שנכנס לתוך השקף של הטקסט המלא: section.at = הכותרת (##), section.after = תת-כותרת (###). הטקסט לא מתקצר
const FIG = { plot: drawPlot, shift: drawShift, numberline: drawLine, mindmap: drawMind, matrix: drawMatrix, venn: drawVenn, area: drawArea, chain: (s) => drawChain(arr(s.items, 5).map(kv)), funnel: (s) => drawFunnel(arr(s.items, 5).map(kv)), cycle: (s) => drawCycle(arr(s.items, 6).map(kv)) };
function figsInto(box, title, figs) {
  let prev = null;
  for (const s of figs) {
    if (!title.startsWith(s.at)) continue; let h = ""; try { h = FIG[s.kind]?.(s) || ""; } catch { h = ""; } if (!h) continue;
    const el = document.createElement("figure"); el.className = "vzs-in"; el.innerHTML = `<div class="vzs-fig" style="max-width:360px">${h}</div>${s.cap ? `<figcaption>${txt(str(s.cap, 160))}</figcaption>` : ""}`;
    const sub = s.after && [...box.querySelectorAll("h3")].find((x) => x.textContent.trim().startsWith(s.after));
    if (sub) sub.after(el); else if (prev) prev.after(el); else box.prepend(el); if (!sub) prev = el;
  }
}

// ---------- תבניות לפי סוג ----------
const MONTHS = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
function parseDate(s) {
  let m = String(s).match(/(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return { d: +m[3], m: +m[2], y: m[1] };
  m = String(s).match(/(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?/); if (m && +m[2] >= 1 && +m[2] <= 12) return { d: +m[1], m: +m[2], y: m[3] || "" };
  return null;
}
const kv = (it) => (typeof it === "string" ? { k: str(it, 200), v: "" } : { k: str(it?.k, 200), v: str(it?.v, 600), when: str(it?.when, 80), date: str(it?.date, 80), icon: str(it?.icon, 40), ex: str(it?.ex, 400) });
// an item may carry its own icon (18.12.2026: like the hand-made sketch – every card gets a small picture)
const itemIcon = (it) => (it.icon && ICON_OK.has(it.icon) ? icon(it.icon) : "");
const card = (it, ic = "") => `<div class="vzs-card">${it.k ? `<h4>${ic || itemIcon(it)}<span>${rich(it.k)}</span></h4>` : ""}${it.v ? `<p>${rich(it.v)}</p>` : ""}</div>`;
const list = (xs, ic) => `<ul class="vzs-ul">${xs.map((x) => `<li>${ic}<span>${rich(typeof x === "string" ? x : str(x?.k ?? x))}</span></li>`).join("")}</ul>`;

const K = {};
K.points = (s) => `<div class="vzs-grid">${arr(s.items).map(kv).map((it) => card(it)).join("")}</div>`;
K.steps = (s) => `<ol class="vzs-steps">${arr(s.items).map(kv).map((it, i) => `<li><span class="n" aria-hidden="true">${i + 1}</span><div><h4>${rich(it.k)}${it.when ? ` <span class="w">${txt(it.when)}</span>` : ""}</h4>${it.v ? `<p>${rich(it.v)}</p>` : ""}</div></li>`).join("")}</ol>`;
K.chain = (s) => { const xs = arr(s.items, 5).map(kv); return `<div class="vzs-fig" style="max-width:${120 + xs.length * 90}px">${drawChain(xs)}</div><div class="vzs-grid sm">${xs.map((it, i) => card(it, `<b class="dot p${i % 4}" aria-hidden="true"></b>`)).join("")}</div>`; };
K.layers = (s) => { const xs = arr(s.items, 6).map(kv); return `<div class="vzs-split"><div class="vzs-fig" style="max-width:${xs.length <= 4 ? 300 : 360}px">${drawLayers(xs)}</div><div class="vzs-col">${xs.map((it, i) => card(it, `<b class="dot p${i % 4}" aria-hidden="true"></b>`)).join("")}</div></div>`; };
K.compare = (s) => { const cols = arr(s.cols, 4); return `<div class="vzs-cmp" style="--n:${cols.length}">${cols.map((c, i) => `<div class="vzs-card c${i % 4}"><h4>${icon(i ? "scale" : "git-compare")}<span>${rich(str(c?.k, 200))}</span></h4>${list(arr(c?.items), "<b class=\"dot p" + (i % 4) + "\" aria-hidden=\"true\"></b>")}</div>`).join("")}</div>`; };
K.yesno = (s) => `<div class="vzs-two"><div class="vzs-card y"><h4>${icon("check")}<span>${rich(str(s.yes?.k, 200) || "כן")}</span></h4>${list(arr(s.yes?.items), icon("ok"))}</div><div class="vzs-card x"><h4>${icon("help")}<span>${rich(str(s.no?.k, 200) || "עוד לא")}</span></h4>${list(arr(s.no?.items), icon("help"))}</div></div>`;
K.timeline = (s) => { const xs = arr(s.items).map(kv); return `<ol class="vzs-tl" style="--n:${xs.length}">${xs.map((it, i) => `<li><span class="n" aria-hidden="true">${i + 1}</span>${it.when ? `<span class="w">${txt(it.when)}</span>` : ""}<h4>${rich(it.k)}</h4>${it.v ? `<p>${rich(it.v)}</p>` : ""}</li>`).join("")}</ol>`; };
// A formula sometimes arrives in v instead of f (the cheap model, 18.12.2026). v without Hebrew = the formula; with Hebrew = an explanation line.
const fxOf = (it) => { const f = str(it?.f, 600), v = str(it?.v, 600); return f ? { f, v: /[\u0590-\u05FF]/.test(v) ? v : "" } : /[\u0590-\u05FF]/.test(v) ? { f: "", v } : { f: v, v: "" }; };
K.formulas = (s) => `<div class="vzs-fx">${arr(s.items).map((it) => { const x = fxOf(it); return `<div class="vzs-frow"><div class="k">${icon("sigma")}<span>${rich(str(it?.k, 200))}</span></div>${x.f ? `<div class="f">${texSpan(x.f, true)}</div>` : ""}${x.v ? `<p class="vzs-fv">${rich(x.v)}</p>` : ""}</div>`; }).join("")}</div>`;
K.example = (s) => { const rows = arr(s.rows, 10), calc = rows.some((r) => str(r?.calc, 600));   // no calc at all: no empty "חישוב" column
  return `<div class="tablewrap"><table class="vzs-ex"><thead><tr><th scope="col">שלב</th>${calc ? '<th scope="col">חישוב</th>' : ""}<th scope="col">תוצאה</th></tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${rich(str(r?.k, 200), false)}</th>${calc ? `<td>${rich(str(r?.calc, 600), false)}</td>` : ""}<td>${rich(str(r?.res, 300), false)}</td></tr>`).join("")}</tbody></table></div>`; };
K.trap = (s) => `<div class="vzs-col">${arr(s.items).map(kv).map((it) => `<div class="vzs-card vzs-trap">${icon("alert")}<div>${it.k ? `<h4><span>${rich(it.k)}</span></h4>` : ""}${it.v ? `<p>${rich(it.v)}</p>` : ""}</div></div>`).join("")}</div>`;
K.dates = (s) => `<div class="vzs-col">${arr(s.items).map(kv).map((it) => { const d = parseDate(it.date) || parseDate(it.k) || parseDate(it.v);
  return `<div class="vzs-card vzs-date"><div class="cal" aria-hidden="true">${d ? `<span class="m">${esc(MONTHS[d.m - 1])}${d.y ? " " + esc(d.y) : ""}</span><b>${d.d}</b>` : `<span class="m">תאריך</span>${icon("calendar")}`}</div><div>${it.k ? `<h4><span>${rich(it.k)}</span></h4>` : ""}${it.date ? `<span class="chip-d">${icon("calendar")}${txt(it.date)}</span>` : ""}${it.v ? `<p>${rich(it.v)}</p>` : ""}</div></div>`; }).join("")}</div>`;
K.check = (s) => `<div class="vzs-col">${arr(s.items).map(kv).map((it) => `<div class="vzs-card vzs-q"><span class="q" aria-hidden="true">?</span><div>${it.k ? `<h4><span>${rich(it.k)}</span></h4>` : ""}${it.v ? `<p>${rich(it.v)}</p>` : ""}</div></div>`).join("")}</div>`;
K.quiz = (s) => `<div class="vzs-col">${arr(s.items).map((it, i) => `<details class="vzs-quiz"><summary><span class="qn" aria-hidden="true">${i + 1}</span><span>${rich(str(it?.q, 400))}</span><span class="hint">תשובה</span></summary><p>${rich(str(it?.a, 800) || str(it?.v, 800))}</p></details>`).join("")}</div>`;
K.funnel = (s) => { const xs = arr(s.items, 5).map(kv); return `<div class="vzs-split"><div class="vzs-fig" style="max-width:340px">${drawFunnel(xs)}</div><div class="vzs-col">${xs.map((it, i) => card(it, itemIcon(it) || `<b class="dot p${i % 4}" aria-hidden="true"></b>`)).join("")}</div></div>`; };
K.cycle = (s) => { const xs = arr(s.items, 6).map(kv); return `<div class="vzs-fig" style="max-width:320px">${drawCycle(xs)}</div><div class="vzs-grid sm">${xs.map((it, i) => card(it, itemIcon(it) || `<b class="dot p${i % 4}" aria-hidden="true"></b>`)).join("")}</div>`; };
K.shift = (s) => `<div class="vzs-fig" style="max-width:340px">${drawShift(s)}</div>${arr(s.items).length ? `<div class="vzs-col">${arr(s.items).map(kv).map((it) => card(it)).join("")}</div>` : ""}`;
// מילים (שפות): המילה בגדול משמאל לימין, הפירוש, ומשפט לדוגמה
K.vocab = (s) => `<div class="vzs-grid">${arr(s.items, 10).map(kv).map((it) => `<div class="vzs-card vzs-word"><b dir="ltr">${esc(it.k)}</b>${it.v ? `<span>${rich(it.v)}</span>` : ""}${it.ex ? `<p dir="auto">${rich(it.ex)}</p>` : ""}</div>`).join("")}</div>`;
K.venn = (s) => `<div class="vzs-fig" style="max-width:340px">${drawVenn(s)}</div>${arr(s.items).length ? `<div class="vzs-grid sm">${arr(s.items).map(kv).map((it) => card(it)).join("")}</div>` : ""}`;
K.matrix = (s) => `<div class="vzs-fig" style="max-width:340px">${drawMatrix(s)}</div>${arr(s.items).length ? `<div class="vzs-col">${arr(s.items).map(kv).map((it) => card(it)).join("")}</div>` : ""}`;
K.mindmap = (s) => `<div class="vzs-fig" style="max-width:340px">${drawMind(s)}</div><div class="vzs-grid sm">${arr(s.items, 6).map(kv).filter((it) => it.v).map((it) => card(it)).join("")}</div>`;
K.numberline = (s) => `<div class="vzs-fig" style="max-width:340px">${drawLine(s)}</div>`;
K.area = (s) => { const f = drawArea(s); return `${f ? `<div class="vzs-fig" style="max-width:340px">${f}</div>` : ""}${arr(s.items).length ? `<div class="vzs-col">${arr(s.items).map(kv).map((it) => card(it)).join("")}</div>` : ""}`; };
const KIND_ICON = { venn: "git-compare", matrix: "layers", mindmap: "map", numberline: "trending-up", area: "chart", funnel: "filter", cycle: "repeat", shift: "trending-up", vocab: "book", points: "list", steps: "list", chain: "cog", layers: "layers", compare: "git-compare", yesno: "help", timeline: "clock", formulas: "sigma", example: "calc", trap: "alert", dates: "calendar", check: "help", quiz: "target" };
const NEED = { venn: "a", matrix: "cells", mindmap: "items", numberline: "items", area: "a", funnel: "items", cycle: "items", shift: "curve", vocab: "items", points: "items", steps: "items", chain: "items", layers: "items", timeline: "items", formulas: "items", trap: "items", dates: "items", check: "items", quiz: "items", compare: "cols", example: "rows" };

// ---------- בניית השקפים ----------
function vizSlides(viz) {
  const out = [];
  for (const raw of arr(viz.sections, 16)) {
    if (!raw || typeof raw !== "object") continue;
    let kind = K[raw.kind] ? raw.kind : "points";
    const empty = (k) => (k === "yesno" ? !(raw.yes || raw.no) : k === "shift" ? !str(raw.curve, 10) : k === "venn" ? !(raw.a && raw.b) : k === "area" ? !Number.isFinite(+raw.a) || !Number.isFinite(+raw.b) : !arr(raw[NEED[k]]).length);
    if (empty(kind)) {
      // the data came in another kind's shape (the cheap model, 18.12.2026): draw what is there instead of an empty slide
      if (arr(raw.rows).length) kind = "example"; else if (arr(raw.cols).length) kind = "compare"; else if (arr(raw.items).length) kind = "points"; else if (!str(raw.explain)) continue;
    }
    const title = str(raw.title, 200) || str(raw.short, 60) || "חלק";
    let body = "";
    try { body = NEED[kind] && empty(kind) ? "" : K[kind](raw); } catch { body = ""; }
    out.push({ title, short: str(raw.short, 40) || title.split(/\s+/).slice(0, 3).join(" "), icon: ICON_OK.has(raw.icon) ? raw.icon : KIND_ICON[kind], kind,
      html: `${str(raw.explain) ? `<p class="vzs-explain"><b>בקצרה: </b>${rich(raw.explain)}</p>` : ""}${body}${str(raw.note) ? `<div class="vzs-note">${rich(raw.note)}</div>` : ""}` });
  }
  return out;
}

// בלי viz: מהסיכום עצמו (md אם יש – עם נוסחאות ב-KaTeX; אחרת ה-HTML שכבר מוצג היום). כל ## = שקף
function mdWithTex(md) {
  const tex = [];
  const keep = (m, t, d) => { tex.push([t, d]); return `\u0001${tex.length - 1}\u0001`; };
  let src = String(md).replace(/\$\$([\s\S]+?)\$\$/g, (m, t) => keep(m, t, true)).replace(/\$([^$\n]+?)\$/g, (m, t) => (/^\s*\d[\d,.]*\s*$/.test(t) ? m : keep(m, t, false)));
  return ltrHtml(mdToHtml(src)).replace(/<p>\u0001(\d+)\u0001<\/p>/g, (m, i) => `<p class="vzs-dm">${texSpan(tex[i][0], true)}</p>`).replace(/\u0001(\d+)\u0001/g, (m, i) => texSpan(tex[+i][0], tex[+i][1] || texMath(tex[+i][0])));
}
// אותו טיפול בטקסט שכבר עבר ל-HTML: רק בין התגיות, בלי לגעת בסימוני הנוסחאות
const UNESC = { "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&amp;": "&" };
const nextText = (xs, i) => { for (let k = i + 2; k < xs.length; k += 2) { if (!/^<\/?(?:strong|em|code)>/.test(xs[k - 1])) return ""; if (xs[k].trim()) return xs[k]; } return ""; };
const ltrHtml = (html) => {
  let cell = false, open = false;   // open: the last thing written was a formula ("<strong>b² − 4ac</strong> – הביטוי"): the words after it lose the dash
  const parts = html.split(/(<[^>]*>|\u0001\d+\u0001)/);
  return parts.map((x, i) => {
    if (i % 2) { if (/^<(?:t[dh]|h[12])>/.test(x)) cell = true; else if (/^<\/(?:t[dh]|h[12])>/.test(x)) cell = false;   // a slide title is split later, in the slide itself
      if (!/^<\/?(?:strong|em|code)>/.test(x)) open = false; return x; }
    if (!x.trim()) return x;
    const t = x.replace(/&(?:lt|gt|quot|#39|amp);/g, (e) => UNESC[e]); if (cell) return txt(t);
    if (/^\s*=\s*$/.test(t) && mathParts(nextText(parts, i))[0]?.f) return " ";   // "**תפוקה ממוצעת (AP)** = **AP = X / L**": no line with only "="
    const u = open ? t.replace(/^[\s.,;:]*(?:[–—-]\s+)?/, "") : t; open = !!mathParts(u).at(-1)?.f;
    return u.trim() ? lines(u) : "";
  }).join("");
};
const GUESS = [[/מבחן|⭐|חשוב/, "target"], [/דוגמ|תרגיל|חישוב/, "calc"], [/נוסח|כלל|גזיר|משווא|נגזר/, "sigma"], [/מבוא|הגדר|מה זה/, "book"], [/לבדוק|לא ודאי|שאלות/, "help"], [/במשפט|סיכום|לסיכום/, "lightbulb"], [/תאריך|הגשה|הודע|מועד/, "calendar"], [/השווא|לעומת|מול/, "git-compare"], [/שלב|תהליך|מהלך/, "list"], [/מלכוד|טעות|שימו לב/, "alert"]];
const ROTATE = ["file", "lightbulb", "layers", "chart", "book", "map"];
function mdSlides(summary) {
  const tpl = document.createElement("template");
  tpl.innerHTML = summary.md ? mdWithTex(summary.md) : String(summary.html || "");
  const intro = [], secs = []; let cur = null;
  for (const el of [...tpl.content.children]) {
    if (el.tagName === "HR") continue;
    if (el.tagName === "H2" || el.tagName === "H1") { cur = { title: el.textContent.trim(), nodes: [] }; secs.push(cur); continue; }
    (cur ? cur.nodes : intro).push(el);
  }
  if (!secs.length && intro.length) { secs.push({ title: "הסיכום", nodes: intro.splice(0) }); }
  // פתיחה ארוכה (יותר מכמה משפטים) עוברת לשקף משלה
  const introText = intro.map((n) => n.textContent.trim()).join(" ").replace(/\s+/g, " ");
  if (introText.length > 320 || intro.some((n) => /^(UL|OL|TABLE)$/.test(n.tagName))) { secs.unshift({ title: "פתיחה", nodes: intro.splice(0) }); }
  return {
    intro: intro.length ? introText : "",
    slides: secs.filter((s) => s.title || s.nodes.length).map((s, i) => {
      const t = s.title.replace(/^[\p{Extended_Pictographic}️\s]+/u, "").replace(/\([^)]*\)?/g, " ").replace(/\s+/g, " ").trim() || s.title;   // "(L'Hôpital's Rule)" out of the button: Latin in brackets flips in RTL
      return { title: s.title, short: t.split(/\s+/).slice(0, 3).join(" ").replace(/[:：,.]$/, "").slice(0, 26), icon: (GUESS.find(([re]) => re.test(s.title)) || [0, ROTATE[i % ROTATE.length]])[1], kind: "text", nodes: s.nodes };
    }),
  };
}
// שקף טקסט: אם כל החלק הוא רשימה של "**מושג**: הסבר" – כרטיסים (points); אחרת הטקסט כמו שהוא
function textBody(nodes) {
  const box = document.createElement("div"); box.className = "vzs-text";
  const only = nodes.length === 1 && /^(UL|OL)$/.test(nodes[0].tagName) ? nodes[0] : null;
  const lis = only ? [...only.children] : [];
  if (lis.length >= 2 && lis.length <= 8 && lis.every((li) => li.firstElementChild?.tagName === "STRONG" && li.firstChild === li.firstElementChild)) {
    box.className = "vzs-grid";
    for (const li of lis) {
      const c = document.createElement("div"); c.className = "vzs-card";
      const h = document.createElement("h4"); const sp = document.createElement("span"); sp.append(...li.firstElementChild.childNodes); h.append(sp);
      li.firstElementChild.remove();
      const p = document.createElement("p"); p.append(...li.childNodes);
      p.firstChild?.nodeType === 3 && (p.firstChild.textContent = p.firstChild.textContent.replace(/^\s*[:：–-]\s*/, ""));
      c.append(h); if (p.textContent.trim()) c.append(p); box.append(c);
    }
    return box;
  }
  box.append(...nodes);
  box.querySelectorAll("table").forEach((t) => { if (t.parentElement?.classList.contains("tablewrap")) return; const w = document.createElement("div"); w.className = "tablewrap"; t.replaceWith(w); w.append(t); });
  return box;
}

// ---------- KaTeX (רק כשיש נוסחאות) ----------
const KATEX = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/";
let katexP = null;
function loadKatex() {
  if (window.katex) return Promise.resolve(window.katex);
  return (katexP ||= new Promise((ok, bad) => {
    const css = document.createElement("link"); css.rel = "stylesheet"; css.href = KATEX + "katex.min.css";
    css.integrity = "sha384-nB0miv6/jRmo5UMMR1wu3Gz6NLsoTkbqJghGIsx//Rlm+ZU03BU6SQNC66uf4l5+"; css.crossOrigin = "anonymous";
    document.head.appendChild(css);
    const sc = document.createElement("script"); sc.src = KATEX + "katex.min.js";
    sc.integrity = "sha384-7zkQWkzuo3B5mTepMUcHkMB5jZaolc2xDwL6VFqjFALcbeS9Ggm/Yr2r3Dy4lfFg"; sc.crossOrigin = "anonymous";
    sc.onload = () => ok(window.katex); sc.onerror = () => { katexP = null; sc.remove(); bad(new Error("katex")); };
    document.head.appendChild(sc);
  }));
}
async function typeset(root) {
  const els = [...root.querySelectorAll(".vzs-tex:not([data-done])")]; if (!els.length) return;
  let k; try { k = await loadKatex(); } catch { return; }   // בלי רשת: נשארת הנוסחה כטקסט
  for (const el of els) {
    try { k.render(el.dataset.tex, el, { displayMode: el.classList.contains("d"), throwOnError: true, trust: false, strict: "ignore", output: "html" }); el.dataset.done = "1"; }
    catch { el.textContent = plainTex(el.dataset.tex); el.dataset.done = "bad"; }   // נוסחה שבורה מה-AI: טקסט פשוט, בלי שגיאה אדומה
  }
}

// ---------- הרכבה ----------
let uid = 0;
const ARROW_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs><marker id="vzs-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs></svg>`;

/**
 * מציג את הסיכום כשקפים בתוך container.
 * summary: { title, course, viz?, md?, html? }   opts: { meta: "קורס · תאריך" }
 * מחזיר { count, go(k), current(), refit(), destroy() }
 */
export function renderViz(container, summary, opts = {}) {
  const id = "vzs" + ++uid;
  const viz = summary?.viz && typeof summary.viz === "object" && +summary.viz.v === 1 && Array.isArray(summary.viz.sections) ? summary.viz : null;
  const figs = viz && summary.md ? arr(viz.sections, 24).filter((x) => x && str(x.at) && FIG[x.kind]) : [];   // ציורים בתוך הטקסט המלא
  let slides = viz && !figs.length ? vizSlides(viz) : [], intro = "", fromMd = false;
  if (!slides.length) { const r = mdSlides(summary || {}); slides = r.slides; intro = r.intro; fromMd = true; }
  const stats = viz ? arr(viz.stats, 6).map((x) => ({ n: str(x?.n, 16), t: str(x?.t, 60) })).filter((x) => x.n && x.t) : [];
  const N = slides.length + 1;

  const root = document.createElement("div");
  root.className = "vzs"; root.id = id; root.dataset.src = fromMd ? "md" : "viz";
  root.innerHTML = `${ARROW_DEFS}
    <div class="vzs-nav" role="toolbar" aria-label="חלקי הסיכום">${[`<button type="button" data-k="0">${icon("sparkles")}<span>פתיחה</span></button>`, ...slides.map((s, i) => `<button type="button" data-k="${i + 1}">${icon(s.icon)}<span>${txt(s.short)}</span></button>`)].join("")}</div>
    <div class="vzs-win"><div class="vzs-deck" tabindex="0" role="region" aria-roledescription="מצגת" aria-label="שקפי הסיכום. חצים ימינה ושמאלה מעבירים שקף">
      <section class="vzs-slide vzs-hero" role="group" aria-roledescription="שקף" aria-label="פתיחה, שקף 1 מתוך ${N}">
        ${opts.meta ? `<span class="c">${txt(opts.meta)}</span>` : ""}
        <p class="t">${lines(str(summary?.title, 300) || "סיכום")}</p>
        ${stats.length ? `<div class="stats" style="--n:${stats.length}">${stats.map((x) => `<div class="stat${x.n.length > 5 ? " long" : ""}"><b>${txt(x.n)}</b><span>${txt(x.t)}</span></div>`).join("")}</div>` : ""}
        ${!stats.length && intro ? `<p class="intro">${txt(intro.slice(0, 320))}</p>` : ""}
        <div class="parts">${slides.length === 1 ? "חלק אחד" : `${slides.length} חלקים`}</div>
        <div class="hint">החליקו לצד ← לכל חלק ב${fromMd ? "סיכום" : "שיעור"}</div>
      </section>
      ${slides.map((s, i) => `<section class="vzs-slide vzs-sec a${i % 4}" data-sec="${i}" data-kind="${esc(s.kind)}" role="group" aria-roledescription="שקף" aria-label="${esc(s.title)}, שקף ${i + 2} מתוך ${N}"><h2 class="vzs-h"><span class="vzs-num" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span><span class="vzs-ht">${lines(s.title)}</span></h2>${s.html || ""}${typeof opts.onReport === "function" ? `<button type="button" class="vzs-report" data-r="${i}">⚑ מצאתי טעות בשקף</button>` : ""}</section>`).join("")}
    </div></div>
    <div class="vzs-ctl"><button type="button" class="prev" aria-label="השקף הקודם">→</button><div class="dots" aria-hidden="true">${Array.from({ length: N }, () => "<i></i>").join("")}</div><button type="button" class="next" aria-label="השקף הבא">←</button></div>
    <div class="vzs-cnt" aria-live="polite"></div>`;
  // שקפים מה-md: התוכן (שכבר עבר את mdToHtml הבטוח) נכנס כצמתים
  if (fromMd) slides.forEach((s, i) => root.querySelector(`.vzs-sec[data-sec="${i}"]`).append(((b) => { figsInto(b, s.title, figs); return b; })(textBody(s.nodes))));
  container.replaceChildren(root);

  // "⚑ מצאתי טעות" (Guy 18.12.2026): the host page decides what happens (app: a short form; it is sent to the server)
  root.querySelectorAll(".vzs-report").forEach((b) => (b.onclick = () => { const k = +b.dataset.r, sl = slides[k]; opts.onReport({ slide: k + 1, title: sl.title, kind: sl.kind, src: fromMd ? "md" : "viz" }); }));
  const deck = root.querySelector(".vzs-deck"), kids = [...deck.children], navB = [...root.querySelectorAll(".vzs-nav button")];
  const dots = [...root.querySelectorAll(".dots i")], cnt = root.querySelector(".vzs-cnt"), prev = root.querySelector(".prev"), next = root.querySelector(".next");
  const gap = () => parseFloat(getComputedStyle(deck).columnGap) || 12;
  const step = () => kids[mid].offsetWidth + gap();
  let first = 0, mid = 0; // the first slide in the row, and the one in the middle of it
  const cur = () => Math.max(0, Math.min(N - 1, first + Math.round(Math.abs(deck.scrollLeft) / step())));
  const sign = () => (getComputedStyle(deck).direction === "rtl" ? -1 : 1);
  // הדף נגמר איפה שהשקף הנוכחי נגמר
  const fit = () => { const el = kids[cur()]; if (el && el.offsetHeight) deck.parentElement.style.height = el.offsetHeight + "px"; };
  let last = -1;
  const upd = () => {
    const k = cur();
    kids.forEach((el, i) => { const on = i === k; el.classList.toggle("cur", on); el.inert = !on; });
    fit();
    dots.forEach((d, i) => d.classList.toggle("on", i === k));
    navB.forEach((b, i) => { b.classList.toggle("on", i === k); b.setAttribute("aria-current", i === k ? "true" : "false"); });
    if (k !== last) {
      const b = navB[k], bar = b.parentElement;
      bar.scrollTo({ left: b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: reduced() ? "auto" : "smooth" });
      cnt.textContent = (k ? slides[k - 1].short + " · " : "") + `שקף ${k + 1} מתוך ${N}`;
      last = k;
    }
    prev.disabled = k === 0; next.disabled = k === N - 1;
  };
  // The browser's own glide, but one slide per swipe (Guy, 25.12.2026). Only the current slide and its two neighbours are
  // in the row, so even a strong swipe or a trackpad's long momentum has nowhere further to go. When the movement ends
  // (or a new finger lands) the next neighbours join.
  const near = (k) => {
    k = Math.max(0, Math.min(N - 1, k));
    const f = Math.max(0, k - 1), was = first, x = Math.abs(deck.scrollLeft);
    mid = k; first = f;
    kids.forEach((el, i) => { el.hidden = Math.abs(i - k) > 1; });
    if (f !== was) deck.scrollLeft = sign() * Math.max(0, x + (was - f) * step());
  };
  // After a finger lifts, a strong swipe still has momentum at the edge of the row, and a slide that joins too early is
  // swept past. So the next one joins only when the momentum is over, or at once when a new finger lands.
  let finger = false, quiet = 0, swiped = false;
  const settle = () => {
    clearTimeout(quiet);
    quiet = setTimeout(() => {
      if (finger) return;
      const k = cur(), off = Math.abs(Math.abs(deck.scrollLeft) - (k - first) * step());
      if (off > 3) { settle(); return; }
      if (k !== mid) { near(k); upd(); }
    }, swiped ? 900 : 140);
  };
  deck.addEventListener("touchstart", () => { finger = swiped = true; const k = cur(); if (k !== mid) { near(k); upd(); } }, { passive: true });
  const up = (e) => { if (!e.touches.length) { finger = false; settle(); } };
  deck.addEventListener("touchend", up, { passive: true }); deck.addEventListener("touchcancel", up, { passive: true });
  // a trackpad's momentum arrives as wheel events, also when the row can't move any more
  deck.addEventListener("wheel", (e) => { swiped = false; if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) settle(); }, { passive: true });
  const slideTo = (k) => {
    swiped = false;
    const at = cur(), how = reduced() ? "auto" : "smooth";
    if (k === at && k === mid) { deck.scrollTo({ left: sign() * (k - first) * step(), behavior: how }); return; }
    // a far slide (the row of parts): start right beside it, then glide the last step
    const from = Math.abs(k - at) > 1 ? k + (k > at ? -1 : 1) : at;
    near(k); deck.scrollLeft = sign() * (from - first) * step();
    deck.scrollTo({ left: sign() * (k - first) * step(), behavior: how });
  };
  const go = (k, focus = false) => {
    k = Math.max(0, Math.min(N - 1, k));
    slideTo(k);
    // אם המצגת כבר מעל המסך – חוזרים לראש השקף
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: "start", behavior: reduced() ? "auto" : "smooth" });
    if (focus) deck.focus({ preventScroll: true });
    if (reduced()) upd();
  };
  let raf;
  deck.addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(upd); settle(); }, { passive: true });
  prev.onclick = () => go(cur() - 1);
  next.onclick = () => go(cur() + 1);
  navB.forEach((b) => (b.onclick = () => go(+b.dataset.k)));
  deck.addEventListener("keydown", (e) => {
    if (e.target.closest("input, textarea, select, summary")) return;
    // מימין לשמאל: חץ שמאלה = השקף הבא
    const fwd = sign() === -1 ? "ArrowLeft" : "ArrowRight", back = sign() === -1 ? "ArrowRight" : "ArrowLeft";
    if (e.key === fwd || e.key === back) { e.preventDefault(); go(cur() + (e.key === fwd ? 1 : -1)); }
    else if (e.key === "Home") { e.preventDefault(); go(0); } else if (e.key === "End") { e.preventDefault(); go(N - 1); }
  });
  const ac = new AbortController();
  addEventListener("resize", () => { fit(); }, { signal: ac.signal });
  document.fonts?.ready.then(fit).catch(() => {});
  const ro = new ResizeObserver(() => fit());
  kids.forEach((el) => ro.observe(el));
  near(0); upd();
  typeset(root).then(fit);
  return {
    count: N, go, current: cur, refit: () => { upd(); fit(); },
    destroy() { ac.abort(); clearTimeout(quiet); ro.disconnect(); cancelAnimationFrame(raf); },
  };
}
export const _test = { mathParts, mdWithTex, iso, txt, rich, esc, parseDate };
