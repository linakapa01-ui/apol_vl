function vcardValue(value) {
  return String(value || "").replace(/[\r\n]+/g, " ").replace(/[,;\\]/g, "\\$&");
}
function isAndroid() {
  return /Android/i.test(navigator.userAgent || "");
}
function androidContactUrl(person) {
  const extra = (key, value) => {
    const clean = String(value || "").replace(/[\r\n]+/g, " ").trim();
    return clean ? `S.${key}=${encodeURIComponent(clean)}` : "";
  };
  const parts = [
    "action=android.intent.action.INSERT",
    "type=vnd.android.cursor.dir/contact",
    extra("name", person.name),
    extra("phone", person.phone),
    person.phone ? "i.phone_type=2" : "",
    extra("secondary_phone", person.phone2),
    person.phone2 ? "i.secondary_phone_type=2" : "",
    extra("postal", person.address)
  ].filter(Boolean);
  return `intent:#Intent;${parts.join(";")};end`;
}
function openAndroidContact(person) {
  if (!isAndroid()) return false;
  const link = document.createElement("a");
  link.href = androidContactUrl(person);
  if (!/^intent:/i.test(link.href)) return false;
  link.click();
  return true;
}
async function saveToContacts(person) {
  if (!person) return;
  if (openAndroidContact(person)) return;
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `FN:${vcardValue(person.name)}`, `N:${vcardValue(person.name)};;;;`];
  if (person.phone) lines.push(`TEL;TYPE=CELL:${vcardValue(person.phone)}`);
  if (person.phone2) lines.push(`TEL;TYPE=CELL:${vcardValue(person.phone2)}`);
  if (person.address) lines.push(`ADR;TYPE=HOME:;;${vcardValue(person.address)};;;;`);
  lines.push("END:VCARD");
  const file = new File([lines.join("\r\n")], `${person.name || "πελάτης"}.vcf`, { type: "text/vcard" });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: person.name });
      return;
    }
  } catch (err) {
    if (err && err.name === "AbortError") return;
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  toast("Άνοιξε το αρχείο και πάτα προσθήκη στις επαφές.");
}
function toast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 3200);
}
function isTyping() {
  const el = document.activeElement;
  return Boolean(el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && viewEl.contains(el));
}
function rerenderSafely() {
  if (!sheetEl.hidden || isTyping()) {
    renderLater = true;
    return;
  }
  render();
}

function afterSave(date) {
  picked = date;
  weekStart = mondayOf(date);
  closeSheet();
  view = date === todayISO() ? "home" : "week";
  render();
}

document.getElementById("theme").addEventListener("click", () => {
  state.theme = state.theme === "dark" ? "light" : "dark";
  persist();
  applyTheme();
  render();
});
document.getElementById("bell").addEventListener("click", notesSheet);

const READONLY_MESSAGE = "Ο λογαριασμός σου είναι μόνο για προβολή. Δεν μπορείς να αλλάξεις δεδομένα.";
// Ενέργειες που αλλάζουν δεδομένα. Για όσους έχουν ρόλο «μόνο προβολή» μπλοκάρονται.
const WRITE_ACTIONS = new Set([
  "new-customer", "import-contacts", "imp-device", "imp-file", "imp-confirm", "edit-customer",
  "new-appt", "new-appt-day", "appt-for", "edit-appt", "repeat-appt", "restore-appt",
  "delete-appt", "delete-customer", "outcome", "outcome-no", "outcome-tab",
  "add-customer-from-appt", "tpl-new", "tpl-edit", "tpl-delete", "ph-insert", "feat-add", "feat-edit", "feat-delete",
  "cat-remove", "logo-reset"
]);

