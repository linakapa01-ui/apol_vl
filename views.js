const viewEl = document.getElementById("view");
const sheetEl = document.getElementById("sheet");
const sheetBody = document.getElementById("sheet-body");
const badgeEl = document.getElementById("badge");

let view = "home";
let query = "";
let cal = startOfMonth(new Date());
let picked = todayISO();
let weekStart = mondayOf(todayISO());
let custFilter = { cat: "", rating: "" };
let renderLater = false;

const NAV = [
  { id: "home", label: "Αρχική", icon: "home" },
  { id: "week", label: "Εβδομάδα", icon: "week" },
  { id: "calendar", label: "Ημερολόγιο", icon: "cal" },
  { id: "customers", label: "Πελάτες", icon: "users" },
  { id: "dashboard", label: "Στατιστικά", icon: "chart" },
  { id: "schedule", label: "Πρόγραμμα", icon: "list", secondary: true },
  { id: "messages", label: "Μηνύματα", icon: "msg", secondary: true },
  { id: "profile", label: "Προφίλ", icon: "user", secondary: true }
];

function buildNav() {
  const nav = document.getElementById("nav");
  nav.innerHTML = NAV.map((item) => `<button type="button" data-view="${item.id}"${item.secondary ? ' class="secondary"' : ""}>${icon(item.icon)}<span>${item.label}</span></button>`).join("");
}
function moreSheet() {
  openSheet(`<h2>Ρυθμίσεις</h2><div class="more-grid">${NAV.filter((n) => n.secondary).map((item) => `<button type="button" class="more-item" data-view="${item.id}">${icon(item.icon)}<span>${item.label}</span></button>`).join("")}</div>`);
}

function paintBadge() {
  const n = unread();
  badgeEl.hidden = n === 0;
  badgeEl.textContent = String(n);
}
function paintBrand() {
  const logo = state.settings.logo || "assets/logo-v3.png";
  document.querySelectorAll("[data-brand-logo]").forEach((img) => { img.src = logo; });
  document.getElementById("brand-name").textContent = state.settings.businessName.toLocaleUpperCase("el-GR");
  document.title = state.settings.businessName;
}
function paintSync() {
  const dot = document.getElementById("sync-dot");
  if (!dot) return;
  const map = {
    off: ["off", "Τοπική αποθήκευση"],
    syncing: ["busy", "Συγχρονισμός"],
    ok: ["ok", "Συγχρονισμένο"],
    error: ["bad", "Σφάλμα συγχρονισμού"],
    offline: ["bad", "Χωρίς σύνδεση"]
  };
  const [cls, text] = map[sync.status] || map.off;
  dot.className = `sync-dot ${cls}`;
  dot.title = text;
  dot.setAttribute("aria-label", text);
  dot.hidden = !syncConfigured();
}

function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = state.theme === "light" ? "#f3f0e8" : "#070807";
  document.getElementById("theme-icon").innerHTML = state.theme === "dark"
    ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'
    : '<path d="M16 13.2A6.2 6.2 0 0 1 10.8 8 6.4 6.4 0 1 0 16 13.2Z"/>';
}

let historyBusy = false;
function historyState(extra = {}) {
  return { nv: 1, view, sheet: !sheetEl.hidden, ...extra };
}
function pushAppHistory() {
  if (historyBusy) return;
  history.pushState(historyState(), "");
}
function replaceAppHistory() {
  if (historyBusy) return;
  history.replaceState(historyState(), "");
}
function bootAppHistory() {
  if (!history.state || !history.state.nv) replaceAppHistory();
}
function handleAppBack() {
  if (!sheetEl.hidden) {
    closeSheet(true);
    replaceAppHistory();
    return true;
  }
  if (view !== "home") {
    view = "home";
    render();
    window.scrollTo({ top: 0 });
    replaceAppHistory();
    return true;
  }
  return false;
}
window.addEventListener("popstate", () => {
  if (historyBusy) return;
  historyBusy = true;
  const stayed = handleAppBack();
  if (stayed) pushAppHistory();
  historyBusy = false;
});

function openSheet(html, cls = "") {
  const wasOpen = !sheetEl.hidden;
  sheetBody.className = `sheet-card ${cls}`.trim();
  sheetBody.innerHTML = `<div class="sheet-top"><button class="sheet-close" type="button" data-action="close" aria-label="Κλείσιμο">${icon("x")}</button></div>${html}`;
  sheetEl.hidden = false;
  sheetBody.scrollTop = 0;
  document.body.classList.add("sheet-open");
  if (!wasOpen) pushAppHistory();
}
function closeSheet(fromHistory = false) {
  const wasOpen = !sheetEl.hidden;
  sheetEl.hidden = true;
  sheetBody.innerHTML = "";
  document.body.classList.remove("sheet-open");
  if (renderLater) {
    renderLater = false;
    render();
  }
  if (wasOpen && !fromHistory) replaceAppHistory();
}

