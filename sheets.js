function field(label, name, value, extra = "") {
  return `<label>${label}<input name="${name}" value="${esc(value || "")}" ${extra}></label>`;
}
function checkField(name, label, checked, iconName) {
  return `<label class="check"><input type="checkbox" name="${name}" value="1"${checked ? " checked" : ""}><span class="box">${icon("check")}</span><span class="check-text">${featureIcon(iconName)}${label}</span></label>`;
}
function countInput(name, label, count, on) {
  return `<input class="count-input" name="${name}" inputmode="numeric" pattern="[0-9]*" maxlength="3" placeholder="0" aria-label="${label}" value="${esc(count || "")}"${on ? "" : " hidden"}>`;
}
function featureChecks(flags, count, floors) {
  const list = features();
  if (!list.length) return "";
  const extra = {
    manholes: countInput("manholeCount", "Πλήθος φρεατίων", count, flags.manholes),
    building: countInput("floorCount", "Πλήθος ορόφων", floors, flags.building)
  };
  return `<div class="check-group">${list.map((f) => (extra[f.id]
    ? `<div class="check-row">${checkField(`feat_${f.id}`, esc(f.label), flags[f.id], f.icon)}${extra[f.id]}</div>`
    : checkField(`feat_${f.id}`, esc(f.label), flags[f.id], f.icon))).join("")}</div>`;
}
function syncCountInput(form, inputName, boxName) {
  const input = form && form.elements[inputName];
  const box = form && form.elements[boxName];
  if (input) input.hidden = !(box && box.checked);
}
function syncManholeInput(form) {
  syncCountInput(form, "manholeCount", form && form.elements.feat_manholes ? "feat_manholes" : "manholes");
  syncCountInput(form, "floorCount", "feat_building");
}
function featureForm(id) {
  const f = id ? feature(id) : null;
  const current = f ? f.icon : "";
  openSheet(`<h2>${f ? "Διόρθωση επιλογής" : "Νέα επιλογή πελάτη"}</h2>
    <form class="form" id="feature-form" data-id="${esc(f ? f.id : "")}">
      <label>Όνομα<input name="label" value="${esc(f ? f.label : "")}" maxlength="40" required placeholder="π.χ. Έχει κήπο"></label>
      <div class="field-block"><span class="field-label">Εικονίδιο (αν θέλεις)</span>
        <div class="icon-pick">
          <label><input type="radio" name="icon" value=""${current ? "" : " checked"}><span class="none">Χωρίς</span></label>
          ${FEATURE_ICONS.map((name) => `<label><input type="radio" name="icon" value="${name}"${current === name ? " checked" : ""}><span>${icon(name)}</span></label>`).join("")}
        </div>
      </div>
      <button class="solid big" type="submit">Αποθήκευση</button>
    </form>`);
}

