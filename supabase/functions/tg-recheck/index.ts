import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
const SUB_OK = ["creator", "administrator", "member"];

Deno.serve(async (req) => {
  if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) return json({ error: "forbidden" }, 403);
  const token = Deno.env.get("TG_BOT_TOKEN")!;
  const channel = Deno.env.get("TG_CHANNEL")!;
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const { data: subs } = await admin.from("subscriptions").select("user_id")
    .eq("provider", "telegram").in("status", ["active", "trialing"]);
  let kept = 0, dropped = 0;
  for (const s of subs || []) {
    const { data: link } = await admin.from("tg_accounts").select("*").eq("user_id", s.user_id).maybeSingle();
    if (!link) { dropped++; continue; }
    const res = await fetch(`https://api.telegram.org/bot${token}/getChatMember`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: channel, user_id: Number(link.telegram_id) }),
    });
    const j = await res.json();
    const now = new Date();
    if (SUB_OK.includes(j?.result?.status)) {
      kept++;
      const end = new Date(now.getTime() + 30 * 86400000);
      await admin.from("subscriptions").update({ status: "active", current_period_end: end.toISOString(), updated_at: now.toISOString() }).eq("user_id", s.user_id);
      await admin.from("tg_accounts").update({ status: "member", last_check: now.toISOString(), updated_at: now.toISOString() }).eq("user_id", s.user_id);
    } else {
      dropped++;
      await admin.from("subscriptions").update({ status: "expired", updated_at: now.toISOString() }).eq("user_id", s.user_id);
      await admin.from("tg_accounts").update({ status: "left", last_check: now.toISOString(), updated_at: now.toISOString() }).eq("user_id", s.user_id);
    }
  }
  return json({ ok: true, kept, dropped });
});