function cardHTML(appt, opts = {}) {
  const person = customer(appt.customerId);
  if (!person) return "";
  const key = statusKey(appt);
  const fp = floorPriceText(appt, person);
  const dur = durationShort(appt.duration);
  const money = amountOf(appt);
  const chips = [
    appt.service ? `<span class="chip">${esc(appt.service)}</span>` : "",
    has(appt.floor) ? `<span class="chip">Όροφος ${esc(appt.floor)}</span>` : "",
    fp ? `<span class="chip money">${esc(fp)} ανά όροφο</span>` : ""
  ].join("");
  const due = key === "due";
  return `<article class="card st-${due ? "blue" : STATUS[key].tone}${key === "done" ? " is-done" : ""}">
    <button class="eye-btn" type="button" data-action="appt" data-id="${esc(appt.id)}" aria-label="Προβολή ραντεβού">${icon("eye")}</button>
    <div class="card-body" data-action="appt" data-id="${esc(appt.id)}">
      <div class="time"><span class="time-label">${icon("clock")}${esc(appt.time)}${opts.date ? ` · ${esc(shortDate(appt.date))}` : ""}</span>${due ? "" : statusTag(appt)}</div>
      <h3>${esc(person.name)}</h3>
      <a class="meta map" href="${esc(mapsLink(placeTarget(appt, person)))}" target="_blank" rel="noopener noreferrer">${icon("pin")}<span>${esc(person.address)}</span></a>
      ${chips ? `<div class="chips">${chips}</div>` : ""}
      ${due ? `<div class="verdict">
        <button class="verdict-btn yes" type="button" data-action="outcome" data-id="${esc(appt.id)}" title="Έγινε" aria-label="Έγινε">${icon("check")}</button>
        <button class="verdict-btn no" type="button" data-action="outcome-no" data-id="${esc(appt.id)}" title="Δεν έγινε" aria-label="Δεν έγινε">${icon("x")}</button>
      </div>` : ""}
      ${key === "pending" ? `<button class="solid small orange" type="button" data-action="outcome" data-id="${esc(appt.id)}">Πληρώθηκε</button>` : ""}
    </div>
    ${dur || money ? `<div class="side" data-action="appt" data-id="${esc(appt.id)}">
      ${dur ? `<span class="mini"><small>Χρόνος</small>${esc(dur)}</span>` : ""}
      ${money ? `<span class="mini"><small>Κόστος</small>${esc(euro(money))}</span>` : ""}
    </div>` : ""}
  </article>`;
}
function placeTarget(appt, person) {
  if (appt && appt.lat && appt.lng) return appt;
  return person;
}
function emptyBox(text) { return `<p class="empty">${text}</p>`; }

function kpi(label, value, tone, sub = "", action = "") {
  const attrs = action ? ` data-action="${action}" role="button" tabindex="0"` : "";
  return `<div class="kpi tone-${tone}${action ? " click" : ""}"${attrs}><small>${label}</small><b>${value}</b>${sub ? `<span>${sub}</span>` : ""}</div>`;
}
function sumRevenue(list) {
  return list.filter((a) => a.status === "done").reduce((t, a) => t + amountOf(a), 0);
}
function pendingBox() {
  const list = pendingPayments();
  if (!list.length) return "";
  const total = list.reduce((t, a) => t + amountOf(a), 0);
  return `<section class="pending-box" id="home-pending">
    <div class="pending-head"><span>${icon("hourglass")}Αναμένονται πληρωμές</span><b>${esc(euro(total))}</b></div>
    <div class="pending-list">${list.map((a) => {
      const person = customer(a.customerId);
      return `<div class="pending-row">
        <div data-action="appt" data-id="${esc(a.id)}" class="pending-info"><strong>${esc(person ? person.name : "Πελάτης")}</strong>
          <span>${esc(longDate(a.date))}${a.service ? ` · ${esc(a.service)}` : ""}${has(a.payNote) ? ` · ${esc(a.payNote)}` : ""}</span></div>
        <b>${esc(euro(amountOf(a)))}</b>
        <button class="solid small orange" type="button" data-action="outcome" data-id="${esc(a.id)}">Πληρώθηκε</button>
      </div>`;
    }).join("")}</div>
  </section>`;
}
function repeatsBox() {
  const list = dueRepeats();
  if (!list.length) return "";
  return `<section><h2 class="section-label">ΕΤΟΙΜΕΣ ΕΠΑΝΑΛΗΨΕΙΣ</h2>
    <div class="stack">${list.map(({ person, from, next }) => `<article class="card st-teal">
      <div class="card-body">
        <div class="time"><span class="time-label">${icon("repeat")}${esc(shortDate(next))}</span><span class="tag tone-teal">${esc((REPEATS.find((r) => r[0] === from.repeat) || [])[1] || "Επανάληψη")}</span></div>
        <h3>${esc(person.name)}</h3>
        <p class="sub">Τελευταία φορά ${esc(longDate(from.date))} στις ${esc(from.time)}</p>
        <div class="actions tight"><button class="solid small" type="button" data-action="repeat-appt" data-id="${esc(from.id)}">Ετοίμασε το ραντεβού</button></div>
      </div></article>`).join("")}</div></section>`;
}

