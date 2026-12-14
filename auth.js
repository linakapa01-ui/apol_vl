// Σύνδεση χρηστών με email και κωδικό (Supabase Auth, μέσω του REST API του).
// Δεν χρειάζεται εξωτερική βιβλιοθήκη.

const AUTH_KEY = "nv-vlachos-auth";
const AUTH_COOKIE = "nv-vlachos-auth";
const AUTH_MAX_AGE = 60 * 60 * 24 * 400;
const auth = { session: readSession(), refreshing: null };
let onAuthLost = () => {};

function authBase() {
  return String((window.APP_CONFIG || {}).supabaseUrl || "").replace(/\/$/, "");
}

function authCookiePath() {
  return location.pathname.replace(/[^/]*$/, "") || "/";
}
function validSession(session) {
  return session && session.access_token && session.refresh_token ? session : null;
}
function readAuthCookie() {
  try {
    const prefix = `${AUTH_COOKIE}=`;
    const found = document.cookie.split(/; */).find((part) => part.startsWith(prefix));
    if (!found) return null;
    return validSession(JSON.parse(decodeURIComponent(found.slice(prefix.length))));
  } catch {
    return null;
  }
}
function writeAuthCookie(session) {
  try {
    const secure = location.protocol === "https:" ? "; Secure" : "";
    const path = authCookiePath();
    if (!session) {
      document.cookie = `${AUTH_COOKIE}=; Max-Age=0; Path=${path}; SameSite=Lax${secure}`;
      return;
    }
    const value = encodeURIComponent(JSON.stringify(session));
    if (value.length > 3800) return;
    document.cookie = `${AUTH_COOKIE}=${value}; Max-Age=${AUTH_MAX_AGE}; Path=${path}; SameSite=Lax${secure}`;
  } catch { /* cookies blocked */ }
}
function newerSession(a, b) {
  if (!a) return b;
  if (!b) return a;
  return (b.expires_at || 0) >= (a.expires_at || 0) ? b : a;
}
function readSession() {
  let stored = null;
  try { stored = validSession(JSON.parse(localStorage.getItem(AUTH_KEY))); } catch { stored = null; }
  const session = newerSession(stored, readAuthCookie());
  if (session && session !== stored) {
    try { localStorage.setItem(AUTH_KEY, JSON.stringify(session)); } catch { /* quota full: the cookie is enough */ }
  }
  return session;
}
function writeSession(session) {
  auth.session = session;
  writeAuthCookie(session);
  try {
    if (session) localStorage.setItem(AUTH_KEY, JSON.stringify(session));
    else localStorage.removeItem(AUTH_KEY);
  } catch { /* quota full: the cookie still keeps the login */ }
}
function signedIn() {
  auth.session = readSession();
  return Boolean(auth.session);
}

function authMessage(status, json) {
  const code = String((json && (json.error_code || json.error)) || "");
  const text = String((json && (json.msg || json.error_description || json.message)) || "");
  if (code === "invalid_credentials" || code === "invalid_grant" || /invalid login credentials/i.test(text)) return "Λάθος email ή κωδικός.";
  if (code === "email_not_confirmed") return "Το email δεν έχει επιβεβαιωθεί.";
  if (code === "user_banned") return "Ο λογαριασμός είναι απενεργοποιημένος.";
  if (code === "same_password") return "Ο νέος κωδικός πρέπει να είναι διαφορετικός από τον τρέχοντα.";
  if (code === "weak_password") return "Ο κωδικός είναι πολύ εύκολος. Βάλε τουλάχιστον 10 χαρακτήρες.";
  if (status === 429 || /rate_limit/.test(code)) return "Πολλές προσπάθειες. Περίμενε λίγο και ξαναδοκίμασε.";
  return `Σφάλμα σύνδεσης (${status}).`;
}