function apptSheet(id) {
  const appt = apptById(id);
  const person = appt && customer(appt.customerId);
  if (!appt || !person) return;
  const call = phoneLink(person.phone);
  const call2 = phoneLink(person.phone2);
  const moves = (appt.log || []).filter((item) => item.kind === "moved");
  const active = isActive(appt);
  const key = statusKey(appt);
  const manholes = has(appt.manholes) ? appt.manholes === "Ναι" : flagsOf(person).manholes;
  const fp = floorPriceText(appt, person);
  const money = amountOf(appt);
  const repeat = (REPEATS.find((r) => r[0] === appt.repeat) || [])[1];
  const lat = appt.lat || person.lat;
  const lng = appt.lng || person.lng;
  const payRows = (appt.status === "done" || appt.status === "pending")
    ? `<h3 class="sub-head">Πληρωμή</h3><dl class="kvs">
        ${kv("Ποσό", `<b>${esc(euro(money))}</b>`)}
        ${kv("Κατάσταση", appt.status === "done" ? `<span class="tag tone-green">Πληρώθηκε</span>` : `<span class="tag tone-orange">Αναμένεται</span>`)}
        ${kv("Τρόπος", appt.payMethod ? esc(PAY_METHODS[appt.payMethod]) : "")}
        ${kv("Σημείωση", has(appt.payNote) ? esc(appt.payNote) : "")}
      </dl>` : "";
  const cancelRows = appt.status === "cancelled" && appt.cancel
    ? `<h3 class="sub-head">Ακύρωση</h3><dl class="kvs">
        ${kv("Λόγος", esc(appt.cancel.label || ""))}
        ${kv("Σημείωση", has(appt.cancel.text) ? esc(appt.cancel.text) : "")}
      </dl>` : "";
  const postponedRows = appt.status === "postponed"
    ? `<h3 class="sub-head">Αναβολή</h3><dl class="kvs">${kv("Νέα ημερομηνία", appt.postponedTo ? esc(longDate(appt.postponedTo)) : "")}${kv("Λόγος", has(appt.postponeReason) ? esc(appt.postponeReason) : "")}</dl>` : "";
  const sms = person.phone ? smsHref([person.phone], "") : "";
  const payText = appt.status === "done" ? (appt.payMethod ? `Πληρώθηκε · ${PAY_METHODS[appt.payMethod]}` : "Ολοκληρώθηκε")
    : appt.status === "pending" ? "Αναμένεται"
    : "Δεν έχει γίνει ακόμα";
  openSheet(`<div class="appt-view-bar">
      <button class="icon-btn" type="button" data-action="close" aria-label="Πίσω">${icon("chevL")}</button>
      <h2>Ραντεβού</h2>
      <button class="icon-btn" type="button" data-action="edit-appt" data-id="${esc(appt.id)}" aria-label="Διόρθωση">${icon("edit")}</button>
    </div>
    <h3 class="appt-view-name">${esc(person.name)}</h3>
    <p class="sub">${esc(longDate(appt.date))} · ${esc(appt.time)}${appt.duration ? ` · ${esc(appt.duration)}` : ""}</p>
    <div class="appt-view-acts">
      ${call ? `<a class="ghost" href="${esc(call)}">${icon("phone")}Κλήση</a>` : ""}
      ${sms ? `<a class="ghost" href="${esc(sms)}">${icon("msg")}SMS</a>` : ""}
    </div>
    ${flagsHTML(person, manholes, manholeCountOf(person, appt), floorCountOf(person, appt))}
    <dl class="kvs appt-view-kvs">
      ${kv("Υπηρεσία", has(appt.service) ? esc(appt.service) : "")}
      ${kv("Κατάσταση", statusTag(appt))}
      ${kv("Τιμή", `<b>${esc(euro(money))}</b>`)}
      ${kv("Πληρωμή", `<span class="${appt.status === "done" ? "pay-ok" : ""}">${esc(payText)}</span>`)}
      ${kv("Διεύθυνση", person.address ? `<a href="${esc(mapsLink(placeTarget(appt, person)))}" target="_blank" rel="noopener noreferrer">${esc(person.address)}</a>` : "")}
      ${kv("Περιοχή", has(areaOf(person.address)) ? esc(areaOf(person.address)) : "")}
      ${kv("Όροφος", has(appt.floor) ? esc(appt.floor) : "")}
      ${kv("Χρέωση ανά όροφο", fp ? `<b>${esc(fp)}</b>` : "")}
      ${kv("Πλήθος διαμερισμάτων", has(person.apartments) ? esc(person.apartments) : "")}
      ${kv("Τηλέφωνο", call ? `<a href="${esc(call)}">${esc(person.phone)}</a>` : "")}
      ${kv("Τηλέφωνο 2", call2 ? `<a href="${esc(call2)}">${esc(person.phone2)}</a>` : "")}
      ${kv("Τελευταία φορά", person.lastDate ? esc(longDate(person.lastDate)) : "")}
      ${kv("Επανάληψη", repeat && appt.repeat ? `<span class="tag tone-teal">${esc(repeat)}</span>` : "")}
      ${kv("Σημειώσεις", has(appt.notes || person.notes) ? esc(appt.notes || person.notes) : "")}
      ${moves.length ? kv("Μεταφορές", moves.map((item) => `Από ${esc(longDate(item.from))} στις ${esc(longDate(item.to))}`).join("<br>")) : ""}
    </dl>
    ${lat ? `<iframe class="map-frame" title="Google Maps" src="${esc(embedSrc(lat, lng))}"></iframe>` : `<p class="note">Η τοποθεσία είναι προσεγγιστική. Πάτα το μολύβι για να βάλεις την ακριβή διεύθυνση.</p>`}
    ${payRows}${cancelRows}${postponedRows}
    ${active ? `<form class="form move-form" id="move-form" data-id="${esc(appt.id)}">
      <label>Αλλαγή ημερομηνίας ${dayHint(appt.date)}<input type="date" name="date" value="${esc(appt.date)}" min="${esc(todayISO())}" required></label>
      <button class="ghost" type="submit">Μεταφορά σε αυτή την ημέρα</button>
    </form>` : ""}
    ${active ? `<div class="appt-view-foot">
      <button class="solid${key === "due" ? " glow" : ""}" type="button" data-action="outcome" data-id="${esc(appt.id)}">${icon("check")}${key === "due" ? "Πώς πήγε;" : "Ολοκλήρωση"}</button>
      <button class="ghost danger" type="button" data-action="outcome-no" data-id="${esc(appt.id)}">${icon("x")}Ακύρωση</button>
    </div>` : ""}
    <div class="actions">
      ${appt.status === "pending" ? `<button class="solid orange" type="button" data-action="outcome" data-id="${esc(appt.id)}">${icon("cash")}Πληρώθηκε</button>` : ""}
      <a class="ghost" href="${esc(mapsLink(placeTarget(appt, person)))}" target="_blank" rel="noopener noreferrer">${icon("pin")}${lat ? "Πλοήγηση" : "Χάρτης"}</a>
      ${active ? `<button class="ghost" type="button" data-action="phone-remind" data-id="${esc(appt.id)}">${icon("calplus")}Στο ημερολόγιο</button>` : ""}
      <button class="ghost" type="button" data-action="edit-appt" data-id="${esc(appt.id)}">${icon("edit")}Διόρθωση</button>
      <button class="ghost" type="button" data-action="repeat-appt" data-id="${esc(appt.id)}">${icon("repeat")}Νέο ραντεβού σαν αυτό</button>
      ${active ? "" : `<button class="text-btn" type="button" data-action="restore-appt" data-id="${esc(appt.id)}">Επαναφορά στο πρόγραμμα</button>`}
      <button class="text-btn danger" type="button" data-action="delete-appt" data-id="${esc(appt.id)}">Διαγραφή</button>
    </div>`, "appt-view");
}

