// Service worker: κρατά την εφαρμογή στη συσκευή ώστε να ανοίγει και χωρίς σήμα.
// Δεν αποθηκεύει δεδομένα πελατών. Αυτά μένουν στο localStorage και στη βάση.
// Όταν αλλάξεις αυτό το αρχείο, ο browser το ενημερώνει μόνος του.
// Αν χρειαστεί να καθαριστεί η παλιά αποθήκευση, αύξησε τον αριθμό στο SHELL_CACHE.
const IMAGE_CACHE = "nv-images-1";
const SHELL_CACHE = "nv-shell-27";
const NETWORK_TIMEOUT = 4000;

// Κατεβάζει το index.html και όλα τα αρχεία που φορτώνει, ώστε να είναι έτοιμα offline.
async function precacheShell() {
  const cache = await caches.open(SHELL_CACHE);
  const base = self.registration.scope;
  const response = await fetch(new Request(`${base}index.html`, { cache: "reload" }));
  if (!response.ok) return;
  const copy = response.clone();
  const html = await response.text();
  await cache.put(`${base}index.html`, copy.clone());
  await cache.put(base, copy);
  const urls = new Set();
  for (const match of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
    let url;
    try { url = new URL(match[1], base); } catch { continue; }
    if (url.origin === self.location.origin) urls.add(url.href);
  }
  await Promise.allSettled([...urls].map(async (href) => {
    const res = await fetch(new Request(href, { cache: "reload" }));
    if (res.ok) await cache.put(href, res);
  }));
}

self.addEventListener("install", (event) => {
  event.waitUntil(precacheShell().catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== IMAGE_CACHE && k !== SHELL_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Πρώτα το δίκτυο (ώστε να παίρνεις πάντα τη νέα έκδοση), και αν δεν απαντήσει
// σε λίγα δευτερόλεπτα ή δεν υπάρχει σήμα, η αποθηκευμένη.
async function shellResponse(request) {
  const cache = await caches.open(SHELL_CACHE);
  const network = fetch(request, { cache: "no-cache" }).then((res) => {
    if (res.ok && res.type === "basic") cache.put(request, res.clone());
    return res;
  });
  network.catch(() => {});
  try {
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), NETWORK_TIMEOUT));
    return await Promise.race([network, timeout]);
  } catch {
    const hit = (await cache.match(request)) || (await cache.match(request, { ignoreSearch: true }));
    if (hit) return hit;
    if (request.mode === "navigate") {
      const page = await cache.match(`${self.registration.scope}index.html`);
      if (page) return page;
    }
    return Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.includes("/assets/")) {
    event.respondWith(
      caches.open(IMAGE_CACHE).then((cache) => cache.match(request).then((hit) => {
        const network = fetch(request).then((res) => {
          if (res.ok) cache.put(request, res.clone());
          return res;
        }).catch(() => hit || Response.error());
        return hit || network;
      }))
    );
    return;
  }
  event.respondWith(shellResponse(request));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ("focus" in client) return client.focus();
      }
      return self.clients.openWindow("./index.html");
    })
  );
});
