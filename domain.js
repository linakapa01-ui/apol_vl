const STATUS = {
  scheduled: { label: "Προγραμματισμένο", tone: "blue" },
  due: { label: "Περιμένει ενημέρωση", tone: "amber" },
  done: { label: "Ολοκληρώθηκε", tone: "green" },
  pending: { label: "Αναμένεται πληρωμή", tone: "orange" },
  postponed: { label: "Αναβλήθηκε", tone: "violet" },
  cancelled: { label: "Ακυρώθηκε", tone: "red" }
};
const PAY_METHODS = { cash: "Μετρητά", card: "Κάρτα" };
const CANCEL_REASONS = [
  { id: "weather", label: "Κακοκαιρία", by: "us" },
  { id: "customer-early", label: "Ο πελάτης ακύρωσε εγκαίρως", by: "customer", timing: "early" },
  { id: "customer-late", label: "Ο πελάτης ακύρωσε την τελευταία στιγμή", by: "customer", timing: "late" },
  { id: "no-show", label: "Δεν ήταν διαθέσιμος ή δεν εμφανίστηκε", by: "customer", timing: "noshow" },
  { id: "us", label: "Πρόβλημα δικό μου", by: "us" },
  { id: "other", label: "Άλλος λόγος", by: "other" }
];

function customer(id) { return state.customers.find((c) => c.id === id); }
function apptById(id) { return state.appointments.find((a) => a.id === id); }
function categories() { return state.settings.categories; }
function isActive(appt) { return !appt.status || appt.status === "scheduled"; }

function startsAt(appt) { return new Date(`${appt.date}T${appt.time || "00:00"}`); }
function endsAt(appt) { return new Date(startsAt(appt).getTime() + durationMinutes(appt.duration) * 60000); }
function isDue(appt) { return isActive(appt) && endsAt(appt) <= new Date(); }
function statusKey(appt) {
  if (isActive(appt)) return isDue(appt) ? "due" : "scheduled";
  return STATUS[appt.status] ? appt.status : "done";
}
function statusText(appt) {
  const key = statusKey(appt);
  if (key === "done") return appt.payMethod ? `Πληρώθηκε · ${PAY_METHODS[appt.payMethod]}` : "Ολοκληρώθηκε";
  return STATUS[key].label;
}
function statusTag(appt) {
  return `<span class="tag tone-${STATUS[statusKey(appt)].tone}">${esc(statusText(appt))}</span>`;
}

function apptsOn(date, activeOnly = true) {
  return state.appointments
    .filter((a) => a.date === date && (!activeOnly || isActive(a)))
    .sort((a, b) => a.time.localeCompare(b.time));
}
function amountOf(appt) {
  if (appt && appt.amount != null && appt.amount !== "") return Number(appt.amount) || 0;
  const person = appt && customer(appt.customerId);
  return sumEuros(appt && has(appt.cost) ? appt.cost : person && person.cost);
}
function floorPriceOf(appt, person) {
  const value = appt && has(appt.floorPrice) ? appt.floorPrice : person && person.floorPrice;
  return has(value) ? value : "";
}
function floorPriceText(appt, person) {
  const value = floorPriceOf(appt, person);
  if (!value) return "";
  return /[€a-zα-ω]/i.test(value) ? value : `${value}€`;
}

