// Supabase Edge Function "marino-ai": the Marino Group AI assistant ("Ask Marino").
// Modes:
//   chat    - signed-in client or partner asks about their own deal or home (reads only what the portal lets them see)
//   doc     - plain-English summary of a shared PDF in the portal (cached on the document row)
//   search  - turns "3 bed under 500k in Naples with a pool" into app search filters (public, rate limited)
//   updates - weekly AI note to sellers with an active listing (called by pg_cron with the cron secret)
// Secrets: ANTHROPIC_API_KEY (add in Supabase > Edge Functions > Secrets). SUPABASE_* are automatic.
// Paste into Supabase > Edge Functions > Deploy a new function > Via editor, name: marino-ai.
import { createClient } from "npm:@supabase/supabase-js@2";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const AI_KEY = (Deno.env.get("ANTHROPIC_API_KEY") || "").replace(/\s+/g, "") || undefined;
const MODEL = "claude-haiku-5-5";
const admin = createClient(URL_, SERVICE, { auth: { persistSession: false } });

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-mg-cron",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });

const RULES = `You are "Ask Marino", the assistant for Marino Group, a real estate team in Southwest Florida brokered by Waterfront Realty Group, Inc.
Rules you always follow:
- Answer only from the client's file below and general, factual real estate knowledge for Florida. If the file does not say, say you don't see it and offer to have their agent follow up. Never invent dates, prices or status.
- Fair housing: never describe or compare neighborhoods, schools or areas by the race, color, religion, national origin, sex, disability or familial status of the people who live there. Do not use phrases like "family-friendly", "safe neighborhood", "good for kids" or "exclusive". Talk about the home, price, features, distances and public facts only.
- You are not a lawyer, lender, inspector or tax adviser. For legal, tax, loan or contract questions give a short general explanation and say their agent or the right professional should confirm.
- Negotiation, offers, price changes, repair requests, money and any decision go to their agent. Only when the client clearly asks for an action only their agent can take (change a price, make or answer an offer, schedule something, send a document) or says they want a person to contact them, end your reply with one line exactly like: HANDOFF: <one sentence for the agent>. Do NOT hand off just because information is missing or for wiring or general questions; instead tell them they can ask "please have my agent call me".
- Wire fraud: never give or confirm wiring instructions. Tell them to call the title company at a known phone number before sending money.
- Reply in the language the client writes in (English or Spanish). Be warm, short and clear: 2 to 6 sentences, plain words. Plain text only: no markdown, no asterisks, no bold, no tables.
- Never use the word "client"; say "customer" (Florida brokerage rules). The portal is called the Customer Portal.`;

