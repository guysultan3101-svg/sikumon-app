// החלון של התוסף: התחברות ל-Clearly, בחירת המודל, ובדיקה עכשיו
import { login, logout, MOODLES, moodleRoot, resolveBase, sendPageSample } from "./sync.js";
import { ALIASES } from "./institutions.js";

const $ = (s) => document.querySelector(s);
const get = (k) => chrome.storage.local.get(k).then((o) => o[k]);

async function draw() {
  const auth = await get("auth");
  $("#loginBox").hidden = !!auth; $("#mainBox").hidden = !auth;
  if (!auth) {
    // התנתקנו לבד (ההתחברות השמורה פגה) – מסבירים למה צריך להתחבר שוב
    const msg = ((await get("status")) || {}).relogin || "";
    $("#reloginMsg").textContent = msg; $("#reloginMsg").hidden = !msg;
    return;
  }
  $("#who").textContent = auth.email;
  const cur = (await get("moodle")) || "";
  baseMoodle = !cur ? "" : Object.values(MOODLES).includes(cur) ? cur : "other";
  fillMoodles($("#moodleSearch").value);
  if (cur && !Object.values(MOODLES).includes(cur)) { $("#moodle").value = "other"; $("#otherUrl").value = cur; }
  $("#otherBox").hidden = $("#moodle").value !== "other";
  const st = (await get("status")) || {};
  $("#state").textContent = st.state || (cur ? "עוד לא נבדק" : "בחר/י את המודל שלך ולחץ/י שמירה");
  $("#error").textContent = st.error || "";
  $("#portal").textContent = st.portal || "";
  $("#last").textContent = st.last ? `בדיקה אחרונה: ${new Date(st.last).toLocaleString("he-IL")}${st.courses ? ` · ${st.courses} קורסים` : ""}` : "";
}