function todayHeadline(open, closed) {
  if (open) return `Σήμερα έχεις ${open} ραντεβού`;
  if (closed) return "Τελείωσες τα σημερινά ραντεβού";
  return "Δεν έχεις ραντεβού σήμερα";
}

function renderHome() {
  const today = todayISO();
  const todayAll = apptsOn(today, false).filter((a) => a.status !== "postponed");
  const list = todayAll.filter(isActive);
  const closed = todayAll.filter((a) => !isActive(a) && a.status !== "pending");
  const earlier = dueAppointments().filter((a) => a.date < today);
  const weekEnd = addDays(mondayOf(today), 6);
  const weekList = state.appointments.filter((a) => isActive(a) && a.date >= mondayOf(today) && a.date <= weekEnd);
  const monthKey = today.slice(0, 7);
  const monthRevenue = sumRevenue(state.appointments.filter((a) => a.date.startsWith(monthKey)));
  const pending = pendingPayments();
  const pendingTotal = pending.reduce((t, a) => t + amountOf(a), 0);
  const todayActive = apptsOn(today).length;
  viewEl.innerHTML = `<section class="home-head">
      <h2>${esc(todayHeadline(list.length, closed.length))}</h2>
      <div class="quick-icons">
        <button class="solid icon-act" type="button" data-action="new-appt" title="Νέο ραντεβού" aria-label="Νέο ραντεβού">${icon("calplus")}</button>
        <button class="ghost icon-act violet" type="button" data-action="new-customer" title="Νέος πελάτης" aria-label="Νέος πελάτης">${icon("plus")}${icon("user")}</button>
        <button class="ghost icon-act wide" type="button" data-view="messages" title="Μηνύματα SMS">${icon("msg")}<span>SMS</span></button>
      </div>
    </section>
    <div class="kpis">
      ${kpi("Σήμερα", todayActive, "blue", longDate(today), "scroll:home-today")}
      ${kpi("Αυτή την εβδομάδα", weekList.length, "teal", "ραντεβού", "go-week")}
      ${kpi("Έσοδα μήνα", esc(euro(monthRevenue)), "green", MONTHS[new Date().getMonth()], "go-dashboard")}
      ${kpi("Εκκρεμείς πληρωμές", esc(euro(pendingTotal)), pending.length ? "orange" : "green", pending.length ? `${pending.length} ${pending.length === 1 ? "πελάτης" : "πελάτες"}` : "Όλα εισπράχθηκαν", "scroll:home-pending")}
    </div>
    <section id="home-today">
      <h2 class="section-label">ΡΑΝΤΕΒΟΥ ΣΗΜΕΡΑ</h2>
      <div class="stack">${list.map((a) => cardHTML(a)).join("") || emptyBox("Δεν υπάρχει ραντεβού για σήμερα.")}</div>
    </section>
    ${closed.length ? `<section id="home-closed"><h2 class="section-label">ΟΛΟΚΛΗΡΩΘΗΚΑΝ ΣΗΜΕΡΑ</h2>
      <div class="stack">${closed.map((a) => cardHTML(a)).join("")}</div></section>` : ""}
    ${earlier.length ? `<section id="home-earlier"><h2 class="section-label">ΑΠΟ ΠΡΟΗΓΟΥΜΕΝΕΣ ΜΕΡΕΣ</h2>
      <div class="stack">${earlier.map((a) => cardHTML(a, { date: true })).join("")}</div></section>` : ""}
    ${pendingBox()}
    ${repeatsBox()}`;
}