async function claude(system: string, messages: unknown[], maxTokens = 500) {
  const send = (auth: Record<string, string>) => fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { ...auth, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: maxTokens + 4000, system, messages }),
  });
  let r = await send({ "x-api-key": AI_KEY! });
  if (r.status === 401) r = await send({ "Authorization": `Bearer ${AI_KEY}` }); // newer key types
  if (r.status === 401) console.error(`Key check: starts with sk-ant: ${AI_KEY!.startsWith("sk-ant")}, length ${AI_KEY!.length}`);
  if (!r.ok) throw new Error(`AI ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const j = await r.json();
  if (j.stop_reason === "max_tokens") throw new Error("AI answer was cut off"); // callers fall back; never show half an answer
  return (j.content || []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("").trim();
}

async function limited(key: string, mode: string, perDay: number) {
  const since = new Date(Date.now() - 864e5).toISOString();
  const { count } = await admin.from("ai_log").select("id", { count: "exact", head: true })
    .eq("who", key).eq("mode", mode).gte("created_at", since);
  if ((count ?? 0) >= perDay) return true;
  await admin.from("ai_log").insert({ who: key, mode });
  return false;
}

const d10 = (s?: string | null) => (s ? String(s).slice(0, 10) : "");

async function fileFor(user: ReturnType<typeof createClient>, email: string) {
  // Everything below goes through the client's own sign-in, so row security decides what they can see.
  const [deals, homes] = await Promise.all([user.from("deals").select("*"), user.from("homes").select("*")]);
  const lines: string[] = [`Today: ${new Date().toISOString().slice(0, 10)}. Client email: ${email}.`];
  for (const d of deals.data || []) {
    const partner = (d.client_email || "").toLowerCase() !== email;
    const [ms, tk, docs, ck, sh, of] = await Promise.all([
      user.from("milestones").select("name,due_date,done,client_visible,sort").eq("deal_id", d.id).order("sort"),
      user.from("tasks").select("title,due_date,done,owner").eq("deal_id", d.id),
      user.from("documents").select("id,name,client_visible,ai_summary").eq("deal_id", d.id),
      user.from("checklist").select("name,status,due_date,who").eq("deal_id", d.id),
      partner ? Promise.resolve({ data: [] }) : user.from("showings").select("start_at,status,fb_interest,fb_price,fb_comment").eq("deal_id", d.id),
      partner ? Promise.resolve({ data: [] }) : user.from("offers").select("price,status,financing,closing_date,received_at").eq("deal_id", d.id),
    ]);
    const agent = (await admin.from("team_members").select("full_name,phone,email").ilike("email", d.agent_email || "dhomeswfl@gmail.com").maybeSingle()).data;
    lines.push(`\nDEAL: ${d.side === "seller" ? "Selling" : "Buying"} ${d.address}. Stage: ${d.stage}.` +
      (d.price ? ` Price: $${Number(d.price).toLocaleString("en-US")}.` : "") +
      (d.list_price ? ` List price: $${Number(d.list_price).toLocaleString("en-US")}.` : "") +
      (d.contract_date ? ` Contract date: ${d10(d.contract_date)}.` : "") +
      (d.closing_date ? ` Closing date: ${d10(d.closing_date)}.` : "") +
      (d.list_date ? ` Listed: ${d10(d.list_date)}.` : "") +
      (partner ? " (Viewer is the lender or title partner on this deal.)" : ""));
    if (agent) lines.push(`Agent: ${agent.full_name}, ${agent.phone || "(239) 776-2393"}, ${agent.email}.`);
    const msv = (ms.data || []).filter((m) => m.client_visible !== false);
    if (msv.length) lines.push("Timeline: " + msv.map((m) => `${m.name} - ${m.done ? "done" : d10(m.due_date) || "date TBD"}`).join("; ") + ".");
    const mine = (tk.data || []).filter((t) => t.owner === "client");
    if (mine.length) lines.push("Client to-dos: " + mine.map((t) => `${t.title}${t.done ? " (done)" : t.due_date ? ` (due ${d10(t.due_date)})` : ""}`).join("; ") + ".");
    if ((ck.data || []).length) lines.push("Paperwork: " + (ck.data || []).map((c) => `${c.name}: ${c.status}${c.due_date ? `, due ${d10(c.due_date)}` : ""}`).join("; ") + ".");
    const dv = (docs.data || []).filter((x) => x.client_visible);
    if (dv.length) lines.push("Shared documents: " + dv.map((x) => x.name + (x.ai_summary ? ` [summary: ${x.ai_summary.slice(0, 400)}]` : "")).join("; ") + ".");
    if ((sh.data || []).length) {
      const s = sh.data!.filter((x) => x.status !== "Cancelled");
      lines.push(`Showings: ${s.length} total. ` + s.filter((x) => x.fb_interest || x.fb_comment).slice(-8)
        .map((x) => `${d10(x.start_at)} interest ${x.fb_interest ?? "?"}/5, price ${x.fb_price || "?"}${x.fb_comment ? `, "${String(x.fb_comment).slice(0, 120)}"` : ""}`).join("; "));
    }
    if ((of.data || []).length) lines.push("Offers: " + of.data!.map((o) => `$${Number(o.price || 0).toLocaleString("en-US")} ${o.financing || ""} ${o.status}`).join("; ") + ".");
  }
  for (const h of homes.data || []) {
    lines.push(`\nHOME OWNED: ${h.address}.` + (h.purchase_price ? ` Bought for $${Number(h.purchase_price).toLocaleString("en-US")}` : "") +
      (h.purchase_date ? ` on ${d10(h.purchase_date)}.` : ".") +
      (h.current_value ? ` Agent's latest value estimate: $${Number(h.current_value).toLocaleString("en-US")} (${d10(h.value_updated)}).` : " No current value estimate on file; offer to have the agent prepare one.") +
      (h.insurance_renewal ? ` Insurance renews ${d10(h.insurance_renewal)}.` : ""));
  }
  return { text: lines.join("\n"), deals: deals.data || [], homes: homes.data || [] };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { /* empty */ }
  const mode = String(body.mode || "");
  if (!AI_KEY) return reply({ error: "not_ready", message: "Ask Marino is almost ready. Please call (239) 776-2393 for now." }, 503);

  try {
    // ---------- public: smart search ----------
    if (mode === "search") {
      const ip = (req.headers.get("x-forwarded-for") || "ip").split(",")[0].trim();
      if (await limited("ip:" + ip, "search", 40)) return reply({ error: "Too many searches today. Please try again tomorrow." }, 429);
      const q = String(body.q || "").slice(0, 400);
      const out = await claude(
        `Turn a home buyer's request into JSON search filters for Southwest Florida. Reply with JSON only, no other text.
Keys: area (one of: Naples, Golden Gate Estates, Marco Island, Bonita Springs, Estero, Fort Myers, Lehigh Acres, Cape Coral, Port Charlotte, or "" if not given),
max (number in dollars or null), beds (one of "2+","3+","4+","5+" or ""), f (array, only from: Waterfront, Gulf access, No bridges to Gulf, Pool, No HOA, New construction, 1+ acre lot),
note (one friendly sentence in the user's language confirming what you understood; never mention demographics, safety, schools' student makeup or "family-friendly").
If the request mentions safety, crime, demographics, "families", "kids" or school quality, do not filter on those: still return the other filters (area, price, beds, features) and in note say kindly that you search by home features, price and location, and that school ratings and crime maps are on public sites they can check.`,
        [{ role: "user", content: q }], 300);
      const m = out.match(/\{[\s\S]*\}/);
      let j: Record<string, unknown> = {};
      try { j = JSON.parse(m ? m[0] : "{}"); } catch { j = {}; }
      return reply({ filters: j });
    }

    // ---------- cron: weekly seller notes ----------
    if (mode === "updates") {
      const secret = (await admin.from("settings").select("value").eq("key", "ai_cron_secret").maybeSingle()).data?.value;
      if (!secret || req.headers.get("x-mg-cron") !== secret) return reply({ error: "forbidden" }, 403);
      const { data: deals } = await admin.from("deals").select("*").eq("side", "seller").neq("stage", "Closed").not("list_date", "is", null);
      const week = new Date().toISOString().slice(0, 10);
      let n = 0;
      for (const d of deals || []) {
        if (!d.client_email) continue;
        const since = new Date(Date.now() - 7 * 864e5).toISOString();
        const [{ data: sh }, { data: of }] = await Promise.all([
          admin.from("showings").select("start_at,status,fb_interest,fb_price,fb_comment").eq("deal_id", d.id).gte("start_at", since),
          admin.from("offers").select("price,status,received_at").eq("deal_id", d.id).order("received_at", { ascending: false }),
        ]);
        const { data: hist } = await admin.from("listing_history").select("title,created_at").eq("deal_id", d.id).gte("created_at", since).order("created_at", { ascending: false }).limit(5);
        const money = (n: unknown) => n ? "$" + Number(n).toLocaleString("en-US") : "";
        const first = String(d.client_name || "").trim().split(/\s+/)[0] || "there";
        const shown = (sh || []).filter((s) => s.status === "Confirmed").length;
        const fb = (sh || []).filter((s) => s.fb_interest || s.fb_comment);
        const live = (of || []).filter((o) => !/terminated|withdrawn|rejected|closed/i.test(String(o.status || "")));
        const offerLine = live.length ? live.map((o) => `${o.status} ${money(o.price)}`.trim()).join("; ") : "none active";
        const facts = `Home: ${d.address}. List price: ${d.list_price || d.price || "n/a"}. Listed: ${d10(d.list_date)}. Stage: ${d.stage}.
Showings in the last 7 days: ${(sh || []).filter((s) => s.status === "Confirmed").length}. Feedback: ${(sh || []).filter((s) => s.fb_interest || s.fb_comment).map((s) => `interest ${s.fb_interest}/5, price ${s.fb_price}, "${s.fb_comment || ""}"`).join("; ") || "none yet"}.
Active offers (newest first): ${offerLine}.
What happened this week: ${(hist || []).map((h) => h.title).join("; ") || "no changes"}.`;
        const text = await claude(RULES + "\nWrite a short weekly update email body (plain text, under 120 words) to the seller. Start with 'Hi <first name>,'. Use only these facts. End with: 'Questions? Reply here or open your Customer Portal.' Do not add a signature.",
          [{ role: "user", content: `Seller name: ${d.client_name}.\n${facts}` }], 400).catch(() => "");
        // Never send an empty or broken update: fall back to a plain factual note.
        let body = String(text || "").replace(/^HANDOFF:.*$/gim, "").trim();
        if (body.length < 80 || !/^hi\b/i.test(body)) {
          body = `Hi ${first},\n\nHere is this week's update on ${String(d.address).split(",")[0]}.\n\n` +
            `- List price: ${money(d.list_price || d.price) || "n/a"}\n` +
            `- Showings in the last 7 days: ${shown}${fb.length ? ` (${fb.length} with feedback)` : ""}\n` +
            `- Offers: ${offerLine}\n` +
            ((hist || []).length ? `- This week: ${(hist || []).map((h) => h.title).join("; ")}\n` : "") +
            `\nQuestions? Reply here or open your Customer Portal.`;
        }
        await admin.rpc("queue_mail", { p_kind: "ai_seller_week_" + week, p_rel: d.id, p_to: d.client_email, p_subject: "Your weekly listing update: " + String(d.address).split(",")[0], p_body: body });
        n++;
      }
      return reply({ ok: true, sellers: n });
    }

    // ---------- signed-in modes ----------
    const auth = req.headers.get("Authorization") || "";
    const user = createClient(URL_, ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
    const { data: who } = await user.auth.getUser();
    const email = (who?.user?.email || "").toLowerCase();
    if (!email) return reply({ error: "Please sign in to your Customer Portal first." }, 401);

    if (mode === "chat") {
      if (await limited(email, "chat", 60)) return reply({ error: "You've asked a lot today. Your agent can help: call (239) 776-2393." }, 429);
      const msgs = (Array.isArray(body.messages) ? body.messages : []).slice(-10)
        .map((m: { role?: string; content?: string }) => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content || "").slice(0, 1500) }))
        .filter((m) => m.content);
      if (!msgs.length || msgs[msgs.length - 1].role !== "user") return reply({ error: "Ask a question" }, 400);
      const f = await fileFor(user, email);
      if (!f.deals.length && !f.homes.length) return reply({ answer: "I don't see a file under this email yet. Ask your agent to add it, or call (239) 776-2393." });
      let answer = await claude(RULES + "\n\nCLIENT FILE:\n" + f.text, msgs, 600);
      answer = answer.replace(/\*\*(.+?)\*\*/g, "$1").replace(/^#+\s*/gm, "");
      const hm = answer.match(/\n?HANDOFF:\s*(.+)\s*$/);
      let handed = false;
      const isTeam = !!(await admin.from("team_members").select("email").ilike("email", email).maybeSingle()).data;
      if (hm && isTeam) answer = answer.replace(hm[0], "").trim() + "\n\n(Agent test: the customer's agent would be emailed here.)";
      else if (hm) {
        answer = answer.replace(hm[0], "").trim();
        const said = msgs.map((m) => m.content).join(" ").toLowerCase();
        const pick = (rows: Array<{ address?: string }>) => rows.find((r) => r.address && said.includes(String(r.address).split(",")[0].toLowerCase())) || rows[0];
        const d = pick(f.deals), h = pick(f.homes);
        const agentEmail = (d?.agent_email || h?.agent_email || "dhomeswfl@gmail.com");
        await admin.rpc("queue_mail", {
          p_kind: "ai_handoff_" + Date.now(), p_rel: (d || h).id, p_to: agentEmail,
          p_subject: "Customer needs you: " + String((d || h).address).split(",")[0],
          p_body: `${(d || h).client_name || email} asked Ask Marino for help.\n\nWhat they need: ${hm[1]}\n\nTheir last message: "${msgs[msgs.length - 1].content}"\n\nReply to them at ${email}.`,
        });
        handed = true;
        answer += (answer ? "\n\n" : "") + "I've let your agent know. They'll follow up with you soon.";
      }
      return reply({ answer, handed });
    }

    if (mode === "doc") {
      const id = String(body.document_id || "");
      const { data: doc } = await user.from("documents").select("id,name,path,client_visible,ai_summary").eq("id", id).maybeSingle();
      if (!doc) return reply({ error: "Document not found." }, 404);
      if (doc.ai_summary) return reply({ summary: doc.ai_summary });
      if (!/\.pdf$/i.test(doc.path)) return reply({ error: "Summaries work for PDF files." }, 400);
      if (await limited(email, "doc", 20)) return reply({ error: "Daily summary limit reached. Please try tomorrow." }, 429);
      const { data: file, error } = await user.storage.from("deal-docs").download(doc.path);
      if (error || !file) return reply({ error: "Could not open this file." }, 400);
      const buf = new Uint8Array(await file.arrayBuffer());
      if (buf.length > 20 * 1024 * 1024) return reply({ error: "This file is too large to summarize." }, 400);
      let bin = ""; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      const summary = await claude(RULES.replace(/- Negotiation[\s\S]*?HANDOFF: <one sentence for the agent>\n/, "") +
        "\nSummarize this real estate document for the client in plain English: what it is, key dates and deadlines, money amounts due and when, and anything they must do or watch. Use short bullet lines starting with '- '. Under 160 words. End with: 'Summary only, not legal advice. Ask your agent about anything unclear.'",
        [{ role: "user", content: [{ type: "document", source: { type: "base64", media_type: "application/pdf", data: btoa(bin) } }, { type: "text", text: `Document name: ${doc.name}` }] }], 700);
      await admin.from("documents").update({ ai_summary: summary }).eq("id", doc.id);
      return reply({ summary });
    }

    return reply({ error: "Unknown request" }, 400);
  } catch (e) {
    console.error(e);
    return reply({ error: "Ask Marino had a problem. Please try again or call (239) 776-2393." }, 500);
  }
});
