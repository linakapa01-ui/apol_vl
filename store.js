const KEY = "nv-vlachos-v1";
const SYNC_KEY = "nv-vlachos-sync";
const DIRTY_KEY = "nv-vlachos-dirty";
const BACKUP_KEY = "nv-vlachos-lastbackup";
const ROLE_KEY = "nv-vlachos-role";
const COLLECTIONS = ["customers", "appointments", "templates"];
const DEFAULT_CATEGORIES = ["Απεντόμωση", "Μυοκτονία", "Απολύμανση", "Μυρμήγκια", "Κουνούπια", "Άλλο"];
const TOMBSTONE_DAYS = 90;

const known = {};
let dirty = localStorage.getItem(DIRTY_KEY) === "1";
let state = load();
const sync = { status: "off", at: 0, error: "", busy: false };
let pushTimer = 0;
let onRemoteChange = () => {};
let onSyncStatus = () => {};

function uid(prefix) {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function defaultSettings() {
  return { id: "settings", businessName: "Νίκος Βλάχος", logo: "", adminPhone: "", categories: [...DEFAULT_CATEGORIES] };
}
function defaultTemplates() {
  return [
    { id: "t-reminder", title: "Υπενθύμιση ραντεβού", text: "Καλημέρα {όνομα}, σας υπενθυμίζω ότι έχουμε ραντεβού {ημερομηνία} στις {ώρα}. Νίκος Βλάχος" },
    { id: "t-weather", title: "Μεταφορά λόγω καιρού", text: "Καλημέρα, λόγω κακοκαιρίας θα χρειαστεί να μεταφέρουμε το ραντεβού μας. Θα σας ενημερώσω για τη νέα ημερομηνία. Ευχαριστώ για την κατανόηση." },
    { id: "t-repeat", title: "Νέα επίσκεψη", text: "Καλημέρα {όνομα}, πέρασε αρκετός καιρός από την τελευταία επίσκεψη. Θέλετε να κλείσουμε νέο ραντεβού;" },
    { id: "t-payment", title: "Υπενθύμιση πληρωμής", text: "Καλημέρα {όνομα}, υπενθυμίζω την εκκρεμή πληρωμή {ποσό} για την τελευταία επίσκεψη. Ευχαριστώ." },
    { id: "t-thanks", title: "Ευχαριστώ", text: "Ευχαριστώ πολύ για την εμπιστοσύνη σας! Για οτιδήποτε χρειαστείτε είμαι στη διάθεσή σας. Νίκος Βλάχος" }
  ];
}

function sigOf(record) {
  const { _u, _h, ...rest } = record;
  return JSON.stringify(rest);
}
function preStamp(record) {
  record._h = sigOf(record);
  record._u = 0;
  return record;
}

function seed() {
  const customers = [];
  const appointments = [];
  customers.forEach(preStamp);
  appointments.forEach(preStamp);
  const templates = defaultTemplates().map(preStamp);
  return {
    customers, appointments, templates,
    settings: preStamp(defaultSettings()),
    tombstones: { customers: {}, appointments: {}, templates: {} },
    notifications: [], theme: "dark", notifiedOn: ""
  };
}

function pruneOrphans(data) {
  const ids = new Set(data.customers.map((c) => c.id));
  const orphans = data.appointments.filter((a) => !ids.has(a.customerId));
  if (!orphans.length) return false;
  const now = Date.now();
  orphans.forEach((a) => { data.tombstones.appointments[a.id] = now; });
  data.appointments = data.appointments.filter((a) => ids.has(a.customerId));
  return true;
}

function normalise(data) {
  data.customers ||= [];
  data.appointments ||= [];
  data.notifications ||= [];
  data.theme ||= "dark";
  data.notifiedOn ||= "";
  if (!Array.isArray(data.remindedKeys)) data.remindedKeys = [];
  data.tombstones ||= {};
  COLLECTIONS.forEach((name) => { data.tombstones[name] ||= {}; });
  if (!data.settings) {
    data.settings = { ...defaultSettings(), adminPhone: data.adminPhone || "" };
  }
  delete data.adminPhone;
  data.settings.id = "settings";
  if (!Array.isArray(data.settings.categories) || !data.settings.categories.length) data.settings.categories = [...DEFAULT_CATEGORIES];
  if (!Array.isArray(data.templates)) data.templates = defaultTemplates().map(preStamp);
  data.appointments.forEach((appt) => {
    if (!appt.status) appt.status = "scheduled";
    if (appt.duration == null) appt.duration = "";
    if (!appt.log) appt.log = [];
  });
  pruneOrphans(data);
  data._addressCleanup = tidyAllCustomerAddresses(data);
  return data;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return normalise(seed());
    const data = JSON.parse(raw);
    if (!data.customers || !data.appointments) return normalise(seed());
    return normalise(data);
  } catch {
    return normalise(seed());
  }
}

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
}
function setDirty(value) {
  dirty = value;
  try { localStorage.setItem(DIRTY_KEY, value ? "1" : "0"); } catch { /* ignore */ }
}

