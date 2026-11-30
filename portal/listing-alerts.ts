// Supabase Edge Function "listing-alerts": emails buyers new listings and price drops that match their saved searches.
// Runs daily from pg_cron (schema-v6.sql), after the listings refresh. Paste into Supabase > Edge Functions > Deploy a new function.
// Reads the public listing feed, remembers every listing in listing_feed, and queues emails in the outbox
// (the send-outbox function delivers them). Who gets alerts:
//   - buyer accounts' saved searches (saved_searches, frequency instant/daily/weekly)
//   - Marino Homes "Get new matches by email" leads (leads.details.criteria)
//   - anyone who saved (hearted) a home that drops in price (favorites)
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const SITE = "https://marinogroupswfl.com";
const FEED = SITE + "/marino-homes/listings.json";
const CFEED = SITE + "/marino-homes/commercial.json";
const money = (n: number) => "$" + Math.round(n).toLocaleString("en-US");
const DAY = 864e5;

type Home = { id: string; addr: string; city: string; zip: string; county?: string; area?: string; kind?: string; price: number; beds?: number | null;
  baths?: number | null; sqft?: number | null; type?: string; feats?: string[]; broker?: string; mls?: string; cap?: number | null; noi?: number | null; title?: string };
type Crit = { deal?: string; ctypes?: string[]; cap?: string | number; kind?: string; q?: string; area?: string; min?: string | number; max?: string | number; beds?: string | number; baths?: string | number; type?: string; feats?: string[]; f?: string[] | string };

function matches(c: Crit, h: Home): boolean {
  const hk = h.kind || "sale";
  if (c.kind === "commercial" || hk.startsWith("commercial")) {
    if (c.kind !== "commercial" || !hk.startsWith("commercial")) return false;
    if (hk !== "commercial-" + (c.deal || "sale")) return false;
    if (c.ctypes && c.ctypes.length && !c.ctypes.includes(String(h.type))) return false;
    if (c.cap && (h.cap || 0) < +c.cap) return false;
    if (c.max && h.price && h.price > +c.max) return false;
    const q = String(c.q || "").trim().toLowerCase();
    if (q && !q.split(/[,;]+/).map((x) => x.trim()).filter(Boolean).some((x) => `${h.addr} ${h.city} ${h.zip} ${h.county || ""}`.toLowerCase().includes(x))) return false;
    return true;
  }
  const kind = c.kind || "sale";
  if (((h.kind || "sale") === "rent") !== (kind === "rent")) return false;
  const q = String(c.q || c.area || "").trim().toLowerCase();
  if (q && !`${h.addr} ${h.city} ${h.zip} ${h.county || ""} ${h.area || ""} ${h.mls || ""}`.toLowerCase().includes(q)) return false;
  if (c.min && h.price < +c.min) return false;
  if (c.max && h.price > +c.max) return false;
  if (c.beds && (h.beds || 0) < +c.beds) return false;
  if (c.baths && (h.baths || 0) < +c.baths) return false;
  if (c.type) { const t = String(c.type).toLowerCase().replace(/[^a-z]/g, ""), ht = String(h.type || "").toLowerCase().replace(/[^a-z]/g, "");
    if (!(ht.includes(t.slice(0, 5)) || t.includes(ht.slice(0, 5)))) return false; }
  const feats = ([] as string[]).concat(c.feats || [], c.f || []).filter(Boolean);
  if (feats.length && !feats.every((x) => (h.feats || []).includes(x))) return false;
  return true;
}
function describe(c: Crit): string {
  const p: string[] = [];
  if (c.kind === "commercial") { p.push("Commercial " + (c.deal === "lease" ? "for lease" : "for sale")); if (c.ctypes?.length) p.push(c.ctypes.join(", ")); if (c.q) p.push(String(c.q)); if (c.max) p.push("up to " + money(+c.max)); if (c.cap) p.push(c.cap + "%+ cap"); return p.join(" · "); }
  if (c.kind === "rent") p.push("For rent");
  if (c.q || c.area) p.push(String(c.q || c.area));
  if (c.max) p.push("up to " + money(+c.max)); else if (c.min) p.push(money(+c.min) + "+");
  if (c.beds) p.push(c.beds + "+ beds");
  if (c.type) p.push(String(c.type));
  const feats = ([] as string[]).concat(c.feats || [], c.f || []).filter(Boolean); if (feats.length) p.push(feats.join(", "));
  return p.join(" · ") || "Southwest Florida homes";
}
function line(h: Home, oldPrice?: number): string {
  if ((h.kind || "").startsWith("commercial"))
    return `• ${h.type}: ${h.title || h.addr}${h.price ? " · " + money(h.price) : ""}${oldPrice ? ` (was ${money(oldPrice)})` : ""}${h.cap ? ` · ${h.cap}% cap` : ""}${h.sqft ? ` · ${Number(h.sqft).toLocaleString()} sq ft` : ""}\n  ${h.addr}, ${h.city} ${h.zip}\n  ${SITE}/marino-homes/#commercial` + (h.broker ? `\n  Listing courtesy of ${h.broker}` : "");
  const facts = h.beds == null ? (h.type || "Land") : `${h.beds} bd / ${h.baths} ba${h.sqft ? " · " + Number(h.sqft).toLocaleString() + " sq ft" : ""}`;
  return `• ${money(h.price)}${h.kind === "rent" ? "/mo" : ""}${oldPrice ? ` (was ${money(oldPrice)})` : ""} · ${facts}\n  ${h.addr}, ${h.city} ${h.zip}\n  ${SITE}/marino-homes/#home=${h.id}` +
    (h.broker ? `\n  Listing courtesy of ${h.broker}` : "");
}
const DISCLAIMER = "Listing data from the Internet Data Exchange of Southwest Florida MLS, Ltd., deemed reliable but not guaranteed.";

