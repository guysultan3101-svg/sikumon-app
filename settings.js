// ⚙️ הגדרות: לימודים ("איך אני לומד/ת"), AI, מנוי, חשבון (סיסמה, הורדת המידע, יציאה, מחיקה),
// פרטיות וחסימות, נגישות, ומידע משפטי. הכול אמיתי – מול השרת או נשמר במכשיר.

export function initSettings(ctx) {
  const { view, $, esc, toast, prefs, store, ai, social, api, onboardingQuestions, version } = ctx;

  // ---------- נגישות: גודל טקסט ומצב כהה (נשמר במכשיר, מופעל בכל פתיחה) ----------
  function applyUI() {
    const ui = prefs.get()?.ui || {};
    document.documentElement.dataset.theme = ui.theme && ui.theme !== "auto" ? ui.theme : "";
    if (!document.documentElement.dataset.theme) delete document.documentElement.dataset.theme;
    document.body.style.zoom = ui.size && ui.size !== 1 ? ui.size : "";
    document.documentElement.classList.toggle("calm", !!ui.calm);
  }
  const saveP = (fn) => { const p = prefs.get() || {}; fn(p); prefs.set(p); };

  const SECTIONS = [["study", "📚 לימודים"], ["ai", "🤖 AI"], ["account", "👤 חשבון"], ["privacy", "🔒 פרטיות ובטיחות"], ["access", "♿ נגישות ותצוגה"], ["legal", "📄 מידע ותמיכה"]];
  const toggle = (id, label, on, sub = "") => `<label class="set-row"><span>${label}${sub ? `<br><span class="small muted">${sub}</span>` : ""}</span><input type="checkbox" class="switch" id="${id}" ${on ? "checked" : ""}></label>`;
  // שאלה עם תשובות ככפתורים (Pill / Choice באפליקציה)
  const pills = (id, label, opts, val) => `<div class="set-q"><p class="set-qt">${label}</p><div class="set-chips" role="radiogroup" aria-label="${esc(label)}" id="${id}">${opts.map(([v, l]) => `<button type="button" role="radio" class="set-chip" data-v="${esc(v)}" aria-checked="${String(v) === String(val)}">${esc(l)}</button>`).join("")}</div></div>`;
  const pickPill = (id, fn) => document.querySelectorAll(`#${id} .set-chip`).forEach((b) => (b.onclick = () => { fn(b.dataset.v); document.querySelectorAll(`#${id} .set-chip`).forEach((x) => x.setAttribute("aria-checked", String(x === b))); }));
  const select = (id, label, opts, val) => `<label class="set-row"><span>${label}</span><select id="${id}" style="width:auto;max-width:55%">${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(val) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;

  async function page(section) {
    const p = prefs.get() || {};
    const ui = p.ui || {}, priv = p.privacy || {};
    const me = api.profile();
    const ownKey = ai.provider() && ai.provider() !== "sikumon";   // מי שכבר חיבר AI משלו – רואה אותו ויכול לנתק
    await ai.loadQuota?.();
    // החסומים שלי (עם שמות)
    let blocked = [];
    try { const bl = await api.blocks(); blocked = bl.length ? await api.profiles(bl.map((b) => b.blocked)) : []; } catch { /* בלי אינטרנט */ }
    view.innerHTML = `<div class="page settings" style="max-width:760px">
      <h1 style="font-size:32px">⚙️ הגדרות</h1>
      ${ctx.rsvCard ? ctx.rsvCard(await ctx.reservist?.()) : ""}
      <nav class="snav" aria-label="חלקי ההגדרות">${SECTIONS.map(([k, l]) => `<a href="#settings-${k}" ${section === k ? 'aria-current="page"' : ""}>${l}</a>`).join("")}</nav>

      <section class="soft set" id="set-study"><h2>📚 לימודים</h2>
        <h3>איך אני לומד/ת</h3><p class="small muted">הסיכומים, המבחנים והעוזר מותאמים לפי התשובות כאן. אפשר לשנות בכל רגע.</p>
        ${onboardingQuestions.map((q) => `<div class="set-q"><p class="set-qt">${q.q}</p><div class="set-chips" role="radiogroup" aria-label="${esc(q.q)}" data-q="${esc(q.id)}">${q.options.map((o) => `<button type="button" role="radio" class="set-chip" aria-checked="${o === p[q.id]}">${esc(o)}</button>`).join("")}</div></div>`).join("")}
        <p class="small muted">הקורסים מגיעים מהמודל ומערכת השעות.</p>
        <div class="row"><a class="btn ghost" href="#timetable">🕘 מערכת השעות</a><a class="btn ghost" href="#connect">🔗 חיבור למודל</a></div>
      </section>

      <section class="soft set" id="set-ai"><h2>🤖 ה-AI שלי</h2>
        <p ${ai.builtIn() && !ownKey ? "hidden" : ""}>מחברים את ה-AI שלך, וכל השיחות נשארות כאן באפליקציה: העוזר, "שאל את השיעור" ו"הסבר נוסף". אנחנו לא רואים את המפתח, והוא נשמר רק במכשיר הזה.</p>
        <p class="small" ${ai.builtIn() && !ownKey ? "hidden" : ""}>בשימוש עכשיו: <b id="gState">${ai.provider() ? ai.PROVIDERS[ai.provider()].name : "עוד לא חיברת"}</b> ${ai.hasAI() ? '<button class="btn ghost" type="button" id="gTest" style="min-height:32px;padding:2px 10px">בדיקה</button>' : ""}</p>
        ${ai.builtIn() ? `<div class="ai-card${ai.provider() === "sikumon" ? " cur" : ""}" data-prov="sikumon">
          <div class="row" style="justify-content:space-between"><h3>🎁 העוזר של Clearly</h3>${ai.provider() === "sikumon" ? '<span class="chip ok">✓ בשימוש</span>' : '<button class="btn ghost" type="button" data-use="sikumon" style="min-height:32px;padding:2px 10px">להשתמש בזה</button>'}</div>
          <p class="small muted">כלול באפליקציה, בלי להתחבר לשום דבר. בתקופת הבדיקות: ${ai.quota().limit} שאלות בחודש (נשארו החודש: <b>${Math.max(ai.quota().limit - ai.quota().used, 0)}</b>).</p></div>
          ${ownKey ? '<details class="soft"><summary><b>ה-AI שלך</b></summary><div style="display:grid;gap:10px;margin-top:10px">' : '<div hidden>'}` : ""}
        ${aiCard("gemini", "🆓 Gemini של גוגל", "חינם, בלי כרטיס אשראי, עם מפתח אישי של גוגל.",
          `<ol class="small"><li>נכנסים ל-<a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">aistudio.google.com/apikey</a> עם חשבון גוגל <b>פרטי</b> (חשבון של מוסד לימודים חוסם את זה לפעמים).</li><li>לוחצים "Create API key", מעתיקים ומדביקים כאן.</li></ol>
          <p class="small muted">במסלול החינמי גוגל רשאית להשתמש בשאלות לשיפור המערכות שלה, אז לא כותבים פרטים אישיים.</p>`, "AIza…")}
        ${aiCard("openai", "💬 ChatGPT", "מפתח API של OpenAI. בתשלום לפי שימוש (סנטים לשאלה), ונפרד ממנוי ChatGPT Plus.",
          `<p class="small">יוצרים מפתח ב-<a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer">platform.openai.com/api-keys</a>.</p>`, "sk-…")}
        ${ai.builtIn() ? (ownKey ? "</div></details>" : "</div>") : ""}
        <div class="soft" id="aiConsentBox" style="margin:10px 0"><h3>🔐 שליחה ל-AI</h3>
          ${api.aiConsented()
            ? `<p class="small">✓ ${api.aiConsentedAll() ? `אישרת שהתמלולים של שיעורי הזום, ההקלטות, הקבצים, הצילומים (לוח ומחברת), הסיכומים והשאלות שלך, ופרטי לימוד כמו קורסים ומועדים, יישלחו ל-${api.AI_COMPANIES}` : "אישרת שהקבצים, ההקלטות, הצילומים (לוח ומחברת) והשאלות שלך יישלחו ל-Google (Gemini)"} לעיבוד בלבד.</p><button class="btn ghost" type="button" id="aiRevoke" style="min-height:32px;padding:2px 10px">ביטול האישור</button><p class="small muted">אחרי ביטול: שום דבר לא נשלח ל-AI, והסיכומים נעצרים, עד שתאשר/י שוב.</p>`
            : `<p class="small">עוד לא אישרת שליחה ל-AI. בלי אישור אין סיכומים, עוזר ותמלול.</p><button class="btn" type="button" id="aiGive" style="min-height:32px;padding:2px 10px">לאישור</button>`}
        </div>
        <p class="small muted" ${ai.builtIn() && !ownKey ? "hidden" : ""}>למה אי אפשר פשוט "להתחבר עם המנוי" של ChatGPT או Gemini? החברות לא מאפשרות לאפליקציות אחרות להשתמש במנויים. מפתח API הוא הדרך המותרת להשתמש ב-AI שלך מתוך אפליקציה אחרת.</p>
      </section>

      <section class="soft set" id="set-account"><h2>👤 חשבון</h2>
        <div class="set-row"><span>שם משתמש</span><b dir="ltr">@${esc(me?.username || "")}</b></div>
        <div class="set-row"><span>מייל</span><b dir="ltr">${esc(api.user()?.email || "")}</b></div>
        <div id="pkSet" hidden>${toggle("pkOn", `🔑 כניסה עם ${api.passkeyLabel()}`, api.passkeyHere(api.user()?.id), "רק במחשב הזה. הסיסמה לא נשמרת – מערכת ההפעלה שומרת מפתח מאובטח.")}</div>
        <div class="set-btns">
          <button class="btn ghost" type="button" id="editProf">עריכת פרופיל</button>
          <button class="btn ghost" type="button" id="chPass">שינוי סיסמה</button>
          <button class="btn ghost" type="button" id="exportData">⬇️ הורדת כל המידע שלי</button>
          <button class="btn danger" type="button" id="logout">↪ יציאה מהחשבון</button>
          <button class="btn danger" type="button" id="delAcc">מחיקת החשבון</button>
        </div>
        <p class="small muted">מחיקת החשבון מוחקת לצמיתות מהשרת את הפרופיל, החברים, ההודעות, הסיכומים והפוסטים שלך.</p>
      </section>

      <section class="soft set" id="set-privacy"><h2>🔒 פרטיות ובטיחות</h2>
        ${toggle("pvPrivate", "🔒 חשבון פרטי", !!me?.is_private, "כשהחשבון פרטי, מי שאינו חבר רואה רק את הפרופיל (שם, תמונה, מוסד), ולא את הפוסטים. כשהוא פתוח – כולם רואים את מה שפרסמת לפי מה שבחרת בכל פוסט.")}
        ${select("pvPosts", "ברירת מחדל לפוסט חדש", [["friends", "👥 כל החברים שלי"], ["course_friends", "🎓 החברים שלי מהקורס"], ["course", "🏫 כל מי שרשום לקורס"], ["public", "🌍 כולם"]], priv.posts || "friends")}
        ${toggle("pvMail", "📧 לשלוח לי מייל כשמישהו שולח לי הודעה", api.profile()?.email_notify !== false, "(עד שתהיה אפליקציה עם התראות. לכל היותר מייל אחד בחצי שעה מאותו אדם)")}
        <p class="small muted">יום ההולדת שלך מוצג רק לחברים. הודעה ממי שאינו חבר נכנסת ל"בקשות", והוא לא יודע שקראת עד שתאשר/י. הסיכומים שלך מוצגים רק לחברים ששיתפת איתם קורס ב"אותה כיתה", ורק אם גם הם שיתפו איתך.</p>
        <h3>חסומים (${blocked.length})</h3>
        <div class="list">${blocked.map((b) => `<div class="item"><span dir="ltr">@${esc(b.username)}</span><button class="btn ghost" type="button" data-unblock="${esc(b.id)}">ביטול חסימה</button></div>`).join("") || '<p class="small muted">אין משתמשים חסומים</p>'}</div>
        <p class="small muted">על כל פוסט, הודעה ומשתמש יש "דיווח" ו"חסימה". דיווחים נבדקים תוך 24 שעות.</p>
      </section>

      <section class="soft set" id="set-access"><h2>♿ נגישות ותצוגה</h2>
        ${pills("uiSize", "גודל טקסט", [[1, "רגיל"], [1.12, "גדול"], [1.25, "גדול מאוד"]], ui.size || 1)}
        ${pills("uiTheme", "מצב תצוגה", [["auto", "לפי המכשיר"], ["light", "בהיר"], ["dark", "כהה"]], ui.theme || "auto")}
        ${toggle("uiCalm", "פחות אנימציות", !!ui.calm)}
        <a class="item" href="#legal-access"><span class="t">הצהרת נגישות</span></a>
      </section>

      <section class="soft set" id="set-legal"><h2>📄 מידע ותמיכה</h2>
        <div class="list"><a class="item" href="#legal-terms"><span class="t">תנאי שימוש</span></a><a class="item" href="#legal-privacy"><span class="t">מדיניות פרטיות</span></a><a class="item" href="#legal-access"><span class="t">הצהרת נגישות</span></a>
        <a class="item" href="#legal-support"><span><span class="t">✉️ תמיכה ויצירת קשר</span><br><span class="small muted">מייל לתמיכה, משוב ובדיקת מכשיר</span></span></a><a class="item" href="#diag"><span><span class="t">🩺 בדיקת מכשיר</span><br><span class="small muted">דוח לשליחה כשמשהו לא עובד</span></span></a></div>
      </section>
    </div>`;
    bind();
    // אחרי שהניתוב גולל לראש הדף – גוללים לחלק שביקשו
    if (section) setTimeout(() => document.getElementById("set-" + section)?.scrollIntoView({ block: "start" }), 60);
  }

  // ---------- כרטיס לכל ספק AI: חיבור, בחירת מודל, "להשתמש בזה", ניתוק ----------
  const KEY_RULES = { gemini: [/^AIza[\w-]{20,}$/, "מפתח של גוגל מתחיל ב-AIza"], openai: [/^sk-[\w-]{20,}$/, "מפתח של OpenAI מתחיל ב-sk-"], openrouter: [/^sk-or-[\w-]{20,}$/, "מפתח של OpenRouter מתחיל ב-sk-or-"], claude: [/^sk-ant-[\w-]{20,}$/, "מפתח של Anthropic מתחיל ב-sk-ant-"] };
  function aiCard(p, title, desc, how, placeholder) {
    const on = !!ai.keyOf(p), cur = ai.provider() === p;
    return `<div class="ai-card${cur ? " cur" : ""}" data-prov="${p}">
      <div class="row" style="justify-content:space-between"><h3>${title}</h3>${on ? (cur ? '<span class="chip ok">✓ בשימוש</span>' : `<button class="btn ghost" type="button" data-use="${p}" style="min-height:32px;padding:2px 10px">להשתמש בזה</button>`) : ""}</div>
      <p class="small muted">${desc}</p>
      ${on ? `<div class="row small">✅ מחובר ${p === "openrouter" || p === "openai" ? `<select data-model="${p}" aria-label="בחירת מודל" style="width:auto;max-width:100%;flex:1"><option>טוען מודלים…</option></select>` : ""}<button class="btn ghost" type="button" data-off="${p}" style="min-height:32px;padding:2px 10px">ניתוק</button></div>`
        : `${how}${placeholder ? `<div class="row"><input type="password" data-key="${p}" autocomplete="off" spellcheck="false" placeholder="${placeholder}" aria-label="מפתח API של ${title}" style="flex:1;min-width:180px;direction:ltr"><button class="btn" type="button" data-save="${p}">חיבור</button></div>` : ""}`}
    </div>`;
  }
  function bindAI() {
    view.querySelectorAll("[data-save]").forEach((b) => (b.onclick = () => {
      const p = b.dataset.save, k = view.querySelector(`[data-key="${p}"]`).value.trim();
      if (!KEY_RULES[p][0].test(k)) return toast("זה לא נראה כמו מפתח תקין: " + KEY_RULES[p][1]);
      ai.setKeyOf(p, k); ai.setProvider(p); toast("חובר ✓"); page("ai");
    }));
    view.querySelectorAll("[data-use]").forEach((b) => (b.onclick = () => { ai.setProvider(b.dataset.use); page("ai"); }));
    view.querySelectorAll("[data-off]").forEach((b) => (b.onclick = () => { ai.setKeyOf(b.dataset.off, ""); toast("נותק"); page("ai"); }));
    $("#orLogin") && ($("#orLogin").onclick = () => ai.openRouterLogin());
    $("#aiRevoke") && ($("#aiRevoke").onclick = async () => { try { await api.revokeAiConsent(); toast("האישור בוטל. שום דבר לא יישלח ל-AI עד שתאשר/י שוב."); page("ai"); } catch (e) { toast(e.message); } });
    $("#aiGive") && ($("#aiGive").onclick = () => api.ensureAiConsent().then(() => { toast("✓ תודה! אפשר להשתמש ב-AI"); page("ai"); }).catch(() => {}));
    $("#gTest") && ($("#gTest").onclick = async () => { $("#gTest").disabled = true; $("#gState").textContent = "בודק…"; try { const r = await ai.testKey(); $("#gState").textContent = `✅ ${ai.PROVIDERS[ai.provider()].name} עובד (${r.slice(0, 20)})`; } catch (e) { $("#gState").textContent = "❌ " + e.message; } $("#gTest").disabled = false; });
    // רשימת מודלים לבחירה (OpenRouter: קודם החינמיים)
    view.querySelectorAll("[data-model]").forEach(async (sel) => {
      const p = sel.dataset.model;
      try {
        // קודם חינמיים של חברות מוכרות (טובים יותר בעברית), אחר כך שאר החינמיים, ואז בתשלום
        const rank = (m) => (m.free ? 0 : 2) + (m.free && !/^(google|meta-llama|deepseek|qwen|mistralai|openai)\//.test(m.id) ? 1 : 0);
        const list = (await ai.listModels(p)).sort((a, b) => rank(a) - rank(b));
        if (!ai.modelOf(p) && list.length) ai.setModelOf(p, list[0].id);
        sel.innerHTML = list.map((m) => `<option value="${esc(m.id)}" ${m.id === ai.modelOf(p) ? "selected" : ""}>${m.free ? "🆓 " : ""}${esc(m.name)}</option>`).join("");
        sel.onchange = () => { ai.setModelOf(p, sel.value); toast("המודל נשמר ✓"); };
      } catch (e) { sel.innerHTML = `<option>${esc(e.message)}</option>`; }
    });
  }

  // יציאה מהחשבון (גם מהאזור האישי בפרופיל וגם מההגדרות)
  function logout() { confirmModal("<h2>לצאת מהחשבון?</h2><p>המחברות וההקלטות נשארים במכשיר.</p>", async () => { await api.signOut(); location.hash = "#home"; dispatchEvent(new HashChangeEvent("hashchange")); }, "יציאה", true); }
  function confirmModal(html, onOk, okLabel = "אישור", danger = true) {
    document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="setModal" role="dialog"><div class="card">${html}<div class="row"><button class="btn ${danger ? "danger" : ""}" type="button" id="mOk">${okLabel}</button><button class="btn ghost" type="button" id="mNo">חזרה</button></div></div></div>`);
    const m = document.getElementById("setModal");
    $("#mNo", m).onclick = () => m.remove();
    $("#mOk", m).onclick = async () => { $("#mOk", m).disabled = true; const r = await onOk(m); if (r !== false) m.remove(); else if (m.isConnected) $("#mOk", m).disabled = false; };
  }

  function bind() {
    // איך אני לומד/ת: נשמר מיד, גם בשרת (הסיכומים האישיים נכתבים לפיו)
    // התשובות ככפתורים, כמו בהגדרות של האפליקציה (Choice)
    view.querySelectorAll(".set-chips").forEach((g) => g.querySelectorAll(".set-chip").forEach((b) => (b.onclick = () => {
      saveP((p) => (p[g.dataset.q] = b.textContent)); social.pushPrefs(); toast("נשמר ✓ הסיכומים הבאים יותאמו לזה");
      g.querySelectorAll(".set-chip").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
    })));
    $("#saveCourses") && ($("#saveCourses").onclick = () => { const c = $("#setCourses").value.split("\n").map((x) => x.trim()).filter(Boolean); if (!c.length) return toast("צריך לפחות קורס אחד"); saveP((p) => { p.courses = c; if (Array.isArray(p.hiddenCourses)) p.hiddenCourses = p.hiddenCourses.filter((x) => !c.includes(x)); }); social.pushPrefs(); toast("הקורסים נשמרו ✓"); });
    // AI
    bindAI();
    // חשבון
    // 🔑 כניסה מהירה במחשב הזה (14.12.2026)
    api.passkeyAvailable().then((ok) => { const box = $("#pkSet"); if (box) box.hidden = !ok; });
    $("#pkOn") && ($("#pkOn").onchange = async (e) => {
      const on = e.target.checked; e.target.disabled = true;
      try {
        if (on) { await api.registerPasskey(); toast(`🔑 מעכשיו אפשר להיכנס כאן עם ${api.passkeyLabel()}`); }
        else { await api.removePasskeys(); toast(`הכניסה עם ${api.passkeyLabel()} כובתה. אפשר למחוק את המפתח גם מהגדרות המחשב`); }
      } catch (err) { e.target.checked = !on; toast(err.message); }
      e.target.disabled = false;
    });
    $("#editProf").onclick = () => social.editMe();
    $("#chPass").onclick = () => confirmModal(`<h2>שינוי סיסמה</h2><label>סיסמה חדשה (8 תווים לפחות)<input type="password" id="newPass" autocomplete="new-password"></label><label>אימות סיסמה – אותה סיסמה שוב<input type="password" id="newPass2" autocomplete="new-password"></label>`, async (m) => {
      try { await api.changePassword($("#newPass", m).value, $("#newPass2", m).value); toast("הסיסמה עודכנה ✓"); m.remove(); } catch (e) { toast(e.message); }
      return false;
    }, "שמירה", false);
    $("#exportData").onclick = exportData;
    $("#logout").onclick = logout;
    $("#delAcc").onclick = () => confirmModal(`<h2>מחיקת החשבון</h2><p>הפרופיל, החברים, ההודעות, הסיכומים והפוסטים יימחקו מהשרת לצמיתות.</p>
      <label class="row small" style="gap:8px"><input type="checkbox" id="delAll" style="width:auto"> למחוק גם את המחברות וההקלטות מהמכשיר</label>
      <label>כדי לאשר, כתוב/י <b>מחיקה</b><input id="delTxt" autocomplete="off"></label>`, async (m) => {
      if ($("#delTxt", m).value.trim() !== "מחיקה") { toast('כתוב/י "מחיקה" כדי לאשר'); return false; }
      try { await api.deleteAccount(); } catch (e) { toast(e.message); return false; }
      if ($("#delAll", m).checked) { try { localStorage.clear(); } catch { /* */ } indexedDB.deleteDatabase("sikumon"); setTimeout(() => location.reload(), 300); return; }
      toast("החשבון נמחק"); location.hash = "#home"; dispatchEvent(new HashChangeEvent("hashchange"));
    }, "מחיקה לצמיתות");
    // פרטיות
    $("#pvMail") && ($("#pvMail").onchange = async (e) => { try { await api.updateMe({ email_notify: e.target.checked }); toast(e.target.checked ? "יישלח לך מייל על הודעות חדשות" : "לא יישלחו מיילים על הודעות"); } catch (er) { toast(er.message); } });
    $("#pvPosts").onchange = (e) => saveP((p) => { (p.privacy ??= {}).posts = e.target.value; });
    $("#pvPrivate") && ($("#pvPrivate").onchange = async (e) => {
      const on = e.target.checked;
      try { await api.updateMe({ is_private: on }); toast(on ? "🔒 החשבון פרטי עכשיו" : "🌍 החשבון פתוח עכשיו"); }
      catch { e.target.checked = !on; toast("האפשרות הזו תיפתח ממש בקרוב"); }
    });
    view.querySelectorAll("[data-unblock]").forEach((b) => (b.onclick = async () => { try { await api.unblock(b.dataset.unblock); page("privacy"); } catch (e) { toast(e.message); } }));
    // נגישות
    pickPill("uiSize", (v) => { saveP((p) => ((p.ui ??= {}).size = +v)); applyUI(); });
    pickPill("uiTheme", (v) => { saveP((p) => ((p.ui ??= {}).theme = v)); applyUI(); });
    $("#uiCalm").onchange = (e) => { saveP((p) => ((p.ui ??= {}).calm = e.target.checked)); applyUI(); };
  }

  // הורדת כל המידע שלי (חוק הגנת הפרטיות): קובץ JSON עם מה שבשרת ומה שבמכשיר, בלי קובצי הקול
  async function exportData() {
    toast("מכין את הקובץ…");
    const strip = (o) => { const c = { ...o }; delete c.blob; return c; };
    const safe = async (fn) => { try { return await fn(); } catch { return null; } };
    const data = {
      exportedAt: new Date().toISOString(), email: api.user()?.email, profile: api.profile(), prefs: prefs.get(),
      server: { summaries: await safe(api.summaries), friendships: await safe(api.friendships), courseShares: await safe(api.shares), messages: await safe(api.messages), posts: (await safe(api.posts))?.filter((x) => x.author === api.user()?.id), notifications: await safe(api.notifications) },
      device: {
        library: (await store.listItems()).filter((x) => x.type !== "pod-audio").map(strip),
        notebooks: (await store.listLessons()).map((l) => ({ ...l, thumb: undefined })),
        recordings: (await store.listRecordings()).map((r) => ({ id: r.id, course: r.course, startedAt: r.startedAt, marks: r.marks })),
      },
    };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
    a.download = `sikumon-my-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  // ---------- מסמכים משפטיים (לפני השקה בתשלום – לעבור עם עורך/ת דין ולהשלים את פרטי העסק) ----------
  const SUPPORT = "clearlyappsupport@gmail.com";
  const UPDATED = "10.12.2026";   // תאריך הצהרת הנגישות (התוכן שלה לא השתנה); הפרטיות והתנאים נטענים מ-/privacy/ ו-/terms/
  const mail = `<a href="mailto:${SUPPORT}">${SUPPORT}</a>`;
  const LEGAL = {
    // מדיניות הפרטיות ותנאי השימוש: גרסה אחת בלבד – העמודים הרשמיים /privacy/ ו-/terms/ (14.12.2026).
    // כאן רק מקום עד שהעמוד נטען; בלי אינטרנט – העמוד מהמכשיר (ה-Service Worker שומר אותו), ואם אין – הסבר וקישור
    privacy: ["מדיניות פרטיות", `<p class="muted" id="legalWait">טוען את מדיניות הפרטיות…</p>`],
    terms: ["תנאי שימוש", `<p class="muted" id="legalWait">טוען את תנאי השימוש…</p>`],
    access: ["הצהרת נגישות", `
      <p class="small muted">עודכן לאחרונה: ${UPDATED}</p>
      <p>אנחנו רוצים ש-Clearly יהיה נוח לכל אחד ואחת, כולל אנשים עם מוגבלות. האפליקציה נבנתה בהתאם לתקן הישראלי 5568 (המבוסס על הנחיות WCAG 2.0 ברמה AA) ולתקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע"ג–2013.</p>
      <h2>מה עשינו</h2>
      <ul>
        <li>אפשר להגדיל טקסט ולבחור מצב כהה או בהיר: הגדרות ← נגישות ותצוגה.</li>
        <li>אפשרות "פחות אנימציות", והאפליקציה מכבדת את הגדרת "הפחתת תנועה" של המכשיר.</li>
        <li>ניווט מלא במקלדת, עם סימון ברור של המיקוד, וקישור "דילוג לתוכן".</li>
        <li>תוויות לכל כפתור ושדה, ותיאורים לקוראי מסך (VoiceOver, TalkBack, NVDA).</li>
        <li>ניגודיות צבעים של 4.5:1 לפחות בטקסט.</li>
        <li>הקראה בקול של כל סיכום, ואפשרות להדפיס אותו או לשמור כ-PDF.</li>
        <li>עברית מימין לשמאל, ותמיכה בהגדלת המסך עד 200% וברוחב מסך של 320 פיקסלים בלי גלילה הצידה.</li>
        <li>כותרת לכל מסך, וכל שדה בטפסים מקושר לתווית שלו.</li>
      </ul>
      <h2>איך בדקנו</h2>
      <p>עברנו על כל המסכים המרכזיים באפליקציה – דף הפתיחה, ההרשמה, מסך הבית, הסיכומים, המבחנים, היומן, ההגשות, הכרטיסיות, ההתקדמות, הפרופיל, ההגדרות, הפיד והמסמכים המשפטיים – בבדיקה אוטומטית (axe-core) לפי תקן WCAG 2.0 ו-2.1 ברמה AA, במצב בהיר ובמצב כהה ובגודל של טלפון. בנוסף בדקנו את <b>עץ הנגישות</b>: השמות, התפקידים והמצבים שקורא מסך מקריא לכל כפתור, קישור ושדה. בכל אלה לא נמצאו ליקויים. אנחנו ממשיכים לבדוק גם עם תוכנות קורא מסך אמיתיות (VoiceOver, NVDA, TalkBack) על מכשירים, ולשמוע ממשתמשים.</p>
      <h2>מה עוד לא מושלם</h2>
      <ul><li>כתב יד במחברות נשמר כציור, ולכן אינו נקרא בקורא מסך. אפשר לעבור ל"הקלדה" באותו שיעור.</li><li>תוכן שמשתמשים מעלים (תמונות וקבצים) תלוי במי שהעלה אותו.</li><li>קבצים שמגיעים מהמודל ותוכן של אתרים חיצוניים (המודל, זום) אינם בשליטתנו.</li></ul>
      <h2>הסדרי נגישות פיזיים</h2>
      <p>Clearly הוא שירות דיגיטלי בלבד, ואין קבלת קהל.</p>
      <h2>נתקלתם בבעיה?</h2>
      <p>רכז הנגישות: גיא סולטן, ${mail}. כתבו לנו מה לא עבד, באיזה מכשיר ובאיזה דפדפן, ונחזור אליכם תוך 14 יום. אם לא פתרנו את הבעיה לשביעות רצונכם, אפשר לפנות גם לנציבות שוויון זכויות לאנשים עם מוגבלות.</p>`],
    support: ["תמיכה ויצירת קשר", `
      <p>יש שאלה, תקלה או רעיון? אנחנו כאן.</p>
      <div class="list"><a class="item" href="mailto:${SUPPORT}?subject=${encodeURIComponent("Clearly – פנייה")}"><span><span class="t">✉️ ${SUPPORT}</span><br><span class="small muted">נחזור אליכם תוך 2 ימי עסקים</span></span></a>
      <a class="item" href="#feedback"><span><span class="t">💬 משוב על האפליקציה</span><br><span class="small muted">4 שאלות קצרות, נשלח ישר אלינו</span></span></a>
      <a class="item" href="#diag"><span><span class="t">🩺 בדיקת מכשיר</span><br><span class="small muted">דוח שעוזר לנו להבין תקלה</span></span></a></div>
      <p class="small muted">דיווח על תוכן או משתמש: בכפתור ⋯ / ⚠️ שליד הפוסט, התגובה או ההודעה. בנושא פרטיות ומחיקת מידע: ראו <a href="#legal-privacy">מדיניות הפרטיות</a>.</p>`],
  };
  function legal(k) {
    const [t, body] = LEGAL[k] || LEGAL.terms;
    view.innerHTML = `<div class="page" style="max-width:720px"><h1 style="font-size:30px">${t}</h1><article class="md-body">${body}</article><a href="#settings-legal">חזרה להגדרות</a></div>`;
    // מדיניות הפרטיות ותנאי השימוש: גרסה אחת בלבד (14.12.2026) – מציגים את התוכן של /privacy/ ו-/terms/ (העמודים הרשמיים),
    // בלי אינטרנט: העמוד מהמכשיר (ה-Service Worker), ואם אין – הודעה וקישור
    if (k === "privacy" || k === "terms") {
      fetch(`/${k}/`, { cache: "no-cache" }).then((r) => (r.ok ? r.text() : Promise.reject())).then((html) => {
        const main = new DOMParser().parseFromString(html, "text/html").querySelector("main"); if (!main) return;
        main.querySelectorAll("a.top, h1, nav.foot, script").forEach((e) => e.remove());
        main.querySelectorAll('a[href^="/privacy/"]').forEach((a) => a.setAttribute("href", "#legal-privacy"));
        main.querySelectorAll('a[href^="/terms/"]').forEach((a) => a.setAttribute("href", "#legal-terms"));
        const art = view.querySelector("article.md-body"); if (art && location.hash === "#legal-" + k) art.innerHTML = main.innerHTML;
      }).catch(() => {
        const art = view.querySelector("article.md-body"); if (!art || location.hash !== "#legal-" + k) return;
        art.innerHTML = `<p>כדי לקרוא את ${k === "privacy" ? "מדיניות הפרטיות" : "תנאי השימוש"} צריך חיבור לאינטרנט.</p><p><a href="/${k}/" target="_blank" rel="noopener">פתיחת העמוד המלא ←</a></p>`;
      });
    }
  }

  return { page, legal, applyUI, logout };
}