function weekdayName(date) {
  return WEEKDAYS[(parseISO(date).getDay() + 6) % 7];
}
function daysWithTodayFirst(days) {
  const today = todayISO();
  if (days.indexOf(today) <= 0) return days;
  return [today, ...days.filter((date) => date !== today)];
}
function renderWeek() {
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const today = todayISO();
  const active = state.appointments.filter((a) => isActive(a) && a.date >= days[0] && a.date <= days[6] && customer(a.customerId));
  const first = parseISO(days[0]);
  const last = parseISO(days[6]);
  const range = first.getMonth() === last.getMonth()
    ? `${first.getDate()}–${last.getDate()} ${MONTHS_GEN[last.getMonth()]}`
    : `${first.getDate()} ${MONTHS_SHORT[first.getMonth()]} – ${last.getDate()} ${MONTHS_SHORT[last.getMonth()]}`;
  const thisWeek = weekStart === mondayOf(today);
  const rows = daysWithTodayFirst(days).map((date) => {
    const list = state.appointments.filter((a) => a.date === date && a.status !== "postponed" && customer(a.customerId)).sort((a, b) => a.time.localeCompare(b.time));
    const activeList = list.filter(isActive);
    const dayTotal = activeList.reduce((t, a) => t + amountOf(a), 0);
    const past = date < today;
    const isToday = date === today && thisWeek;
    const add = date >= today
      ? `<button class="solid${isToday ? " big" : ""} add-day" type="button" data-action="new-appt-day" data-date="${date}">${icon("plus")}${isToday ? "Νέο ραντεβού" : "Ραντεβού αυτή τη μέρα"}</button>`
      : "";
    const hint = list.length
      ? `<span class="count-pill">${list.length} ${list.length === 1 ? "ραντεβού" : "ραντεβού"}</span>`
      : past || isToday ? "" : `<span class="muted-tag">Πάτα για ραντεβού</span>`;
    return `<details class="day-acc${isToday ? " today" : ""}${past ? " past" : ""}"${isToday ? " open" : ""}>
      <summary><span class="day-name">${isToday ? '<em class="today-pill">Σήμερα</em>' : ""}<b>${weekdayName(date)}</b><i>${esc(shortDate(date))}</i></span>
        <span class="day-meta">${hint}${dayTotal ? `<span class="day-sum">${esc(euro(dayTotal))}</span>` : ""}</span></summary>
      <div class="day-body">${add}${list.map(weekRow).join("") || '<p class="empty small">Κανένα ραντεβού.</p>'}</div>
    </details>`;
  });
  const todayCard = thisWeek ? rows[0] : "";
  const otherCards = (thisWeek ? rows.slice(1) : rows).join("");
  viewEl.innerHTML = `<div class="week-bar">
      <button class="icon-btn" type="button" data-action="week-prev" aria-label="Προηγούμενη εβδομάδα">${icon("chevL")}</button>
      <div class="week-title"><strong>${esc(range)}</strong><span>${thisWeek ? "Αυτή την εβδομάδα" : `Εβδομάδα ${esc(longDate(days[0]))}`}</span></div>
      <button class="icon-btn" type="button" data-action="week-next" aria-label="Επόμενη εβδομάδα">${icon("chevR")}</button>
    </div>
    <div class="kpis small">
      ${kpi("Ραντεβού", active.length, "blue")}
      ${thisWeek ? "" : `<button class="ghost" type="button" data-action="week-today">Πίσω στη σημερινή</button>`}
    </div>
    <div class="week-list">${todayCard}${otherCards ? `<p class="section-label week-rest">Οι άλλες μέρες</p>${otherCards}` : ""}</div>
    ${freePanel(days)}`;
}
function freePanel(days) {
  const today = todayISO();
  const rows = days.map((date) => ({ date, name: weekdayName(date), free: freeRanges(date), busy: dayAgenda(date).length })).filter((r) => r.date >= today);
  if (!rows.length) return "";
  const [ws, we] = workWindow();
  const nowMins = new Date().getHours() * 60 + new Date().getMinutes();
  return `<section class="panel free-panel">
    <h2 class="section-label">ΕΛΕΥΘΕΡΕΣ ΩΡΕΣ <small>${clock(ws)}–${clock(we)}</small></h2>
    ${rows.map((r) => {
      const over = r.date === today && nowMins > we - 30;
      const label = r.busy ? "" : over ? "Τελείωσε το ωράριο" : "Ελεύθερη μέρα";
      return `<div class="free-row${r.date === today ? " today" : ""}">
      <span class="free-day"><b>${r.name}</b><i>${esc(shortDate(r.date))}</i></span>
      <span class="free-chips">${r.free.length
        ? r.free.map(([a, b]) => `<button type="button" class="free-chip" data-action="new-appt-day" data-date="${r.date}" data-time="${clock(a)}">${clock(a)}–${clock(b)}</button>`).join("")
        : label ? `<em class="free-none">${label}</em>` : ""}</span>
    </div>`;
    }).join("")}
  </section>`;
}
function weekRow(appt) {
  const person = customer(appt.customerId);
  if (!person) return "";
  const fp = floorPriceText(appt, person);
  const manholes = has(appt.manholes) ? appt.manholes === "Ναι" : flagsOf(person).manholes;
  const holeCount = manholeCountOf(person, appt);
  const floorCount = floorCountOf(person, appt);
  const money = amountOf(appt);
  return `<div class="week-row st-${STATUS[statusKey(appt)].tone}${statusKey(appt) === "done" ? " is-done" : ""}" data-action="appt" data-id="${esc(appt.id)}">
    <div class="week-time">${esc(appt.time)}</div>
    <div class="week-main">
      <strong>${esc(person.name)}</strong>
      <span class="sub">${esc(areaOf(person.address) || person.address)}${appt.service ? ` · ${esc(appt.service)}` : ""}${has(appt.floor) ? ` · Όροφος ${esc(appt.floor)}` : ""}</span>
      <div class="chips">${fp ? `<span class="chip money">${esc(fp)} ανά όροφο</span>` : ""}${flagsHTML(person, manholes, holeCount, floorCount)}</div>
    </div>
    <div class="week-side">${money ? `<b>${esc(euro(money))}</b>` : ""}${statusTag(appt)}</div>
    <button class="eye-btn" type="button" data-action="appt" data-id="${esc(appt.id)}" aria-label="Προβολή ραντεβού">${icon("eye")}</button>
  </div>`;
}