function stamp() {
  const now = Date.now();
  COLLECTIONS.forEach((name) => {
    const ids = new Set();
    state[name].forEach((record) => {
      ids.add(record.id);
      const sig = sigOf(record);
      if (record._h !== sig) {
        record._h = sig;
        record._u = now;
      }
    });
    (known[name] || new Set()).forEach((id) => {
      if (!ids.has(id)) state.tombstones[name][id] = now;
    });
    known[name] = ids;
  });
  const sig = sigOf(state.settings);
  if (state.settings._h !== sig) {
    state.settings._h = sig;
    state.settings._u = now;
  }
}
function initKnown() {
  COLLECTIONS.forEach((name) => { known[name] = new Set(state[name].map((r) => r.id)); });
}
function save() {
  stamp();
  persist();
  setDirty(true);
  schedulePush();
}

function snapshot() {
  const limit = Date.now() - TOMBSTONE_DAYS * 86400000;
  const tombstones = {};
  COLLECTIONS.forEach((name) => {
    tombstones[name] = {};
    Object.entries(state.tombstones[name]).forEach(([id, ts]) => { if (ts > limit) tombstones[name][id] = ts; });
  });
  return { customers: state.customers, appointments: state.appointments, templates: state.templates, settings: state.settings, tombstones };
}

function mergeRemote(remote) {
  let changed = false;
  COLLECTIONS.forEach((name) => {
    const map = new Map(state[name].map((r) => [r.id, r]));
    const tomb = { ...(state.tombstones[name] || {}) };
    Object.entries((remote.tombstones || {})[name] || {}).forEach(([id, ts]) => { tomb[id] = Math.max(tomb[id] || 0, ts); });
    (remote[name] || []).forEach((incoming) => {
      const mine = map.get(incoming.id);
      if (!mine || (incoming._u || 0) > (mine._u || 0)) {
        map.set(incoming.id, incoming);
        changed = true;
      }
    });
    Object.entries(tomb).forEach(([id, ts]) => {
      const record = map.get(id);
      if (record && ts >= (record._u || 0)) {
        map.delete(id);
        changed = true;
      }
    });
    state[name] = [...map.values()];
    state.tombstones[name] = tomb;
  });
  if (remote.settings && (remote.settings._u || 0) > (state.settings._u || 0)) {
    state.settings = remote.settings;
    changed = true;
  }
  if (pruneOrphans(state)) changed = true;
  if (tidyAllCustomerAddresses(state)) changed = true;
  return changed;
}

function syncConfigured() {
  const cfg = window.APP_CONFIG || {};
  return Boolean(cfg.supabaseUrl && cfg.supabaseKey);
}
function syncEnabled() {
  return syncConfigured() && signedIn();
}

// Ρόλος χρήστη: "editor" (βλέπει και αλλάζει) ή "viewer" (μόνο βλέπει).
// Η πραγματική προστασία είναι στη βάση (app_put_state). Εδώ κρύβονται απλώς οι ενέργειες.
let role = (() => { try { return localStorage.getItem(ROLE_KEY) || "editor"; } catch { return "editor"; } })();
let roleChecked = false;
let roleAt = 0;
const ROLE_RECHECK_MS = 5 * 60 * 1000;
let onRoleChange = () => {};
function readOnly() {
  return syncEnabled() && role === "viewer";
}
function setRole(value) {
  if (value !== "viewer" && value !== "editor") return;
  const wasConfirmed = roleChecked;
  roleChecked = true;
  roleAt = Date.now();
  if (value === role) return;
  role = value;
  try { localStorage.setItem(ROLE_KEY, role); } catch { /* ignore */ }
  onRoleChange(wasConfirmed);
}
async function checkRole() {
  try {
    setRole(await rpc("app_my_role", {}));
  } catch (error) {
    // Παλιό supabase.sql χωρίς ρόλους: όλοι είναι editors, όπως πριν.
    if (error && error.status === 404) setRole("editor");
    else throw error;
  }
}
// Μετά από νέα σύνδεση ο ρόλος ξαναελέγχεται από τη βάση στον πρώτο συγχρονισμό.
function recheckRole() {
  roleChecked = false;
}

