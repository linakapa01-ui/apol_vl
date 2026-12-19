// Στέλνει ειδοποίηση στο κινητό μισή ώρα πριν από κάθε ραντεβού.
// Την καλεί ο χρονοδιακόπτης της βάσης κάθε λεπτό (δες supabase/push.sql).
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const LEAD_MS = 30 * 60 * 1000;
const TIME_ZONE = "Europe/Athens";

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT") || "mailto:admin@example.com",
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!,
);

type Appt = { id: string; customerId?: string; date?: string; time?: string; status?: string; service?: string };
type Person = { id: string; name?: string; firstName?: string; lastName?: string; address?: string };

function zoneOffsetMs(utcMs: number): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: TIME_ZONE, hourCycle: "h23",
      year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(new Date(utcMs)).map((p) => [p.type, p.value]),
  );
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return asUtc - utcMs;
}

// Η ημερομηνία και η ώρα του ραντεβού είναι ώρα Ελλάδας.
function startMs(appt: Appt): number {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(appt.date || "");
  const t = /^(\d{1,2}):(\d{2})/.exec(appt.time || "");
  if (!d || !t) return NaN;
  const naive = Date.UTC(+d[1], +d[2] - 1, +d[3], +t[1], +t[2]);
  let guess = naive - zoneOffsetMs(naive);
  guess = naive - zoneOffsetMs(guess);
  return guess;
}

function personName(p?: Person): string {
  if (!p) return "Ραντεβού";
  return (p.name || [p.firstName, p.lastName].filter(Boolean).join(" ") || "Ραντεβού").trim();
}

Deno.serve(async (req) => {
  const secret = Deno.env.get("CRON_SECRET");
  if (!secret || req.headers.get("x-cron-secret") !== secret) {
    return new Response("forbidden", { status: 403 });
  }

  const { data: row, error } = await supabase.from("app_data").select("data").eq("id", "main").maybeSingle();
  if (error) return new Response(error.message, { status: 500 });
  const data = (row?.data || {}) as { appointments?: Appt[]; customers?: Person[] };
  const people = new Map((data.customers || []).map((c) => [c.id, c]));
  const now = Date.now();

  const due = (data.appointments || []).filter((a) => {
    if (a.status && a.status !== "scheduled") return false;
    const start = startMs(a);
    return Number.isFinite(start) && start > now && start - now <= LEAD_MS + 30_000;
  });

  const { data: subs } = await supabase.from("app_push_subs").select("endpoint, sub");
  if (!subs || !subs.length) return Response.json({ due: due.length, sent: 0 });
  let sent = 0;

  for (const appt of due) {
    const key = `${appt.id}|${appt.date}|${appt.time}`;
    const { error: dup } = await supabase.from("app_push_sent").insert({ key });
    if (dup) continue;
    const person = people.get(appt.customerId || "");
    const mins = Math.max(1, Math.round((startMs(appt) - now) / 60000));
    const payload = JSON.stringify({
      title: mins >= 25 ? "Σε μισή ώρα" : `Σε ${mins} λεπτά`,
      body: `${appt.time} · ${personName(person)}${person?.address ? ` · ${person.address}` : ""}`,
      apptId: appt.id,
      tag: `appt-${appt.id}`,
    });
    for (const s of subs || []) {
      try {
        await webpush.sendNotification(s.sub, payload, { TTL: 1800, urgency: "high" });
        sent += 1;
      } catch (err) {
        const code = (err as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await supabase.from("app_push_subs").delete().eq("endpoint", s.endpoint);
      }
    }
  }

  await supabase.from("app_push_sent").delete().lt("sent_at", new Date(now - 3 * 86400000).toISOString());
  return Response.json({ due: due.length, sent });
});