function renderSchedule() {
  const dates = [...new Set(state.appointments.filter(isActive).map((a) => a.date))].sort();
  const blocks = dates.map((date) => `<section class="day-block"><h3>${esc(longDate(date))}</h3><div class="stack">${apptsOn(date).map((a) => cardHTML(a)).join("")}</div></section>`).join("");
  const history = state.appointments
    .filter((a) => !isActive(a))
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  viewEl.innerHTML = `<div class="row"><h2 class="section-label">ΟΛΟ ΤΟ ΠΡΟΓΡΑΜΜΑ</h2><button class="solid small" type="button" data-action="new-appt">${icon("plus")}Νέο ραντεβού</button></div>
    ${blocks || emptyBox("Το πρόγραμμα είναι άδειο.")}
    <h2 class="section-label">ΙΣΤΟΡΙΚΟ</h2>
    <div class="stack">${history.map((a) => cardHTML(a, { date: true })).join("") || emptyBox("Οι ακυρωμένες και οι ολοκληρωμένες επισκέψεις φαίνονται εδώ.")}</div>`;
}

function slotStack(date) {
  const ranges = freeRanges(date);
  if (ranges.length) {
    return `<div class="free-stack">${ranges.map(([a, b]) => `<button type="button" class="free-slot" data-action="new-appt-day" data-date="${date}" data-time="${clock(a)}"><span>${clock(a)}–${clock(b)}</span><em>Κενό</em></button>`).join("")}</div>`;
  }
  if (date < todayISO()) return "";
  const [, end] = workWindow();
  const nowMins = new Date().getHours() * 60 + new Date().getMinutes();
  const over = date === todayISO() && nowMins > end - 30;
  if (dayAgenda(date).length) return "";
  return `<p class="empty small">${over ? "Τελείωσε το ωράριο" : "Κενή μέρα"}</p>`;
}
function calDayCard(date, open) {
  const today = todayISO();
  const list = state.appointments.filter((a) => a.date === date && a.status !== "postponed" && customer(a.customerId)).sort((a, b) => a.time.localeCompare(b.time));
  const count = apptsOn(date).length;
  const past = date < today;
  const isToday = date === today;
  const hint = count ? `${count} ${count === 1 ? "ραντεβού" : "ραντεβού"}` : past ? "" : "Κενή";
  return `<details class="day-acc${isToday ? " today" : ""}${past ? " past" : ""}${open ? " picked-day" : ""}"${open ? " open" : ""}>
    <summary><span class="day-name">${isToday ? '<em class="today-pill">Σήμερα</em>' : ""}<b>${weekdayName(date)}</b><i>${esc(shortDate(date))}</i></span>
      <span class="day-meta">${hint ? `<span class="${count ? "count-pill" : "muted-tag"}">${hint}</span>` : ""}</span></summary>
    <div class="day-body">${list.length ? list.map(weekRow).join("") : '<p class="empty small">Κανένα ραντεβού.</p>'}${slotStack(date)}</div>
  </details>`;
}
function renderCalendar() {
  const year = cal.getFullYear();
  const month = cal.getMonth();
  const firstPad = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const today = todayISO();
  let cells = "";
  for (let i = 0; i < firstPad; i++) cells += "<span></span>";
  for (let day = 1; day <= days; day++) {
    const date = iso(new Date(year, month, day));
    const list = apptsOn(date);
    const past = date < today;
    const spoken = list.map((a) => `${a.time}${a.service ? ` ${a.service}` : ""}`).join(", ");
    const cls = ["day", past ? "past" : "future", list.length ? "busy" : "", date === today ? "today" : "", date === picked ? "picked" : ""].filter(Boolean).join(" ");
    const dot = !past && list.length ? `<i class="dot" aria-hidden="true"></i>` : "";
    cells += `<button class="${cls}" type="button" data-action="pick-day" data-date="${date}" aria-label="${esc(longDate(date))}${spoken ? `, ${esc(spoken)}` : ", κενή"}"><b>${day}</b>${dot}</button>`;
  }
  const weekStartDate = mondayOf(picked);
  const weekDates = Array.from({ length: 7 }, (_, i) => addDays(weekStartDate, i));
  const thisWeek = weekStartDate === mondayOf(today);
  const first = parseISO(weekDates[0]);
  const last = parseISO(weekDates[6]);
  const range = first.getMonth() === last.getMonth()
    ? `${first.getDate()}–${last.getDate()} ${MONTHS_GEN[last.getMonth()]}`
    : `${first.getDate()} ${MONTHS_SHORT[first.getMonth()]} – ${last.getDate()} ${MONTHS_SHORT[last.getMonth()]}`;
  const weekCards = weekDates.map((date) => calDayCard(date, date === picked)).join("");
  viewEl.innerHTML = `<div class="cal-wrap"><div class="panel cal-panel">
      <div class="month-switch">
        <button class="icon-btn" type="button" data-action="prev-month" aria-label="Προηγούμενος μήνας">${icon("chevL")}</button>
        <strong>${MONTHS[month]} ${year}</strong>
        <button class="icon-btn" type="button" data-action="next-month" aria-label="Επόμενος μήνας">${icon("chevR")}</button>
      </div>
      <div class="cal-head">${WEEK.map((d) => `<span>${d}</span>`).join("")}</div>
      <div class="cal-grid">${cells}</div>
      <p class="cal-legend"><span class="lg empty">Κενή</span><span class="lg busy">Με ραντεβού</span></p>
    </div>
    <div class="cal-days">
      <h2 class="section-label">${thisWeek ? "Αυτή την εβδομάδα" : esc(range)}</h2>
      <div class="week-list">${weekCards}</div>
    </div></div>`;
}