document.body.addEventListener("click", (event) => {
  const daySummary = event.target.closest(".day-acc > summary");
  if (daySummary) {
    event.preventDefault();
    const details = daySummary.parentElement;
    details.open = !details.open;
    if (details.open) details.scrollIntoView({ block: "nearest" });
    return;
  }
  if (!event.target.closest("#cust-picker")) closePicker();
  if (event.target.closest("a")) return;
  const target = event.target.closest("[data-view], [data-action]");
  if (!target) return;
  if (target.dataset.view) {
    go(target.dataset.view);
    return;
  }
  const [action, arg] = String(target.dataset.action).split(":");
  const id = target.dataset.id;
  const value = target.dataset.v;
  if (readOnly() && WRITE_ACTIONS.has(action)) {
    toast(READONLY_MESSAGE);
    return;
  }
  switch (action) {
    case "close": closeSheet(); break;
    case "more": moreSheet(); break;
    case "love": loveSheet(); break;
    case "pick-customer": choosePicker(id); break;
    case "add-customer-from-appt": newCustomerFromAppt(target.dataset.q); break;
    case "appt": apptSheet(id); break;
    case "customer": customerSheet(id); break;
    case "new-customer": customerForm(); break;
    case "import-contacts": importSheet(); break;
    case "imp-device": importFromDevice(); break;
    case "imp-file": pickContactFile(); break;
    case "imp-confirm": importConfirm(); break;
    case "edit-customer": customerForm(customer(id)); break;
    case "save-contact": saveToContacts(customer(id)); break;
    case "toggle-more": {
      const box = document.getElementById(target.dataset.box || "");
      if (!box) break;
      box.hidden = !box.hidden;
      target.setAttribute("aria-expanded", box.hidden ? "false" : "true");
      target.textContent = box.hidden ? "Περισσότερα" : "Λιγότερα";
      break;
    }
    case "new-appt": apptForm(null, { customerId: id }); break;
    case "new-appt-day": apptForm(null, { date: target.dataset.date, prefill: target.dataset.time ? { time: target.dataset.time } : undefined }); break;
    case "pick-phone": phoneSheet(id, value); break;
    case "appt-for": apptForm(null, { customerId: id }); break;
    case "edit-appt": apptForm(apptById(id)); break;
    case "repeat-appt": repeatAppt(id); break;
    case "outcome": outcomeSheet(id, "paid"); break;
    case "outcome-no": outcomeSheet(id, "cancel"); break;
    case "outcome-tab": outcomeSheet(id, value); break;
    case "pick-day": {
      picked = target.dataset.date;
      render();
      const card = document.querySelector(".day-acc.picked-day");
      if (card) {
        const top = card.getBoundingClientRect().top;
        const fullyVisible = top >= 8 && card.getBoundingClientRect().bottom <= window.innerHeight - 8;
        if (!fullyVisible) window.scrollTo({ top: Math.max(0, top + window.scrollY - 12), behavior: "smooth" });
      }
      break;
    }
    case "prev-month": cal = new Date(cal.getFullYear(), cal.getMonth() - 1, 1); render(); break;
    case "next-month": cal = new Date(cal.getFullYear(), cal.getMonth() + 1, 1); render(); break;
    case "week-prev": weekStart = addDays(weekStart, -7); render(); break;
    case "week-next": weekStart = addDays(weekStart, 7); render(); break;
    case "week-today": weekStart = mondayOf(todayISO()); render(); break;
    case "scroll": scrollToSection(arg); break;
    case "go-week": go("week"); break;
    case "go-dashboard": go("dashboard"); break;
    case "toggle-theme": document.getElementById("theme").click(); break;
    case "read-all": state.notifications.forEach((n) => { n.read = true; }); persist(); notesSheet(); break;
    case "note-delete":
      state.notifications = state.notifications.filter((n) => n.id !== id);
      persist();
      paintBadge();
      notesSheet();
      break;
    case "notes-clear":
      if (confirm("Να σβηστούν όλες οι ειδοποιήσεις;")) {
        state.notifications = [];
        persist();
        paintBadge();
        notesSheet();
        toast("Οι ειδοποιήσεις σβήστηκαν.");
      }
      break;
    case "enable-push": enablePush(); break;
    case "feat-add": featureForm(); break;
    case "feat-edit": featureForm(id); break;
    case "feat-delete": {
      const f = feature(id);
      if (!f || !confirm(`Να διαγραφεί η επιλογή «${f.label}»;\nΘα σταματήσει να εμφανίζεται στους πελάτες.`)) break;
      state.settings.features = features().filter((x) => x.id !== id);
      save();
      render();
      toast("Η επιλογή διαγράφηκε.");
      break;
    }
    case "toggle-calendar":
      state.settings.calendarOnSave = state.settings.calendarOnSave === false;
      save();
      render();
      break;
    case "restore-appt": restoreAppt(id); closeSheet(); render(); toast("Το ραντεβού επανήλθε στο πρόγραμμα."); break;
    case "phone-remind": {
      const appt = apptById(id);
      const person = appt && customer(appt.customerId);
      addPhoneReminder(appt, person);
      break;
    }
    case "delete-appt":
      if (confirm("Να διαγραφεί οριστικά αυτό το ραντεβού;")) {
        state.appointments = state.appointments.filter((a) => a.id !== id);
        save();
        closeSheet();
        render();
        toast("Το ραντεβού διαγράφηκε.");
      }
      break;
    case "delete-customer": {
      const who = customer(id);
      const label = who && who.name ? who.name : "αυτόν τον πελάτη";
      if (confirm(`Να διαγραφεί οριστικά ο πελάτης «${label}»;\nΘα σβηστούν και όλα τα ραντεβού του.`)) {
        removeCustomer(id);
        closeSheet();
        go("customers");
        toast(`Ο πελάτης ${label} διαγράφηκε.`);
      }
      break;
    }
    case "filter-cat": custFilter.cat = value; refreshCustomerList(); break;
    case "filter-rating": custFilter.rating = value; refreshCustomerList(); break;
    case "dash-range": dashRange = value; render(); break;
    case "chart-tip": {
      const tip = target.closest(".chart-card")?.querySelector(".chart-tip");
      if (tip) tip.textContent = target.dataset.tip;
      break;
    }
    case "msg-customer":
      msgSelected = new Set([id]);
      msgSearch = "";
      go("messages");
      break;
    case "msg-day": selectDayCustomers(msgDay === value ? "" : value); break;
    case "msg-cat": msgFilter.cat = value; refreshMessageParts(); break;
    case "msg-owe": msgFilter.owe = !msgFilter.owe; refreshMessageParts(); break;
    case "ph-insert": {
      const box = document.querySelector("#tpl-form textarea[name=text]");
      if (!box) break;
      const start = box.selectionStart ?? box.value.length;
      box.setRangeText(value, start, box.selectionEnd ?? start, "end");
      box.focus();
      break;
    }
    case "tpl-send": sendSheet(id); break;
    case "tpl-new": templateForm(null); break;
    case "tpl-edit": templateForm(id); break;
    case "tpl-delete":
      if (confirm("Να διαγραφεί αυτό το μήνυμα;")) {
        state.templates = state.templates.filter((t) => t.id !== id);
        if (msgTemplateId === id) msgTemplateId = "";
        save();
        closeSheet();
        render();
      }
      break;
    case "cat-remove":
      state.settings.categories = state.settings.categories.filter((c) => c !== value);
      save();
      render();
      break;
    case "logo-reset": state.settings.logo = ""; save(); render(); break;
    case "sync-now": syncNow(); break;
    case "sign-out": signOutFlow(); break;
    case "backup": downloadBackup(); break;
    default: break;
  }
});