async function authRequest(path, { method = "POST", body, token } = {}) {
  const cfg = window.APP_CONFIG || {};
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    let response;
    try {
      response = await fetch(`${authBase()}/auth/v1${path}`, {
        method,
        headers: { apikey: cfg.supabaseKey, Authorization: `Bearer ${token || cfg.supabaseKey}`, "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal
      });
    } catch {
      const failure = new Error("Δεν υπάρχει σύνδεση στο ίντερνετ.");
      failure.network = true;
      throw failure;
    }
    const text = await response.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch { json = null; }
    if (!response.ok) {
      const failure = new Error(authMessage(response.status, json));
      failure.status = response.status;
      throw failure;
    }
    return json;
  } finally {
    clearTimeout(timer);
  }
}

function sessionFrom(json) {
  const now = Math.floor(Date.now() / 1000);
  const previous = auth.session || {};
  return {
    access_token: json.access_token,
    refresh_token: json.refresh_token,
    expires_at: Number(json.expires_at) || now + (Number(json.expires_in) || 3600),
    email: (json.user && json.user.email) || previous.email || "",
    user_id: (json.user && json.user.id) || previous.user_id || ""
  };
}

async function signIn(email, password) {
  const json = await authRequest("/token?grant_type=password", { body: { email, password } });
  if (!json || !json.access_token || !json.refresh_token) throw new Error("Σφάλμα σύνδεσης.");
  writeSession(sessionFrom(json));
}

function endSession(message) {
  writeSession(null);
  onAuthLost(message || "");
}

function refreshSession() {
  if (auth.refreshing) return auth.refreshing;
  const current = readSession();
  if (!current) {
    const failure = new Error("Η συνεδρία έληξε. Συνδέσου ξανά.");
    failure.status = 401;
    return Promise.reject(failure);
  }
  auth.session = current;
  auth.refreshing = (async () => {
    try {
      const json = await authRequest("/token?grant_type=refresh_token", { body: { refresh_token: current.refresh_token } });
      if (!json || !json.access_token || !json.refresh_token) throw new Error("Σφάλμα σύνδεσης.");
      writeSession(sessionFrom(json));
    } catch (error) {
      const rejected = !error.network && error.status >= 400 && error.status < 500 && error.status !== 429;
      const latest = readSession();
      // Άλλο άνοιγμα πρόλαβε και ανανέωσε τη συνεδρία: κρατάμε αυτή, δεν ζητάμε ξανά κωδικό.
      if (rejected && latest && latest.refresh_token !== current.refresh_token) {
        auth.session = latest;
        return;
      }
      if (rejected) endSession("Η συνεδρία έληξε. Συνδέσου ξανά.");
      throw error;
    } finally {
      auth.refreshing = null;
    }
  })();
  return auth.refreshing;
}

// Επιστρέφει έγκυρο access token (το ανανεώνει όταν πλησιάζει η λήξη του).
async function getAccessToken() {
  const session = readSession();
  auth.session = session;
  if (!session) return null;
  const now = Math.floor(Date.now() / 1000);
  if (session.expires_at - now > 60) return session.access_token;
  try {
    await refreshSession();
  } catch (error) {
    // Χωρίς ίντερνετ συνεχίζουμε με το τρέχον token όσο ισχύει ακόμα.
    if (error.network && session.expires_at > now) return session.access_token;
    throw error;
  }
  return auth.session ? auth.session.access_token : null;
}

// Αποσύνδεση μόνο από αυτή τη συσκευή (δεν διώχνει τους άλλους χρήστες).
async function signOutRemote() {
  const session = readSession();
  if (!session) return;
  try {
    await authRequest("/logout?scope=local", { token: session.access_token });
  } catch { /* αν αποτύχει, η συνεδρία σβήνεται έτσι κι αλλιώς τοπικά */ }
}

async function changePassword(password) {
  const token = await getAccessToken();
  if (!token) {
    const failure = new Error("Η συνεδρία έληξε. Συνδέσου ξανά.");
    failure.status = 401;
    throw failure;
  }
  await authRequest("/user", { method: "PUT", body: { password }, token });
}