function customerFilterChips() {
  const chip = (action, value, label, active) => `<button type="button" class="fchip${active ? " on" : ""}" data-action="${action}" data-v="${esc(value)}">${esc(label)}</button>`;
  const cats = categories();
  const ratings = [["new", "Νέος"]];
  return `<div class="filters">
    <div class="fgroup"><span>Κατηγορία</span><div class="fchips">${chip("filter-cat", "", "Όλες", !custFilter.cat)}${cats.map((c) => chip("filter-cat", c, c, custFilter.cat === c)).join("")}</div></div>
    <div class="fgroup"><span>Πελάτης</span><div class="fchips">${chip("filter-rating", "", "Όλοι", !custFilter.rating)}${ratings.map(([k, l]) => chip("filter-rating", k, l, custFilter.rating === k)).join("")}</div></div>
  </div>`;
}
function filteredCustomers() {
  return state.customers.filter((c) => {
    if (!matchesText(`${c.name} ${c.address} ${c.phone} ${c.phone2 || ""} ${c.pest || ""}`, query)) return false;
    if (custFilter.cat && !customerCategories(c).includes(custFilter.cat)) return false;
    if (custFilter.rating === "new" && !isNewCustomer(c)) return false;
    return true;
  });
}
function phoneButtons(c) {
  const numbers = [c.phone, c.phone2].filter((n) => phoneLink(n));
  const pin = `<a class="act-btn" href="${esc(mapsLink(c))}" target="_blank" rel="noopener noreferrer" title="Τοποθεσία" aria-label="Τοποθεσία">${icon("pin")}</a>`;
  if (!numbers.length) return pin;
  const choose = numbers.length > 1;
  const call = choose
    ? `<button class="act-btn" type="button" data-action="pick-phone" data-id="${esc(c.id)}" data-v="call" title="Κλήση" aria-label="Κλήση">${icon("phone")}</button>`
    : `<a class="act-btn" href="${esc(phoneLink(numbers[0]))}" title="Κλήση" aria-label="Κλήση">${icon("phone")}</a>`;
  const sms = choose
    ? `<button class="act-btn" type="button" data-action="pick-phone" data-id="${esc(c.id)}" data-v="sms" title="Μήνυμα" aria-label="Μήνυμα">${icon("msg")}</button>`
    : `<a class="act-btn" href="${esc(smsHref([numbers[0]], ""))}" title="Μήνυμα" aria-label="Μήνυμα">${icon("msg")}</a>`;
  return `${pin}${call}${sms}`;
}
function customerCard(c) {
  const cats = customerCategories(c);
  const fp = floorPriceText(null, c);
  return `<article class="card person">
    <div class="card-body" data-action="customer" data-id="${esc(c.id)}">
      <div class="time"><h3>${esc(c.name)}</h3><span class="badges">${newBadge(c)}</span></div>
      <p class="meta">${icon("pin")}<span>${esc(c.address) || "Χωρίς διεύθυνση"}</span></p>
      ${flagsHTML(c)}
      <div class="chips">${cats.map((x) => `<span class="chip">${esc(x)}</span>`).join("")}${fp ? `<span class="chip money">${esc(fp)} ανά όροφο</span>` : ""}</div>
      <div class="person-acts">${phoneButtons(c)}</div>
    </div>
  </article>`;
}
function customerResults() {
  const list = filteredCustomers();
  return `<p class="count">${list.length} ${list.length === 1 ? "πελάτης" : "πελάτες"}${list.length !== state.customers.length ? ` από ${state.customers.length}` : ""}</p>
    <div class="stack">${list.map(customerCard).join("") || emptyBox("Δεν βρέθηκε πελάτης με αυτά τα φίλτρα.")}</div>`;
}
function renderCustomers() {
  viewEl.innerHTML = `<div class="row"><h2 class="section-label">ΠΕΛΑΤΟΛΟΓΙΟ</h2><span class="row-actions"><button class="ghost small" type="button" data-action="import-contacts" title="Εισαγωγή επαφών" aria-label="Εισαγωγή επαφών">${icon("import")}</button><button class="solid small violet" type="button" data-action="new-customer">${icon("plus")}Νέος πελάτης</button></span></div>
    <input class="search" id="search" type="search" placeholder="Αναζήτηση ονόματος, περιοχής, τηλεφώνου" value="${esc(query)}" autocomplete="off">
    <div id="cust-filters">${customerFilterChips()}</div>
    <div id="cust-results">${customerResults()}</div>`;
}
function refreshCustomerList() {
  const box = document.getElementById("cust-results");
  const filters = document.getElementById("cust-filters");
  if (box) box.innerHTML = customerResults();
  if (filters) filters.innerHTML = customerFilterChips();
}