const DEFAULT_FEATURES = [
  { id: "building", label: "Πολυκατοικία", icon: "building" },
  { id: "apartments", label: "Διαμερίσματα", icon: "door" },
  { id: "manholes", label: "Φρεάτια", icon: "manhole" }
];
const FEATURE_ICONS = ["building", "door", "manhole", "home", "store", "garage", "stairs", "roof", "tree", "leaf", "drop", "paw", "bug", "car", "key", "warn"];
// Τα κουτάκια του πελάτη (Πολυκατοικία, Φρεάτια κ.λπ.). Τα ορίζει ο χρήστης στις Ρυθμίσεις.
function features() {
  const list = state.settings && state.settings.features;
  return Array.isArray(list) ? list : DEFAULT_FEATURES;
}
function feature(id) { return features().find((f) => f.id === id) || null; }
function flagsOf(person) {
  const scope = String(person.scope || "");
  const saved = person.features || {};
  const pick = (id, legacy) => (id in saved ? Boolean(saved[id]) : Boolean(legacy));
  const out = {
    building: pick("building", person.isBuilding ?? /πολυκατοικ/i.test(scope)),
    apartments: pick("apartments", person.hasApts ?? (/διαμερ/i.test(scope) || has(person.apartments))),
    manholes: pick("manholes", person.manholes)
  };
  features().forEach((f) => { if (!(f.id in out)) out[f.id] = Boolean(saved[f.id]); });
  return out;
}
function featureIcon(name) { return name && ICONS[name] ? icon(name) : ""; }
// Το πλήθος των φρεατίων: του ραντεβού αν έχει οριστεί, αλλιώς του πελάτη.
function manholeCountOf(person, appt) {
  if (appt && has(appt.manholeCount)) return String(appt.manholeCount);
  return person && has(person.manholeCount) ? String(person.manholeCount) : "";
}
function floorCountOf(person, appt) {
  if (appt && has(appt.floorCount)) return String(appt.floorCount);
  return person && has(person.floorCount) ? String(person.floorCount) : "";
}
function flagsHTML(person, manholesOverride, count, floors) {
  const flags = flagsOf(person);
  if (manholesOverride !== undefined) flags.manholes = manholesOverride;
  const list = features();
  if (!list.length) return "";
  const number = count === undefined ? manholeCountOf(person) : String(count || "");
  const floorNumber = floors === undefined ? floorCountOf(person) : String(floors || "");
  return `<div class="flags">${list.map((f) => {
    const on = Boolean(flags[f.id]);
    const badgeValue = f.id === "manholes" ? number : f.id === "building" ? floorNumber : "";
    const badge = on && badgeValue ? `<b class="count-dot">${esc(badgeValue)}</b>` : "";
    return `<span class="flag${on ? " on" : ""}">${on ? icon("check") : featureIcon(f.icon)}${esc(f.label)}${badge}</span>`;
  }).join("")}</div>`;
}

function customerCategories(person) {
  const set = new Set(person.categories || []);
  state.appointments.forEach((a) => { if (a.customerId === person.id && a.service) set.add(a.service); });
  if (!set.size && has(person.pest)) {
    const text = fold(person.pest);
    if (text.includes("κουνουπ")) set.add("Κουνούπια");
    else if (text.includes("μυρμηγ")) set.add("Μυρμήγκια");
    else if (/ποντικ|μυοκτ|τρωκτ/.test(text)) set.add("Μυοκτονία");
  }
  return [...set];
}

function customerCreatedAt(person) {
  if (person && person.createdAt) return new Date(person.createdAt);
  const m = /^c([0-9a-z]{7,9})[0-9a-z]{4}$/.exec((person && person.id) || "");
  const ms = m ? parseInt(m[1], 36) : NaN;
  return ms > Date.UTC(2020, 0, 1) && ms <= Date.now() + 86400000 ? new Date(ms) : null;
}
// «Νέος» είναι όποιος μπήκε μέσα στη φετινή χρονιά. Κάθε 1η Ιανουαρίου ξεκινάει από την αρχή.
function isNewCustomer(person) {
  const at = customerCreatedAt(person);
  return Boolean(at) && at.getFullYear() === new Date().getFullYear();
}
function newBadge(person) {
  return isNewCustomer(person) ? '<span class="tag tone-blue new-tag">Νέος</span>' : "";
}
function pendingPayments() {
  return state.appointments.filter((a) => a.status === "pending").sort((a, b) => a.date.localeCompare(b.date));
}
function dueAppointments() {
  return state.appointments.filter(isDue).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}
