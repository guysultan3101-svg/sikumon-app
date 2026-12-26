// נוסחה או חישוב עומדים בשורה משלהם, גם בתצוגת הטקסט הרגילה (גיא, 24.12.2026). אותם כללים כמו בשקפים (vizsum.js, mathParts).
// עובד על דף מוכן ונוגע רק בטקסט. טבלאות, קוד וקישורים לא משתנים.
import { mathParts } from "./vizsum.js";
const SKIP = "table, pre, a, h1, h2, .katex, .vzs-ml";
export function breakMath(root) {
  for (const box of root.querySelectorAll("p, li, h3, h4, blockquote")) {
    const nodes = [], w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) if (n.data.trim() && n.parentElement.closest("p, li, h3, h4, blockquote") === box && !n.parentElement.closest(SKIP)) nodes.push(n);
    let open = false;   // הדבר האחרון שנכתב היה נוסחה: המילים אחריה בלי המקף והפסיק
    nodes.forEach((n, i) => {
      if (/^\s*=\s*$/.test(n.data) && nodes[i + 1] && mathParts(nodes[i + 1].data)[0]?.f) { n.data = " "; return; }
      const parts = mathParts(n.data); if (!open && !parts.some((p) => p.f)) return;
      const out = [];
      for (const p of parts) {
        const t = open && !p.f ? p.t.replace(/^[\s.,;:]*(?:[–—-]\s+)?/, "") : p.t; if (!t.trim()) continue;
        if (p.f) { const s = document.createElement("span"); s.className = "vzs-ml"; s.dir = p.f; s.textContent = t; out.push(s); } else out.push(t);
        open = !!p.f;
      }
      n.replaceWith(...out);
    });
  }
}
