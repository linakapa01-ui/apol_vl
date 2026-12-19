const DAYS = ["Κυριακή", "Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο"];
const WEEKDAYS = ["Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο", "Κυριακή"];
const MONTHS = ["Ιανουάριος", "Φεβρουάριος", "Μάρτιος", "Απρίλιος", "Μάιος", "Ιούνιος", "Ιούλιος", "Αύγουστος", "Σεπτέμβριος", "Οκτώβριος", "Νοέμβριος", "Δεκέμβριος"];
const MONTHS_GEN = ["Ιανουαρίου", "Φεβρουαρίου", "Μαρτίου", "Απριλίου", "Μαΐου", "Ιουνίου", "Ιουλίου", "Αυγούστου", "Σεπτεμβρίου", "Οκτωβρίου", "Νοεμβρίου", "Δεκεμβρίου"];
const MONTHS_SHORT = ["Ιαν", "Φεβ", "Μαρ", "Απρ", "Μάι", "Ιουν", "Ιουλ", "Αυγ", "Σεπ", "Οκτ", "Νοε", "Δεκ"];
const WEEK = ["Δε", "Τρ", "Τε", "Πε", "Πα", "Σα", "Κυ"];

const REPEATS = [
  ["", "Χωρίς επανάληψη"],
  ["w1", "Κάθε εβδομάδα"],
  ["w2", "Κάθε 2 εβδομάδες"],
  ["m1", "Κάθε μήνα"],
  ["m2", "Κάθε 2 μήνες"],
  ["m3", "Κάθε 3 μήνες"],
  ["m6", "Κάθε 6 μήνες"],
  ["y1", "Κάθε χρόνο"]
];

const ICONS = {
  import: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14"/>',
  check: '<path d="M5 12.5 10 17.5 19 7"/>',
  home: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z"/>',
  week: '<path d="M8 3v3M16 3v3M4 9h16M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/><path d="M8 13h8M8 17h5"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  cal: '<path d="M8 3v3M16 3v3M4 9h16M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/><circle cx="8" cy="13" r="1"/><circle cx="12" cy="13" r="1"/><circle cx="16" cy="13" r="1"/>',
  users: '<path d="M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM16.5 11a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM3.5 19c.4-2.6 2.4-4 4.5-4s4.1 1.4 4.5 4M14 15.1c1.6.2 3 .9 3.6 2.9"/>',
  chart: '<path d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3M20 16V6"/>',
  msg: '<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1Z"/><path d="M8 10h8M8 13h5"/>',
  user: '<circle cx="12" cy="8" r="3.2"/><path d="M5 19.2c1.2-2.8 3.6-4.2 7-4.2s5.8 1.4 7 4.2"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
  gear: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v5l3 2"/>',
  store: '<path d="M4 9l1.5-5h13L20 9"/><path d="M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0"/><path d="M5 11v9h14v-9"/><path d="M10 20v-5h4v5"/>',
  tree: '<path d="M12 3l6 8h-3l4 5H5l4-5H6Z"/><path d="M12 16v5"/>',
  garage: '<path d="M3 20V9l9-5 9 5v11"/><path d="M7 20v-7h10v7M7 16h10"/>',
  stairs: '<path d="M4 20h4v-4h4v-4h4V8h4"/><path d="M4 20V4"/>',
  roof: '<path d="M3 12l9-7 9 7"/><path d="M6 10v10h12V10"/><path d="M16 6V3h2v4.5"/>',
  paw: '<circle cx="8" cy="8" r="1.8"/><circle cx="16" cy="8" r="1.8"/><circle cx="5" cy="13" r="1.6"/><circle cx="19" cy="13" r="1.6"/><path d="M12 12c-3 0-5 4-5 6a2 2 0 0 0 2.5 2c1-.3 1.7-.6 2.5-.6s1.5.3 2.5.6A2 2 0 0 0 17 18c0-2-2-6-5-6Z"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/>',
  warn: '<path d="M12 4l9 16H3Z"/><path d="M12 10v4M12 17h.01"/>',
  key: '<circle cx="8" cy="14" r="4"/><path d="M11 11l9-9M16 6l3 3M14 8l2 2"/>',
  leaf: '<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15Z"/><path d="M5 19l8-8"/>',
  bug: '<rect x="8" y="7" width="8" height="12" rx="4"/><path d="M12 7V5M9 4l1.5 2M15 4l-1.5 2M4 11h4M16 11h4M4 17l4-1M20 17l-4-1M12 11v8"/>',
  car: '<path d="M5 16V12l2-5h10l2 5v4"/><path d="M4 16h16v3H4z"/><circle cx="8" cy="16" r="1"/><circle cx="16" cy="16" r="1"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.6 4.5L20 16"/><path d="M20 20v-4h-4"/>',
  eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.6"/>',
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z"/><circle cx="12" cy="10" r="2.2"/>',
  phone: '<path d="M7 3h3l1.5 4-2 1.5a12 12 0 0 0 6 6L17 13l4 1.5V18a2 2 0 0 1-2 2A15 15 0 0 1 4 5a2 2 0 0 1 2-2Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  calplus: '<path d="M8 3v3M16 3v3M4 9h16M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/><path d="M12 12v6M9 15h6"/>',
  cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
  hourglass: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  repeat: '<path d="M17 2l3 3-3 3M3 11V9a4 4 0 0 1 4-4h13M7 22l-3-3 3-3M21 13v2a4 4 0 0 1-4 4H4"/>',
  chevL: '<path d="M15 5l-7 7 7 7"/>',
  chevR: '<path d="M9 5l7 7-7 7"/>',
  building: '<path d="M5 21V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16M15 10h3a1 1 0 0 1 1 1v10M3 21h18M9 8h2M9 12h2M9 16h2"/>',
  door: '<path d="M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M4 21h16M14 12h.01"/>',
  manhole: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>'
};
function icon(name, cls = "") {
  return `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ""}</svg>`;
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function has(value) { return String(value ?? "").trim() !== ""; }
function fold(s) {
  return String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ς/g, "σ");
}
function matchesText(haystack, query) {
  const needle = fold(query).trim();
  if (!needle) return true;
  const hay = fold(haystack);
  return needle.split(/\s+/).every((word) => hay.includes(word));
}