function dueRepeats() {
  const today = todayISO();
  const horizon = addDays(today, 14);
  const out = [];
  state.customers.forEach((person) => {
    const finished = state.appointments
      .filter((a) => a.customerId === person.id && a.repeat && (a.status === "done" || a.status === "pending"))
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))[0];
    if (!finished) return;
    const next = addInterval(finished.date, finished.repeat);
    const hasFuture = state.appointments.some((a) => a.customerId === person.id && isActive(a) && a.date >= finished.date);
    if (!hasFuture && next <= horizon) out.push({ person, from: finished, next });
  });
  return out.sort((a, b) => a.next.localeCompare(b.next));
}
function nextVisit(person) {
  return state.appointments
    .filter((a) => a.customerId === person.id && isActive(a))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
}

function pushLog(appt, kind, extra = {}) {
  appt.log = appt.log || [];
  appt.log.push({ kind, at: new Date().toISOString(), ...extra });
}

function finishPaid(id, method, amount) {
  const appt = apptById(id);
  const person = appt && customer(appt.customerId);
  if (!appt) return;
  appt.status = "done";
  appt.payMethod = method;
  appt.amount = Number(amount) || amountOf(appt);
  appt.paidAt = new Date().toISOString();
  appt.doneAt = appt.doneAt || appt.paidAt;
  pushLog(appt, "done", { method });
  if (person) person.lastDate = appt.date;
  save();
  pushNote("Ολοκληρώθηκε", `${person ? person.name : "Ραντεβού"}, ${appt.time}. Πληρώθηκε ${euro(appt.amount)}.`, true);
}
function finishPending(id, amount, note) {
  const appt = apptById(id);
  const person = appt && customer(appt.customerId);
  if (!appt) return;
  appt.status = "pending";
  appt.amount = Number(amount) || amountOf(appt);
  appt.payNote = note || "";
  appt.payMethod = "";
  appt.doneAt = new Date().toISOString();
  pushLog(appt, "pending");
  if (person) person.lastDate = appt.date;
  save();
  pushNote("Αναμένεται πληρωμή", `${person ? person.name : "Ραντεβού"}: ${euro(appt.amount)}.`, true);
}
function markPaid(id, method) {
  const appt = apptById(id);
  if (!appt) return;
  appt.status = "done";
  appt.payMethod = method;
  appt.paidAt = new Date().toISOString();
  pushLog(appt, "paid", { method });
  save();
  const who = customer(appt.customerId);
  pushNote("Πληρώθηκε", `${who ? who.name : "Ραντεβού"}: ${euro(amountOf(appt))}.`, true);
}
function postponeAppt(id, date, time, reason) {
  const appt = apptById(id);
  if (!appt) return null;
  appt.status = "postponed";
  appt.postponedTo = date;
  appt.postponeReason = reason || "";
  pushLog(appt, "postponed", { to: date });
  const copy = {
    ...appt,
    id: uid("a"),
    date,
    time: time || appt.time,
    status: "scheduled",
    log: [{ kind: "created", at: new Date().toISOString(), from: appt.id }],
    postponedTo: "",
    postponeReason: "",
    promptedAt: "",
    amount: "",
    payMethod: "",
    paidAt: "",
    doneAt: "",
    cancel: null,
    postponedFrom: appt.id
  };
  delete copy._u;
  delete copy._h;
  state.appointments.push(copy);
  save();
  const who = customer(appt.customerId);
  pushNote("Αναβολή", `${who ? who.name : "Ραντεβού"} πήγε στις ${longDate(date)}.`, false);
  return copy;
}
function cancelAppt(id, reasonId, text) {
  const appt = apptById(id);
  if (!appt) return;
  const reason = CANCEL_REASONS.find((r) => r.id === reasonId) || CANCEL_REASONS[CANCEL_REASONS.length - 1];
  appt.status = "cancelled";
  appt.cancel = { reason: reason.id, label: reason.label, by: reason.by, timing: reason.timing || "", text: text || "", at: new Date().toISOString() };
  pushLog(appt, "cancelled", { reason: reason.id });
  save();
  const who = customer(appt.customerId);
  pushNote("Ακύρωση", `${who ? who.name : "Ραντεβού"} στις ${longDate(appt.date)}: ${reason.label}.`, false);
}
function restoreAppt(id) {
  const appt = apptById(id);
  if (!appt) return;
  appt.status = "scheduled";
  appt.cancel = null;
  appt.promptedAt = "";
  pushLog(appt, "restored");
  save();
}
function removeCustomer(id) {
  state.customers = state.customers.filter((c) => c.id !== id);
  state.appointments = state.appointments.filter((a) => a.customerId !== id);
  save();
}

