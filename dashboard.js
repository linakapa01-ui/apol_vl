let dashRange = "month";
const PALETTE = ["var(--c-green)", "var(--c-blue)", "var(--c-amber)", "var(--c-violet)", "var(--c-teal)", "var(--c-orange)", "var(--c-red)"];
const DASH_RANGES = [["month", "Μήνας"], ["year", "Έτος"]];

function dashBounds() {
  const today = todayISO();
  const now = new Date();
  if (dashRange === "week") return { from: mondayOf(today), to: addDays(mondayOf(today), 6), label: "Αυτή την εβδομάδα" };
  if (dashRange === "month") return { from: iso(new Date(now.getFullYear(), now.getMonth(), 1)), to: iso(new Date(now.getFullYear(), now.getMonth() + 1, 0)), label: `${MONTHS[now.getMonth()]} ${now.getFullYear()}` };
  if (dashRange === "quarter") return { from: iso(new Date(now.getFullYear(), now.getMonth() - 2, 1)), to: iso(new Date(now.getFullYear(), now.getMonth() + 1, 0)), label: "Τελευταίοι 3 μήνες" };
  if (dashRange === "year") return { from: `${now.getFullYear()}-01-01`, to: `${now.getFullYear()}-12-31`, label: `Έτος ${now.getFullYear()}` };
  return { from: "0000-01-01", to: "9999-12-31", label: "Όλο το ιστορικό" };
}

function hbars(items, fmt) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return `<div class="hbars">${items.map((i) => `<div class="hbar">
      <span class="hb-label">${esc(i.label)}</span>
      <span class="hb-track"><span class="hb-fill" style="width:${((i.value / max) * 100).toFixed(1)}%;background:${i.color}"></span></span>
      <b>${fmt(i.value)}</b></div>`).join("")}</div>`;
}

function renderDashboard() {
  if (dashRange !== "month" && dashRange !== "year") dashRange = "month";
  const { from, to, label } = dashBounds();
  const inRange = state.appointments.filter((a) => a.date >= from && a.date <= to && a.status !== "postponed");
  const done = inRange.filter((a) => a.status === "done");
  const pend = inRange.filter((a) => a.status === "pending");
  const canc = inRange.filter((a) => a.status === "cancelled");
  const revenue = done.reduce((t, a) => t + amountOf(a), 0);
  const pendTotal = pend.reduce((t, a) => t + amountOf(a), 0);
  const catCount = {};
  inRange.filter((a) => a.status !== "cancelled").forEach((a) => { const k = a.service || "Άλλο"; catCount[k] = (catCount[k] || 0) + 1; });
  const catItems = Object.entries(catCount).sort((a, b) => b[1] - a[1]).map(([k, v], i) => ({ label: k, value: v, color: PALETTE[i % PALETTE.length] }));
  const revenueBy = state.customers.map((c) => ({ c, total: done.filter((a) => a.customerId === c.id).reduce((t, a) => t + amountOf(a), 0) }))
    .filter((x) => x.total > 0).sort((a, b) => b.total - a.total).slice(0, 3);
  const visits = done.length === 1 ? "1 επίσκεψη" : `${done.length} επισκέψεις`;
  const owed = pend.length === 1 ? "1 πληρωμή" : `${pend.length} πληρωμές`;
  const cancelBit = canc.length === 1 ? " · 1 ακύρωση" : canc.length ? ` · ${canc.length} ακυρώσεις` : "";
  const quiet = !done.length && !pend.length && !canc.length;

  viewEl.innerHTML = `<div class="row dash-head"><div><h2 class="section-label">ΣΤΑΤΙΣΤΙΚΑ</h2><p class="sub">${esc(label)}</p></div></div>
    <div class="fchips range-chips">${DASH_RANGES.map(([k, l]) => `<button type="button" class="fchip${dashRange === k ? " on" : ""}" data-action="dash-range" data-v="${k}">${l}</button>`).join("")}</div>
    <div class="kpis dash-kpis">
      ${kpi("Έσοδα", esc(euro(revenue)), "green", `${visits}${cancelBit}`)}
      ${kpi("Αναμένονται", esc(euro(pendTotal)), "orange", owed)}
    </div>
    ${catItems.length ? `<section class="panel"><h3>Κατηγορίες</h3>${hbars(catItems, (v) => String(v))}</section>` : ""}
    ${revenueBy.length ? `<section class="panel"><h3>Πελάτες</h3>${revenueBy.map(({ c, total }) => `<button type="button" class="person-row" data-action="customer" data-id="${esc(c.id)}"><span><strong>${esc(c.name)}</strong><small>${esc(areaOf(c.address))}</small></span><b class="money-pill">${esc(euro(total))}</b></button>`).join("")}</section>` : ""}
    ${quiet ? `<p class="empty">Δεν υπάρχουν επισκέψεις σε αυτή την περίοδο.</p>` : ""}`;
}