document.body.addEventListener("change", (event) => {
  const el = event.target;
  if (readOnly() && (el.id === "logo-file" || el.id === "imp-file")) {
    el.value = "";
    toast(READONLY_MESSAGE);
    return;
  }
  if (el.form && el.form.id === "appt-form" && ["date", "time", "duration"].includes(el.name)) refreshAgenda();
  if (el.type === "checkbox" && (el.name === "feat_manholes" || el.name === "manholes" || el.name === "feat_building")) syncManholeInput(el.form);
  if (el.type === "date" && el.name === "date") {
    const hint = el.closest("label") && el.closest("label").querySelector(".day-hint");
    if (hint) hint.textContent = dayName(el.value);
  }
  if (el.name === "customerId" && el.form && el.form.id === "appt-form") {
    const slot = document.getElementById("appt-loc");
    const person = customer(el.value);
    if (slot) slot.outerHTML = apptLocation(person);
    applyCustomerDefaults(person);
    if (person && !person.lat) scheduleMapAddress();
    return;
  }
  if (el.id === "imp-file" && el.files[0]) {
    importFromFile(el.files[0]);
    el.remove();
    return;
  }
  if (el.dataset && el.dataset.impPick !== undefined) {
    const idx = Number(el.dataset.impPick);
    if (el.checked) imp.picked.add(idx);
    else imp.picked.delete(idx);
    showImportPreview();
    return;
  }
  if (el.dataset && "impAll" in el.dataset) {
    imp.picked = el.checked ? new Set(imp.items.map((_, i) => i)) : new Set();
    showImportPreview();
    return;
  }
  if (el.dataset && el.dataset.msgPick) {
    if (el.checked) msgSelected.add(el.dataset.msgPick);
    else msgSelected.delete(el.dataset.msgPick);
    refreshMessageParts();
    return;
  }
  if (el.id === "msg-day") {
    selectDayCustomers(el.value);
    return;
  }
  if (el.dataset && "msgAll" in el.dataset) {
    recipients().forEach((c) => {
      if (!has(c.phone)) return;
      if (el.checked) msgSelected.add(c.id);
      else msgSelected.delete(c.id);
    });
    refreshMessageParts();
    return;
  }
  if (el.id === "logo-file" && el.files[0]) {
    readLogo(el.files[0]).then((data) => {
      if (!data) { toast("Δεν μπόρεσα να διαβάσω την εικόνα."); return; }
      state.settings.logo = data;
      save();
      render();
      toast("Το λογότυπο άλλαξε.");
    });
  }
});

