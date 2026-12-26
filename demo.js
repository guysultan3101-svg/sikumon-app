// מצב הדגמה (29.11.2026) – החשבון של "בן כהן", שגיא מראה לסטודנטים, למוסדות ולמשקיעים.
// • החומר (קורסים, סיכומים, מבחנים, מערכת שעות, מטלות) = העתק של החומר של גיא, מהשרת (קריאה בלבד).
// • החברים, הפיד וההודעות מומצאים – אף סטודנט אמיתי לא מופיע.
// • כל מה שעושים (מוחקים, עורכים, שולחים, מגישים, מעלים) "עובד" – אבל נשמר רק במכשיר הזה. בשרת לא משתנה כלום
//   (וגם אם מנסים – השרת חוסם את חשבון ההדגמה). "מחיקת חשבון" = איפוס ההדגמה במכשיר.
// • AI לא נשלח לשרת (אין עלות): העוזר עונה מתוך החומר של הקורס, וסיכום חדש נבנה מסיכום קיים.

const uid = (n) => `d0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const ago = (h) => new Date(Date.now() - h * 3600_000).toISOString();
const PEOPLE = [
  { n: 1, username: "noa.levi", full_name: "נועה לוי", bio: "שנה ב' · אוהבת סיכומים עם טבלאות 📊" },
  { n: 2, username: "itay.cohen", full_name: "איתי כהן", bio: "כלכלה ומנהל · ספורט ☕" },
  { n: 3, username: "maya.peretz", full_name: "מאיה פרץ", bio: "לומדת בשבילי ובשבילכם 🙂" },
  { n: 4, username: "yoni.avraham", full_name: "יונתן אברהם", bio: "שנה ב' · מילואימניק 🪖" },
  { n: 5, username: "shira.mizrahi", full_name: "שירה מזרחי", bio: "📚 מחברות מסודרות בלבד" },
  { n: 6, username: "omer.david", full_name: "עומר דוד", bio: "כדורגל, קפה וסטטיסטיקה ⚽" },
  { n: 7, username: "tal.biton", full_name: "טל ביטון", bio: "שנה א' · עדיין מחפשת חניה 🚗" },
  { n: 8, username: "roni.gabay", full_name: "רוני גבאי", bio: "🎧 לומד עם מוזיקה" },
];
const FRIENDS = [1, 2, 3, 4, 5], REQUEST_FROM = 6, SUGGEST = [7, 8];

export function makeDemo(orig, ctx) {
  const me = () => ctx.uid();
  const KEY = () => "clearly-demo-v1:" + me();
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY())) || {}; } catch { return {}; } };
  let S = null;
  const st = () => (S ||= { msgs: [], posts: [], comments: [], likes: {}, saves: [], friends: {}, reqs: [], blocks: [], read: [], nread: [], hidden: [], courseOf: {}, sums: [], jobs: [], groups: [], nb: {}, profile: {}, ...load() });
  const save = () => { try { localStorage.setItem(KEY(), JSON.stringify(st())); } catch { /* מלא – ההדגמה ממשיכה בזיכרון */ } };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let seq = Date.now();
  const nid = () => ++seq;
  const courses = () => (ctx.me()?.courses || []).filter(Boolean);
  const course = (i) => courses()[i % Math.max(1, courses().length)] || "מבוא לכלכלה";
  const prof = (n) => { const p = PEOPLE.find((x) => x.n === n); return { id: uid(n), username: p.username, full_name: p.full_name, uni: ctx.me()?.uni || "", degree: ctx.me()?.degree || "", avatar_url: null, bio: p.bio, ig: "", li: "", solution: "", courses: courses().filter((_, k) => (k + n) % 3 !== 0) }; };
  const isFake = (id) => String(id).startsWith("d0000000-0000-4000-8000-");
  const fakeIds = () => PEOPLE.map((p) => uid(p.n));
  // ---------- חברים ----------
  function friendships() {
    const s = st(), out = [];
    FRIENDS.forEach((n, k) => { if (s.friends[uid(n)] !== "removed") out.push({ id: 900000 + n, requester: k % 2 ? me() : uid(n), addressee: k % 2 ? uid(n) : me(), status: "accepted", created_at: ago(24 * (20 + n)) }); });
    const r = s.friends[uid(REQUEST_FROM)];
    if (r !== "removed") out.push({ id: 900000 + REQUEST_FROM, requester: uid(REQUEST_FROM), addressee: me(), status: r === "accepted" ? "accepted" : "pending", created_at: ago(5) });
    for (const id of s.reqs) out.push({ id: 910000 + PEOPLE.find((p) => uid(p.n) === id)?.n, requester: me(), addressee: id, status: s.friends[id] === "accepted" ? "accepted" : "pending", created_at: ago(1) });
    return out;
  }
  const byFid = (fid) => friendships().find((f) => f.id === fid);
  // ---------- פיד ----------
  const basePosts = () => [
    { id: "d1000000-0000-4000-8000-000000000001", author: uid(1), course: course(0), title: "מישהו הבין את הדוגמה מהשיעור האחרון?", body: "הוא עבר על זה ממש מהר בסוף 😅 אם למישהו יש את ההסבר בצורה מסודרת אשמח", md: null, visibility: "public", created_at: ago(3), media: [] },
    { id: "d1000000-0000-4000-8000-000000000002", author: uid(2), course: course(1), title: "מישהו יודע מתי הבוחן?", body: "ראיתי במודל שיש בוחן אבל לא הבנתי אם זה השבוע או בשבוע הבא 🤔", md: null, visibility: "public", created_at: ago(9), media: [] },
    { id: "d1000000-0000-4000-8000-000000000003", author: uid(3), course: course(2), title: "טיפ למבחנים", body: "לפני כל מבחן אני קודם פותרת את שאלות התרגול של כל שיעור, ורק אז חוזרת לסיכום. חוסך לי המון זמן.", md: null, visibility: "public", created_at: ago(26), media: [] },
    { id: "d1000000-0000-4000-8000-000000000004", author: uid(5), course: course(0), title: "קבוצת לימוד לקראת המבחן", body: "מתכננים להיפגש ביום חמישי בספרייה. מי בא? 📚", md: null, visibility: "public", created_at: ago(50), media: [] },
  ];
  const baseComments = () => [
    { id: 800001, post: "d1000000-0000-4000-8000-000000000002", author: uid(4), body: "לפי לוח המבחנים – בשבוע הבא 🙂", created_at: ago(8) },
    { id: 800002, post: "d1000000-0000-4000-8000-000000000004", author: uid(1), body: "אני באה!", created_at: ago(40) },
  ];
  const baseLikes = () => [["d1000000-0000-4000-8000-000000000001", 2], ["d1000000-0000-4000-8000-000000000001", 3], ["d1000000-0000-4000-8000-000000000001", 5], ["d1000000-0000-4000-8000-000000000003", 1], ["d1000000-0000-4000-8000-000000000003", 4], ["d1000000-0000-4000-8000-000000000004", 3]].map(([post, n]) => ({ post, user_id: uid(n) }));
  // ---------- הודעות ----------
  const baseMsgs = () => [
    { id: 700001, sender: uid(1), recipient: me(), body: "היי! ראית את הסיכום של השיעור האחרון? יצא ממש טוב", created_at: ago(30), read_at: ago(29) },
    { id: 700002, sender: me(), recipient: uid(1), body: "כן! במיוחד החלק של מה שיהיה במבחן 🙏", created_at: ago(29), read_at: ago(28) },
    { id: 700003, sender: uid(1), recipient: me(), body: "רוצה שנעשה ביחד את מבחן התרגול מחר?", created_at: ago(2), read_at: null },
    { id: 700004, sender: uid(3), recipient: me(), body: "שיתפתי איתך את הסיכומים שלי בקורס, תגיד אם חסר משהו 🙂", created_at: ago(6), read_at: null },
  ];
  const baseNotes = () => [
    { id: 600001, user_id: me(), kind: "friend_request", actor: uid(REQUEST_FROM), data: null, created_at: ago(5), read_at: null },
    { id: 600002, user_id: me(), kind: "missed", actor: uid(5), data: { course: course(0), date: ago(48).slice(0, 10) }, created_at: ago(47), read_at: null },
    { id: 600003, user_id: me(), kind: "friend_accepted", actor: uid(4), data: null, created_at: ago(72), read_at: ago(70) },
  ];
  // ---------- סיכומים: מהשרת (העתק של גיא) + מה שנוצר במכשיר, בלי מה שנמחק ----------
  let serverSums = null;
  async function summaries() {
    if (!serverSums) serverSums = await orig.summaries();
    const s = st();
    return [...s.sums, ...serverSums].filter((x) => !s.hidden.includes(x.id)).map((x) => (s.courseOf[x.id] ? { ...x, course: s.courseOf[x.id] } : x));
  }
  // מבנה סיכום חדש מתוך סיכום קיים באותו קורס (בלי AI)
  async function fakeSummary({ course: c, title, ref }) {
    const all = await summaries();
    const src = all.find((x) => x.course === c && x.md) || all.find((x) => x.md);
    const row = { id: crypto.randomUUID(), owner: me(), course: c || src?.course || "כללי", title: String(title || "סיכום חדש").replace(/\.\w{2,5}$/, "").slice(0, 200), md: src?.md || "## סיכום\n\n- זה סיכום לדוגמה בחשבון ההדגמה.", quiz: src?.quiz || [], source: "upload", source_ref: ref || "demo:" + nid(), created_at: new Date().toISOString() };
    st().sums.unshift(row); save();
    return { id: row.id, title: row.title };
  }
  // העוזר: עונה מתוך החומר שנשלח איתו (השורות שהכי קשורות לשאלה), בלי לשלוח לשרת
  function answer({ system = "", question = "" }) {
    const words = String(question).replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w.length > 2);
    // רק מה שבין התגיות <lesson>: ההוראות הפנימיות של העוזר לא מוצגות אף פעם (26.12.2026)
    const lesson = String(system).match(/\n<lesson title=[^\n]*>\n([\s\S]*)<\/lesson>/)?.[1] ?? "";
    const lines = lesson.split("\n").map((l) => l.replace(/^[#>*\-\s\d.]+/, "").trim()).filter((l) => l.length > 25 && l.length < 400 && !/^(אתה|את |You|ענה|השב|כללים|הוראות|המסך שאני רואה|מה רואים בו)/.test(l));
    const scored = lines.map((l) => [words.reduce((t, w) => t + (l.includes(w) ? 1 : 0), 0), l]).filter(([n]) => n > 0).sort((a, b) => b[0] - a[0]).slice(0, 4).map(([, l]) => l);
    const pts = scored.length ? scored : lines.slice(0, 3);
    if (!pts.length) return "שאלה טובה! 🙂 בחשבון אמיתי העוזר עונה לפי החומר של הקורס שלך – הסיכומים, המצגות והקבצים מהמודל – ומפנה למקום המדויק בחומר.";
    return `לפי החומר של הקורס:\n\n${pts.map((l) => "- " + l).join("\n")}\n\nרוצה שאסביר את אחד הסעיפים בפירוט, או שאכין לך כמה שאלות תרגול על זה?`;
  }
  function sse(text, signal) {
    const enc = new TextEncoder(), parts = text.match(/[\s\S]{1,14}/g) || [""];
    return new Response(new ReadableStream({
      async start(c) {
        for (const t of parts) { if (signal?.aborted) { c.error(new DOMException("בוטל", "AbortError")); return; } c.enqueue(enc.encode(`data: ${JSON.stringify({ choices: [{ delta: { content: t } }] })}\n\n`)); await wait(25); }
        c.enqueue(enc.encode("data: [DONE]\n\n")); c.close();
      },
    }), { status: 200, headers: { "Content-Type": "text/event-stream" } });
  }
  const noop = async () => {};
  const s0 = st;
  return {
    // חשבון
    updateMe: async (fields) => { Object.assign(s0().profile, fields); save(); return ctx.applyProfile(s0().profile); },
    changePassword: async () => { await wait(300); },
    resetPassword: noop,
    deleteAccount: async () => { try { localStorage.removeItem(KEY()); } catch { /* */ } await orig.signOut(); location.reload(); },
    signOut: async () => { await orig.signOut(); location.reload(); },   // טעינה מחדש: יוצאים ממצב הדגמה לגמרי
    setAvatar: async (blob) => { const url = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); }); s0().profile.avatar_url = url; save(); ctx.applyProfile(s0().profile); return url; },
    removeAvatar: async () => { s0().profile.avatar_url = null; save(); ctx.applyProfile(s0().profile); },
    track: noop, touch: noop, sendFeedback: noop, report: noop, notifyEmail: async () => ({}),
    // אנשים וחברים
    findUser: async (u) => { const p = PEOPLE.find((x) => x.username === String(u).toLowerCase().replace(/^@/, "")); return p ? prof(p.n) : null; },
    searchPeople: async (q) => { const t = String(q || "").trim().replace(/^@/, ""); if (t.length < 2) return []; return PEOPLE.filter((p) => p.full_name.includes(t) || p.username.includes(t.toLowerCase())).map((p) => prof(p.n)); },
    isPrivate: async () => false,
    profiles: async (ids) => { const fake = ids.filter(isFake).map((id) => prof(PEOPLE.find((p) => uid(p.n) === id)?.n)).filter((p) => p.username); const real = ids.filter((id) => !isFake(id)); return [...fake, ...(real.length ? await orig.profiles(real) : [])]; },
    friendships: async () => friendships(),
    requestFriend: async (id) => { const s = s0(); if (!s.reqs.includes(id)) s.reqs.push(id); delete s.friends[id]; save(); },
    acceptFriend: async (fid) => { const f = byFid(fid); if (f) { s0().friends[f.requester === me() ? f.addressee : f.requester] = "accepted"; save(); } },
    removeFriend: async (fid) => { const f = byFid(fid); if (f) { const o = f.requester === me() ? f.addressee : f.requester; s0().friends[o] = "removed"; s0().reqs = s0().reqs.filter((x) => x !== o); save(); } },
    birthdays: async () => [{ id: uid(3), username: "maya.peretz", full_name: "מאיה פרץ", birthday: new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10).replace(/^\d{4}/, "2003") }],
    shares: async () => [], share: noop, unshare: noop,
    blocks: async () => s0().blocks.map((b) => ({ owner: me(), blocked: b })),
    block: async (id) => { if (!s0().blocks.includes(id)) s0().blocks.push(id); save(); }, unblock: async (id) => { s0().blocks = s0().blocks.filter((x) => x !== id); save(); },
    suggestPeople: async () => SUGGEST.filter((n) => !s0().reqs.includes(uid(n))).map((n) => ({ ...prof(n), shared: 2, same_uni: true })),
    chatAccepts: async () => fakeIds().map((other) => ({ other })), acceptChat: noop,
    deleteChatFrom: async (o) => { if (!s0().blocks.includes(o)) s0().blocks.push(o); save(); },
    // סיכומים ו-AI
    summaries,
    backupSummary: async ({ ref }) => "local-" + String(ref).slice(6),
    deleteSummary: async (id) => { s0().hidden.push(id); s0().sums = s0().sums.filter((x) => x.id !== id); save(); },
    setSummaryCourse: async (id, c) => { s0().courseOf[id] = c; save(); },
    summarizeFile: async (file, c) => { await wait(1800); return fakeSummary({ course: c, title: file.name }); },
    summarizeText: async (text, title, c, ref) => { await wait(1500); return fakeSummary({ course: c, title, ref }); },
    courseNotebook: async (c, text, count) => { await wait(1500); return { ...(await fakeSummary({ course: c, title: "מחברת מסכמת: " + c, ref: "course-notebook:" + c })), count }; },
    uploadRecording: async (name) => { await wait(400); return `${me()}/${name}`; },
    transcribeStep: async (body) => {
      await wait(500);
      if (body.action === "prepare") return { file: "demo-file", seconds: 300 };
      if (body.action === "window") { const all = await summaries(); const md = all.find((x) => x.md)?.md || ""; return { text: md.replace(/[#*>|]/g, " ").replace(/\s+/g, " ").slice(0, 900) || "(תמלול לדוגמה)" }; }
      return {};
    },
    askStream: async (payload, signal) => { await wait(400); return sse(answer(payload), signal); },
    quotaToday: async () => ({}), myMonth: async () => null, vizNow: async () => null,
    // התוסף: בהדגמה הוא "מחובר ומעודכן" (שלא יקפוץ חלון עדכון)
    myExtVersion: async () => "99.0.0", myExtInfo: async () => ({ ext_version: "99.0.0", ext_seen_at: new Date().toISOString(), ext_store_seen_at: new Date().toISOString() }),
    // הגשת עבודות: "נשלח" – במכשיר בלבד, ולא מגיע למודל
    submitAssignment: async ({ cmid, name, file }) => { await wait(900); s0().jobs.unshift({ id: crypto.randomUUID(), cmid: Number(cmid), file_name: file.name, assign_name: name, status: "done", result: "הוגש (הדגמה – לא נשלח למודל באמת)", created_at: new Date().toISOString(), updated_at: new Date().toISOString() }); save(); },
    submissionJobs: async () => s0().jobs,
    cancelSubmission: async (id) => { const j = s0().jobs.find((x) => x.id === id); if (j) j.status = "cancelled"; save(); },
    // מחברות: נשמרות רק במכשיר
    nbList: async () => Object.keys(s0().nb).map((id) => ({ name: encodeURIComponent(id) + ".json" })),
    nbPut: async (lesson) => { s0().nb[lesson.id] = lesson; save(); },
    nbGet: async (name) => s0().nb[decodeURIComponent(name.replace(/\.json$/, ""))],
    nbDel: async (id) => { delete s0().nb[id]; save(); },
    // הודעות והתראות
    messages: async () => [...baseMsgs().map((m) => (s0().read.includes(m.sender) && m.recipient === me() && !m.read_at ? { ...m, read_at: new Date().toISOString() } : m)), ...s0().msgs].filter((m) => !s0().blocks.includes(m.sender === me() ? m.recipient : m.sender)).sort((a, b) => a.created_at.localeCompare(b.created_at)),
    sendMessage: async (recipient, body) => {
      s0().msgs.push({ id: nid(), sender: me(), recipient, body, created_at: new Date().toISOString(), read_at: null }); save();
      // תשובה קצרה אחרי רגע (רק בהודעה הראשונה בשיחה הזו במכשיר), כדי שזה ירגיש חי
      if (isFake(recipient) && !s0().msgs.some((m) => m.sender === recipient)) setTimeout(() => { s0().msgs.push({ id: nid(), sender: recipient, recipient: me(), body: "😊 סגור, תודה!", created_at: new Date().toISOString(), read_at: null }); save(); }, 2500);
    },
    markRead: async (other) => { if (!s0().read.includes(other)) s0().read.push(other); s0().msgs.forEach((m) => { if (m.sender === other) m.read_at ||= new Date().toISOString(); }); save(); },
    notifications: async () => baseNotes().map((n) => (s0().nread.includes(n.id) ? { ...n, read_at: n.read_at || new Date().toISOString() } : n)),
    markNotifications: async (ids) => { s0().nread.push(...ids); save(); },
    missed: async () => { await wait(300); },
    // פיד
    posts: async () => [...s0().posts, ...basePosts()].filter((p) => !s0().blocks.includes(p.author)),
    addPost: async (p) => { s0().posts.unshift({ id: crypto.randomUUID(), ...p, author: me(), created_at: new Date().toISOString(), media: [] }); save(); },
    addPostWithMedia: async (p) => { s0().posts.unshift({ id: crypto.randomUUID(), ...p, author: me(), created_at: new Date().toISOString(), media: [] }); save(); },
    deletePost: async (id) => { s0().posts = s0().posts.filter((x) => x.id !== id); save(); },
    mediaUrls: async () => ({}),
    likes: async (ids) => [...baseLikes(), ...Object.entries(s0().likes).filter(([, on]) => on).map(([post]) => ({ post, user_id: me() }))].filter((l) => ids.includes(l.post)),
    like: async (post, on) => { s0().likes[post] = !!on; save(); },
    saves: async () => s0().saves.map((post) => ({ post })),
    save: async (post, on) => { s0().saves = s0().saves.filter((x) => x !== post); if (on) s0().saves.push(post); save(); },
    comments: async (ids) => [...baseComments(), ...s0().comments].filter((c) => ids.includes(c.post)),
    comment: async (post, body) => { s0().comments.push({ id: nid(), post, author: me(), body, created_at: new Date().toISOString() }); save(); },
    // קבוצות: רק במכשיר
    groupDirectory: async () => s0().groups.map((g) => ({ id: g.id, name: g.name, kind: g.kind, course: g.course, admin_name: ctx.me()?.full_name || "", member_count: g.members.length, am_member: true, requested: false, last_body: g.messages.at(-1)?.body || null })),
    groupView: async (id) => { const g = s0().groups.find((x) => x.id === id); return g ? { ...g, admin: me(), admin_name: ctx.me()?.full_name || "", member_count: g.members.length, am_member: true, requested: false, members: g.members.map((user_id) => ({ user_id })), requests: [] } : null; },
    groupCreate: async ({ name, kind, course: c, members }) => { const id = crypto.randomUUID(); s0().groups.push({ id, name, kind, course: c, members: [me(), ...(members || []).filter(isFake)], messages: [] }); save(); return id; },
    groupRequest: noop, groupDecide: noop,
    groupSend: async (id, body) => { const g = s0().groups.find((x) => x.id === id); if (g) { g.messages.push({ sender: me(), body, created_at: new Date().toISOString() }); save(); } },
  };
}