// Ο «θεατής» δεν στέλνει ποτέ δεδομένα. Παίρνει ακριβώς ό,τι υπάρχει στη βάση, και
// κάθε τοπική αλλαγή που τυχόν έγινε αναιρείται.
function adoptRemote(remote) {
  const before = JSON.stringify(snapshot());
  COLLECTIONS.forEach((name) => {
    state[name] = Array.isArray(remote[name]) ? remote[name] : [];
    state.tombstones[name] = { ...((remote.tombstones || {})[name] || {}) };
  });
  if (remote.settings) state.settings = remote.settings;
  normalise(state);
  initKnown();
  persist();
  return JSON.stringify(snapshot()) !== before;
}
function setSyncStatus(status, error = "") {
  sync.status = status;
  sync.error = error;
  if (status === "ok") sync.at = Date.now();
  onSyncStatus();
}

async function rpc(name, body, canRetry = true) {
  const cfg = window.APP_CONFIG;
  const token = await getAccessToken();
  if (!token) {
    const failure = new Error("401 Δεν έχεις συνδεθεί");
    failure.status = 401;
    throw failure;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    let response;
    try {
      response = await fetch(`${cfg.supabaseUrl.replace(/\/$/, "")}/rest/v1/rpc/${name}`, {
        method: "POST",
        headers: { apikey: cfg.supabaseKey, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal
      });
    } catch {
      // Χωρίς σήμα, ή ο διακομιστής δεν απαντά: δεν είναι σφάλμα της εφαρμογής.
      const failure = new Error("Δεν υπάρχει σύνδεση με τη βάση.");
      failure.network = true;
      throw failure;
    }
    if (response.status === 401 && canRetry) {
      // Το token μπορεί να έληξε νωρίτερα από το αναμενόμενο: ανανέωση και μία νέα προσπάθεια.
      clearTimeout(timer);
      await refreshSession();
      return rpc(name, body, false);
    }
    if (!response.ok) {
      const text = await response.text();
      const failure = new Error(`${response.status} ${text.slice(0, 160)}`);
      failure.status = response.status;
      throw failure;
    }
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  } finally {
    clearTimeout(timer);
  }
}

function schedulePush() {
  if (!syncEnabled()) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(syncNow, 1200);
}

let remoteVersion = null;
function sameInstant(a, b) {
  return a === b || (Boolean(a) && Boolean(b) && new Date(a).getTime() === new Date(b).getTime());
}
let versionApi = true;
async function peekVersion() {
  if (!versionApi) return undefined;
  try {
    return await rpc("app_get_version", {});
  } catch (error) {
    if (/^(400|404)/.test(String(error.message))) {
      versionApi = false;
      return undefined;
    }
    throw error;
  }
}

async function syncNow() {
  if (!syncEnabled() || sync.busy) return;
  if (!navigator.onLine) {
    setSyncStatus("offline");
    return;
  }
  sync.busy = true;
  setSyncStatus("syncing");
  let remoteChanged = false;
  let retrySoon = false;
  try {
    // Ο ρόλος ελέγχεται στην αρχή και ξανά κάθε λίγα λεπτά, ώστε μια αλλαγή από τον
    // διαχειριστή να φτάνει στη συσκευή χωρίς να χρειάζεται επανεκκίνηση.
    if (!roleChecked || Date.now() - roleAt > ROLE_RECHECK_MS) await checkRole();
    for (let attempt = 0; attempt < 4; attempt++) {
      if (attempt === 0 && remoteVersion && versionApi) {
        if (dirty) {
          if (!readOnly()) {
            stamp();
            persist();
            const quick = await rpc("app_put_state", { p_data: snapshot(), p_expected: remoteVersion });
            if (quick) {
              remoteVersion = quick;
              setDirty(false);
              break;
            }
          }
        } else {
          const current = await peekVersion();
          if (current !== undefined && sameInstant(current, remoteVersion)) break;
        }
      }
      const remote = await rpc("app_get_state", {});
      if (remote && remote.role) setRole(remote.role);
      remoteVersion = remote ? remote.updated_at : null;
      const hasData = Boolean(remote && remote.data && Object.keys(remote.data).length);
      if (readOnly()) {
        if (hasData && adoptRemote(remote.data)) remoteChanged = true;
        setDirty(false);
        break;
      }
      if (hasData && mergeRemote(remote.data)) {
        remoteChanged = true;
        initKnown();
      }
      stamp();
      persist();
      if (hasData && !dirty) break;
      const version = await rpc("app_put_state", { p_data: snapshot(), p_expected: remote ? remote.updated_at : null });
      if (version) {
        remoteVersion = version;
        setDirty(false);
        break;
      }
    }
    setSyncStatus("ok");
    if (remoteChanged) onRemoteChange();
  } catch (error) {
    if (!signedIn()) {
      remoteVersion = null;
      setSyncStatus("off");
    } else if (error && error.network) {
      setSyncStatus("offline");
    } else if (error && error.status === 400 && /read only/i.test(String(error.message))) {
      // Ο διαχειριστής άλλαξε τον ρόλο σε «μόνο προβολή»: τραβάμε ξανά τα δεδομένα της βάσης.
      remoteVersion = null;
      setRole("viewer");
      setSyncStatus("ok");
      retrySoon = true;
    } else if (error && (error.status === 401 || error.status === 403)) {
      remoteVersion = null;
      setSyncStatus("off");
      endSession(error.status === 403
        ? "Αυτός ο λογαριασμός δεν έχει πρόσβαση. Ζήτησε από τον διαχειριστή να τον ενεργοποιήσει."
        : "Η συνεδρία έληξε. Συνδέσου ξανά.");
    } else {
      setSyncStatus("error", String(error.message || error));
    }
  } finally {
    sync.busy = false;
    if (retrySoon) setTimeout(syncNow, 50);
  }
}

// Στέλνει τις αλλαγές που περιμένουν πριν από αποσύνδεση.
async function flushSync() {
  if (!syncEnabled()) return;
  for (let round = 0; round < 3 && dirty; round++) {
    for (let wait = 0; sync.busy && wait < 100; wait++) await new Promise((resolve) => setTimeout(resolve, 200));
    await syncNow();
  }
}

// Σβήνει τα δεδομένα της εφαρμογής από αυτή τη συσκευή.
function wipeLocal() {
  remoteVersion = null;
  clearTimeout(pushTimer);
  [KEY, DIRTY_KEY, SYNC_KEY, BACKUP_KEY, ROLE_KEY].forEach((key) => {
    try { localStorage.removeItem(key); } catch { /* ignore */ }
  });
  role = "editor";
  roleChecked = false;
  // Μηδενίζεται και η μνήμη, ώστε να μη ξαναγραφτούν τα παλιά δεδομένα από κάποια αποθήκευση.
  state = normalise(seed());
  dirty = false;
  initKnown();
}

// Όλα τα δεδομένα της εφαρμογής σε ένα αρχείο για αντίγραφο ασφαλείας.
function backupPayload() {
  stamp();
  persist();
  return { app: "nv-vlachos", format: 1, exportedAt: new Date().toISOString(), data: snapshot() };
}
function lastBackupAt() {
  try { return Number(localStorage.getItem(BACKUP_KEY)) || 0; } catch { return 0; }
}
function markBackup() {
  try { localStorage.setItem(BACKUP_KEY, String(Date.now())); } catch { /* ignore */ }
}

// Ο παλιός κωδικός ομάδας δεν χρησιμοποιείται πια: καθαρίζεται από τη συσκευή.
try { localStorage.removeItem(SYNC_KEY); } catch { /* ignore */ }

initKnown();
stamp();
persist();
if (state._addressCleanup) {
  state._addressCleanupToast = state._addressCleanup;
  delete state._addressCleanup;
  setDirty(true);
}
setInterval(() => { if (!document.hidden) syncNow(); }, 20000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) syncNow(); });
window.addEventListener("online", syncNow);