Deno.serve(async () => {
  const now = new Date(), today = now.toISOString().slice(0, 10), monday = now.getUTCDay() === 1;
  let homes: Home[];
  try { homes = await (await fetch(FEED + "?t=" + Date.now())).json(); } catch (e) { return new Response("feed error " + e, { status: 500 }); }
  try { const com = await (await fetch(CFEED + "?t=" + Date.now())).json();
    if (Array.isArray(com)) for (const c of com) if (c && c.id && !c._note) homes.push({ ...c, id: String(c.id), kind: "commercial-" + (c.deal || "sale"), price: Number(c.price || 0), feats: [] }); } catch (_) { /* no commercial feed yet */ }
  if (!Array.isArray(homes) || !homes.length) return new Response("empty feed", { status: 200 });

  // 1) remember listings: new ones and price cuts
  const { data: prev, error: pe } = await db.from("listing_feed").select("id,price,active");
  if (pe) return new Response(pe.message, { status: 500 });
  const seed = !prev!.length, P = new Map(prev!.map((r) => [r.id, r]));
  const base = (h: Home) => ({ id: String(h.id), data: h, price: h.price, last_seen: now.toISOString(), active: true });
  const fresh = homes.filter((h) => !P.has(String(h.id))).map((h) => ({ ...base(h), first_seen: seed ? "2000-01-01T00:00:00Z" : now.toISOString() }));
  const known = homes.filter((h) => P.has(String(h.id)) && !(h.price < Number(P.get(String(h.id))!.price))).map(base);
  const cuts = homes.filter((h) => P.has(String(h.id)) && h.price < Number(P.get(String(h.id))!.price))
    .map((h) => ({ ...base(h), prev_price: P.get(String(h.id))!.price, price_cut_at: now.toISOString() }));
  for (const batch of [fresh, known, cuts]) for (let i = 0; i < batch.length; i += 500) {
    const { error } = await db.from("listing_feed").upsert(batch.slice(i, i + 500)); if (error) return new Response("save error " + error.message, { status: 500 }); }
  const rows = [...fresh, ...known, ...cuts];
  const live = new Set(rows.map((r) => r.id));
  const gone = prev!.filter((r) => r.active && !live.has(r.id)).map((r) => r.id);
  if (gone.length) await db.from("listing_feed").update({ active: false }).in("id", gone);

  // 2) events in the last 8 days (weekly searches look back 7 days; daily ones are de-duplicated by alert_sent)
  const since = new Date(now.getTime() - 8 * DAY).toISOString();
  const { data: feed } = await db.from("listing_feed").select("*").eq("active", true).or(`first_seen.gte.${since},price_cut_at.gte.${since}`);
  const events = (feed || []).flatMap((r) => {
    const ev: { key: string; h: Home; old?: number; at: string }[] = [];
    if (r.first_seen >= since) ev.push({ key: "new", h: r.data, at: r.first_seen });
    if (r.price_cut_at && r.price_cut_at >= since) ev.push({ key: "cut:" + r.price, h: r.data, old: Number(r.prev_price), at: r.price_cut_at });
    return ev;
  });
  if (!events.length) return new Response(`ok: ${homes.length} listings, no new events`, { status: 200 });

  // 3) who wants what
  type Who = { who: string; rel: string; email: string; name: string; crits: Crit[]; weekly: boolean; manage: string };
  const people: Who[] = [];
  const { data: ss } = await db.from("saved_searches").select("*").neq("frequency", "off");
  for (const s of ss || []) if (s.email) people.push({ who: "ss:" + s.id, rel: s.id, email: s.email, name: "", crits: [s.criteria || {}], weekly: s.frequency === "weekly",
    manage: `Change or stop this alert: ${SITE}/homes/ (Saved searches)` });
  const { data: leads } = await db.from("leads").select("id,name,email,details,token,unsubscribed,status,lead_type").in("lead_type", ["buyer", "investor"]).eq("unsubscribed", false).not("email", "is", null);
  for (const l of leads || []) {
    const c = l.details?.criteria; if (!Array.isArray(c) || !c.length || ["Lost"].includes(l.status)) continue;
    people.push({ who: "lead:" + l.id, rel: l.id, email: l.email, name: String(l.name || "").split(" ")[0], crits: c, weekly: l.details?.frequency === "weekly",
      manage: `Stop these emails: ${SITE}/unsubscribe/?t=${l.token}` });
  }

  const { data: sent } = await db.from("alert_sent").select("who,listing_id,event").gte("created_at", new Date(now.getTime() - 60 * DAY).toISOString());
  const done = new Set((sent || []).map((s) => `${s.who}|${s.listing_id}|${s.event}`));
  let queued = 0;
  const log: { who: string; listing_id: string; event: string }[] = [];

  for (const p of people) {
    if (p.weekly && !monday) continue;
    const hits = events.filter((e) => !done.has(`${p.who}|${e.h.id}|${e.key}`) && p.crits.some((c) => matches(c, e.h)));
    if (!hits.length) continue;
    const news = hits.filter((e) => e.key === "new"), cuts = hits.filter((e) => e.key !== "new");
    const subject = news.length && cuts.length ? `${news.length} new + ${cuts.length} price drop${cuts.length > 1 ? "s" : ""} for your search`
      : news.length ? `${news.length} new home${news.length > 1 ? "s" : ""} for your search` : `Price drop: ${cuts[0].h.addr}${cuts.length > 1 ? ` and ${cuts.length - 1} more` : ""}`;
    const body = `Hi${p.name ? " " + p.name : ""},\n\nHere ${hits.length > 1 ? "are homes" : "is a home"} matching your search (${p.crits.map(describe).join(" | ")}).\n\n` +
      (news.length ? `NEW\n${news.map((e) => line(e.h)).join("\n\n")}\n\n` : "") +
      (cuts.length ? `PRICE DROPS\n${cuts.map((e) => line(e.h, e.old)).join("\n\n")}\n\n` : "") +
      `Want to see one? Reply to this email or call/text (239) 776-2393 and we'll set up a tour.\n\n${p.manage}\n\n${DISCLAIMER}`;
    const { error } = await db.rpc("queue_mail", { p_kind: "alert_" + today, p_rel: p.rel, p_to: p.email, p_subject: subject, p_body: body });
    if (!error) { queued++; hits.forEach((e) => log.push({ who: p.who, listing_id: String(e.h.id), event: e.key })); }
  }

  // 4) hearted homes that dropped in price
  const cutIds = events.filter((e) => e.key !== "new").map((e) => String(e.h.id));
  if (cutIds.length) {
    const { data: favs } = await db.from("favorites").select("id,email,listing_id").in("listing_id", cutIds);
    for (const f of favs || []) {
      const e = events.find((x) => x.key !== "new" && String(x.h.id) === f.listing_id)!;
      const who = "fav:" + f.email;
      if (!f.email || done.has(`${who}|${f.listing_id}|${e.key}`)) continue;
      const { error } = await db.rpc("queue_mail", { p_kind: "pricecut_" + e.key, p_rel: f.id, p_to: f.email, p_subject: `Price drop on a home you saved: ${e.h.addr}`,
        p_body: `Hi,\n\nA home you saved just dropped in price.\n\n${line(e.h, e.old)}\n\nWant to see it? Reply or call/text (239) 776-2393.\n\nYour saved homes: ${SITE}/homes/\n\n${DISCLAIMER}` });
      if (!error) { queued++; log.push({ who, listing_id: f.listing_id, event: e.key }); }
    }
  }
  if (log.length) await db.from("alert_sent").insert(log);
  return new Response(`ok: ${homes.length} listings, ${events.length} events, ${people.length} searches, ${queued} emails queued${seed ? " (first run: existing listings recorded, no alerts)" : ""}`, { status: 200 });
});