function outcomeSheet(id, mode) {
  const appt = apptById(id);
  const person = appt && customer(appt.customerId);
  if (!appt || !person) return;
  const awaiting = appt.status === "pending";
  mode = awaiting ? "pay" : (mode || "paid");
  const amount = amountOf(appt);
  const choices = (name, current) => Object.entries(PAY_METHODS).map(([value, label]) =>
    `<label class="choice big"><input type="radio" name="${name}" value="${value}"${value === current ? " checked" : ""}><span>${icon(value)}${label}</span></label>`).join("");
  const tabs = [
    ["paid", "Επιτυχής · πληρώθηκε", "check", "green"],
    ["pending", "Έγινε · αναμένω πληρωμή", "hourglass", "orange"],
    ["postpone", "Αναβλήθηκε", "repeat", "violet"],
    ["cancel", "Ακυρώθηκε", "x", "red"]
  ];
  const tabsHTML = awaiting ? "" : `<div class="outcome-tabs">${tabs.map(([m, label, ic, tone]) => `<button type="button" class="otab tone-${tone}${m === mode ? " on" : ""}" data-action="outcome-tab" data-id="${esc(id)}" data-v="${m}">${icon(ic)}<span>${label}</span></button>`).join("")}</div>`;
  let panel = "";
  if (mode === "paid" || mode === "pay") {
    panel = `<form class="form" id="outcome-form" data-id="${esc(id)}" data-mode="${mode}">
      <div class="choices">${choices("method", appt.payMethod || "cash")}</div>
      <label>Ποσό που πληρώθηκε (€)<input type="number" name="amount" inputmode="decimal" step="0.5" min="0" value="${amount || ""}" required></label>
      <button class="solid" type="submit">${mode === "pay" ? "Πληρώθηκε" : "Ολοκληρώθηκε επιτυχώς"}</button>
    </form>`;
  } else if (mode === "pending") {
    panel = `<form class="form" id="outcome-form" data-id="${esc(id)}" data-mode="pending">
      <p class="note">Η δουλειά έγινε αλλά δεν πληρώθηκε ακόμα. Θα μπει στο κουτί «Αναμένονται πληρωμές».</p>
      <label>Ποσό που περιμένεις (€)<input type="number" name="amount" inputmode="decimal" step="0.5" min="0" value="${amount || ""}" required></label>
      <label>Σημείωση<input name="note" placeholder="π.χ. θα το στείλει με έμβασμα"></label>
      <button class="solid orange" type="submit">Ολοκληρώθηκε, περιμένω πληρωμή</button>
    </form>`;
  } else if (mode === "postpone") {
    panel = `<form class="form" id="outcome-form" data-id="${esc(id)}" data-mode="postpone">
      <label>Νέα ημερομηνία ${dayHint(addDays(appt.date, 1) < todayISO() ? todayISO() : addDays(appt.date, 1))}<input type="date" name="date" value="${esc(addDays(appt.date, 1) < todayISO() ? todayISO() : addDays(appt.date, 1))}" min="${esc(todayISO())}" required></label>
      <label>Ώρα<input type="time" name="time" value="${esc(appt.time)}" required></label>
      <label>Λόγος αναβολής<input name="reason" placeholder="π.χ. δεν ήταν στο σπίτι"></label>
      <button class="solid violet" type="submit">Αναβολή και νέο ραντεβού</button>
    </form>`;
  } else {
    panel = `<form class="form" id="outcome-form" data-id="${esc(id)}" data-mode="cancel">
      <div class="reasons">${CANCEL_REASONS.map((r, i) => `<label class="choice reason"><input type="radio" name="reason" value="${r.id}"${i === 0 ? " checked" : ""}><span>${esc(r.label)}</span></label>`).join("")}</div>
      <label>Σημείωση ή λόγος που σου είπαν<input name="text" placeholder="Γράψε εδώ όποιον λόγο σου είπαν" id="cancel-text"></label>
      <p class="note">Οι ακυρώσεις του πελάτη μετράνε στη βαθμολογία του. Η κακοκαιρία και τα δικά μου προβλήματα δεν μετράνε.</p>
      <button class="solid danger-solid" type="submit">Ακύρωση ραντεβού</button>
    </form>`;
  }
  openSheet(`<h2>${awaiting ? "Εκκρεμής πληρωμή" : "Πώς πήγε;"}</h2>
    <p class="sub sheet-sub">${esc(person.name)} · ${esc(longDate(appt.date))} · ${esc(appt.time)}</p>
    ${tabsHTML}${panel}`);
}

