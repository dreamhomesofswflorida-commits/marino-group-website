// Supabase Edge Function "portal-login": emails a portal client or team member a 6-digit sign-in code
// (plus a one-tap link) through the Marino Group outbox, so sign-in works inside the Marino Homes app.
// Only emails already on file (team, deals, partners, homeowners) get a code.
// Paste into Supabase > Edge Functions > Deploy a new function > Via editor, name: portal-login.
import { createClient } from "npm:@supabase/supabase-js@2";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(URL_, KEY, { auth: { persistSession: false } });
const SITE = "https://marinogroupswfl.com";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function known(email: string) {
  const checks = await Promise.all([
    db.from("team_members").select("email").ilike("email", email).limit(1),
    db.from("deals").select("id").ilike("client_email", email).limit(1),
    db.from("deals").select("id").contains("partner_emails", [email]).limit(1),
    db.from("homes").select("id").ilike("client_email", email).limit(1),
  ]);
  return checks.some((c) => (c.data?.length ?? 0) > 0);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  let email = "";
  try { email = String((await req.json()).email || "").trim().toLowerCase(); } catch { /* empty */ }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return reply({ error: "Enter a valid email" }, 400);
  // Same answer either way, so the form never reveals who is a client.
  if (!(await known(email))) return reply({ ok: true });

  await db.auth.admin.createUser({ email, email_confirm: true }); // ignored if the account already exists
  const { data, error } = await db.auth.admin.generateLink({
    type: "magiclink", email, options: { redirectTo: `${SITE}/portal/` },
  });
  if (error || !data?.properties) return reply({ error: "Could not create a code, please try again" }, 500);
  const code = data.properties.email_otp;
  const link = data.properties.action_link;

  await db.from("outbox").insert({
    kind: "login_code", related_id: crypto.randomUUID(), to_email: email,
    subject: `Your Marino Group sign-in code: ${code}`,
    body: `Your sign-in code is: ${code}\n\nType it in the Marino Homes app or on the portal page. It works for one hour.\n\nOr tap this link to sign in on this device:\n${link}\n\nIf you did not ask for this, you can ignore this email.`,
  });
  // Send right away instead of waiting for the next minute.
  await fetch(`${URL_}/functions/v1/send-outbox`, { method: "POST", headers: { Authorization: `Bearer ${KEY}` } }).catch(() => {});
  return reply({ ok: true });
});