function pushNote(title, body, alsoPhone, apptId) {
  state.notifications.unshift({ id: uid("n"), title, body, apptId: apptId || "", at: new Date().toISOString(), read: false });
  state.notifications = state.notifications.slice(0, 60);
  persist();
  paintBadge();
  if (alsoPhone) phoneNotify(title, body);
}
async function phoneNotify(title, body) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const options = { body, icon: "assets/icon-192.png", badge: "assets/icon-192.png", lang: "el", tag: `nv-${title}-${body}` };
  try {
    const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : null;
    if (reg && reg.showNotification) {
      await reg.showNotification(title, options);
      return;
    }
  } catch { /* fall through to the page notification */ }
  try { new Notification(title, options); } catch { /* notifications not available here */ }
}
const PUSH_FLAG = "nv-push-endpoint";
function pushSupported() {
  return Boolean((window.APP_CONFIG || {}).vapidPublicKey) && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}
// Ο server στέλνει την υπενθύμιση σε αυτή τη συσκευή, άρα δεν χρειάζεται ημερολόγιο ή δεύτερη ειδοποίηση.
function serverPushOn() {
  return pushSupported() && Notification.permission === "granted" && Boolean(localStorage.getItem(PUSH_FLAG));
}
function vapidBytes(base64) {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}
let pushError = "";
async function subscribeServerPush() {
  pushError = "";
  if (!pushSupported()) { pushError = "Αυτός ο browser δεν υποστηρίζει ειδοποιήσεις push."; return false; }
  if (Notification.permission !== "granted") { pushError = "Δεν δόθηκε άδεια για ειδοποιήσεις."; return false; }
  if (!syncConfigured() || !signedIn()) { pushError = "Πρέπει να είσαι συνδεδεμένος."; return false; }
  try {
    const reg = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise((_, reject) => setTimeout(() => reject(new Error("service worker timeout")), 10000))
    ]);
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapidBytes(window.APP_CONFIG.vapidPublicKey) });
    await rpc("app_push_subscribe", { p_sub: sub.toJSON() });
    localStorage.setItem(PUSH_FLAG, sub.endpoint);
    return true;
  } catch (err) {
    pushError = `Σφάλμα: ${err && err.message ? err.message : err}`;
    return false;
  }
}
async function unsubscribeServerPush() {
  const endpoint = localStorage.getItem(PUSH_FLAG);
  localStorage.removeItem(PUSH_FLAG);
  try {
    if (endpoint) await rpc("app_push_unsubscribe", { p_endpoint: endpoint });
    const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : null;
    const sub = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null;
    if (sub) await sub.unsubscribe();
  } catch { /* offline: ο server θα τη σβήσει όταν αποτύχει η αποστολή */ }
}
const REMIND_LEAD_MS = 30 * 60 * 1000;
let reminderTimer = 0;