function syncPanel() {
  if (!syncConfigured()) return "";
  const labels = { off: "Δεν έχει συνδεθεί", syncing: "Γίνεται συγχρονισμός…", ok: `Συγχρονισμένο${sync.at ? ` · ${new Date(sync.at).toLocaleTimeString("el-GR", { hour: "2-digit", minute: "2-digit" })}` : ""}`, error: "Σφάλμα συγχρονισμού", offline: "Χωρίς σύνδεση" };
  const email = (auth.session && auth.session.email) || "";
  return `<article class="panel">
    <strong>Λογαριασμός και συγχρονισμός</strong>
    ${email ? `<p class="sub">Συνδεδεμένος ως <b>${esc(email)}</b>${readOnly() ? " · μόνο προβολή" : ""}</p>` : ""}
    <p class="sync-state ${sync.status}"><span class="sync-dot ${sync.status === "ok" ? "ok" : sync.status === "syncing" ? "busy" : "bad"}"></span>${labels[sync.status] || labels.off}</p>
    ${sync.error ? `<p class="map-status bad">${esc(sync.error)}</p>` : ""}
    <p class="note">Όσοι έχουν λογαριασμό βλέπουν και αλλάζουν τα ίδια δεδομένα.</p>
    <div class="actions"><button class="ghost" type="button" data-action="sync-now">Συγχρονισμός τώρα</button><button class="text-btn danger" type="button" data-action="sign-out">Αποσύνδεση</button></div>
    <form class="form sub-form" id="pw-form">
      <label>Νέος κωδικός<input type="password" name="password" minlength="10" autocomplete="new-password" placeholder="Τουλάχιστον 10 χαρακτήρες" required></label>
      <button class="ghost" type="submit">Αλλαγή κωδικού</button>
    </form>
  </article>`;
}

function backupPanel() {
  const last = lastBackupAt();
  return `<article class="panel">
    <strong>Αντίγραφο ασφαλείας</strong>
    <p class="note">Κατεβάζει όλους τους πελάτες, τα ραντεβού, τα μηνύματα και τις ρυθμίσεις σε ένα αρχείο. Περιέχει προσωπικά στοιχεία πελατών, γι' αυτό φύλαξέ το σε ασφαλές μέρος και μην το στέλνεις σε άλλους.</p>
    <p class="sub">${last ? `Τελευταίο αντίγραφο: ${new Date(last).toLocaleDateString("el-GR")}` : "Δεν έχει γίνει ακόμα αντίγραφο."}</p>
    <div class="actions"><button class="solid" type="button" data-action="backup">Λήψη αντιγράφου</button></div>
  </article>`;
}

