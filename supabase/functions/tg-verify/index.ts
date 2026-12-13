import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const SUB_OK = ["creator", "administrator", "member"];

async function verifyWidgetHash(data: Record<string, string>, token: string): Promise<boolean> {
  const enc = new TextEncoder();
  const { hash, ...rest } = data;
  if (!hash) return false;
  const dcs = Object.keys(rest).sort().map(k => `${k}=${rest[k]}`).join("\n");
  const keyBytes = await crypto.subtle.digest("SHA-256", enc.encode(token));
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(dcs));
  const hex = Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, "0")).join("");
  return hex === hash;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    const token = Deno.env.get("TG_BOT_TOKEN")!;
    const channel = Deno.env.get("TG_CHANNEL")!;
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false },
    });
    const jwt = (req.headers.get("Authorization") || "").replace("Bearer ", "");
    if (!jwt) return json({ error: "auth_required" }, 401);
    const { data: { user }, error: ue } = await admin.auth.getUser(jwt);
    if (ue || !user) return json({ error: "auth_required" }, 401);

    const body = await req.json();
    let tgId: number | null = null;
    let tgUsername: string | null = null;

    if (body.recheck) {
      const { data: link } = await admin.from("tg_accounts").select("*").eq("user_id", user.id).maybeSingle();
      if (!link) return json({ ok: false, reason: "not_linked" });
      tgId = Number(link.telegram_id);
      tgUsername = link.username;
    } else {
      const okHash = await verifyWidgetHash(body, token);
      if (!okHash) return json({ ok: false, reason: "bad_signature" }, 400);
      if (Date.now() / 1000 - Number(body.auth_date) > 86400) return json({ ok: false, reason: "stale_auth" }, 400);
      tgId = Number(body.id);
      tgUsername = body.username || null;
    }

    const res = await fetch(`https://api.telegram.org/bot${token}/getChatMember`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: channel, user_id: tgId }),
    });
    const j = await res.json();
    const status: string = j?.result?.status || "left";
    const now = new Date();

    if (!SUB_OK.includes(status)) {
      await admin.from("tg_accounts").upsert({
        user_id: user.id, telegram_id: tgId, username: tgUsername,
        status: "left", last_check: now.toISOString(), updated_at: now.toISOString(),
      }, { onConflict: "user_id" });
      return json({ ok: false, reason: "not_subscribed", status });
    }

    const end = new Date(now.getTime() + 30 * 86400000);
    await admin.from("tg_accounts").upsert({
      user_id: user.id, telegram_id: tgId, username: tgUsername,
      status: "member", last_check: now.toISOString(), updated_at: now.toISOString(),
    }, { onConflict: "user_id" });
    await admin.from("subscriptions").upsert({
      user_id: user.id, plan: "tg", status: "active",
      current_period_end: end.toISOString(), cancel_at_period_end: false,
      provider: "telegram", updated_at: now.toISOString(),
    }, { onConflict: "user_id" });
    return json({ ok: true, until: end.toISOString(), username: tgUsername });
  } catch (e) {
    return json({ error: "server", detail: String(e) }, 500);
  }
});