function remindUpcoming() {
  const now = Date.now();
  const keys = new Set(state.remindedKeys || []);
  const due = [];
  state.appointments.forEach((appt) => {
    if (!isActive(appt)) return;
    const start = startsAt(appt).getTime();
    if (!start || Number.isNaN(start)) return;
    const key = `${appt.id}|${appt.date}|${appt.time}`;
    if (keys.has(key)) return;
    if (now < start - REMIND_LEAD_MS || now >= start) return;
    keys.add(key);
    due.push({ appt, start });
  });
  if (!due.length) {
    armReminderClock();
    return;
  }
  state.remindedKeys = [...keys].slice(-400);
  persist();
  due.forEach(({ appt, start }) => {
    const person = customer(appt.customerId);
    const mins = Math.max(1, Math.round((start - Date.now()) / 60000));
    const title = mins >= 25 ? "Σε μισή ώρα" : `Σε ${mins} ${mins === 1 ? "λεπτό" : "λεπτά"}`;
    pushNote(title, `${appt.time} · ${person ? person.name : "Ραντεβού"}`, !serverPushOn(), appt.id);
  });
  armReminderClock();
}
function icsStamp(date) {
  const z = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}${z(date.getMonth() + 1)}${z(date.getDate())}T${z(date.getHours())}${z(date.getMinutes())}00`;
}
function icsText(value) {
  return String(value || "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}
function appointmentIcs(appt, person) {
  const start = startsAt(appt);
  const end = endsAt(appt);
  const title = `${appt.time} · ${person && person.name ? person.name : "Ραντεβού"}`;
  const place = person && person.address ? person.address : "";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Nikos Vlachos//Appointments//EL",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${appt.id}@nikos-vlachos`,
    `DTSTAMP:${icsStamp(new Date())}`,
    `DTSTART:${icsStamp(start)}`,
    `DTEND:${icsStamp(end)}`,
    `SUMMARY:${icsText(title)}`,
    place ? `LOCATION:${icsText(place)}` : "",
    `DESCRIPTION:${icsText(`Ραντεβού ${appt.service || ""}`.trim())}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsText(`Σε μισή ώρα: ${title}`)}`,
    "TRIGGER:-PT30M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR"
  ].filter(Boolean);
  return lines.join("\r\n");
}
function calendarDetails(appt, person) {
  const oneLine = (v) => String(v || "").replace(/[\r\n]+/g, " ").trim();
  return {
    title: oneLine(`${person && person.name ? person.name : "Ραντεβού"}${appt.service ? ` · ${appt.service}` : ""}`),
    place: oneLine(person && person.address),
    about: oneLine([appt.service, person && person.phone ? `Τηλ. ${person.phone}` : "", appt.notes].filter(Boolean).join(" · "))
  };
}
function googleCalendarWebUrl(appt, person) {
  const { title, place, about } = calendarDetails(appt, person);
  const utc = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const q = new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${utc(startsAt(appt))}/${utc(endsAt(appt))}`, ctz: "Europe/Athens" });
  if (place) q.set("location", place);
  if (about) q.set("details", about);
  return `https://calendar.google.com/calendar/render?${q}`;
}
function androidCalendarUrl(appt, person) {
  const { title, place, about } = calendarDetails(appt, person);
  const s = (key, value) => (value ? `S.${key}=${encodeURIComponent(value)}` : "");
  return `intent:#Intent;${[
    "action=android.intent.action.INSERT",
    "type=vnd.android.cursor.item/event",
    `l.beginTime=${startsAt(appt).getTime()}`,
    `l.endTime=${endsAt(appt).getTime()}`,
    s("title", title),
    s("eventLocation", place),
    s("description", about),
    s("browser_fallback_url", googleCalendarWebUrl(appt, person))
  ].filter(Boolean).join(";")};end`;
}
async function addPhoneReminder(appt, person) {
  if (!appt || !person || !isActive(appt)) return;
  if (typeof isAndroid === "function" && isAndroid()) {
    const link = document.createElement("a");
    link.href = androidCalendarUrl(appt, person);
    link.click();
    toast("Πάτα «Αποθήκευση» στο ημερολόγιο για να μπει το ραντεβού.");
    return;
  }
  const ics = appointmentIcs(appt, person);
  const file = new File([ics], "ypenthymisi.ics", { type: "text/calendar" });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: "Υπενθύμιση ραντεβού" });
      toast("Πρόσθεσέ το στο ημερολόγιο. Το κινητό θα σε ειδοποιήσει μισή ώρα πριν, ακόμα κι αν η εφαρμογή είναι κλειστή.");
      return;
    }
  } catch (err) {
    if (err && err.name === "AbortError") return;
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  link.download = "ypenthymisi.ics";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  toast("Άνοιξε το αρχείο και πρόσθεσέ το στο ημερολόγιο. Η ειδοποίηση θα έρθει μισή ώρα πριν.");
}
function armReminderClock() {
  clearTimeout(reminderTimer);
  if (typeof document !== "undefined" && document.body.classList.contains("locked")) return;
  const now = Date.now();
  let nextAt = 0;
  state.appointments.forEach((appt) => {
    if (!isActive(appt)) return;
    const start = startsAt(appt).getTime();
    if (!start || Number.isNaN(start)) return;
    const fireAt = start - REMIND_LEAD_MS;
    if (fireAt > now && (!nextAt || fireAt < nextAt)) nextAt = fireAt;
  });
  if (!nextAt) return;
  reminderTimer = setTimeout(() => {
    remindUpcoming();
    if (typeof checkOutcomes === "function") checkOutcomes();
  }, Math.min(nextAt - now + 300, 2147483647));
}
function dailyReminder() {
  const today = todayISO();
  if (state.notifiedOn === today) return;
  const list = apptsOn(today);
  if (!list.length) return;
  state.notifiedOn = today;
  const first = list[0];
  const person = customer(first.customerId);
  persist();
  pushNote("Σήμερα", `${list.length} ραντεβού. Πρώτο στις ${first.time}${person ? `, ${person.name}` : ""}.`, true);
}
function checkOutcomes() {
  if (readOnly()) return;
  const fresh = dueAppointments().filter((a) => !a.promptedAt);
  if (!fresh.length) return;
  fresh.forEach((appt) => {
    const person = customer(appt.customerId);
    appt.promptedAt = new Date().toISOString();
    pushNote("Πώς πήγε;", `${appt.time} · ${person ? person.name : "Ραντεβού"}. Πάτα για να ολοκληρώσεις ή να ακυρώσεις.`, true, appt.id);
  });
  save();
}
function unread() { return state.notifications.filter((n) => !n.read).length; }