function customerSheet(id) {
  const person = customer(id);
  if (!person) return;
  const call = phoneLink(person.phone);
  const call2 = phoneLink(person.phone2);
  const history = state.appointments.filter((a) => a.customerId === person.id).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const cats = customerCategories(person);
  const fp = floorPriceText(null, person);
  const owed = history.filter((a) => a.status === "pending").reduce((t, a) => t + amountOf(a), 0);
  const total = history.filter((a) => a.status === "done").reduce((t, a) => t + amountOf(a), 0);
  openSheet(`<div class="sheet-head"><div><h2>${esc(person.name)}</h2><p class="sub">${esc(areaOf(person.address))}</p></div><span class="badges">${newBadge(person)}</span></div>
    ${flagsHTML(person)}
    <dl class="kvs">
      ${kv("Διεύθυνση", `<a href="${esc(mapsLink(person))}" target="_blank" rel="noopener noreferrer">${esc(person.address)}</a>`)}
      ${kv("Κατηγορίες", cats.length ? cats.map((c) => `<span class="chip">${esc(c)}</span>`).join(" ") : "")}
      ${kv("Χρέωση ανά όροφο", fp ? `<b>${esc(fp)}</b>` : "")}
      ${kv("Κόστος συνολικό ή ανά όροφο", has(person.cost) ? esc(person.cost) : "")}
      ${kv("Πλήθος διαμερισμάτων", has(person.apartments) ? esc(person.apartments) : "")}
      ${kv("Τηλέφωνο", call ? `<a href="${esc(call)}">${esc(person.phone)}</a>` : "")}
      ${kv("Τηλέφωνο 2", call2 ? `<a href="${esc(call2)}">${esc(person.phone2)}</a>` : "")}
      ${kv("Τελευταία απολύμανση", person.lastDate ? esc(longDate(person.lastDate)) : "")}
      ${kv("Είδος εντόμου / τρωκτικού", has(person.pest) ? esc(person.pest) : "")}
      ${kv("Έχει πληρώσει συνολικά", total ? `<b>${esc(euro(total))}</b>` : "")}
      ${kv("Οφείλει", owed ? `<b class="owed">${esc(euro(owed))}</b>` : "")}
      ${kv("Σημειώσεις τεχνικού", has(person.notes) ? esc(person.notes) : "")}
    </dl>
    ${person.lat
      ? `<iframe class="map-frame" title="Google Maps" src="${esc(embedSrc(person.lat, person.lng))}"></iframe>`
      : `<p class="note">Η τοποθεσία είναι προσεγγιστική, από τη διεύθυνση. Πάτα «Διόρθωση» για να βάλεις το ακριβές σημείο.</p>`}
    <div class="actions">
      <button class="solid" type="button" data-action="appt-for" data-id="${esc(person.id)}">${icon("plus")}Νέο ραντεβού</button>
      ${call2 ? `<button class="ghost" type="button" data-action="pick-phone" data-id="${esc(person.id)}" data-v="call">${icon("phone")}Κλήση</button>` : call ? `<a class="ghost" href="${esc(call)}">${icon("phone")}Κλήση</a>` : ""}
      <button class="ghost" type="button" data-action="msg-customer" data-id="${esc(person.id)}">${icon("msg")}Μήνυμα</button>
      <button class="ghost" type="button" data-action="edit-customer" data-id="${esc(person.id)}">Διόρθωση</button>
      <button class="ghost" type="button" data-action="save-contact" data-id="${esc(person.id)}">${icon("user")}Στις επαφές</button>
      <button class="ghost danger" type="button" data-action="delete-customer" data-id="${esc(person.id)}">${icon("trash")}Διαγραφή</button>
    </div>
    <h2 class="section-label">Ιστορικό πελάτη</h2>
    <div class="stack">${history.map((a) => cardHTML(a, { date: true })).join("") || emptyBox("Δεν υπάρχει καμία επίσκεψη ακόμα.")}</div>`);
}

