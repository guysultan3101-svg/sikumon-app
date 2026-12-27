// חיבור לשרת של Clearly (Supabase): חשבונות, חברים, סיכומים, הודעות, התראות, פיד, משוב.
// הכתובת והמפתח הציבורי (publishable) אינם סודות – ההרשאות נאכפות בשרת (RLS): כל משתמש רואה רק את מה שמותר לו.

import { makeDemo } from "./demo.js";
const SDK = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm";   // 14.12.2026: 2.105+ בשביל passkeys
export const URL_ = "https://islplhnlvaukixaglxof.supabase.co";
export const ANON = "sb_publishable_1fDG1GIaFERhcFPiRyx46g_38BIv8HZ";

let sb = null, me = null, session = null, recovering = false, authErr = null;
// הקישור מהמייל לא עבד (פג תוקף / כבר נוצל / נשלח קישור חדש יותר) – השרת מחזיר לכאן עם error_code בכתובת
export const authError = () => authErr;
export const clearAuthError = () => { authErr = null; };
// הגיעו מהקישור "שכחתי סיסמה" במייל – צריך לבחור סיסמה חדשה
export const isRecovery = () => recovering;
export async function init() {
  if (sb) return sb;
  if (/type=recovery/.test(location.hash + location.search)) recovering = true;
  { const q = new URLSearchParams((location.hash || "").replace(/^#/, "") + "&" + location.search.replace(/^\?/, ""));
    if (q.get("error_code") || q.get("error_description") || q.get("error")) { authErr = { code: q.get("error_code") || q.get("error") || "", desc: q.get("error_description") || "" }; try { history.replaceState(null, "", location.pathname + "?app=1"); } catch { /* */ } } }
  const { createClient } = await import(SDK);
  sb = createClient(URL_, ANON, { auth: { persistSession: true, autoRefreshToken: true, storageKey: "sikumon-auth", experimental: { passkey: true } } });
  session = (await sb.auth.getSession()).data.session;
  sb.auth.onAuthStateChange((e, s) => {
    session = s; if (!s) me = null; if (e === "PASSWORD_RECOVERY") recovering = true;
    // יצאו מחשבון ההדגמה (בכל דרך) או שהתחבר משתמש אחר – טוענים מחדש, כדי שאף משתמש אמיתי לא יישאר עם הפונקציות של ההדגמה
    if (DEMO && s?.user?.id !== demoUid) location.reload();
  });
  if (session) await loadMe();
  return sb;
}
export const client = () => sb;
export const user = () => session?.user || null;
export const profile = () => me;
export const token = () => session?.access_token || "";
async function loadMe() {
  const { data } = await sb.rpc("my_profile"); me = data?.[0] || null;
  // חשבון הדגמה ("בן כהן")? – פעם אחת לכל כניסה. אם ה-SQL עוד לא רץ – פשוט לא הדגמה
  if (DEMO && session?.user?.id !== demoUid) { location.reload(); return new Promise(() => {}); }
  if (me && demoCheckedFor !== session?.user?.id) { demoCheckedFor = session?.user?.id; try { const { data: d } = await sb.rpc("am_demo"); if (d === true) enterDemo(); } catch { /* */ } }
  if (me && DEMO) me = { ...me, ...demoProfile };
  return me;
}
// ---------- מצב הדגמה (demo.js): מה שהחשבון עושה נשמר רק במכשיר, ולא נשלח לשרת ----------
let DEMO = false, demoCheckedFor = null, demoUid = null, demoProfile = {};   // הבדיקה "האם הדגמה" – לכל משתמש שמתחבר, גם בלי רענון
export const isDemo = () => DEMO;
function enterDemo() {
  DEMO = true; demoUid = session?.user?.id;
  const o = makeDemo({ summaries, profiles, signOut }, { uid: () => session?.user?.id, me: () => me, applyProfile: (p) => { demoProfile = { ...p }; me = { ...me, ...demoProfile }; return me; } });
  try { demoProfile = { ...(JSON.parse(localStorage.getItem("clearly-demo-v1:" + session?.user?.id)) || {}).profile }; } catch { /* */ }
  ({ updateMe, changePassword, resetPassword, deleteAccount, signOut, setAvatar, removeAvatar, track, touch, sendFeedback, report, notifyEmail, findUser, searchPeople, isPrivate, profiles, friendships, requestFriend, acceptFriend, removeFriend, birthdays, shares, share, unshare, blocks, block, unblock, suggestPeople, chatAccepts, acceptChat, deleteChatFrom, summaries, backupSummary, deleteSummary, setSummaryCourse, saveUpload, summarizeText, courseNotebook, uploadRecording, transcribeStep, askStream, quotaToday, myExtVersion, myExtInfo, submitAssignment, submissionJobs, cancelSubmission, nbList, nbPut, nbGet, nbDel, messages, sendMessage, markRead, notifications, markNotifications, missed, posts, addPost, addPostWithMedia, deletePost, mediaUrls, likes, like, saves, save, comments, comment, groupDirectory, groupView, groupCreate, groupRequest, groupDecide, groupSend } = o);
}

// שגיאות של השרת -> עברית
function heb(e) {
  const m = e?.message || String(e);
  if (/Invalid login credentials/i.test(m)) return "המייל או הסיסמה לא נכונים";
  if (/only request this after|rate limit|too many/i.test(m)) return "כבר שלחנו מייל. אפשר לבקש שוב בעוד דקה";
  if (/token has expired|otp.*(expired|invalid)|invalid.*(token|otp)/i.test(m)) return "הקוד לא נכון או שכבר לא בתוקף. השתמש/י בקוד מהמייל האחרון";
  if (/already registered|already exists/i.test(m)) return "כבר יש חשבון עם המייל הזה. נסה/י להתחבר";
  if (/profiles_username_key|duplicate key.*username/i.test(m)) return "שם המשתמש תפוס. בחר/י שם אחר";
  if (/profiles_uni_email_key/i.test(m)) return "המייל של המוסד כבר רשום בחשבון אחר";
  if (/uni_email_check|profiles_uni_email/i.test(m)) return "המייל של המוסד לא מוכר. צריך מייל של מוסד הלימודים (בדרך כלל נגמר ב-ac.il)";
  if (/Password should be/i.test(m)) return "סיסמה של 8 תווים לפחות";
  if (/rate limit|too many/i.test(m)) return "יותר מדי ניסיונות. חכה/י דקה ונסה/י שוב";
  if (/blocked_content|CL001/.test(m) || e?.code === "CL001") return "ההודעה לא נשלחה כי יש בה ביטוי פוגעני. אפשר לנסח מחדש.";
  if (/Failed to fetch|NetworkError/i.test(m)) return "אין חיבור לאינטרנט";
  return m;
}
const ok = ({ data, error }) => { if (error) throw new Error(heb(error)); return data; };

// ---------- חשבון ----------
// השם פנוי? (גם לפני התחברות). השרת מחזיר רק כן/לא, וחוסם שמות שמתחזים לצוות
export async function usernameFree(u) {
  const { data, error } = await sb.rpc("username_available", { p_username: u });
  if (error) throw new Error("לא הצלחנו לבדוק את שם המשתמש. נסה/י שוב");
  return data === true;
}
// סיסמה שכבר דלפה ברשת? (Have I Been Pwned, בשיטת k-anonymity: רק 5 התווים הראשונים של
// ה-SHA-1 יוצאים מהמכשיר – הסיסמה עצמה לא נשלחת לאף אחד). אם השירות לא זמין – לא חוסמים.
export async function passwordLeaked(password) {
  try {
    const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(password));
    const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    const res = await fetch(`https://api.pwnedpasswords.com/range/${hex.slice(0, 5)}`, { headers: { "Add-Padding": "true" } });
    if (!res.ok) return false;
    const line = (await res.text()).split("\n").find((l) => l.startsWith(hex.slice(5)));
    return !!line && Number(line.split(":")[1]) > 0;
  } catch { return false; }
}
// כל בדיקות הסיסמה במקום אחד (הרשמה ושינוי סיסמה)
export async function checkPassword(password, confirm) {
  if (password.length < 8) throw new Error("סיסמה של 8 תווים לפחות");
  if (confirm !== undefined && confirm !== password) throw new Error("הסיסמאות לא זהות. הקלד/י את אותה סיסמה בשתי התיבות");
  if (await passwordLeaked(password)) throw new Error("הסיסמה הזו כבר דלפה ברשת ומופיעה ברשימות של האקרים. בחר/י סיסמה אחרת");
}
// הגרסה של תנאי השימוש ומדיניות הפרטיות שהמשתמש/ת מאשר/ת בהרשמה (לעדכן יחד עם התאריך בדפים המשפטיים)
// מייל של מוסד הלימודים: נגמר ב-ac.il, או דומיין מוכר של מוסד שמשתמש בדומיין אחר (כמו בשרת: public.uni_email_ok)
export const UNI_EXTRA_DOMAINS = ["ruppin365.net"];   // המרכז האקדמי רופין (9.12.2026)
export const uniEmailOk = (e) => /^[^@\s]+@[^@\s]+\.ac\.il$/i.test(e) || (/^[^@\s]+@[^@\s]+$/.test(e) && UNI_EXTRA_DOMAINS.includes(e.split("@")[1].toLowerCase()));
export const TERMS_VERSION = "2026-12-25";   // 25.12: קבצים מהמודל לא מסוכמים. 24.12: Anthropic ו-OpenAI, התראות לטלפון. 15.12: צילומי לוח ומחברת נשלחים ל-Gemini (13.12: ספקים, מילואים, ביטולים)
// שנת הלימודים (בשביל "אנשים שאולי תכירו": קודם מי שבאותו קורס, מוסד ושנה). נשמרת בפרופיל כמספר 1-6
export const STUDY_YEARS = ["שנה א'", "שנה ב'", "שנה ג'", "שנה ד'", "שנה ה' ומעלה", "תואר שני ומעלה"];
export async function signUp({ email, password, username, full_name, uni, degree, birthday, uni_email, links = {} }) {
  // כבר מחובר/ת אבל הפרופיל לא נוצר (למשל האינטרנט נפל באמצע) – רק משלימים את הפרופיל
  if (!session) {
    const r = await sb.auth.signUp({ email, password });
    if (r.error) throw new Error(heb(r.error));
    if (!r.data.session) throw new Error("צריך לאשר את המייל (בדוק/י את תיבת הדואר) ואז להתחבר");
    session = r.data.session;
  }
  ok(await sb.from("profiles").insert({ id: session.user.id, username, full_name, uni, degree, birthday: birthday || null, uni_email: uni_email || null,
    // תיעוד ההסכמה לתנאים ולמדיניות (התיבה בטופס חובה ולא מסומנת מראש)
    terms_accepted_at: new Date().toISOString(), terms_version: TERMS_VERSION }));
  // רשתות (לא חובה): השרת מאפשר אותן רק בעדכון, לכן שלב שני. אם נכשל – החשבון כבר נוצר, ואפשר להוסיף ב"עריכת פרופיל"
  if (Object.keys(links).length) { try { ok(await sb.from("profiles").update(links).eq("id", session.user.id)); } catch { /* לא חוסם הרשמה */ } }
  return loadMe();
}
export async function signIn(email, password) {
  const r = await sb.auth.signInWithPassword({ email, password });
  if (r.error) throw new Error(heb(r.error));
  session = r.data.session;
  return loadMe();
}
// 🔑 כניסה מהירה במחשב (גיא 14.12.2026, כמו Face ID באפליקציה): Windows Hello / Touch ID / מפתח גישה (passkey של Supabase Auth).
// הסיסמה לא נשמרת אף פעם. במכשיר נשמר רק סימן "יש כאן מפתח" (נשאר גם אחרי יציאה), והמפתח עצמו אצל מערכת ההפעלה.
const PK_FLAG = "clearly-passkey";
export function passkeyLabel() {
  const ua = navigator.userAgent || "", pf = navigator.userAgentData?.platform || navigator.platform || "";
  if (/win/i.test(pf) || /Windows/.test(ua)) return "Windows Hello";
  if ((/mac/i.test(pf) || /Macintosh/.test(ua)) && !/iPhone|iPad/.test(ua) && !(navigator.maxTouchPoints > 1)) return "Touch ID";
  return "מפתח גישה";
}
export async function passkeyAvailable() {
  try { return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch { return false; }
}
// יש מפתח בדפדפן הזה. עם uid – רק אם הוא של המשתמש הזה (מחשב משותף: למשתמש אחר המתג כבוי)
export const passkeyHere = (uid) => { try { const v = localStorage.getItem(PK_FLAG); if (!v) return false; if (!uid) return true; let u = ""; try { u = JSON.parse(v).u || ""; } catch { /* סימן ישן */ } return !u || u === uid; } catch { return false; } };
const pkErr = (e) => { const t = `${e?.code || ""} ${e?.error_code || ""} ${e?.name || ""} ${e?.message || ""}`;
  return /disabled/.test(t) ? "הכניסה המהירה עוד לא פתוחה. נסה/י שוב בקרוב"
    : /NotAllowed|cancel|abort/i.test(t) ? "הכניסה בוטלה"
    : /credential_not_found|not found/i.test(t) ? "לא נמצא מפתח כניסה למחשב הזה. נכנסים עם סיסמה, ואפשר להפעיל שוב"
    : /webauthn|passkey|challenge/i.test(t) ? "הכניסה המהירה לא הצליחה. נסה/י שוב או היכנס/י עם סיסמה" : heb(e); };
export async function registerPasskey() {
  const r = await sb.auth.registerPasskey();
  if (r.error && !/credential_exists/.test(r.error.code || r.error.message || "")) throw new Error(pkErr(r.error));
  // שומרים איזה מפתח שייך למחשב הזה, כדי שכיבוי כאן ימחק רק אותו (ולא את המפתחות במחשבים אחרים)
  try { localStorage.setItem(PK_FLAG, JSON.stringify({ u: session?.user?.id || me?.id || "", id: r.data?.id || localStorage.getItem(PK_FLAG + "-id") || "" })); if (r.data?.id) localStorage.setItem(PK_FLAG + "-id", r.data.id); } catch { /* מצב פרטי */ }
}
export async function signInWithPasskey() {
  const r = await sb.auth.signInWithPasskey();
  if (r.error) {
    if (/credential_not_found/.test(r.error.code || r.error.message || "")) { try { localStorage.removeItem(PK_FLAG); } catch { /* */ } }
    throw new Error(pkErr(r.error));
  }
  session = r.data.session;
  return loadMe();
}
// כיבוי: מוחקים את המפתחות מהשרת (ואת הסימן במכשיר). את המפתח במערכת ההפעלה המשתמש מוחק בעצמו אם רוצה
export async function removePasskeys() {
  let mine = ""; try { mine = JSON.parse(localStorage.getItem(PK_FLAG) || "{}").id || localStorage.getItem(PK_FLAG + "-id") || ""; } catch { /* */ }
  const { data, error } = await sb.auth.passkey.list();
  if (error) throw new Error(pkErr(error));
  // רק המפתח של המחשב הזה. לא ידוע איזה – לא מוחקים מהשרת כלום (כדי לא לפגוע במחשבים אחרים), רק מכבים כאן
  for (const p of (data || []).filter((x) => mine && x.id === mine)) { const d = await sb.auth.passkey.delete({ passkeyId: p.id }); if (d.error) throw new Error(pkErr(d.error)); }
  try { localStorage.removeItem(PK_FLAG); localStorage.removeItem(PK_FLAG + "-id"); } catch { /* */ }
}
export async function signOut() {
  await sb.auth.signOut(); session = null; me = null;
  try { await caches.delete("clearly-ctext-v1"); } catch { /* הטקסט של קבצי הקורס לא נשאר במכשיר אחרי יציאה */ }
  try { localStorage.removeItem("clearly-rights"); } catch { /* תשובות השאלון של "הזכויות שלי" (מידע רגיש) לא נשארות במכשיר */ }
  try { localStorage.removeItem("clearly-learn-dirty"); } catch { /* שינוי בשאלון שלא נשלח לא עובר לחשבון הבא */ }
}
export async function resetPassword(email) { ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname })); }
// איפוס סיסמה בעזרת הקוד מהמייל (כשהקישור לא נפתח – למשל בטלפון, או כש-Gmail הסתיר את המייל החדש)
export async function verifyRecoveryCode(email, code) {
  const r = await sb.auth.verifyOtp({ email: String(email).trim(), token: String(code).replace(/\D/g, ""), type: "recovery" });
  if (r.error) throw new Error(heb(r.error));
  session = r.data.session; recovering = true;
  return loadMe();
}
export async function changePassword(password, confirm) { await checkPassword(password, confirm); ok(await sb.auth.updateUser({ password })); recovering = false; }
export async function updateMe(fields) { ok(await sb.from("profiles").update(fields).eq("id", user().id)); return loadMe(); }
export async function deleteAccount() {
  const res = await fetch(`${URL_}/functions/v1/delete-account`, { method: "POST", headers: { Authorization: `Bearer ${token()}`, apikey: ANON } });
  if (!res.ok) throw new Error("המחיקה לא הצליחה. נסה/י שוב");
  await signOut();
}
// מעקב, משוב ודיווחים נשמרים באזור פרטי בשרת – רק דרך פונקציות (אין גישה ישירה לטבלאות)
// "מאשר" בהודעה על עדכון התנאים (17.12.2026): נשמר בפרופיל בשרת, כדי שההודעה לא תחזור באף מכשיר
export async function acceptTerms() {
  const { data, error } = await sb.rpc("accept_terms", { p_version: TERMS_VERSION });
  if (error) throw error;
  if (me) me = { ...me, terms_version: data || TERMS_VERSION };
}
// "⚑ מצאתי טעות בשקף" (18.12.2026): רק על סיכום שאני רואה, עד 500 תווים (נבדק בשרת)
export async function reportVizError(summaryId, slide, note) {
  const { error } = await sb.rpc("report_viz_error", { p_summary_id: summaryId, p_slide: slide, p_note: String(note || "").slice(0, 500) });
  if (error) throw error;
}
export async function track(name) { if (user()) sb.rpc("track_event", { p_name: name.slice(0, 60) }).then(() => {}); }
export async function sendFeedback(data) { ok(await sb.rpc("send_feedback", { p_data: data })); }
export async function report({ target, post, reason }) {
  ok(await sb.rpc("report_content", { p_target: target || null, p_post: post || null, p_reason: reason || "" }));
  // מייל למנהלים על דיווח חדש (אפל 1.2 – טיפול תוך 24 שעות). השרת שולח רק על דיווחים אמיתיים שעוד לא נשלחו
  sb.functions.invoke("notify-email", { body: { action: "report_alert" } }).catch(() => {});
}
export async function touch() { if (user()) sb.from("profiles").update({ last_seen: new Date().toISOString() }).eq("id", user().id).then(() => {}); }