// Το λογότυπο φαίνεται μέχρι 150px. Κρατάμε το πολύ 320px και μικρό αρχείο,
// ώστε να ανοίγει αμέσως και να μη βαραίνει τον συγχρονισμό.
function readLogo(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(optimiseLogo(img));
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(""); };
    img.src = url;
  });
}
function logoCanvas(source, maxEdge) {
  const scale = Math.min(1, maxEdge / Math.max(source.width, source.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  const ctx = canvas.getContext("2d", { alpha: true });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}
function logoHasAlpha(canvas) {
  const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 3; i < data.length; i += 64) {
    if (data[i] < 250) return true;
  }
  return false;
}
function optimiseLogo(img) {
  const maxBytes = 70000;
  let edge = 320;
  let canvas = logoCanvas(img, edge);
  if (!logoHasAlpha(canvas)) {
    let data = "";
    for (const quality of [0.82, 0.72, 0.6]) {
      data = canvas.toDataURL("image/jpeg", quality);
      if (data.length <= maxBytes * 1.4) return data;
    }
    return data;
  }
  let data = canvas.toDataURL("image/png");
  while (data.length > maxBytes * 1.4 && edge > 128) {
    edge = Math.round(edge * 0.75);
    canvas = logoCanvas(img, edge);
    data = canvas.toDataURL("image/png");
  }
  return data;
}

document.body.addEventListener("focusin", (event) => {
  if (event.target.id !== "cust-search") return;
  event.target.select();
  openPicker("");
});
function scrollToSection(sectionId) {
  const el = document.getElementById(sectionId);
  if (!el) { toast(sectionId === "home-pending" ? "Δεν υπάρχουν εκκρεμείς πληρωμές." : "Δεν βρέθηκε."); return; }
  el.scrollIntoView({ behavior: "smooth", block: "start" });
}

document.body.addEventListener("keydown", (event) => {
  if ((event.key === "Enter" || event.key === " ") && event.target.matches && event.target.matches(".kpi.click")) {
    event.preventDefault();
    event.target.click();
    return;
  }
  if (!event.target.closest || !event.target.closest("#cust-picker")) return;
  const { input, list } = pickerParts();
  const items = [...list.querySelectorAll(".picker-item")];
  const current = items.indexOf(document.activeElement);
  if (event.key === "Enter") {
    event.preventDefault();
    if (list.hidden) openPicker(input.value);
    else if (items.length) choosePicker((items[current] || items[0]).dataset.id);
  } else if (event.key === "Escape") {
    if (!list.hidden) {
      event.preventDefault();
      closePicker();
      input.focus();
    }
  } else if (event.key === "ArrowDown") {
    event.preventDefault();
    if (list.hidden) openPicker(input.value);
    else if (items.length) items[Math.min(current + 1, items.length - 1)].focus();
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    if (current > 0) items[current - 1].focus();
    else input.focus();
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !event.defaultPrevented && !sheetEl.hidden) closeSheet();
});

document.body.addEventListener("input", (event) => {
  const el = event.target;
  if (el.id === "cust-search") {
    const { id, error } = pickerParts();
    const hadCustomer = Boolean(id.value);
    id.value = "";
    error.hidden = true;
    if (hadCustomer) id.dispatchEvent(new Event("change", { bubbles: true }));
    openPicker(el.value);
    return;
  }
  if (el.id === "search") { query = el.value; refreshCustomerList(); return; }
  if (el.id === "msg-search") { msgSearch = el.value; refreshMessageParts(); return; }
  if (el.id === "msg-day") return;
  if (el.id === "msg-text") {
    msgText = el.value;
    const send = document.getElementById("msg-send");
    if (send) send.innerHTML = sendPanel();
    return;
  }
  if (el.form && el.form.id === "appt-form" && ["time", "duration"].includes(el.name)) refreshAgenda();
  if (el.id === "map-address") {
    const lat = document.getElementById("map-lat");
    if (lat) lat.dataset.auto = "1";
    scheduleMapAddress();
  }
  if (el.id === "maps-url") refreshMapFromLink();
});

let mapTimer;
function scheduleMapAddress() {
  clearTimeout(mapTimer);
  mapTimer = setTimeout(refreshMapAddress, 800);
}
function currentMapAddress() {
  const field = document.getElementById("map-address");
  if (field) return field.value.trim();
  const box = document.querySelector(".map-pick[data-address]");
  return box ? box.dataset.address.trim() : "";
}
let geoToken = 0;
function refreshMapAddress() {
  const lat = document.getElementById("map-lat");
  const lng = document.getElementById("map-lng");
  if (lat && lat.value && lat.dataset.auto !== "1") return;
  const address = currentMapAddress();
  const frame = document.getElementById("map-frame");
  const open = document.getElementById("open-gmaps");
  const status = document.getElementById("map-status");
  if (frame) frame.src = embedSrc("", "", address);
  if (open) open.href = mapsLink(address);
  if (lat) { lat.value = ""; lng.value = ""; lat.dataset.auto = "1"; }
  if (status) { status.textContent = address ? "Ψάχνω τη διεύθυνση στον χάρτη…" : ""; status.className = "map-status"; }
  if (!address || !lat) return;
  const token = ++geoToken;
  geocode(address).then((found) => {
    if (token !== geoToken || lat.dataset.auto !== "1" || !document.body.contains(lat)) return;
    if (found) {
      lat.value = found.lat;
      lng.value = found.lng;
      if (frame) frame.src = embedSrc(found.lat, found.lng);
      if (open) open.href = mapsLink({ lat: found.lat, lng: found.lng });
      if (status) { status.textContent = "Βρέθηκε αυτόματα από τη διεύθυνση. Έλεγξε στον χάρτη ότι είναι σωστό."; status.className = "map-status ok"; }
    } else if (status) {
      status.textContent = "Δεν βρέθηκε αυτόματα. Θα χρησιμοποιηθεί η διεύθυνση όπως την έγραψες.";
      status.className = "map-status";
    }
  });
}
function refreshMapFromLink() {
  const link = document.getElementById("maps-url");
  const frame = document.getElementById("map-frame");
  const open = document.getElementById("open-gmaps");
  const status = document.getElementById("map-status");
  const lat = document.getElementById("map-lat");
  const lng = document.getElementById("map-lng");
  if (!link || !lat || !lng) return;
  if (!link.value.trim()) {
    lat.value = "";
    lng.value = "";
    lat.dataset.auto = "1";
    refreshMapAddress();
    return;
  }
  const parsed = parseMapsUrl(link.value);
  if (parsed && parsed.lat) {
    lat.value = parsed.lat;
    lng.value = parsed.lng;
    lat.dataset.auto = "0";
    if (frame) frame.src = embedSrc(parsed.lat, parsed.lng);
    if (open) open.href = mapsLink({ lat: parsed.lat, lng: parsed.lng });
    if (status) {
      status.textContent = "Το ακριβές σημείο κλειδώθηκε από το Google Maps.";
      status.className = "map-status ok";
    }
    return;
  }
  lat.value = "";
  lng.value = "";
  lat.dataset.auto = "0";
  if (!status) return;
  status.className = "map-status bad";
  status.textContent = parsed && parsed.short
    ? "Αυτός είναι σύντομος σύνδεσμος. Άνοιξέ τον, πάτα ξανά Κοινοποίηση και αντέγραψε τον πλήρη."
    : "Ο σύνδεσμος δεν έχει ακριβές σημείο. Χρησιμοποίησε Κοινοποίηση από το Google Maps.";
}

function mapStatusError(parsed, fallback) {
  const manual = document.querySelector(".map-manual");
  if (manual) manual.open = true;
  const status = document.getElementById("map-status");
  if (!status) return;
  status.textContent = parsed && parsed.short
    ? "Άνοιξε τον σύντομο σύνδεσμο και αντέγραψε τον πλήρη από το Google Maps."
    : fallback;
  status.className = "map-status bad";
}

document.body.addEventListener("submit", (event) => {
  const form = event.target;
  event.preventDefault();
  if (readOnly() && form.id !== "login-form" && form.id !== "pw-form") {
    toast(READONLY_MESSAGE);
    return;
  }

  if (form.id === "feature-form") {
    const label = String(form.elements.label.value || "").trim().slice(0, 40);
    if (!label) { toast("Γράψε ένα όνομα."); return; }
    const chosen = form.querySelector('input[name="icon"]:checked');
    const iconName = chosen && FEATURE_ICONS.includes(chosen.value) ? chosen.value : "";
    const list = features().map((f) => ({ ...f }));
    const current = list.find((f) => f.id === form.dataset.id);
    if (current) Object.assign(current, { label, icon: iconName });
    else list.push({ id: uid("f"), label, icon: iconName });
    state.settings.features = list;
    save();
    closeSheet();
    render();
    toast(current ? "Η επιλογή άλλαξε." : "Η επιλογή προστέθηκε.");
    return;
  }

  if (form.id === "customer-form") {
    const data = formData(form);
    const named = customerNames(form);
    if (!named.name) {
      toast("Βάλε όνομα ή επώνυμο.");
      const focus = form.elements.firstName || form.elements.name;
      if (focus) focus.focus();
      return;
    }
    data.firstName = named.firstName;
    data.lastName = named.lastName;
    data.name = named.name;
    const existing = customer(form.dataset.id);
    const parsedPin = parseMapsUrl(data.mapsUrl);
    if (parsedPin && parsedPin.lat) {
      data.lat = parsedPin.lat;
      data.lng = parsedPin.lng;
    }
    if (!data.lat || !data.lng) {
      if (data.mapsUrl) {
        mapStatusError(parsedPin, "Αυτός ο σύνδεσμος δεν έχει ακριβές σημείο. Διόρθωσέ τον ή άδειασε το πεδίο για να χρησιμοποιηθεί η διεύθυνση.");
        return;
      }
      data.lat = "";
      data.lng = "";
      data.mapsUrl = "";
    }
    const feats = { ...((existing && existing.features) || {}) };
    features().forEach((f) => {
      const box = form.elements[`feat_${f.id}`];
      feats[f.id] = Boolean(box && box.checked);
    });
    Object.keys(data).forEach((key) => { if (key.startsWith("feat_")) delete data[key]; });
    data.features = feats;
    const before = existing ? flagsOf(existing) : {};
    data.isBuilding = "building" in feats ? feats.building : Boolean(before.building);
    data.hasApts = "apartments" in feats ? feats.apartments : Boolean(before.apartments);
    data.manholes = "manholes" in feats ? feats.manholes : Boolean(before.manholes);
    if (form.elements.manholeCount) {
      const n = parseInt(data.manholeCount, 10);
      data.manholeCount = data.manholes && n > 0 ? String(n) : "";
    } else {
      delete data.manholeCount;
    }
    if (form.elements.floorCount) {
      const n = parseInt(data.floorCount, 10);
      data.floorCount = data.isBuilding && n > 0 ? String(n) : "";
    } else {
      delete data.floorCount;
    }
    data.categories = [...form.querySelectorAll('input[name="categories"]:checked')].map((el) => el.value);
    data.scope = data.isBuilding ? "Ολόκληρη πολυκατοικία" : data.hasApts ? "Μεμονωμένα διαμερίσματα" : "";
    ["phone", "phone2", "address", "apartments", "floorPrice", "cost", "lastDate", "pest", "notes", "mapsUrl", "lat", "lng"].forEach((key) => {
      if (data[key] == null) data[key] = "";
    });
    const addToPhone = Boolean(form.elements.alsoContact && form.elements.alsoContact.checked);
    delete data.alsoContact;
    let saved = existing;
    if (existing) Object.assign(existing, data);
    else {
      saved = { id: uid("c"), createdAt: new Date().toISOString(), ...data };
      state.customers.unshift(saved);
    }
    save();
    pushNote("Πελατολόγιο", `Αποθηκεύτηκε ο πελάτης ${data.name}.`, false);
    const done = addToPhone
      ? `Αποθηκεύτηκε ο ${data.name}. Στο κινητό πάτα αποθήκευση στην επαφή.`
      : `Αποθηκεύτηκε ο πελάτης ${data.name}.`;
    if (form.dataset.return) {
      backToApptWith(saved.id);
      toast(addToPhone ? done : form.dataset.quick ? `Προστέθηκε ο ${data.name}. Την καρτέλα τη συμπληρώνεις όποτε θες.` : `Προστέθηκε ο πελάτης ${data.name}.`);
      if (addToPhone) saveToContacts(saved);
      return;
    }
    closeSheet();
    go("customers");
    toast(done);
    if (addToPhone) saveToContacts(saved);
    return;
  }

  if (form.id === "appt-form") {
    const data = formData(form);
    if (!form.dataset.id && data.date < todayISO()) {
      toast("Δεν μπορείς να βάλεις ραντεβού σε μέρα που πέρασε.");
      return;
    }
    const clash = findClash(data.date, data.time, data.duration, form.dataset.id);
    if (clash) {
      refreshAgenda();
      toast(`Δεν γίνεται: ${clashText(clash)}`);
      return;
    }
    const person = customer(data.customerId);
    if (!person) {
      const { error, input } = pickerParts();
      if (error) error.hidden = false;
      if (input) input.focus();
      return;
    }
    if (form.elements.address) {
      const nextAddress = String(form.elements.address.value || "").trim();
      if (nextAddress) person.address = nextAddress;
    }
    delete data.address;
    const parsed = parseMapsUrl(data.mapsUrl);
    if (parsed && parsed.lat) {
      person.lat = parsed.lat;
      person.lng = parsed.lng;
      person.mapsUrl = data.mapsUrl;
    } else if (data.lat && data.lng) {
      person.lat = data.lat;
      person.lng = data.lng;
      if (form.elements.address) person.mapsUrl = "";
    }
    if (has(data.mapsUrl) && !(parsed && parsed.lat)) {
      mapStatusError(parsed, "Αυτός ο σύνδεσμος δεν έχει ακριβές σημείο. Διόρθωσέ τον ή άδειασε το πεδίο.");
      return;
    }
    if (person.lat && person.lng) {
      data.lat = person.lat;
      data.lng = person.lng;
    }
    delete data.mapsUrl;
    const feats = {};
    features().forEach((f) => {
      const box = form.elements[`feat_${f.id}`];
      if (box) feats[f.id] = box.checked;
    });
    if (Object.keys(feats).length) {
      person.features = { ...(person.features || {}), ...feats };
      if ("building" in feats) person.isBuilding = feats.building;
      if ("apartments" in feats) person.hasApts = feats.apartments;
      if ("manholes" in feats) person.manholes = feats.manholes;
    }
    if (form.elements.feat_manholes) data.manholes = form.elements.feat_manholes.checked ? "Ναι" : "";
    if (form.elements.manholeCount) {
      const n = parseInt(form.elements.manholeCount.value, 10);
      data.manholeCount = data.manholes === "Ναι" && n > 0 ? String(n) : "";
      if (data.manholeCount) person.manholeCount = data.manholeCount;
    } else {
      delete data.manholeCount;
    }
    if (form.elements.floorCount) {
      const n = parseInt(form.elements.floorCount.value, 10);
      data.floorCount = person.isBuilding && n > 0 ? String(n) : "";
      if (data.floorCount) person.floorCount = data.floorCount;
    } else {
      delete data.floorCount;
    }
    Object.keys(data).forEach((key) => { if (key.startsWith("feat_")) delete data[key]; });
    data.repeat = data.repeat || "";
    if (!data.cost) data.cost = person.cost || "";
    const existing = apptById(form.dataset.id);
    if (existing) {
      Object.assign(existing, data);
      pushLog(existing, "edited");
    } else {
      state.appointments.push({ id: uid("a"), status: "scheduled", log: [{ kind: "created", at: new Date().toISOString(), from: form.dataset.from || "" }], ...data });
    }
    save();
    const savedAppt = existing || state.appointments[state.appointments.length - 1];
    afterSave(data.date);
    remindUpcoming();
    armReminderClock();
    toast(`Ραντεβού ${data.time} · ${person.name} · ${longDate(data.date)}`);
    pushNote("Ραντεβού", `${data.time} · ${person.name} · ${longDate(data.date)}`, true);
    if (state.settings.calendarOnSave !== false) addPhoneReminder(savedAppt, person);
    return;
  }

  if (form.id === "move-form") {
    const appt = apptById(form.dataset.id);
    const next = formData(form).date;
    if (!appt || !next || next === appt.date) return;
    if (next < todayISO()) { toast("Δεν μπορείς να μεταφέρεις ραντεβού σε μέρα που πέρασε."); return; }
    const moveClash = findClash(next, appt.time, appt.duration, appt.id);
    if (moveClash) { toast(`Δεν γίνεται: ${clashText(moveClash)}`); return; }
    appt.log = appt.log || [];
    appt.log.push({ kind: "moved", from: appt.date, to: next });
    appt.date = next;
    appt.status = "scheduled";
    appt.promptedAt = "";
    save();
    afterSave(next);
    const person = customer(appt.customerId);
    if (state.settings.calendarOnSave !== false) addPhoneReminder(appt, person);
    toast(`${person ? person.name : "Ραντεβού"} πήγε στις ${longDate(next)}.`);
    pushNote("Μεταφορά", `${person ? person.name : "Ραντεβού"} πήγε στις ${longDate(next)}.`, false);
    return;
  }

  if (form.id === "outcome-form") {
    const data = formData(form);
    const id = form.dataset.id;
    const appt = apptById(id);
    const person = appt && customer(appt.customerId);
    if (!appt) return;
    const mode = form.dataset.mode;
    if (mode === "paid" || mode === "pay") {
      if (mode === "pay") {
        appt.amount = Number(data.amount) || amountOf(appt);
        markPaid(id, data.method);
      } else {
        finishPaid(id, data.method, data.amount);
      }
      closeSheet();
      render();
      toast(`Πληρώθηκε · ${PAY_METHODS[data.method]} · ${euro(amountOf(appt))}`);
      if (mode === "paid" && appt.repeat) repeatAppt(id);
    } else if (mode === "pending") {
      finishPending(id, data.amount, data.note);
      closeSheet();
      render();
      toast(`Αναμένεται πληρωμή ${euro(amountOf(appt))} από ${person ? person.name : "τον πελάτη"}.`);
      if (appt.repeat) repeatAppt(id);
    } else if (mode === "postpone") {
      const postponeClash = findClash(data.date, data.time, appt.duration, id);
      if (postponeClash) { toast(`Δεν γίνεται: ${clashText(postponeClash)}`); return; }
      const copy = postponeAppt(id, data.date, data.time, data.reason);
      closeSheet();
      if (copy) afterSave(copy.date);
      toast(`Αναβλήθηκε για ${longDate(data.date)}.`);
    } else if (mode === "cancel") {
      if (data.reason === "other" && !has(data.text)) {
        const input = document.getElementById("cancel-text");
        if (input) { input.required = true; input.focus(); input.reportValidity(); }
        return;
      }
      cancelAppt(id, data.reason, data.text);
      closeSheet();
      render();
      toast("Το ραντεβού ακυρώθηκε και μπήκε στο ιστορικό.");
    }
    return;
  }

  if (form.id === "profile-form") {
    const data = formData(form);
    state.settings.businessName = data.businessName || state.settings.businessName;
    state.settings.adminPhone = data.adminPhone || "";
    if (data.workStart && data.workEnd && data.workEnd > data.workStart) {
      state.settings.workStart = data.workStart;
      state.settings.workEnd = data.workEnd;
    }
    save();
    render();
    toast("Αποθηκεύτηκε.");
    return;
  }
  if (form.id === "cat-form") {
    const name = formData(form).name;
    if (name && !state.settings.categories.some((c) => fold(c) === fold(name))) {
      const list = state.settings.categories;
      const otherIdx = list.indexOf("Άλλο");
      state.settings.categories = otherIdx >= 0 ? [...list.slice(0, otherIdx), name, ...list.slice(otherIdx)] : [...list, name];
      save();
      toast(`Προστέθηκε η κατηγορία ${name}.`);
    }
    render();
    return;
  }
  if (form.id === "login-form") {
    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;
    const button = document.getElementById("login-submit");
    button.disabled = true;
    showLoginMessage("Γίνεται σύνδεση…", false);
    signIn(email, password)
      .then(() => {
        form.reset();
        showLoginMessage("", false);
        recheckRole();
        startApp();
      })
      .catch((error) => showLoginMessage(error.message || "Δεν έγινε η σύνδεση.", true))
      .finally(() => { button.disabled = false; });
    return;
  }
  if (form.id === "pw-form") {
    const password = form.elements.password.value;
    if (password.length < 10) {
      toast("Ο κωδικός πρέπει να έχει τουλάχιστον 10 χαρακτήρες.");
      return;
    }
    changePassword(password)
      .then(() => {
        form.reset();
        toast("Ο κωδικός άλλαξε.");
      })
      .catch((error) => toast(error.message || "Ο κωδικός δεν άλλαξε."));
    return;
  }
  if (form.id === "tpl-form") {
    const data = formData(form);
    const existing = state.templates.find((t) => t.id === form.dataset.id);
    if (existing) Object.assign(existing, data);
    else {
      state.templates.push({ id: uid("t"), ...data });
    }
    save();
    closeSheet();
    render();
    return;
  }
});

async function enablePush() {
  if (!("Notification" in window)) {
    openSheet("<h2>Ειδοποιήσεις</h2><p class=\"note\">Αυτό το πρόγραμμα δεν δείχνει ειδοποιήσεις οθόνης.</p>");
    return;
  }
  toast("Ενεργοποίηση…");
  const permission = await Notification.requestPermission();
  if (permission === "granted") {
    if (await subscribeServerPush()) {
      toast("Έτοιμο. Οι ειδοποιήσεις των ραντεβού είναι ενεργές σε αυτό το κινητό.");
      await phoneNotify("Νίκος Βλάχος", "Έτοιμο. Θα έρχεται ειδοποίηση μισή ώρα πριν από κάθε ραντεβού, ακόμα κι αν η εφαρμογή είναι κλειστή.");
    } else {
      toast(`Δεν ενεργοποιήθηκε. ${pushError}`);
    }
  } else if (permission === "denied") {
    toast("Οι ειδοποιήσεις είναι μπλοκαρισμένες. Πήγαινε Ρυθμίσεις κινητού → Εφαρμογές → Chrome (ή την εφαρμογή) → Ειδοποιήσεις και άνοιξέ τες.");
  } else {
    toast("Δεν πατήθηκε «Να επιτρέπεται». Πάτα ξανά «Ενεργοποίηση».");
  }
  render();
}

onRemoteChange = () => {
  remindUpcoming();
  armReminderClock();
  rerenderSafely();
};
onSyncStatus = () => {
  paintSync();
  if (view === "profile" && sheetEl.hidden && !isTyping()) render();
};
document.addEventListener("focusout", () => {
  setTimeout(() => {
    if (renderLater && sheetEl.hidden && !isTyping()) {
      renderLater = false;
      render();
    }
  }, 300);
});

const loginEl = document.getElementById("login");
const loginForm = document.getElementById("login-form");
const loginMsg = document.getElementById("login-msg");
let booted = false;

function showLoginMessage(message, isError) {
  loginMsg.textContent = message;
  loginMsg.className = isError ? "note bad" : "note";
}
// Κλειδώνει την εφαρμογή: δεν εμφανίζεται κανένα δεδομένο μέχρι να γίνει σύνδεση.
function showLogin(message = "") {
  document.body.classList.add("locked");
  closeSheet();
  viewEl.innerHTML = "";
  loginEl.hidden = false;
  showLoginMessage(message, Boolean(message));
  loginForm.elements.password.value = "";
  (loginForm.elements.email.value ? loginForm.elements.password : loginForm.elements.email).focus();
}
function startApp() {
  loginEl.hidden = true;
  document.body.classList.remove("locked");
  if (!booted) {
    booted = true;
    buildNav();
    applyTheme();
    render();
    bootAppHistory();
    dailyReminder();
    remindUpcoming();
    armReminderClock();
    checkOutcomes();
    render();
    setInterval(tick, 60000);
    subscribeServerPush().then((ok) => { if (ok && view === "profile" && sheetEl.hidden && !isTyping()) render(); });
    openApptFromLink();
  } else {
    applyTheme();
    render();
  }
  if (state._addressCleanupToast) {
    const n = state._addressCleanupToast;
    delete state._addressCleanupToast;
    toast(n === 1 ? "Τακτοποιήθηκε 1 πελάτης." : `Τακτοποιήθηκαν ${n} πελάτες.`);
  }
  syncNow();
}
onAuthLost = (message) => showLogin(message);
// wasConfirmed: ο ρόλος ήταν ήδη γνωστός από τη βάση, άρα ο διαχειριστής τον άλλαξε τώρα.
// Στην πρώτη σύνδεση ή εκκίνηση δεν δείχνουμε μήνυμα, απλώς προσαρμόζεται η οθόνη.
onRoleChange = (wasConfirmed) => {
  if (document.body.classList.contains("locked")) return;
  closeSheet();
  render();
  if (!wasConfirmed) return;
  toast(readOnly() ? "Ο διαχειριστής άλλαξε τον λογαριασμό σου σε μόνο προβολή." : "Μπορείς πλέον να αλλάζεις δεδομένα.");
};

async function signOutFlow() {
  if (!confirm("Να γίνει αποσύνδεση; Τα δεδομένα θα σβηστούν από αυτή τη συσκευή και θα τα ξαναβρείς όταν συνδεθείς.")) return;
  toast("Αποθήκευση αλλαγών…");
  await flushSync();
  if (dirty && !confirm("Κάποιες αλλαγές δεν έχουν σταλεί ακόμα (ίσως δεν υπάρχει ίντερνετ) και θα χαθούν. Να γίνει αποσύνδεση παρ' όλα αυτά;")) return;
  await unsubscribeServerPush();
  await signOutRemote();
  writeSession(null);
  wipeLocal();
  location.reload();
}

async function downloadBackup() {
  const name = `vlachos-backup-${todayISO()}.json`;
  const text = JSON.stringify(backupPayload(), null, 2);
  let file;
  try { file = new File([text], name, { type: "application/json" }); } catch { file = new Blob([text], { type: "application/json" }); }
  const touch = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  if (touch && file instanceof File && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "Αντίγραφο ασφαλείας" });
      markBackup();
      render();
      toast("Το αντίγραφο ετοιμάστηκε.");
      return;
    } catch (error) {
      if (error && error.name === "AbortError") return;
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  markBackup();
  render();
  toast("Το αντίγραφο κατέβηκε στη συσκευή.");
}