function locationFields(record) {
  const locked = record.lat && record.lng;
  return `<div class="map-pick" data-address="${esc(record.address || "")}">
      <iframe class="map-frame" id="map-frame" title="Google Maps" src="${esc(embedSrc(record.lat, record.lng, record.address))}"></iframe>
      <p class="map-status${locked ? " ok" : ""}" id="map-status">${locked ? (record.mapsUrl ? "Το σημείο είναι κλειδωμένο." : "Βρέθηκε αυτόματα από τη διεύθυνση.") : ""}</p>
      <a class="ghost map-open" id="open-gmaps" href="${esc(mapsLink(record))}" target="_blank" rel="noopener noreferrer">Άνοιγμα στο Google Maps</a>
      <details class="map-manual"${record.mapsUrl ? " open" : ""}>
        <summary>Διόρθωση σημείου με σύνδεσμο</summary>
        <label>Σύνδεσμος Google Maps
          <input name="mapsUrl" id="maps-url" value="${esc(record.mapsUrl || "")}" placeholder="Επικόλληση πλήρους συνδέσμου">
        </label>
      </details>
      <input type="hidden" name="lat" id="map-lat" value="${esc(record.lat || "")}" data-auto="${locked && !record.mapsUrl ? "1" : "0"}">
      <input type="hidden" name="lng" id="map-lng" value="${esc(record.lng || "")}">
    </div>`;
}
function categoryChoices(selected) {
  const set = new Set(selected || []);
  return `<div class="choices wrap">${categories().map((c) => `<label class="choice"><input type="checkbox" name="categories" value="${esc(c)}"${set.has(c) ? " checked" : ""}><span>${esc(c)}</span></label>`).join("")}</div>`;
}
let returnAppt = null;