// ---------- פרופילים וחברים ----------
// כל משתמש מחובר רואה רק את הבסיס; ביו, רשתות וקורסים – רק של חברים (השרת מחליט)
const PCOLS = "id, username, full_name, uni, degree, avatar_url";
async function withExtras(list) {
  if (!list.length) return list;
  const { data } = await sb.rpc("profile_extras", { p_ids: list.map((p) => p.id) });
  const ex = new Map((data || []).map((x) => [x.id, x]));
  return list.map((p) => ({ bio: "", ig: "", li: "", solution: "", courses: [], ...p, ...(ex.get(p.id) || {}) }));
}
export async function findUser(username) { if (username.toLowerCase().replace(/^@/, "") === "smtptest") return null;   // חשבון הבדיקה לא נמצא בחיפוש חברים
  const p = ok(await sb.from("profiles").select(PCOLS).eq("username", username.toLowerCase()).maybeSingle()); return p ? (await withExtras([p]))[0] : null; }
// חיפוש אנשים לפי שם או שם משתמש (ל"הודעה חדשה")
export async function searchPeople(q) {
  const t = String(q || "").replace(/[,()%*\\]/g, " ").trim().replace(/^@/, ""); if (t.length < 2) return [];
  const rows = ok(await sb.from("profiles").select(PCOLS).or(`username.ilike.%${t}%,full_name.ilike.%${t}%`).neq("username", "smtptest").limit(20));
  return rows.filter((p) => p.id !== user()?.id);
}
// חשבון פרטי? (אם העמודה עוד לא קיימת בשרת – כולם פתוחים)
export async function isPrivate(id) { try { const { data, error } = await sb.from("profiles").select("is_private").eq("id", id).maybeSingle(); return !error && !!data?.is_private; } catch { return false; } }
export async function profiles(ids) { if (!ids.length) return []; return withExtras(ok(await sb.from("profiles").select(PCOLS).in("id", ids))); }
export async function friendships() { return ok(await sb.from("friendships").select("*")); }
export async function requestFriend(id) { ok(await sb.from("friendships").insert({ requester: user().id, addressee: id })); }
export async function acceptFriend(fid) { ok(await sb.from("friendships").update({ status: "accepted" }).eq("id", fid)); }
export async function removeFriend(fid) { ok(await sb.from("friendships").delete().eq("id", fid)); }
export async function birthdays() { return ok(await sb.rpc("friends_birthdays")); }
// אותה כיתה: מה אני משתף עם מי, ומה משתפים איתי
export async function shares() { return ok(await sb.from("course_shares").select("*")); }
export async function share(friend, course) { ok(await sb.from("course_shares").upsert({ owner: user().id, friend, course }, { onConflict: "owner,friend,course", ignoreDuplicates: true })); }
export async function unshare(friend, course) { ok(await sb.from("course_shares").delete().eq("owner", user().id).eq("friend", friend).eq("course", course)); }
export async function blocks() { return ok(await sb.from("blocks").select("*")); }
export async function block(id) { ok(await sb.from("blocks").upsert({ owner: user().id, blocked: id }, { ignoreDuplicates: true })); }
export async function unblock(id) { ok(await sb.from("blocks").delete().eq("owner", user().id).eq("blocked", id)); }