function occupiesTime(a) {
  return a.status !== "cancelled" && a.status !== "postponed" && Boolean(customer(a.customerId));
}
function dayAgenda(date, excludeId = "") {
  return state.appointments
    .filter((a) => a.date === date && a.id !== excludeId && occupiesTime(a))
    .sort((a, b) => a.time.localeCompare(b.time));
}
function minutesOf(time) {
  const [h, m] = String(time || "0:0").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}
function overlaps(time, duration, other) {
  const start = minutesOf(time);
  const end = start + durationMinutes(duration);
  const oStart = minutesOf(other.time);
  const oEnd = oStart + durationMinutes(other.duration);
  return start < oEnd && oStart < end;
}
function findClash(date, time, duration, excludeId = "") {
  if (!date || !time) return null;
  return dayAgenda(date, excludeId).find((a) => overlaps(time, duration, a)) || null;
}
function clashText(clash) {
  const person = customer(clash.customerId);
  return `Έχεις ήδη ραντεβού στις ${clash.time}${person ? ` με ${person.name}` : ""}.`;
}

function workWindow() {
  const s = state.settings;
  const start = minutesOf(s.workStart || "08:00");
  const end = minutesOf(s.workEnd || "21:00");
  return end > start ? [start, end] : [8 * 60, 21 * 60];
}
function clock(minutes) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}
function freeRanges(date, minLength = 30) {
  const today = todayISO();
  if (date < today) return [];
  let [from, to] = workWindow();
  if (date === today) {
    const now = new Date();
    from = Math.max(from, Math.ceil((now.getHours() * 60 + now.getMinutes()) / 15) * 15);
  }
  const busy = dayAgenda(date)
    .map((a) => [minutesOf(a.time), minutesOf(a.time) + durationMinutes(a.duration)])
    .sort((a, b) => a[0] - b[0]);
  const out = [];
  let cursor = from;
  busy.forEach(([start, end]) => {
    if (start - cursor >= minLength) out.push([cursor, Math.min(start, to)]);
    cursor = Math.max(cursor, end);
  });
  if (to - cursor >= minLength) out.push([cursor, to]);
  return out.filter(([a, b]) => b - a >= minLength);
}