function renderProfile() {
  const s = state.settings;
  const granted = "Notification" in window && Notification.permission === "granted";
  const base = new Set(DEFAULT_CATEGORIES);
  viewEl.innerHTML = `<div class="profile-grid">
    <article class="panel profile-card">
      <img src="${esc(s.logo || "assets/logo-v3.png")}" alt="Λογότυπο" data-brand-logo>
      <h2>${esc(s.businessName)}</h2>
      <p class="sub">Απεντόμωση · Μυοκτονία · Απολύμανση</p>
      <div class="actions center"><label class="ghost file-btn">Αλλαγή λογοτύπου<input type="file" id="logo-file" accept="image/*" hidden></label>${s.logo ? '<button class="text-btn danger" type="button" data-action="logo-reset">Αρχικό λογότυπο</button>' : ""}</div>
    </article>
    <form class="panel form" id="profile-form">
      <strong>Στοιχεία</strong>
      <label>Όνομα επιχείρησης<input name="businessName" value="${esc(s.businessName)}" required></label>
      <label>Τηλέφωνο διαχειριστή<input name="adminPhone" inputmode="tel" value="${esc(s.adminPhone)}" placeholder="Το κινητό σου"></label>
      <div class="grid-2"><label>Ωράριο από<input type="time" name="workStart" value="${esc(s.workStart || "08:00")}" required></label><label>Ωράριο έως<input type="time" name="workEnd" value="${esc(s.workEnd || "21:00")}" required></label></div>
      <p class="note">Το ωράριο χρησιμοποιείται για να δείχνει τις ελεύθερες ώρες στην Εβδομάδα.</p>
      <button class="solid" type="submit">Αποθήκευση</button>
    </form>
    <article class="panel">
      <strong>Κατηγορίες εργασίας</strong>
      <p class="note">Αυτές εμφανίζονται στα ραντεβού, στους πελάτες και στα φίλτρα.</p>
      <div class="chips cat-edit">${categories().map((c) => `<span class="chip">${esc(c)}${base.has(c) ? "" : `<button type="button" class="chip-x" data-action="cat-remove" data-v="${esc(c)}" aria-label="Διαγραφή ${esc(c)}">${icon("x")}</button>`}</span>`).join("")}</div>
      <form class="inline-form" id="cat-form"><input name="name" placeholder="Νέα κατηγορία, π.χ. Ψύλλοι" required maxlength="40"><button class="solid" type="submit">${icon("plus")}Προσθήκη</button></form>
    </article>
    <article class="panel">
      <strong>Επιλογές πελάτη</strong>
      <p class="note">Τα κουτάκια που τσεκάρεις στον πελάτη, π.χ. Πολυκατοικία ή Φρεάτια.</p>
      <div class="feat-list">${features().map((f) => `<div class="feat-row">
        <span class="feat-ico">${featureIcon(f.icon)}</span>
        <span class="feat-name">${esc(f.label)}</span>
        <button class="act-btn" type="button" data-action="feat-edit" data-id="${esc(f.id)}" aria-label="Επεξεργασία ${esc(f.label)}">${icon("edit")}</button>
        <button class="act-btn danger" type="button" data-action="feat-delete" data-id="${esc(f.id)}" aria-label="Διαγραφή ${esc(f.label)}">${icon("trash")}</button>
      </div>`).join("") || '<p class="empty">Δεν υπάρχουν επιλογές.</p>'}</div>
      <div class="actions"><button class="ghost" type="button" data-action="feat-add">${icon("plus")}Νέα επιλογή</button></div>
    </article>
    ${syncPanel()}
    ${backupPanel()}
    <article class="panel">
      <button class="switch" type="button" data-action="toggle-theme">
        <span><strong>Εμφάνιση</strong><br><span class="sub">${state.theme === "dark" ? "Σκοτεινή" : "Φωτεινή"}</span></span>
        <span class="tag tone-blue">${state.theme === "dark" ? "Dark" : "Light"}</span>
      </button>
    </article>
    <article class="panel">
      <button class="switch" type="button" data-action="toggle-calendar">
        <span><strong>Google Ημερολόγιο</strong><br><span class="sub">${s.calendarOnSave !== false ? "Όταν κλείνεις ραντεβού, ανοίγει το ημερολόγιο του κινητού συμπληρωμένο. Πατάς μόνο «Αποθήκευση»." : "Δεν ανοίγει αυτόματα. Μπορείς να το βάλεις από το ραντεβού με «Στο ημερολόγιο»."}</span></span>
        <span class="tag ${s.calendarOnSave !== false ? "tone-green" : "tone-blue"}">${s.calendarOnSave !== false ? "Ναι" : "Όχι"}</span>
      </button>
    </article>
    <article class="panel">
      <strong>Ειδοποιήσεις</strong>
      ${serverPushOn()
        ? '<p class="note">Μισή ώρα πριν από κάθε ραντεβού έρχεται ειδοποίηση στο κινητό, ακόμα κι όταν η εφαρμογή είναι κλειστή.</p><p class="sub">Ενεργές σε αυτό το κινητό.</p>'
        : `<p class="note">Πάτα «Ενεργοποίηση» και μετά «Να επιτρέπεται». Από εκεί και πέρα θα έρχεται ειδοποίηση μισή ώρα πριν από κάθε ραντεβού, ακόμα κι όταν η εφαρμογή είναι κλειστή.</p>
      <p class="sub">${granted ? "Το τηλέφωνο τις δέχεται, αλλά δεν έχει συνδεθεί ακόμα για τα ραντεβού." : "Δεν έχουν ενεργοποιηθεί ακόμα στο τηλέφωνο."}</p>
      <div class="actions"><button class="solid" type="button" data-action="enable-push">Ενεργοποίηση</button></div>`}
    </article>
  </div>`;
}

function render() {
  if (document.body.classList.contains("locked")) return;
  document.querySelectorAll("#nav button[data-view]").forEach((btn) => btn.classList.toggle("active", btn.dataset.view === view));
  const secondary = NAV.find((n) => n.id === view)?.secondary;
  document.getElementById("more-btn")?.classList.toggle("active", Boolean(secondary));
  document.body.dataset.page = view;
  if (view === "home") renderHome();
  if (view === "week") renderWeek();
  if (view === "schedule") renderSchedule();
  if (view === "calendar") renderCalendar();
  if (view === "customers") renderCustomers();
  if (view === "dashboard") renderDashboard();
  if (view === "messages") renderMessages();
  if (view === "profile") renderProfile();
  paintBadge();
  paintBrand();
  paintSync();
  paintRole();
}
function paintRole() {
  const viewer = readOnly();
  document.body.classList.toggle("readonly", viewer);
  const tag = document.getElementById("role-tag");
  if (tag) tag.hidden = !viewer;
}
function go(next) {
  const same = next === view;
  const hadSheet = !sheetEl.hidden;
  view = next;
  closeSheet(true);
  render();
  window.scrollTo({ top: 0 });
  if (!same || hadSheet) pushAppHistory();
  else replaceAppHistory();
}