// ---------- סיכומים ----------
// חיסכון בתעבורה (גיא, 13.12.2026): בבדיקה רגילה מורידים רק את רשימת המזהים (קטנה מאוד), ואת הסיכומים המלאים רק למה שחסר במכשיר
// viz (18.12.2026): הסיכום הוויזואלי (שקפים). אם בשרת עוד אין עמודה כזו – מנסים שוב בלי viz, כדי שהסיכומים לא ייעלמו
const SUM_BASE = "id, owner, course, title, md, quiz, source, source_ref, created_at";
let vizCol = true;
const sumCols = () => SUM_BASE + (vizCol ? ", viz" : "");
async function sumSelect(build) {
  let r = await build(sumCols());
  if (r.error && vizCol && /viz/i.test(`${r.error.message} ${r.error.details || ""} ${r.error.hint || ""}`)) { vizCol = false; r = await build(sumCols()); }
  return ok(r);
}
export async function summaries() { return sumSelect((cols) => sb.from("summaries").select(cols).order("created_at", { ascending: false }).limit(5000)); }
export async function summaryIds() { return ok(await sb.from("summaries").select("id").limit(5000)).map((r) => r.id); }
export async function summariesByIds(ids) {
  const out = [];
  for (let i = 0; i < ids.length; i += 100) out.push(...await sumSelect((cols) => sb.from("summaries").select(cols).in("id", ids.slice(i, i + 100))));
  return out;
}
// גיבוי סיכום שנמצא רק במכשיר (למשל מ-Drive) לשרת: נשמר לתמיד, מופיע בכל מכשיר. אותו סיכום לא נשמר פעמיים
export async function backupSummary({ ref, course, title, md, date, quiz }) {
  const { data, error } = await sb.rpc("backup_summary", { p_ref: ref, p_course: course, p_title: title, p_md: md, p_date: date || null, p_quiz: quiz || [] });
  if (error) throw error;
  return data;
}
export async function deleteSummary(id) { ok(await sb.from("summaries").delete().eq("id", id)); delOriginal(id); }
// ---------- הסכמה לשליחה ל-AI (אפל 5.1.2, גיא 10.12.2026) ----------
// לפני הסיכום / השאלה / התמלול הראשונים: חלון חד-פעמי (app.js רושם אותו), ואז set_ai_consent בשרת.
// השרת בודק את זה בעצמו (ai_consent_required), כך שגם האפליקציה וגם התוסף כפופים לאותו כלל.
let consentPrompt = null;
export const setConsentPrompt = (fn) => { consentPrompt = fn; };
export const aiConsented = () => DEMO || !!me?.ai_consent_at;
// גרסה 2 של ההסכמה (24.12.2026) מזכירה את שלוש החברות. מי שאישר רק את Google ממשיך כרגיל, ונשאל שוב פעם אחת ביום. שרת ישן (אין עמודה) – לא שואלים שוב
export const AI_COMPANIES = "\u2066Google (Gemini)\u2069, \u2066Anthropic (Claude)\u2069 ו-\u2066OpenAI (GPT)\u2069";
export const aiConsentedAll = () => aiConsented() && (DEMO || me.ai_consent_v === undefined || me.ai_consent_v >= 2);
export async function ensureAiConsent(all = false) {   // all = גם מי שאישר בעבר רק את Google
  if (all ? aiConsentedAll() : aiConsented()) return;
  const yes = consentPrompt ? await consentPrompt() : false;
  if (!yes) throw Object.assign(new Error("כדי להשתמש ב-AI צריך לאשר פעם אחת את השליחה לחברות ה-AI"), { code: "ai_consent_required" });
  await giveAiConsent();
}
// האישור עצמו (גם מהשאלון בהרשמה – 14.12.2026)
export async function giveAiConsent() {
  if (DEMO) return;
  let { data, error } = await sb.rpc("set_ai_consent", { p_v: 2 });
  const old = error?.code === "PGRST202";   // שרת שעוד לא מכיר גרסאות
  if (old) ({ data, error } = await sb.rpc("set_ai_consent"));
  if (error && !/PGRST202|set_ai_consent/.test(`${error.code} ${error.message}`)) throw new Error(heb(error));   // שרת ישן – ממשיכים
  me = { ...me, ai_consent_at: data || new Date().toISOString(), ...(old ? {} : { ai_consent_v: 2 }) };
}
// ביטול ההסכמה ל-AI (הגדרות ← AI). אחר כך כל שימוש ב-AI ישאל שוב.
export async function revokeAiConsent() {
  const { error } = await sb.rpc("revoke_ai_consent");
  if (error) throw new Error(/PGRST202|revoke_ai_consent/.test(`${error.code} ${error.message}`) ? "האפשרות תיפתח ממש בקרוב" : heb(error));
  me = { ...me, ai_consent_at: null, ...(me?.ai_consent_v === undefined ? {} : { ai_consent_v: 0 }) };
}
// ---------- תמלול הקלטות ----------
const b64 = async (blob) => { const buf = new Uint8Array(await blob.arrayBuffer()); let bin = ""; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000)); return btoa(bin); };
const AI_ERR = { ai_consent_required: "כדי להשתמש ב-AI צריך לאשר פעם אחת את השליחה לחברות ה-AI", limit: "הגעת למכסה היומית של תמלול. מחר ממשיכים מאותו מקום 🙂", global_cap: "השרת עמוס היום. נסה/י שוב מחר", too_big: "החלק גדול מדי", not_found: "הקובץ פג תוקף – מעלים שוב", forbidden: "אין הרשאה לקובץ", provider: "ה-AI לא הצליח עכשיו. נסה/י שוב בעוד כמה דקות", auth: "צריך להתחבר מחדש", unsupported: "סוג קובץ לא נתמך", bad_input: "הבקשה לא תקינה. נסה/י שוב", origin: "הבקשה נחסמה" };
// הקלטות ארוכות: כל קטע עולה לאחסון זמני ופרטי (<משתמש>/...), והשרת מעביר אותו לספק ה-AI ומוחק אותו מיד
export async function uploadRecording(name, blob, mime) {
  const path = `${user().id}/${name}`;
  const { error } = await sb.storage.from("recordings").upload(path, blob, { contentType: mime, upsert: false });
  if (error) throw new Error(/exceed|too large|maximum|size/i.test(error.message) ? "הקטע גדול מדי להעלאה (עד 50MB)" : "ההעלאה נכשלה. בדוק/י את האינטרנט ונסה/י שוב");
  return path;
}
// שלב בתמלול: prepare (מהאחסון לספק ה-AI) / window (תמלול חלון) / cleanup (מחיקה מספק ה-AI)
export async function transcribeStep(body) {
  if (body?.action !== "cleanup") await ensureAiConsent();   // ניקוי לא שולח תוכן – בלי לשאול שוב
  const res = await fetch(`${URL_}/functions/v1/transcribe`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}`, apikey: ANON },
    body: JSON.stringify(body),
  });
  const j = await res.json().catch(() => ({}));
  if (res.ok) return j;
  throw Object.assign(new Error((j.error === "limit" && j.limit === 0 ? NOT_CONNECTED : AI_ERR[j.error]) || `תקלה (${res.status})`), { code: j.error });
}
// ---------- הגשת עבודות ----------
// מטלות שהתוסף במחשב מצא במודל (גם לבודקים שאין להם את המחשב של גיא)
// מטלות ובחנים עם מועד (ללוח המבחנים וההגשות וליומן)
export async function deadlineItems() { return ok(await sb.from("moodle_items").select("item_key, kind, course, name, url, status, note").in("kind", ["assign", "quiz"])); }
export const NOT_CONNECTED = "כדי להשתמש ב-AI (סיכומים, מבחנים ושאלות) צריך קודם להשלים את החיבור למודל: מתקינים את התוסף במחשב ומחכים שהוא יביא את הקורסים. כל ההסבר במסך \"חיבור למודל\".";
export async function moodleConnected() { const { data, error } = await sb.from("course_materials").select("course").limit(1); if (error) throw error; return (data || []).length > 0; }
export async function adminSignups() { return ok(await sb.rpc("admin_signups")); }
// פרטי ההרשמה של הממתינים (דף האישור) – רק למנהל
// הנרשמים לבודקי האפליקציה (רק למנהל) – לכפתור "אשר את כל הבודקים"
export async function adminTesters() { return ok(await sb.rpc("admin_testers")); }
// המוסד של המשתמש מושהה? (לפי הכתובת של קבצי המודל שלו). null = לא ידוע / לא מחובר / הפונקציה עוד לא בשרת
// 🎖️ אישור מילואים (13.12.2026, כמו האפליקציה: supabase/reservist.ts). 15 ימים ומעלה מ-1.1.2025.
// null = הצד בשרת עוד לא קיים (או לא מחוברים) – ואז שום דבר של מילואים לא מוצג.
export async function reservistStatus() {
  if (!sb || !me || DEMO) return null;
  const { data, error } = await sb.rpc("reservist_status");
  if (error) return null;
  return data || { state: "none" };
}
// "כן, עשיתי מילואים" בשאלון – מתחיל את החודש להעלאת הטופס
export async function reservistDeclare() {
  if (!sb || !me || DEMO) return;
  const { error } = await sb.rpc("reservist_declare");
  if (error) throw new Error(heb(error));
}
// העלאת הטופס (PDF או צילום, מספר ת"ז מוסתר) ושליחה לבדיקה של גיא
export async function reservistSubmit(file) {
  const type = file.type || "application/pdf";
  const ext = /pdf/i.test(type) ? "pdf" : /png/i.test(type) ? "png" : "jpg";
  const path = `${me.id}/form-${Date.now()}.${ext}`;
  const up = await sb.storage.from("reservist-forms").upload(path, file, { contentType: type, upsert: false });
  if (up.error) throw new Error(heb(up.error));
  const { error } = await sb.rpc("reservist_submit", { p_path: path });
  if (error) throw new Error(heb(error));
}
export const reservistDaysLeft = (deadline) => (deadline ? Math.max(0, Math.ceil((new Date(deadline).getTime() - Date.now()) / 864e5)) : 30);

export async function myMoodlePaused() {
  try {
    const { data } = await sb.from("moodle_items").select("item_key").like("item_key", "%.%:%").not("item_key", "like", "assign:%").limit(1);
    const host = String(data?.[0]?.item_key || "").split(":")[0];
    if (!/\./.test(host)) return null;
    const { data: on, error } = await sb.rpc("moodle_enabled", { p_host: host });
    return error || on !== false ? null : host;
  } catch { return null; }
}
// כיבוי חיבור למודל לפי מוסד (13.12.2026) – רק למנהל עם קוד מהטלפון (dash_admin_check)
export async function adminMoodleHosts() { return ok(await sb.rpc("admin_moodle_hosts")) || []; }
export async function adminMoodleKill(host, off, note = null) { ok(await sb.rpc("admin_moodle_kill", { p_host: host, p_off: !!off, p_note: note })); }
export async function adminWaitlistDetails() { return ok(await sb.rpc("admin_waitlist_details")); }
// המידע שהיה רק בדפדפן (8.12.2026, שלב 3): user_items – כל משתמש רק את שלו (RLS)
export async function itemsPull(since) {
  let q = sb.from("user_items").select("kind, item_id, data, updated_at, deleted_at").order("updated_at").limit(1000);
  if (since) q = q.gte("updated_at", since);   // gte: לא מדלגים על שורות עם אותו זמן בגבול של עמוד
  return ok(await q);
}
export async function itemsPush(rows) { return ok(await sb.from("user_items").upsert(rows.map((r) => ({ ...r, owner: session?.user?.id })), { onConflict: "owner,kind,item_id" }).select("kind, item_id, updated_at")); }
// מגבלת 3 המבחנים ביום – בשרת (אותה מגבלה באתר ובאפליקציה)
// תשובות השאלון: מעדכנים רק מה ששונה (set_learn), כדי שהאתר והאפליקציה לא ידרסו זה את זה. שרת ישן – false
export async function setLearn(patch) { if (DEMO) return false; const { error } = await sb.rpc("set_learn", { p_patch: patch }); if (error) { if (/PGRST202|set_learn/.test(error.code + error.message)) return false; throw new Error(heb(error)); } return true; }
export async function quizLeft() { return ok(await sb.rpc("quiz_left")); }
export async function quizTake() { return ok(await sb.rpc("quiz_take")); }
export async function quizBonus() { return ok(await sb.rpc("quiz_bonus")); }
export async function assignItems() { return ok(await sb.from("moodle_items").select("item_key, course, name, url, status, note, intro, files").eq("kind", "assign")); }
// חומרים לכל קורס + קישור לזום (מה שהמחבר בכרום הביא מהמודל)
export async function courseMaterials() { return ok(await sb.from("course_materials").select("course, zoom, items, updated_at")); }
// קישור חתום לקובץ מצורף של מטלה (אחסון פרטי) – תקף לשעה
export async function assignmentFileUrl(path) { const { data, error } = await sb.storage.from("assignment-files").createSignedUrl(path, 3600); if (error) throw error; return data.signedUrl; }
// מערכת שעות ולוח מבחנים שהמחבר הביא מהמידע האישי של המוסד (שורה אחת, רק שלי)
export async function uniSchedule() { return ok(await sb.from("uni_schedule").select("timetable, exams, source, updated_at").maybeSingle()); }
export async function submissionJobs() { return ok(await sb.from("submission_jobs").select("id, cmid, file_name, status, result, created_at, updated_at").order("created_at", { ascending: false }).limit(100)); }
const SUB_MIME = { pdf: "application/pdf", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", zip: "application/zip", txt: "text/plain", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png" };
// הקובץ עולה לאחסון זמני ופרטי, ונוצרת משימה שהמחבר במחשב יבצע במודל (ואז ימחק את הקובץ מכאן)
export async function submitAssignment({ cmid, name, course, file }) {
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  const mime = SUB_MIME[ext];
  if (!mime) throw new Error("אפשר להגיש PDF, וורד, מצגת, אקסל, ZIP, טקסט או תמונה");
  const path = `${user().id}/${crypto.randomUUID()}.${ext}`;
  const { error } = await sb.storage.from("submissions").upload(path, file, { contentType: mime, upsert: false });
  if (error) throw new Error(/exceed|size|large/i.test(error.message) ? "הקובץ גדול מדי (עד 25MB)" : "ההעלאה נכשלה. בדוק/י את האינטרנט ונסה/י שוב");
  try { ok(await sb.from("submission_jobs").insert({ cmid: Number(cmid), assign_name: name.slice(0, 300), course: (course || "").slice(0, 200), file_path: path, file_name: file.name.slice(0, 255) })); }
  catch (e) { await sb.storage.from("submissions").remove([path]).catch(() => {}); throw e; }
}
export async function cancelSubmission(id) { const stale = new Date(Date.now() - 20 * 60e3).toISOString(); const rows = ok(await sb.from("submission_jobs").update({ status: "cancelled" }).eq("id", id).or(`status.eq.queued,and(status.eq.uploading,updated_at.lt.${stale})`).select("id")); if (!rows?.length) throw new Error("ההעלאה למודל כבר התחילה – אי אפשר לבטל עכשיו"); }   // גם "מעלה" שנתקע 20+ דקות

// טקסט (למשל תמלול) -> סיכום אישי + מבחן, כמו מצגת
export async function summarizeText(text, title, course, ref) {
  await ensureAiConsent();
  const res = await fetch(`${URL_}/functions/v1/summarize`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}`, apikey: ANON },
    body: JSON.stringify({ text, filename: title, course, source: "upload", source_ref: ref }),
  });
  const j = await res.json().catch(() => ({}));
  if (res.ok) return j;
  throw Object.assign(new Error((j.error === "limit" && j.limit === 0 ? NOT_CONNECTED : AI_ERR[j.error]) || `תקלה (${res.status})`), { code: j.error });
}