let dueSignature = dueAppointments().map((a) => a.id).join();
function tick() {
  if (document.body.classList.contains("locked")) return;
  remindUpcoming();
  armReminderClock();
  checkOutcomes();
  const signature = dueAppointments().map((a) => a.id).join();
  if (signature !== dueSignature) {
    dueSignature = signature;
    if (sheetEl.hidden && !isTyping()) render();
  }
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) tick();
});

// Τράβηγμα προς τα κάτω από την κορυφή: στέλνει ό,τι περιμένει και ξαναφορτώνει την εφαρμογή.
(function pullToRefresh() {
  const PULL_AT = 80;
  const badge = document.createElement("div");
  badge.className = "ptr";
  badge.innerHTML = `<span class="ptr-ico">${icon("refresh")}</span>`;
  document.body.appendChild(badge);
  let startY = 0;
  let pull = 0;
  let tracking = false;
  let busy = false;
  const canStart = (event) => !busy && event.touches.length === 1 && window.scrollY <= 0
    && sheetEl.hidden && !document.body.classList.contains("locked") && !isTyping()
    && !event.target.closest("#cust-picker, .picker-list, input, textarea, select, .map-frame");
  const paint = () => {
    const y = Math.min(pull, PULL_AT * 1.5);
    badge.style.transform = `translate(-50%, ${y - 56}px) rotate(${y * 3}deg)`;
    badge.style.opacity = String(Math.min(1, y / PULL_AT));
    badge.classList.toggle("ready", pull >= PULL_AT);
  };
  const reset = () => {
    pull = 0;
    tracking = false;
    badge.style.transition = "transform .2s ease, opacity .2s ease";
    paint();
    setTimeout(() => { badge.style.transition = ""; }, 220);
  };
  document.addEventListener("touchstart", (event) => {
    tracking = canStart(event);
    if (tracking) { startY = event.touches[0].clientY; pull = 0; }
  }, { passive: true });
  document.addEventListener("touchmove", (event) => {
    if (!tracking) return;
    const dy = event.touches[0].clientY - startY;
    if (dy <= 0 || window.scrollY > 0) { if (pull) reset(); return; }
    pull = PULL_AT * 1.6 * (1 - Math.exp(-dy / (PULL_AT * 2.2)));
    paint();
  }, { passive: true });
  document.addEventListener("touchend", async () => {
    if (!tracking) return;
    if (pull < PULL_AT) { reset(); return; }
    tracking = false;
    busy = true;
    badge.classList.add("spin");
    badge.style.transition = "transform .2s ease";
    badge.style.transform = "translate(-50%, 16px)";
    badge.style.opacity = "1";
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const started = Date.now();
    let newVersion = false;
    try {
      await Promise.race([flushSync(), wait(6000)]);
      await Promise.race([syncNow(), wait(6000)]);
      const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : null;
      if (reg) {
        await Promise.race([reg.update(), wait(3000)]).catch(() => {});
        newVersion = Boolean(reg.installing || reg.waiting);
      }
    } catch { /* η επόμενη αυτόματη ενημέρωση θα τα φέρει */ }
    if (newVersion) {
      await Promise.race([new Promise((resolve) => navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true })), wait(5000)]);
      document.body.classList.add("ptr-fade");
      await wait(200);
      location.reload();
      return;
    }
    await wait(Math.max(0, 600 - (Date.now() - started)));
    if (sheetEl.hidden && !isTyping()) render();
    busy = false;
    badge.classList.remove("spin");
    reset();
  });
  document.addEventListener("touchcancel", () => { if (tracking) reset(); });
})();

function openApptFromLink(id) {
  const match = /[?&]appt=([^&#]+)/.exec(location.search);
  const target = id || (match && decodeURIComponent(match[1]));
  if (!target) return;
  if (!id) history.replaceState(history.state, "", location.pathname + location.hash);
  if (apptById(target)) apptSheet(target);
}

if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
  navigator.serviceWorker.addEventListener("message", (event) => {
    const msg = event.data || {};
    if (msg.type !== "open-appt" || document.body.classList.contains("locked")) return;
    openApptFromLink(msg.id);
  });
}

if (syncConfigured() && !signedIn()) showLogin();
else startApp();