$("#loginBtn").onclick = async () => {
  try { $("#loginBtn").disabled = true; await login($("#email").value.trim(), $("#pass").value); draw(); }
  catch (e) { alert(e.message); } finally { $("#loginBtn").disabled = false; }
};
$("#moodle").onchange = () => { baseMoodle = $("#moodle").value; $("#otherBox").hidden = $("#moodle").value !== "other"; };
// חיפוש מוסד (1.6.22): מסננים את הרשימה תוך כדי הקלדה. "בן גוריון" מוצא "בן־גוריון", "Beit Berl" / "ברל" מוצאים את בית ברל.
// baseMoodle = הבחירה האמיתית: מה ששמור, או מה שבחרו בעצמם מהרשימה. הקלדה בחיפוש לא משנה אותה (רק מציגה),
// כך שחיפוש שבסוף לא מצא כלום – או ניקוי – מחזיר אליה.
const normUni = (t) => String(t || "").toLowerCase().replace(/[־\-–"'׳״().]/g, " ").replace(/\s+/g, " ").trim();
const OTHER = ["מוסד אחר (להקליד כתובת)", "other"];
const GENERIC = new Set(["מכללת", "מכללה", "המכללה", "האקדמית", "אקדמית", "האקדמי", "אוניברסיטת", "אוניברסיטה", "האוניברסיטה", "מכון", "המכון", "המרכז", "מרכז", "college", "university", "academic"]);
let baseMoodle = "";
function fillMoodles(q = "") {
  const typed = normUni(q).split(" ").filter(Boolean), specific = typed.filter((w) => !GENERIC.has(w));
  const words = specific.length ? specific : typed;   // "מכללת שנקר" מחפש "שנקר"
  const all = Object.entries(MOODLES);
  const hits = all.filter(([n]) => { const hay = [n, ...(ALIASES[n] || [])].map(normUni); return words.every((w) => hay.some((h) => h.includes(w))); });
  let pick = !words.length ? baseMoodle : hits.some(([, u]) => u === baseMoodle) ? baseMoodle : hits[0]?.[1] ?? baseMoodle;
  const opts = [...hits];
  const baseOpt = all.find(([, u]) => u === pick);
  if (baseOpt && !opts.includes(baseOpt)) opts.unshift(baseOpt);   // אין תוצאה: המוסד שכבר נבחר נשאר מוצג ונבחר
  opts.push(OTHER);
  $("#moodle").innerHTML = opts.map(([n, u]) => `<option value="${u}">${n}</option>`).join("");
  if (pick) $("#moodle").value = pick;
  $("#moodleHits").textContent = !words.length ? "" : hits.length ? (hits.length === 1 ? "נמצא מוסד אחד" : `נמצאו ${hits.length} מוסדות`) : "לא נמצא ברשימה. אפשר לבחור \"מוסד אחר\" ולהדביק את הכתובת של המודל";
  $("#otherBox").hidden = $("#moodle").value !== "other";
}
$("#moodleSearch").oninput = () => fillMoodles($("#moodleSearch").value);
$("#saveMoodle").onclick = async () => {
  let url = $("#moodle").value;
  if (url === "other") {
    try { const u = new URL($("#otherUrl").value.trim()); if (!u.hostname.endsWith(".ac.il")) throw 0; url = moodleRoot(u.href); }
    catch { alert("כתובת לא תקינה. צריך כתובת של מוסד אקדמי (נגמרת ב-ac.il)"); return; }
  }
  // רק אם עברו למודל אחר מתחילים מחדש את רשימת הקבצים שנבדקו
  const prev = await get("moodle");
  await chrome.storage.local.set(prev === url ? { moodle: url } : { moodle: url, seen: {} });
  $("#savedMsg").textContent = "✓ נשמר";
  setTimeout(() => { $("#savedMsg").textContent = ""; }, 2500);
  draw();
};
$("#syncBtn").onclick = async () => {
  $("#syncBtn").disabled = true; $("#state").textContent = "בודק… (יכול לקחת כמה דקות)"; $("#error").textContent = "";
  await chrome.runtime.sendMessage("sync"); $("#syncBtn").disabled = false; draw();
};
$("#openMoodle").onclick = async () => { const m = await get("moodle"); if (m) chrome.tabs.create({ url: (await resolveBase(m)) + "/my/" }); };
// שליחת דף למפתח: קודם מראים מה יישלח ומה לא, ורק אחרי "אישור ושליחה" שולחים
$("#sendPage").onclick = () => { $("#sendMsg").textContent = ""; $("#consent").hidden = false; $("#sendPage").hidden = true; };
$("#cancelSend").onclick = () => { $("#consent").hidden = true; $("#sendPage").hidden = false; };
$("#confirmSend").onclick = async () => {
  const msg = $("#sendMsg"); $("#consent").hidden = true; msg.textContent = "שולח…";
  try { await sendPageSample(); msg.textContent = "✓ נשלח. תודה! נעדכן כשיהיה תמיכה במוסד שלך."; }
  catch (e) { msg.textContent = "❌ " + e.message; }
  finally { $("#sendPage").hidden = false; }
};
$("#logoutBtn").onclick = async () => { await logout(); draw(); };
// מעבר לגרסה מהחנות: רק בגרסה שהותקנה מקובץ (לגרסה מהחנות יש update_url), ורק כשהאתר מפרסם קישור לחנות
async function storeOffer() {
  if (chrome.runtime.getManifest().update_url) return;   // כבר מהחנות – מתעדכן לבד
  try {
    const latest = await (await fetch("https://clearlyapp.io/extension/latest.json?x=" + Date.now(), { cache: "no-store" })).json();
    if (!/^https:\/\/chromewebstore\.google\.com\//.test(latest?.store || "")) return;
    // כבר הותקנה גרסה מהחנות (העותק הזה הפסיק לסנכרן) – נשאר רק להסיר את הישן
    if (((await get("status")) || {}).storeTakeover) { $("#storeGo").hidden = true; $("#storeIntro").textContent = "✅ הגרסה מהחנות כבר מותקנת ועובדת. נשאר רק להסיר את הגרסה הישנה הזו."; }
    $("#storeBox").hidden = false;
    $("#storeGo").onclick = () => chrome.tabs.create({ url: latest.store });
    $("#storeRemoveOld").onclick = () => chrome.management.uninstallSelf({ showConfirmDialog: true }, () => void chrome.runtime.lastError);
  } catch { /* בלי אינטרנט – לא מציגים */ }
}
storeOffer();
chrome.storage.onChanged.addListener(draw);
draw();