// מחברת מסכמת לקורס: כל הסיכומים שלי בקורס ← סיכום אחד מאוחד (נספר כסיכום אחד מהמכסה החודשית). יצירה מחדש מחליפה את הקודמת
export async function courseNotebook(course, text, count) {
  if (!text) throw new Error("אין עדיין סיכומים בקורס הזה");
  await ensureAiConsent();
  text = text.slice(0, 300000);
  const res = await fetch(`${URL_}/functions/v1/summarize`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}`, apikey: ANON },
    body: JSON.stringify({ text, filename: ("מחברת מסכמת: " + course).slice(0, 150), course, source: "upload", source_ref: ("course-notebook:" + course).slice(0, 300), mode: "course" }),
  });
  const j = await res.json().catch(() => ({}));
  if (res.ok) return { ...j, count };
  throw Object.assign(new Error((j.error === "limit" && j.limit === 0 ? NOT_CONNECTED : AI_ERR[j.error]) || `תקלה (${res.status})`), { code: j.error });
}

// ---------- הודעות ----------
export async function messages() { return ok(await sb.from("messages").select("*").order("created_at", { ascending: true }).limit(1000)); }
export async function sendMessage(recipient, body) {
  const r = ok(await sb.from("messages").insert({ sender: user().id, recipient, body }).select("id").single());
  // עד שתהיה אפליקציה עם התראות: מייל לנמען (השרת מחליט אם לשלוח – לא אם הוא מחובר עכשיו, ולא יותר מאחד בחצי שעה)
  if (r?.id) notifyEmail({ action: "message", message_id: r.id }).catch(() => {});
}
// מיילים ו-Early Access (פונקציית שרת)
export async function notifyEmail(body) {
  const { data, error } = await sb.functions.invoke("notify-email", { body });
  if (error) {
    let m = "תקלה"; try { m = (await error.context.json()).error || m; } catch { /* */ }
    throw new Error(m === "smtp_not_configured" ? "המיילים עוד לא מחוברים (צריך להוסיף את סיסמת Gmail בשרת)" : m === "forbidden" ? "אין הרשאה" : m === "mfa_required" ? "צריך קוד מהטלפון – יוצאים ונכנסים שוב לדף הניהול" : m === "smtp_login" ? "Gmail לא מקבל את הסיסמה. צריך סיסמת אפליקציה (16 תווים) של אותו חשבון ג'ימייל" : m === "resend_key" ? "מפתח Resend בשרת לא תקין – צריך ליצור מפתח חדש ב-Resend ולהדביק אותו שוב" : m === "resend_domain" ? "הדומיין clearlyapp.io עוד לא אומת ב-Resend (הרשומות ב-GoDaddy עוד לא נקלטו – לפעמים זה לוקח עד שעה)" : m);
  }
  return data;
}
// גרסת התוסף שמותקנת אצלי (התוסף מדווח בכל סנכרון; null = עוד לא דיווח, כלומר גרסה ישנה)
export async function myExtVersion() { const { data, error } = await sb.rpc("my_ext_version"); if (error) throw error; return data?.[0]?.ext_version || null; }
// כל מה שהתוסף דיווח: גרסה, ומתי נראה לאחרונה עותק מהחנות של כרום (ext_store_seen_at – קיים רק אחרי ה-SQL של 28.11)
export async function myExtInfo() { const { data, error } = await sb.rpc("my_ext_version"); if (error) throw error; return data?.[0] || null; }
// ---------- מחברות בענן: כל שיעור נשמר כקובץ פרטי, ומופיע בכל מכשיר ----------
const NB = "notebooks";
export async function nbList() {
  const out = [];
  for (let off = 0; ; off += 1000) {
    const { data, error } = await sb.storage.from(NB).list(user().id, { limit: 1000, offset: off });
    if (error) throw error;
    out.push(...(data || []).filter((f) => f.name.endsWith(".json")));
    if (!data || data.length < 1000) break;
  }
  return out;
}
export async function nbPut(lesson) {
  const { error } = await sb.storage.from(NB).upload(`${user().id}/${encodeURIComponent(lesson.id)}.json`, new Blob([JSON.stringify(lesson)], { type: "application/json" }), { upsert: true, contentType: "application/json", cacheControl: "0" });
  if (error) throw error;
}
export async function nbGet(name) {
  const { data, error } = await sb.storage.from(NB).download(`${user().id}/${name}`);
  if (error) throw error;
  return JSON.parse(await data.text());
}
export async function nbDel(id) { if (user()) await sb.storage.from(NB).remove([`${user().id}/${encodeURIComponent(id)}.json`]); }

// ---------- הטקסט מתוך קבצי הקורס במודל (לחיפוש). התוסף שומר, כל סטודנט רואה רק את שלו ----------
const CT = "course-texts";
export async function ctList() {
  if (!user()) return [];
  const out = [];
  for (let off = 0; ; off += 1000) {
    const { data, error } = await sb.storage.from(CT).list(user().id, { limit: 1000, offset: off });
    if (error) throw error;
    out.push(...(data || []).filter((f) => f.name.endsWith(".json.gz")));
    if (!data || data.length < 1000) break;
  }
  return out;
}
export async function ctGet(name) {
  const { data, error } = await sb.storage.from(CT).download(`${user().id}/${name}`);
  if (error) throw error;
  try { return JSON.parse(await new Response(data.stream().pipeThrough(new DecompressionStream("gzip"))).text()); }
  catch { return JSON.parse(await data.text()); }   // אם הדפדפן כבר פתח את הדחיסה בעצמו
}

// ---------- תמונת פרופיל ----------
export async function setAvatar(blob) {
  const path = `${user().id}/avatar-${Date.now()}.jpg`;
  const { error } = await sb.storage.from("avatars").upload(path, blob, { contentType: "image/jpeg", upsert: true });
  if (error) throw error;
  const url = sb.storage.from("avatars").getPublicUrl(path).data.publicUrl;
  ok(await sb.from("profiles").update({ avatar_url: url }).eq("id", user().id));
  // התמונות הקודמות נמחקות
  const { data } = await sb.storage.from("avatars").list(user().id);
  const old = (data || []).map((f) => `${user().id}/${f.name}`).filter((p) => p !== path);
  if (old.length) await sb.storage.from("avatars").remove(old);
  await loadMe();
  return url;
}
export async function removeAvatar() {
  ok(await sb.from("profiles").update({ avatar_url: null }).eq("id", user().id));
  const { data } = await sb.storage.from("avatars").list(user().id);
  if (data?.length) await sb.storage.from("avatars").remove(data.map((f) => `${user().id}/${f.name}`));
  await loadMe();
}
// "אנשים שאולי תכירו": קורס משותף+מוסד+שנה, קורס+מוסד, קורס, מוסד, ואז כולם
export async function suggestPeople(limit = 30) { const { data, error } = await sb.rpc("suggest_people", { p_limit: limit }); if (error) throw error; return data || []; }

// "הכיתה שלי" (מנהל בלבד): מי מאושר, ולמי פתוחים הסיכומים של המנהל
export async function adminClassmates() { const { data, error } = await sb.rpc("admin_classmates"); if (error) throw error; return data || []; }
export async function adminSetClassGrant(id, on) { const { error } = await sb.rpc("admin_set_class_grant", { p_viewer: id, p_on: on }); if (error) throw error; }

// שיוך סיכום לקורס (רק בעל הסיכום)
export async function setSummaryCourse(id, course) { const { error } = await sb.rpc("set_summary_course", { p_id: id, p_course: course }); if (error) throw error; }

// ---------- אימות דו-שלבי למנהלים (קוד מאפליקציית אימות) ----------
// "aal2" = הכניסה הזו עברה גם קוד מהטלפון. אחרי שעוברים, זה נשמר במכשיר – אין צורך שוב באותו מכשיר.
export async function mfaState() {
  const { data: lvl } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if (lvl?.currentLevel === "aal2") return { ok: true };
  const { data: fs } = await sb.auth.mfa.listFactors();
  const f = (fs?.totp || []).find((x) => x.status === "verified");
  return { ok: false, factorId: f?.id || null };
}
export async function mfaEnroll() {
  const { data: fs } = await sb.auth.mfa.listFactors();
  for (const f of fs?.all || []) if (f.status !== "verified") await sb.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: "Clearly admin" });
  if (error) throw new Error(error.message);
  return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}
export async function mfaVerify(factorId, code) {
  const { error } = await sb.auth.mfa.challengeAndVerify({ factorId, code: String(code).replace(/\D/g, "") });
  if (error) throw new Error("הקוד לא נכון או שפג תוקפו – נסה/י את הקוד שמופיע עכשיו");
}
export async function amAdmin() { const { data } = await sb.rpc("am_admin"); return !!data; }
export async function markRead(other) { ok(await sb.from("messages").update({ read_at: new Date().toISOString() }).eq("recipient", user().id).eq("sender", other).is("read_at", null)); }
export async function chatAccepts() { return ok(await sb.from("chat_accepts").select("other")); }
export async function acceptChat(other) { ok(await sb.from("chat_accepts").upsert({ owner: user().id, other }, { ignoreDuplicates: true })); }
export async function deleteChatFrom(other) { /* מחיקה = חסימה שקטה של השיחה אצלי */ ok(await sb.from("blocks").upsert({ owner: user().id, blocked: other }, { ignoreDuplicates: true })); }

// ---------- התראות ----------
export async function notifications() { return ok(await sb.from("notifications").select("*").order("created_at", { ascending: false }).limit(100)); }
export async function markNotifications(ids) { if (ids.length) ok(await sb.from("notifications").update({ read_at: new Date().toISOString() }).in("id", ids)); }

// ---------- פספסתי שיעור ----------
export async function missed(course, lesson_date, audience = "friends", recipients = []) { ok(await sb.from("missed_requests").insert({ owner: user().id, course, lesson_date, audience, recipients })); }

// ---------- פיד ----------
// ---------- קבוצות (טיוטה – הטבלאות בקובץ migrations/20261123100000_groups.sql, עוד לא הוחלו) ----------
export async function groupDirectory() { return ok(await sb.rpc("group_directory")) || []; }
export async function groupView(id) { return (ok(await sb.rpc("group_view", { p_id: id })) || [])[0] || null; }
export async function groupCreate({ name, kind, course, members }) { return ok(await sb.rpc("group_create", { p_name: name, p_kind: kind, p_course: course, p_members: members })); }
export async function groupRequest(id) { ok(await sb.rpc("group_request", { p_id: id })); }
export async function groupDecide(id, userId, accept) { ok(await sb.rpc("group_decide", { p_id: id, p_user: userId, p_accept: accept })); }
export async function groupSend(id, body) { ok(await sb.rpc("group_send", { p_id: id, p_body: body })); }
export async function posts() { return ok(await sb.from("posts").select("*").order("created_at", { ascending: false }).limit(100)); }
export async function addPost(p) { ok(await sb.from("posts").insert({ ...p, author: user().id })); }
export async function deletePost(id, media = []) {
  if (media.length) await sb.storage.from("post-media").remove(media.map((m) => m.path)).catch(() => {});
  ok(await sb.from("posts").delete().eq("id", id));
}
// קבצים של פוסט: תמונות מוקטנות לפני ההעלאה (חוסך מקום ואינטרנט), קבצים אחרים כמו שהם (עד 10MB)
async function shrinkImage(file) {
  if (!/^image\/(jpeg|png|webp|heic)/.test(file.type)) return file;
  const url = URL.createObjectURL(file);
  try {
    const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, 1600 / Math.max(im.width, im.height));
    const cv = document.createElement("canvas"); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
    cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
    const blob = await new Promise((r) => cv.toBlob(r, "image/jpeg", 0.85));
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch { return file; } finally { URL.revokeObjectURL(url); }
}
export async function preparePostFiles(files) {
  const out = [];
  for (const f of files) {
    const g = await shrinkImage(f);
    if (g.size > 10 * 1024 * 1024) throw new Error(`"${f.name}" גדול מדי (עד 10MB לקובץ)`);
    out.push(g);
  }
  return out;
}
// פוסט עם קבצים: יוצרים את הפוסט, ואז מעלים את הקבצים לתיקייה שלו
export async function addPostWithMedia(p, files) {
  const id = crypto.randomUUID();
  const media = files.map((f, i) => ({ path: `${id}/${i}-${f.name.replace(/[^\w.\-א-ת]+/g, "_").slice(-80)}`, name: f.name, type: f.type, size: f.size }));
  ok(await sb.from("posts").insert({ ...p, id, media, author: user().id }));
  for (const [i, f] of files.entries()) {
    const { error } = await sb.storage.from("post-media").upload(media[i].path, f, { contentType: f.type || "application/octet-stream" });
    if (error) throw new Error("העלאת " + f.name + " נכשלה");
  }
}
// קישורים זמניים (שעה) לתמונות ולקבצים של פוסטים שמותר לי לראות
export async function mediaUrls(paths) {
  if (!paths.length) return {};
  const { data } = await sb.storage.from("post-media").createSignedUrls(paths, 3600);
  return Object.fromEntries((data || []).filter((d) => d.signedUrl).map((d) => [d.path, d.signedUrl]));
}
export async function likes(ids) { if (!ids.length) return []; return ok(await sb.from("post_likes").select("post, user_id").in("post", ids)); }
export async function like(post, on) { ok(on ? await sb.from("post_likes").upsert({ post, user_id: user().id }, { ignoreDuplicates: true }) : await sb.from("post_likes").delete().eq("post", post).eq("user_id", user().id)); }
export async function saves() { return ok(await sb.from("post_saves").select("post")); }
export async function save(post, on) { ok(on ? await sb.from("post_saves").upsert({ post, user_id: user().id }, { ignoreDuplicates: true }) : await sb.from("post_saves").delete().eq("post", post).eq("user_id", user().id)); }
export async function comments(ids) { if (!ids.length) return []; return ok(await sb.from("post_comments").select("*").in("post", ids).order("created_at")); }
export async function comment(post, body) { ok(await sb.from("post_comments").insert({ post, author: user().id, body })); }

// ---------- AI (העוזר המובנה) ----------
export async function askStream(payload, signal) {
  await ensureAiConsent();
  return fetch(`${URL_}/functions/v1/ask`, {
    method: "POST", signal,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}`, apikey: ANON },
    body: JSON.stringify(payload),
  });
}
// 📸 צילום לוח / מחברת (15.12.2026): ask עם kind "board" / "notebook" – לא נספר בשאלות החודשיות
export async function askVision(payload) {
  await ensureAiConsent();
  let res;
  try { res = await fetch(`${URL_}/functions/v1/ask`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}`, apikey: ANON }, body: JSON.stringify(payload) }); }
  catch { throw Object.assign(new Error("אין חיבור לאינטרנט. נסה/י שוב כשיש קליטה."), { code: "net" }); }
  const j = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (j.error === "ai_consent_required") throw Object.assign(new Error("כדי להשתמש ב-AI צריך לאשר פעם אחת את השליחה לחברות ה-AI"), { code: "ai_consent_required" });
    if (j.error === "unreadable") throw Object.assign(new Error("לא הצלחנו לקרוא את הלוח. כדאי לצלם מקרוב יותר." + (j.counted ? "" : " הצילום הזה לא ירד מהמכסה.")), { code: "unreadable" });
    if (j.reason === "budget") throw Object.assign(new Error("השימוש ב-AI לחודש הזה הסתיים 🙂 ב-1 בחודש הוא מתחדש."), { code: "limit" });
    if (j.error === "vision_limit") throw Object.assign(new Error(`הגעת ל-${j.limit || 30} צילומים החודש. ב-1 בחודש זה מתחדש`), { code: "limit" });
    if (j.error === "limit" && j.limit === 0) throw Object.assign(new Error(NOT_CONNECTED), { code: "limit" });
    if (j.error === "global_cap") throw Object.assign(new Error("ה-AI עמוס כרגע. נסה/י שוב בעוד כמה שעות"), { code: "server" });
    throw Object.assign(new Error("ה-AI לא זמין כרגע. נסה/י שוב בעוד כמה דקות."), { code: "server" });
  }
  return j;
}
// התוספות של שיעור (צילומי לוח + סיכום המחברת): תת-תיקייה פרטית ב-notebooks – כמו באפליקציה (lessonExtras.ts)
const LX = "lesson-extras";
export async function extrasGet(file) {
  const { data, error } = await sb.storage.from(NB).download(`${user().id}/${LX}/${file}`);
  if (error || !data) {
    const st = String(error?.statusCode ?? error?.status ?? "");
    if (!error || st === "400" || st === "404" || /not.?found/i.test(error.message || "")) return null;   // עוד לא נשמר כלום – המצב הרגיל
    throw error;
  }
  try { const j = JSON.parse(await data.text()); return j && Array.isArray(j.photos) ? j : null; } catch { return null; }
}
export async function extrasPut(file, x) {
  const { error } = await sb.storage.from(NB).upload(`${user().id}/${LX}/${file}`, new Blob([JSON.stringify(x)], { type: "application/json" }), { upsert: true, contentType: "application/json", cacheControl: "0" });
  if (error) throw error;
}
// מה נשאר החודש, מכל סוג (18.12.2026)
// 📄 סיכום שלי, נשמר כמו שהוא (בלי AI). מחזיר את המזהה של הסיכום
const SAVE_ERR = { too_long: "הסיכום ארוך מדי (עד 50,000 תווים, בערך 20 עמודים)", empty: "לא מצאתי טקסט בקובץ", limit: "הגעת למכסת ההעלאות החודשית. היא מתחדשת בתחילת החודש הבא", demo: "בהדגמה לא שומרים קבצים", auth: "צריך להתחבר שוב" };
export async function saveUpload(title, course, text) {
  if (!text.trim()) throw new Error(SAVE_ERR.empty);
  if (text.length > 50000) throw new Error(SAVE_ERR.too_long);
  const { data, error } = await sb.rpc("save_upload", { p_title: title.slice(0, 200), p_course: course, p_text: text });
  if (error) { const k = Object.keys(SAVE_ERR).find((x) => (error.message || "").includes(x)); throw new Error(k ? SAVE_ERR[k] : "לא הצלחתי לשמור. נסה/י שוב"); }
  return String(data);
}
// הקובץ המקורי (PDF) של סיכום שהועלה: בתיקייה הפרטית של הסטודנט, ליד המחברות. נמחק יחד עם הסיכום ועם החשבון
const OF = "uploads", ofPath = (id) => `${user().id}/${OF}/${encodeURIComponent(id)}.json`;
export async function saveOriginal(id, file) {
  const b64 = await new Promise((ok_, bad) => { const r = new FileReader(); r.onload = () => ok_(String(r.result).split(",")[1] || ""); r.onerror = () => bad(r.error); r.readAsDataURL(file); });
  const { error } = await sb.storage.from(NB).upload(ofPath(id), new Blob([JSON.stringify({ v: 1, name: (file.name || "").slice(0, 200), type: "application/pdf", b64 })], { type: "application/json" }), { upsert: true, contentType: "application/json" });
  if (error) throw error;
}
export async function getOriginal(id) {   // null = אין (וורד, מצגת, הדבקה, או סיכום ישן)
  if (!user()) return null;
  const { data, error } = await sb.storage.from(NB).download(ofPath(id)); if (error || !data) return null;
  try { const x = JSON.parse(await data.text()); return { name: x.name || "", data: Uint8Array.from(atob(x.b64), (c) => c.charCodeAt(0)) }; } catch { return null; }
}
const delOriginal = (id) => { if (user()) sb.storage.from(NB).remove([ofPath(id)]).catch(() => {}); };
export async function myMonth() { const d = ok(await sb.rpc("my_month")); return Array.isArray(d) ? d[0] : d; }
// ציורים בתוך הסיכום, בפתיחה הראשונה (גיא, 24.12.2026). כבוי עד שהפונקציה viz-now עולה לשרת
export const VIZ_ON_OPEN = false;
const vizTried = "clearly_viz_tried";   // ניסיון שלא הצליח עולה כסף: לא מנסים שוב את אותו סיכום באותו יום
export async function vizNow(id) {
  if (!VIZ_ON_OPEN || !user() || !aiConsentedAll()) return null;
  const day = new Date().toDateString(); let tried = {};
  try { tried = JSON.parse(localStorage.getItem(vizTried)) || {}; } catch { /* ריק */ }
  if (tried.day !== day) tried = { day, ids: [] };
  if (tried.ids.includes(id)) return null;
  const { data, error } = await sb.functions.invoke("viz-now", { body: { summary_id: id } });
  const viz = error ? null : data?.viz ?? null;
  if (!viz) { tried.ids.push(id); try { localStorage.setItem(vizTried, JSON.stringify(tried)); } catch { /* מלא */ } }
  return viz;
}
export async function quotaToday() {
  const { data } = await sb.rpc("my_quota");
  return Object.fromEntries((data || []).map((r) => [r.kind, r.count]));
}
