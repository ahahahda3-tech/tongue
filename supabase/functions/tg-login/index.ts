import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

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
    const site = Deno.env.get("SITE_URL")!;
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false },
    });
    const body = await req.json();
    const okHash = await verifyWidgetHash(body, token);
    if (!okHash) return json({ error: "bad_signature" }, 400);
    if (Date.now() / 1000 - Number(body.auth_date) > 86400) return json({ error: "stale_auth" }, 400);

    const email = `tg_${body.id}@telegram.tongue`;
    const name = body.username || body.first_name || "Telegram";
    const gen = await admin.auth.admin.generateLink({
      type: "magiclink",
      email,
      options: { redirectTo: site },
    });
    const link = gen?.data?.properties?.action_link;
    const userId = gen?.data?.user?.id;
    if (!link || !userId) return json({ error: "generate_link_failed", detail: gen }, 500);

    await admin.auth.admin.updateUserById(userId, {
      data: { name, provider: "telegram", tg_id: Number(body.id) },
    });
    return json({ url: link });
  } catch (e) {
    return json({ error: "server", detail: String(e) }, 500);
  }
});