function iso(d) {
  const z = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
function parseISO(value) {
  const [y, m, d] = String(value).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
function todayISO() { return iso(new Date()); }
function startOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
function addDays(date, n) {
  const d = parseISO(date);
  d.setDate(d.getDate() + n);
  return iso(d);
}
function mondayOf(date) {
  const d = parseISO(date);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return iso(d);
}
function addInterval(date, code) {
  if (!code) return date;
  const d = parseISO(date);
  const n = Number(code.slice(1)) || 1;
  const unit = code[0];
  if (unit === "w") {
    d.setDate(d.getDate() + 7 * n);
    return iso(d);
  }
  const months = unit === "y" ? 12 * n : n;
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return iso(d);
}
function longDate(value) {
  const d = parseISO(value);
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`;
}
function dayName(value) { return value ? DAYS[parseISO(value).getDay()] : ""; }
function dayHint(value) { return `<b class="day-hint">${esc(dayName(value))}</b>`; }
function shortDate(value) {
  const d = parseISO(value);
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}
function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Καλημέρα";
  if (h < 18) return "Καλησπέρα";
  return "Καλό βράδυ";
}

function phoneLink(phone) {
  const digits = String(phone || "").replace(/[^\d+]/g, "");
  return digits ? `tel:${digits}` : "";
}
function mapsLink(target, fallbackAddress) {
  const lat = target && typeof target === "object" ? target.lat : "";
  const lng = target && typeof target === "object" ? target.lng : "";
  if (lat && lng) return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
  const text = typeof target === "string" ? target : (fallbackAddress || target?.address || "");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(text)}`;
}
function embedSrc(lat, lng, address) {
  if (lat && lng) return `https://maps.google.com/maps?q=${lat},${lng}&z=18&hl=el&output=embed`;
  if (address) return `https://maps.google.com/maps?q=${encodeURIComponent(address)}&z=16&hl=el&output=embed`;
  return "https://maps.google.com/maps?q=" + encodeURIComponent("Ελλάδα") + "&z=6&hl=el&output=embed";
}
function parseMapsUrl(raw) {
  const text = String(raw || "").trim();
  if (!text) return null;
  let url;
  try { url = new URL(text); } catch { return null; }
  const host = url.hostname.replace(/^www\./, "");
  const google = /google\./.test(host) || host === "maps.app.goo.gl" || host.endsWith("goo.gl");
  if (!google) return null;
  const precise = text.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (precise) return { lat: precise[1], lng: precise[2] };
  const at = text.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (at) return { lat: at[1], lng: at[2] };
  const query = url.searchParams.get("q") || url.searchParams.get("query") || url.searchParams.get("ll") || url.searchParams.get("destination") || "";
  const pair = String(query).match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
  if (pair) return { lat: pair[1], lng: pair[2] };
  if (host === "maps.app.goo.gl" || host.endsWith("goo.gl")) return { short: true };
  return null;
}
function areaOf(address) {
  const parts = String(address || "").split(",").map((p) => p.trim()).filter(Boolean);
  if (!parts.length) return "";
  const last = parts[parts.length - 1];
  if (/^\d{3}\s?\d{2}$/.test(last) && parts.length >= 2) return parts[parts.length - 2];
  if (parts.length >= 2 && !/\d/.test(last)) return last;
  if (parts.length >= 2) return parts[parts.length - 2];
  return parts[0];
}

const ADDR_TIDY_VERSION = 3;
const ADDR_NOTE_RE = /^Από διεύθυνση:\s*(.+)$/m;
const ADDR_MONEY_RE = /(\d+(?:[.,]\d+)?)\s*(?:€|ευρώ|ευρω|euro)/gi;
const ADDR_FILLER_RE = /^(και\s+)?(μόνη της|μόνος του|μόνη|μόνος|μόνο)\s+/i;
const ADDR_NOT_STREET_RE = /όροφ|μαγαζ|διαμερ|τζελ|κουνουπ|μυρμηγκ|κατσαρ|συνεργ|κοινόχρ|μοναχ|ολόκληρ|χρέωση|τιμή|ευρώ|ευρω/i;
const ADDR_FLOOR_RE = /(\d+(?:[.,]\d+)?)\s*€\s*(?:\/\s*)?(?:ανά\s+)?όροφ[αοί]*|(\d+(?:[.,]\d+)?)\s*ανά\s+όροφ[αοί]*/i;
const ADDR_CITY_NAMES = "Αθήνα|Πειραιάς|Περιστέρι|Πετρούπολη|Χαϊδάρι|Ίλιον|Ιλιον|Αιγάλεω|Νίκαια|Κορυδαλλός|Αγία Βαρβάρα|Άγιοι Ανάργυροι|Καματερό|Ζεφύρι|Μενίδι|Μεταμόρφωση|Ηράκλειο|Νέα Ιωνία|Φιλαδέλφεια|Γαλάτσι|Πατήσια|Κηφισιά|Μαρούσι|Χαλάνδρι|Αγία Παρασκευή|Παπάγου|Ζωγράφου|Βύρωνας|Υμηττός|Δάφνη|Υμηττος|Καλλιθέα|Νέο Φάληρο|Μοσχάτο|Ταύρος|Ρέντης|Κερατσίνι|Δραπετσώνα|Πέραμα";

function normalizeAddressMoney(text) {
  return String(text || "")
    .replace(/\u00a0/g, " ")
    .replace(/(\d+(?:[.,]\d+)?)\s*(?:ευρώ|ευρω|euro)/gi, "$1€")
    .replace(/\s+/g, " ")
    .trim();
}
function originalAddressBlob(person) {
  const notes = String(person.notes || "");
  const match = notes.match(ADDR_NOTE_RE);
  if (match) return normalizeAddressMoney(match[1]);
  return normalizeAddressMoney(person.address);
}
function looksLikeStreet(text) {
  const value = String(text || "").trim();
  if (!value || ADDR_NOT_STREET_RE.test(value)) return false;
  if (/\d/.test(value) && /[Α-Ωα-ωA-Za-z]/.test(value)) return true;
  return false;
}
function looksLikePlace(text) {
  const value = String(text || "").trim();
  if (!value || /\d/.test(value) || ADDR_NOT_STREET_RE.test(value)) return false;
  return value.length > 2;
}
function splitAddressParts(text) {
  const raw = normalizeAddressMoney(text);
  if (!raw) return [];
  if (raw.includes(",")) return raw.split(",").map((p) => p.trim()).filter(Boolean);
  // Χωρίς κόμμα: «Οδός 12 Περιστέρι 20€»
  const moneySplit = raw.replace(ADDR_MONEY_RE, "|$&|").split("|").map((p) => p.trim()).filter(Boolean);
  const parts = moneySplit.length > 1 ? moneySplit : [raw];
  return parts.flatMap((part) => {
    if (/€/.test(part) || part.includes(",")) return [part];
    const city = part.match(new RegExp(`^(.+?)\\s+(${ADDR_CITY_NAMES})$`, "i"));
    if (city) return [city[1].trim(), city[2].trim()];
    return [part];
  }).map((p) => p.trim()).filter(Boolean);
}
// Σπάει τη διεύθυνση όταν μέσα της έχουν μπει τιμές ή σχόλια από την εισαγωγή.
// Δεν αγγίζει όνομα ή τηλέφωνο. Το αρχικό κείμενο μένει για τις σημειώσεις.
function parseMixedAddress(raw) {
  const text = normalizeAddressMoney(raw);
  if (!text || !/€/.test(text)) return null;
  const parts = splitAddressParts(text);
  if (!parts.length) return null;
  const costBits = [];
  const addressBits = [];
  let floorPrice = "";
  let apartments = "";
  parts.forEach((part) => {
    if (/^\d+(?:[.,]\d+)?\s*€$/.test(part)) {
      costBits.push(part.replace(/\s+/g, ""));
      return;
    }
    const floor = part.match(ADDR_FLOOR_RE);
    if (floor && !floorPrice) {
      const amount = (floor[1] || floor[2] || "").replace(",", ".");
      if (amount) floorPrice = `${amount}€`;
    }
    const apt = part.match(/(\d+)\s*(?:διαμερ|διαμ\b)/i);
    if (apt && !apartments) apartments = apt[1];
    if (!/€/.test(part)) {
      const clean = part.replace(ADDR_FILLER_RE, "").trim();
      if (looksLikeStreet(clean) || looksLikePlace(clean) || /^\d{3}\s?\d{2}$/.test(clean)) addressBits.push(clean || part);
      else if (clean && !ADDR_NOT_STREET_RE.test(clean)) addressBits.push(clean);
      else if (clean) costBits.push(clean);
      return;
    }
    const money = [...part.matchAll(ADDR_MONEY_RE)].map((m) => `${m[1].replace(",", ".")}€`);
    let rest = part.replace(ADDR_MONEY_RE, " ").replace(/\s+/g, " ").trim();
    const candidate = rest.replace(ADDR_FILLER_RE, "").trim();
    if (looksLikeStreet(candidate) || looksLikePlace(candidate)) {
      addressBits.push(candidate);
      rest = rest.replace(candidate, "").replace(/\s+/g, " ").trim();
    }
    const costPart = [...money, rest].filter(Boolean).join(" ").trim();
    if (costPart) costBits.push(costPart);
  });
  const address = addressBits.join(", ").trim();
  const cost = costBits.join(" · ").trim();
  if (!address) return null;
  if (address === text && !cost && !floorPrice && !apartments) return null;
  return { address, cost, floorPrice, apartments, original: text };
}
// Συντομογραφίες που έβαζε ο χρήστης μέσα στη διεύθυνση: τιμές, όροφος, τζελ, ΔΔ.
const JOB_RE = /όροφ|οροφ|κατσ|τζελ|μυρμηγ|μυρμήγκ|έκαστ|εκαστ|πολυκατοικ|διαμερ|(?:^|[^Α-Ωα-ωA-Za-z])δδ(?:$|[^Α-Ωα-ωA-Za-z])|\d+\s*εκ(?![Α-Ωα-ωA-Za-z])/i;
function jobCategory(categories, want, create) {
  const list = categories || [];
  const hit = list.find((c) => fold(c) === fold(want) || fold(c).includes(fold(want)) || fold(want).includes(fold(c)) && fold(c).length > 3);
  if (hit) return hit;
  if (create && !list.some((c) => fold(c) === fold(create))) list.push(create);
  return create || want;
}
function parseJobAddress(raw, categories) {
  const text = normalizeAddressMoney(raw);
  if (!text || !JOB_RE.test(text)) return null;
  const parts = text.split(",").map((p) => p.trim()).filter(Boolean);
  const addressBits = [];
  const jobBits = [];
  parts.forEach((part) => {
    if (!jobBits.length && !JOB_RE.test(part)) addressBits.push(part);
    else jobBits.push(part);
  });
  if (!addressBits.length || !jobBits.length) return null;
  if (!looksLikeStreet(addressBits[0]) && !/\d/.test(addressBits[0])) return null;
  const job = jobBits.join(", ");
  const lines = [];
  const cats = [];
  const floor = job.match(/(\d+)\s*(?:ος|ης|ου|ο|η)?\s*[όο]ροφ/i);
  if (floor) lines.push(`${floor[1]}ος όροφος`);
  const who = job.match(/\(([^)]+)\)/);
  if (who) lines.push(who[1].trim());
  const gelAnt = job.match(/(\d+)\s*€?\s*τζελ\s*μ/i);
  if (gelAnt) {
    lines.push(`${gelAnt[1]}€ τζελ μυρμήγκι${/έκαστ|εκαστ/i.test(job) ? " έκαστος" : ""}`);
    cats.push(jobCategory(categories, "Μυρμήγκια", "Μυρμήγκια"));
  } else if (/τζελ\s*μ/i.test(job)) {
    lines.push("τζελ μυρμήγκι");
    cats.push(jobCategory(categories, "Μυρμήγκια", "Μυρμήγκια"));
  }
  const roach = job.match(/(\d+)\s*€?\s*κατσ/i);
  if (roach) {
    lines.push(`${roach[1]}€ κατσαρίδα`);
    cats.push(jobCategory(categories, "Κατσαρίδ", "Κατσαρίδες"));
  } else if (/κατσ/i.test(job)) {
    lines.push("κατσαρίδα");
    cats.push(jobCategory(categories, "Κατσαρίδ", "Κατσαρίδες"));
  }
  if (/τζελ\s*κ/i.test(job)) {
    lines.push("τζελ κατσαρίδας");
    cats.push(jobCategory(categories, "Κατσαρίδ", "Κατσαρίδες"));
  }
  const each = job.match(/(\d+)\s*εκ(?![Α-Ωα-ωA-Za-z])/i);
  if (each) lines.push(`${each[1]}€ έκαστος ανά διαμέρισμα`);
  if (/(?:^|[^Α-Ωα-ωA-Za-z])δδ(?:$|[^Α-Ωα-ωA-Za-z])/i.test(job)) lines.push("ΔΔ: δωρεάν ο διαχειριστής");
  const bare = job.match(/(?:,|\s)\s*(\d+)\s*$/);
  if (bare && !lines.some((line) => line.startsWith(`${bare[1]}€`))) lines.push(`${bare[1]}€`);
  if (/μυρμηγ|μυρμήγκ/i.test(job) && !cats.some((c) => fold(c).includes("μυρμηγ"))) cats.push(jobCategory(categories, "Μυρμήγκια", "Μυρμήγκια"));
  if (/κουνουπ/i.test(job)) cats.push(jobCategory(categories, "Κουνούπια", "Κουνούπια"));
  if (/ποντικ|μυοκτ|τρωκτ/i.test(job)) cats.push(jobCategory(categories, "Μυοκτονία", "Μυοκτονία"));
  return {
    address: addressBits.join(", "),
    cost: lines.join(" · "),
    categories: [...new Set(cats)],
    building: /πολυκατοικ|[όο]ροφ/i.test(job),
    apartments: /διαμερ|έκαστ|εκαστ/i.test(job),
    original: text
  };
}
function tidyCustomerAddress(person, opts = {}) {
  if (!person) return false;
  const source = opts.force ? originalAddressBlob(person) : normalizeAddressMoney(person.address);
  const job = parseJobAddress(source, opts.categories);
  const parsed = job || parseMixedAddress(source);
  if (!parsed) return false;
  const before = JSON.stringify({
    address: person.address || "",
    cost: person.cost || "",
    floorPrice: person.floorPrice || "",
    apartments: person.apartments || "",
    categories: person.categories || [],
    building: Boolean(person.isBuilding),
    apts: Boolean(person.hasApts),
    notes: person.notes || ""
  });
  const noteLine = `Από διεύθυνση: ${parsed.original}`;
  let notes = String(person.notes || "").trim();
  const fromImport = ADDR_NOTE_RE.test(notes) || /€/.test(source);
  if (ADDR_NOTE_RE.test(notes)) notes = notes.replace(ADDR_NOTE_RE, noteLine).trim();
  else if (!notes.includes(parsed.original)) notes = notes ? `${noteLine}\n${notes}` : noteLine;
  person.notes = notes;
  if (parsed.cost) {
    if (!has(person.cost) || (opts.force && fromImport)) person.cost = parsed.cost;
    else if (fold(person.cost) !== fold(parsed.cost) && !String(person.notes).includes(parsed.cost)) {
      person.notes = `${person.notes}\nΤιμές από διεύθυνση: ${parsed.cost}`.trim();
    }
  }
  if (parsed.floorPrice && (!has(person.floorPrice) || (opts.force && fromImport))) person.floorPrice = parsed.floorPrice;
  if (parsed.apartments && (!has(person.apartments) || (opts.force && fromImport))) person.apartments = parsed.apartments;
  if (job) {
    const have = new Set(person.categories || []);
    job.categories.forEach((c) => have.add(c));
    person.categories = [...have];
    person.features = { ...(person.features || {}) };
    if (job.building) {
      person.isBuilding = true;
      person.features.building = true;
    }
    if (job.apartments) {
      person.hasApts = true;
      person.features.apartments = true;
    }
  }
  if (person.address !== parsed.address) {
    person.address = parsed.address;
    if (!has(person.mapsUrl)) {
      person.lat = "";
      person.lng = "";
    }
  }
  const after = JSON.stringify({
    address: person.address || "",
    cost: person.cost || "",
    floorPrice: person.floorPrice || "",
    apartments: person.apartments || "",
    categories: person.categories || [],
    building: Boolean(person.isBuilding),
    apts: Boolean(person.hasApts),
    notes: person.notes || ""
  });
  return before !== after;
}
function tidyAllCustomerAddresses(data) {
  data.settings ||= {};
  const force = Number(data.settings.addrTidyV || 0) < ADDR_TIDY_VERSION;
  let count = 0;
  (data.customers || []).forEach((person) => {
    if (tidyCustomerAddress(person, { force, categories: data.settings.categories })) count += 1;
  });
  data.settings.addrTidyV = ADDR_TIDY_VERSION;
  return count;
}

function euro(n) {
  const value = Number(n) || 0;
  const text = Number.isInteger(value) ? String(value) : value.toFixed(2).replace(".", ",");
  return `${text}€`;
}
function sumEuros(text) {
  const raw = String(text ?? "");
  const withSign = [...raw.matchAll(/(\d+(?:[.,]\d+)?)\s*€/g)].map((m) => Number(m[1].replace(",", ".")));
  if (withSign.length) return withSign.reduce((a, b) => a + b, 0);
  const plain = raw.trim().match(/^\d+(?:[.,]\d+)?$/);
  return plain ? Number(plain[0].replace(",", ".")) : 0;
}
function parseDuration(value) {
  const text = String(value || "").toLowerCase().replace(/ά/g, "α").replace(/ί/g, "ι").replace(/ή/g, "η").replace(/ώ/g, "ω");
  const nums = (text.match(/\d+(?:[.,]\d+)?/g) || []).map((n) => Number(n.replace(",", ".")));
  const hasHours = /ωρ/.test(text);
  if (!nums.length) return hasHours && /μιση|μισο/.test(text) ? 30 : 0;
  if (!hasHours) return Math.round(nums[0]);
  const extra = nums[1] || (/μιση|μισο/.test(text) ? 30 : 0);
  return Math.round(nums[0] * 60 + extra);
}
function durationMinutes(value) {
  return parseDuration(value) || 60;
}
function durationShort(value) {
  if (!has(value)) return "";
  const m = parseDuration(value);
  if (!m) return String(value);
  if (m < 60) return `${m}′`;
  const rest = m % 60;
  return rest ? `${Math.floor(m / 60)}ω ${rest}′` : `${Math.floor(m / 60)}ω`;
}

function formData(form) {
  const data = {};
  new FormData(form).forEach((value, key) => {
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      data[key] = [].concat(data[key], String(value).trim());
    } else {
      data[key] = typeof value === "string" ? value.trim() : value;
    }
  });
  return data;
}

function kv(label, valueHTML) {
  return valueHTML ? `<div class="kv"><dt>${label}</dt><dd>${valueHTML}</dd></div>` : "";
}

const geoCache = new Map();
async function geocode(address) {
  const text = String(address || "").trim();
  if (text.length < 4) return null;
  if (geoCache.has(text)) return geoCache.get(text);
  const queries = [text, text.replace(/\b\d{3}\s?\d{2}\b/, "").replace(/\s+,/g, ",").trim()].filter((q, i, all) => q && all.indexOf(q) === i);
  for (const q of queries) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=gr&accept-language=el&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) continue;
      const data = await res.json();
      if (data && data[0]) {
        const found = { lat: Number(data[0].lat).toFixed(6), lng: Number(data[0].lon).toFixed(6) };
        geoCache.set(text, found);
        return found;
      }
    } catch { /* offline or blocked: fall back to the plain address */ }
  }
  return null;
}