function nameParts(c) {
  const source = c || {};
  if (source.firstName || source.lastName) return { firstName: source.firstName || "", lastName: source.lastName || "" };
  const parts = String(source.name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return { firstName: "", lastName: "" };
  if (parts.length === 1) return { firstName: parts[0], lastName: "" };
  return { firstName: parts.slice(0, -1).join(" "), lastName: parts[parts.length - 1] };
}
function customerNames(form) {
  if (form.elements.firstName) {
    const firstName = String(form.elements.firstName.value || "").trim();
    const lastName = String(form.elements.lastName ? form.elements.lastName.value : "").trim();
    return { firstName, lastName, name: [firstName, lastName].filter(Boolean).join(" ") };
  }
  const name = String(form.elements.name ? form.elements.name.value : "").trim();
  return { ...nameParts({ name }), name };
}
function quickCustomerForm(prefill) {
  const c = prefill || {};
  const parts = nameParts(c);
  const extraOpen = Boolean(c.phone || c.phone2 || c.notes);
  openSheet(`<h2>Νέος πελάτης</h2>
    <p class="note">Βάλε όσα ξέρεις. Τα υπόλοιπα μπαίνουν μετά στην καρτέλα του.</p>
    <form class="form appt-form" id="customer-form" data-id="" data-return="1" data-quick="1">
      <div class="appt-grid">
        ${field("Όνομα", "firstName", parts.firstName, 'placeholder="Όνομα"')}
        ${field("Επώνυμο", "lastName", parts.lastName, 'placeholder="Επώνυμο"')}
      </div>
      <label>Τοποθεσία<input name="address" value="${esc(c.address || "")}" placeholder="Περιοχή ή διεύθυνση"></label>
      <button class="more-toggle" type="button" data-action="toggle-more" data-box="cust-extra" aria-expanded="${extraOpen ? "true" : "false"}">${extraOpen ? "Λιγότερα" : "Περισσότερα"}</button>
      <div id="cust-extra"${extraOpen ? "" : " hidden"}>
        <div class="appt-grid">
          ${field("Τηλέφωνο", "phone", c.phone, 'inputmode="tel" placeholder="Αν το έχεις"')}
          ${field("Τηλέφωνο 2", "phone2", c.phone2, 'inputmode="tel"')}
        </div>
        ${featureChecks({}, "", "")}
        <div class="field-block"><span class="field-label">Κατηγορίες εργασίας</span>${categoryChoices(c.categories || [])}</div>
        <label>Σημειώσεις τεχνικού<textarea name="notes">${esc(c.notes || "")}</textarea></label>
      </div>
      <button class="solid big" type="submit">Αποθήκευση</button>
    </form>`);
}
function customerForm(person, opts = {}) {
  if (opts.quick) {
    quickCustomerForm(opts.prefill || {});
    return;
  }
  const c = person || opts.prefill || {};
  const parts = nameParts(c);
  const flags = person ? flagsOf(person) : { building: true, apartments: false, manholes: false };
  const extraOpen = Boolean(person && (c.apartments || c.floorPrice || c.cost || c.lastDate || c.pest || c.notes));
  const must = person ? "" : " required";
  openSheet(`<h2>${person ? "Διόρθωση πελάτη" : "Νέος πελάτης"}</h2>
    <form class="form" id="customer-form" data-id="${esc(person ? person.id : "")}"${opts.returnToAppt ? ' data-return="1"' : ""}>
      <div class="appt-grid">
        ${field("Όνομα", "firstName", parts.firstName)}
        ${field("Επώνυμο", "lastName", parts.lastName)}
      </div>
      <label>Διεύθυνση<input name="address" id="map-address" value="${esc(c.address || "")}"${must}></label>
      ${locationFields(c)}
      ${featureChecks(flags, c.manholeCount, c.floorCount)}
      <div class="field-block"><span class="field-label">Κατηγορίες εργασίας</span>${categoryChoices(customerCategories(c))}</div>
      <div class="appt-grid">
        ${field("Τηλέφωνο", "phone", c.phone, `inputmode="tel"${must}`)}
        ${field("Τηλέφωνο 2", "phone2", c.phone2, 'inputmode="tel"')}
      </div>
      <button class="more-toggle" type="button" data-action="toggle-more" data-box="cust-extra" aria-expanded="${extraOpen ? "true" : "false"}">${extraOpen ? "Λιγότερα" : "Περισσότερα"}</button>
      <div id="cust-extra"${extraOpen ? "" : " hidden"}>
        <div class="appt-grid">
          ${field("Πλήθος διαμερισμάτων", "apartments", c.apartments)}
          ${field("Χρέωση ανά όροφο (€)", "floorPrice", c.floorPrice, 'inputmode="decimal" placeholder="π.χ. 15"')}
        </div>
        <div class="appt-grid">
          ${field("Κόστος", "cost", c.cost, 'placeholder="π.χ. 45€ + 15€ τζελ"')}
          <label>Τελευταία απολύμανση<input type="date" name="lastDate" value="${esc(c.lastDate || "")}"></label>
        </div>
        ${field("Είδος εντόμου / τρωκτικού", "pest", c.pest)}
        <label>Σημειώσεις τεχνικού<textarea name="notes">${esc(c.notes || "")}</textarea></label>
      </div>
      ${person ? "" : `<div class="check-group"${isAndroid() ? "" : " hidden"}>${checkField("alsoContact", "Και στις επαφές του κινητού", false, "user")}</div>`}
      <button class="solid big" type="submit">Αποθήκευση</button>
    </form>
    ${person ? `<div class="danger-zone"><button class="ghost danger" type="button" data-action="delete-customer" data-id="${esc(c.id)}">${icon("trash")}Διαγραφή πελάτη</button></div>` : ""}`);
  if (!c.lat && c.address) autoLocateSoon();
}

function apptLocation(person, appt) {
  if (!person) return `<div id="appt-loc"></div>`;
  const record = {
    address: person.address,
    lat: (appt && appt.lat) || person.lat,
    lng: (appt && appt.lng) || person.lng,
    mapsUrl: person.mapsUrl
  };
  return `<div id="appt-loc">
    <label class="bare"><span class="sr">Διεύθυνση</span><input name="address" id="map-address" aria-label="Διεύθυνση" value="${esc(person.address || "")}" placeholder="Ακριβής διεύθυνση"></label>
    ${locationFields(record)}
  </div>`;
}
function customerOptionsHTML(q, selectedId) {
  const matches = state.customers.filter((c) => matchesText(`${c.name} ${c.address} ${c.phone} ${c.phone2 || ""}`, q));
  const addBtn = `<button type="button" class="picker-add" data-action="add-customer-from-appt" data-q="${esc(String(q || "").trim())}">${icon("plus")}<span>Προσθήκη νέου πελάτη${has(q) ? `: «${esc(String(q).trim())}»` : ""}</span></button>`;
  if (!matches.length) return `<p class="picker-empty">Δεν βρέθηκε πελάτης.</p>${addBtn}`;
  return matches.map((c) => `<button type="button" class="picker-item${c.id === selectedId ? " selected" : ""}" data-action="pick-customer" data-id="${esc(c.id)}">
      <strong>${esc(c.name)}</strong>
      <span>${esc([c.address, c.phone].filter(Boolean).join(" · "))}</span>
    </button>`).join("") + addBtn;
}
function newCustomerFromAppt(q) {
  const form = document.getElementById("appt-form");
  returnAppt = form ? formData(form) : null;
  if (returnAppt) ['customerId', 'lat', 'lng', 'mapsUrl'].forEach((k) => delete returnAppt[k]);
  const text = String(q || "").trim();
  const isPhone = /^[\d\s+()-]{6,}$/.test(text);
  customerForm(null, { quick: true, prefill: isPhone ? { phone: text } : { name: text } });
}
function backToApptWith(customerId) {
  const prefill = returnAppt || {};
  returnAppt = null;
  apptForm(null, { prefill, override: { customerId } });
}
function customerPicker(person) {
  return `<div class="picker" id="cust-picker">
      <label class="sr" for="cust-search">Πελάτης</label>
      <input type="hidden" name="customerId" id="cust-id" value="${esc(person ? person.id : "")}">
      <input type="search" class="picker-input" id="cust-search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="Πελάτης: όνομα, διεύθυνση, τηλ." value="${esc(person ? person.name : "")}">
      <div class="picker-list" id="cust-list" role="listbox" hidden></div>
      <p class="map-status bad" id="cust-error" hidden>Διάλεξε πελάτη από τη λίστα.</p>
    </div>`;
}
function agendaHTML(date, time, duration, excludeId) {
  const list = dayAgenda(date, excludeId);
  const clash = findClash(date, time, duration, excludeId);
  if (clash) return `<p class="clash-msg">${icon("x")}${esc(clashText(clash))}</p>`;
  if (!list.length) return `<p class="ag-line">Ελεύθερη μέρα</p>`;
  return `<p class="ag-line">${list.length} ${list.length === 1 ? "ραντεβού" : "ραντεβού"} αυτή τη μέρα</p>`;
}
const DURATIONS = ["30 λεπτά", "45 λεπτά", "1 ώρα", "1 ώρα και 30 λεπτά", "2 ώρες"];
function durationField(value) {
  const current = value || "45 λεπτά";
  const options = DURATIONS.includes(current) ? DURATIONS : [current, ...DURATIONS];
  return `<label class="bare"><span class="sr">Χρόνος</span><select name="duration" aria-label="Χρόνος">${options.map((d) => `<option${d === current ? " selected" : ""}>${esc(d)}</option>`).join("")}</select></label>`;
}
function refreshAgenda() {
  const form = document.getElementById("appt-form");
  const box = document.getElementById("day-agenda");
  if (!form || !box) return;
  box.innerHTML = agendaHTML(form.elements.date.value, form.elements.time.value, form.elements.duration.value, form.dataset.id);
}
function autoLocateSoon() {
  setTimeout(() => { if (typeof scheduleMapAddress === "function") scheduleMapAddress(); }, 60);
}
function apptForm(appt, opts = {}) {
  const base = appt || opts.prefill || {};
  const a = {
    date: opts.date || picked || todayISO(),
    time: "09:00",
    service: categories()[0],
    customerId: opts.customerId || "",
    repeat: "",
    ...base,
    ...(opts.override || {})
  };
  if (!appt && a.date < todayISO()) a.date = todayISO();
  if (!a.duration) a.duration = "45 λεπτά";
  const person = customer(a.customerId);
  const flags = person ? flagsOf(person) : {};
  if (has(a.manholes)) flags.manholes = a.manholes === "Ναι";
  const services = [...new Set([...categories(), a.service].filter(Boolean))];
  const extraOpen = Boolean(appt);
  openSheet(`<h2>${appt ? "Διόρθωση ραντεβού" : "Νέο ραντεβού"}</h2>
    ${opts.banner ? `<p class="banner">${icon("repeat")}${esc(opts.banner)}</p>` : ""}
    <form class="form appt-form" id="appt-form" data-id="${esc(appt ? appt.id : "")}" data-from="${esc(opts.fromId || "")}">
      ${customerPicker(person)}
      <div class="appt-grid">
        <label class="bare"><span class="sr">Ημερομηνία</span><input type="date" name="date" aria-label="Ημερομηνία" value="${esc(a.date)}"${appt ? "" : ` min="${esc(todayISO())}"`} required></label>
        <label class="bare"><span class="sr">Ώρα</span><input type="time" name="time" aria-label="Ώρα" value="${esc(a.time)}" required></label>
      </div>
      <div class="day-agenda" id="day-agenda">${agendaHTML(a.date, a.time, a.duration, appt ? appt.id : "")}</div>
      <div class="appt-grid">
        <label class="bare"><span class="sr">Κατηγορία</span><select name="service" aria-label="Κατηγορία">${services.map((s) => `<option ${a.service === s ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></label>
        ${durationField(a.duration)}
      </div>
      <button class="more-toggle" type="button" data-action="toggle-more" data-box="appt-extra" aria-expanded="${extraOpen ? "true" : "false"}">${extraOpen ? "Λιγότερα" : "Περισσότερα"}</button>
      <div id="appt-extra"${extraOpen ? "" : " hidden"}>
        ${featureChecks(flags, manholeCountOf(person, a), floorCountOf(person, a))}
        ${apptLocation(person, appt)}
        <div class="appt-grid">
          <label class="bare"><span class="sr">Όροφος</span><input name="floor" aria-label="Όροφος" value="${esc(a.floor || "")}" placeholder="Όροφος"></label>
          <label class="bare"><span class="sr">Χρέωση ανά όροφο</span><input name="floorPrice" aria-label="Χρέωση ανά όροφο" inputmode="decimal" value="${esc(a.floorPrice ?? (person && person.floorPrice) ?? "")}" placeholder="€ ανά όροφο"></label>
        </div>
        <label class="bare"><span class="sr">Επανάληψη</span><select name="repeat" aria-label="Επανάληψη">${REPEATS.map(([v, l]) => `<option value="${v}"${a.repeat === v ? " selected" : ""}>${l}</option>`).join("")}</select></label>
        <label class="bare"><span class="sr">Σημειώσεις</span><textarea name="notes" aria-label="Σημειώσεις" placeholder="Σημειώσεις" rows="2">${esc(a.notes || "")}</textarea></label>
      </div>
      <div class="appt-save">
        <label class="bare"><span class="sr">Κόστος</span><input name="cost" aria-label="Κόστος" value="${esc(a.cost || "")}" placeholder="Κόστος €"></label>
        <button class="solid" type="submit">Αποθήκευση</button>
      </div>
    </form>`);
  if (person && !person.lat) autoLocateSoon();
}
function repeatAppt(id) {
  const from = apptById(id);
  if (!from) return;
  const next = from.repeat ? addInterval(from.date, from.repeat) : addInterval(from.date, "m1");
  const today = todayISO();
  apptForm(null, {
    customerId: from.customerId,
    fromId: from.id,
    prefill: { ...from, notes: from.notes || "" },
    override: { date: next < today ? today : next, time: from.time },
    banner: `Έτοιμο από την επίσκεψη της ${longDate(from.date)}. Άλλαξε ημερομηνία ή ώρα αν χρειάζεται.`
  });
}

function pickerParts() {
  return {
    input: document.getElementById("cust-search"),
    id: document.getElementById("cust-id"),
    list: document.getElementById("cust-list"),
    error: document.getElementById("cust-error")
  };
}
function openPicker(q) {
  const { input, id, list } = pickerParts();
  if (!list) return;
  list.innerHTML = customerOptionsHTML(q, id.value);
  list.hidden = false;
  const selected = list.querySelector(".selected");
  if (selected && !q) list.scrollTop = selected.offsetTop - 8;
  if (input) input.setAttribute("aria-expanded", "true");
}
function closePicker() {
  const { input, id, list } = pickerParts();
  if (!list || list.hidden) return;
  list.hidden = true;
  const chosen = customer(id.value);
  input.value = chosen ? chosen.name : "";
}
function choosePicker(customerId) {
  const { input, id, list, error } = pickerParts();
  const chosen = customer(customerId);
  if (!chosen || !id) return;
  id.value = chosen.id;
  input.value = chosen.name;
  list.hidden = true;
  error.hidden = true;
  id.dispatchEvent(new Event("change", { bubbles: true }));
}
function applyCustomerDefaults(person) {
  const form = document.getElementById("appt-form");
  if (!form || form.dataset.id || !person) return;
  const set = (name, value) => {
    const el = form.elements[name];
    if (el && !el.value && has(value)) el.value = value;
  };
  set("cost", person.cost);
  set("floorPrice", person.floorPrice);
  const cats = customerCategories(person);
  if (cats.length && form.elements.service && [...form.elements.service.options].some((o) => o.value === cats[0])) form.elements.service.value = cats[0];
  const flags = flagsOf(person);
  features().forEach((f) => {
    const box = form.elements[`feat_${f.id}`];
    if (box) box.checked = Boolean(flags[f.id]);
  });
  if (form.elements.manholeCount && !form.elements.manholeCount.value && has(person.manholeCount)) form.elements.manholeCount.value = person.manholeCount;
  if (form.elements.floorCount && !form.elements.floorCount.value && has(person.floorCount)) form.elements.floorCount.value = person.floorCount;
  syncManholeInput(form);
}

function notesSheet() {
  const items = state.notifications;
  openSheet(`<h2>Ειδοποιήσεις</h2>
    ${items.length ? `<div class="actions notes-top"><button class="ghost danger" type="button" data-action="notes-clear">${icon("trash")}Εκκαθάριση όλων</button></div>` : ""}
    <div id="notes-list">${items.map((n) => `<article class="notice ${n.read ? "read" : ""}">
      <div class="notice-main${n.apptId ? " click" : ""}"${n.apptId ? ` data-action="appt" data-id="${esc(n.apptId)}"` : ""}><strong>${esc(n.title)}</strong><span class="sub">${esc(n.body)}</span><small>${esc(new Date(n.at).toLocaleString("el-GR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</small></div>
      <button class="notice-x" type="button" data-action="note-delete" data-id="${esc(n.id)}" aria-label="Διαγραφή ειδοποίησης">${icon("trash")}</button>
    </article>`).join("") || '<p class="empty">Δεν υπάρχουν ειδοποιήσεις.</p>'}</div>`);
  state.notifications.forEach((n) => { n.read = true; });
  persist();
  paintBadge();
}

function loveSheet() {
  openSheet(`<div class="love">
      <div class="love-photo"><img src="assets/lina.jpg" alt="Lina" onerror="this.parentNode.classList.add('nophoto');this.remove()"><span class="love-heart">${icon("heart")}</span></div>
      <h2>Σε λατρεύω έρωτα της ζωής μου</h2>
      <p class="love-sign">Το γυναικάκι σου</p>
      <div class="hearts" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="--i:${i}">${icon("heart")}</i>`).join("")}</div>
    </div>`, "love-sheet");
}

function phoneSheet(id, mode) {
  const person = customer(id);
  if (!person) return;
  const numbers = [person.phone, person.phone2].filter((n) => phoneLink(n));
  const sms = mode === "sms";
  openSheet(`<h2>${sms ? "Μήνυμα σε" : "Κλήση σε"} ${esc(person.name)}</h2>
    <div class="phone-choice">${numbers.map((n) => `<a class="solid big" href="${esc(sms ? smsHref([n], "") : phoneLink(n))}">${icon(sms ? "msg" : "phone")}${esc(n)}</a>`).join("")}</div>`);
}
