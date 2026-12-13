"use strict";
/* tg-plus.js — Plus за подписку на Telegram-канал.
   Виджет Telegram Login связывает аккаунт, tg-verify проверяет участие в канале,
   cron-перепроверка снимает Plus после отписки. Платные тарифы скрываются флагом mode:"tg". */
(function(){
  if(window.__tongueTG) return;
  window.__tongueTG = true;

  const CONFIG = {
    bot: "YourBotName",                      // имя бота без @ (из BotFather)
    channelUrl: "https://t.me/yourchannel",  // ссылка на канал
    channelLabel: "@yourchannel",
    mode: "both",                            // "tg" — скрыть оплату, оставить только Telegram
  };

  const $ = (s, r) => (r || document).querySelector(s);
  let sb = null, widgetLoaded = false, lastState = "";

  function client(){
    if(sb) return sb;
    if(!window.supabase || !window.SUPABASE_URL) return null;
    sb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_KEY);
    return sb;
  }
  async function session(){
    const c = client(); if(!c) return null;
    const { data } = await c.auth.getSession();
    return data && data.session ? data.session : null;
  }
  async function callVerify(payload){
    const s = await session();
    if(!s) throw new Error("auth_required");
    const res = await fetch(window.SUPABASE_URL + "/functions/v1/tg-verify", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": window.SUPABASE_KEY,
        "Authorization": "Bearer " + s.access_token,
      },
      body: JSON.stringify(payload),
    });
    const j = await res.json().catch(() => ({}));
    if(!res.ok) throw new Error(j.error || j.reason || ("http_" + res.status));
    return j;
  }

  /* ---------- стили ---------- */
  const st = document.createElement("style");
  st.id = "tgp-css";
  st.textContent = `
    body.tgp-only .pv-price, body.tgp-only .pv-cta[data-pv="pay"], body.tgp-only [data-pv="trial"],
    body.tgp-only #pv-buy .pv-price, body.tgp-only #pv-buy [data-pvp="pay"], body.tgp-only #pv-buy [data-pvp="trial"]{display:none !important;}
    .tgp-block{margin-top:16px;padding:16px;border-radius:14px;border:1px solid rgba(34,211,238,.4);
      background:linear-gradient(135deg,rgba(34,211,238,.10),rgba(109,124,255,.10));}
    .tgp-block h4{margin:0 0 6px;font:900 13px Inter,system-ui;color:#22d3ee;letter-spacing:.4px;}
    .tgp-block p{margin:0 0 12px;font:600 12px Inter,system-ui;color:#9aa3d0;line-height:1.5;}
    .tgp-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;}
    .tgp-chan{padding:10px 16px;border-radius:12px;border:1px solid rgba(34,211,238,.5);cursor:pointer;
      background:rgba(34,211,238,.14);color:#22d3ee;font:900 12px Inter,system-ui;text-decoration:none;transition:.2s;}
    .tgp-chan:hover{background:rgba(34,211,238,.26);transform:translateY(-1px);}
    .tgp-widget{min-height:44px;display:flex;align-items:center;}
    .tgp-msg{margin-top:10px;font:700 12px Inter,system;padding:10px 12px;border-radius:10px;display:none;}
    .tgp-msg.err{display:block;background:rgba(251,113,133,.12);border:1px solid rgba(251,113,133,.5);color:#ffd7dd;}
    .tgp-msg.ok{display:block;background:rgba(52,211,153,.12);border:1px solid rgba(52,211,153,.5);color:#d9fbe9;}
    .tgp-card{margin-bottom:16px;padding:18px;border-radius:18px;border:1px solid rgba(34,211,238,.35);
      background:linear-gradient(160deg,rgba(13,18,54,.9),rgba(10,14,42,.9));}
    .tgp-card h3{margin:0 0 8px;font:900 15px Unbounded,Inter;color:#22d3ee;}
    .tgp-card .row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:10px;}
    .tgp-btn{padding:10px 16px;border-radius:12px;border:1px solid rgba(34,211,238,.5);cursor:pointer;
      background:rgba(34,211,238,.14);color:#22d3ee;font:900 12px Inter,system-ui;transition:.2s;}
    .tgp-btn:hover{background:rgba(34,211,238,.26);transform:translateY(-1px);}
    .tgp-state{font:700 12px Inter,system-ui;color:#9aa3d0;}
  `;
  document.head.appendChild(st);
  if(CONFIG.mode === "tg") document.body.classList.add("tgp-only");

  /* ---------- виджет Telegram Login ---------- */
  window.onTgAuth = async function(user){
    const msg = $(".tgp-msg");
    try{
      if(msg){ msg.className = "tgp-msg"; msg.style.display = "none"; }
      const j = await callVerify(user);
      if(j.ok){
        if(msg){ msg.className = "tgp-msg ok"; msg.textContent = "Plus активирован за подписку на " + CONFIG.channelLabel + "!"; }
        if(window.TonguePlus && window.TonguePlus.refresh) await window.TonguePlus.refresh();
      } else if(j.reason === "not_subscribed"){
        if(msg){ msg.className = "tgp-msg err"; msg.textContent = "Ты не подписан на " + CONFIG.channelLabel + ". Подпишись и нажми кнопку Telegram ещё раз."; }
      }
    }catch(e){
      if(msg){ msg.className = "tgp-msg err"; msg.textContent = "Ошибка проверки: " + e.message; }
    }
  };
  function mountWidget(host){
    if(!host || host.querySelector("script[data-telegram-login]")) return;
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://telegram.org/js/telegram-widget.js?22";
    s.setAttribute("data-telegram-login", CONFIG.bot);
    s.setAttribute("data-size", "large");
    s.setAttribute("data-radius", "12");
    s.setAttribute("data-userpic", "false");
    s.setAttribute("data-onauth", "onTgAuth(user)");
    const wrap = document.createElement("div");
    wrap.className = "tgp-widget";
    wrap.appendChild(s);
    host.appendChild(wrap);
    widgetLoaded = true;
  }

  /* ---------- вставка в пейволл и экран Plus ---------- */
  function paywallBlock(){
    return '<div class="tgp-block" id="tgp-block"><h4>📨 Plus бесплатно — за подписку на Telegram</h4>' +
      '<p>Подпишись на ' + CONFIG.channelLabel + ' и войди через кнопку Telegram. Plus живёт, пока ты подписан: отпишешься — доступ снимется автоматически.</p>' +
      '<div class="tgp-row"><a class="tgp-chan" href="' + CONFIG.channelUrl + '" target="_blank" rel="noopener">Подписаться на канал</a></div>' +
      '<div class="tgp-row" style="margin-top:10px" id="tgp-widget-host"></div>' +
      '<div class="tgp-msg"></div></div>';
  }
  function injectPaywall(){
    const modal = $(".pv-modal.on");
    if(!modal) return;
    const host = $("#pv-checkout", modal) || $(".box", modal);
    if(!host || $("#tgp-block", modal)) return;
    host.insertAdjacentHTML("beforeend", paywallBlock());
    mountWidget($("#tgp-widget-host", modal));
  }
  async function injectPlusCard(){
    const scr = $("#scr-plus");
    if(!scr || scr.style.display === "none" || $("#tgp-card")) return;
    let state = "не привязан";
    try{
      const c = client(); const s = await session();
      if(c && s){
        const { data } = await c.from("tg_accounts").select("*").eq("user_id", s.user.id).maybeSingle();
        if(data) state = (data.status === "member" ? "подписан · " : "отписан · ") + (data.username ? "@" + data.username : data.telegram_id);
      }
    }catch(e){}
    const card = document.createElement("div");
    card.className = "tgp-card"; card.id = "tgp-card";
    card.innerHTML = '<h3>📨 Plus за Telegram</h3>' +
      '<p style="margin:0;color:#9aa3d0;font:600 12px Inter,system-ui">Статус: <span class="tgp-state">' + state + '</span></p>' +
      '<div class="row"><a class="tgp-chan" href="' + CONFIG.channelUrl + '" target="_blank" rel="noopener">Канал ' + CONFIG.channelLabel + '</a>' +
      '<button class="tgp-btn" id="tgp-recheck">↻ Проверить подписку</button></div>' +
      '<div class="tgp-row" style="margin-top:10px" id="tgp-widget-host2"></div>' +
      '<div class="tgp-msg"></div>';
    const hero = $(".pv-hero", scr);
    if(hero && hero.nextSibling) scr.insertBefore(card, hero.nextSibling);
    else scr.appendChild(card);
    mountWidget($("#tgp-widget-host2", scr));
    $("#tgp-recheck", scr).addEventListener("click", async () => {
      const msg = $(".tgp-msg", card);
      try{
        const j = await callVerify({ recheck: true });
        if(j.ok){
          msg.className = "tgp-msg ok"; msg.textContent = "Подписка активна, Plus продлён на 30 дней.";
          if(window.TonguePlus && window.TonguePlus.refresh) await window.TonguePlus.refresh();
        } else {
          msg.className = "tgp-msg err";
          msg.textContent = j.reason === "not_linked" ? "Сначала привяжи Telegram кнопкой ниже." : "Ты не подписан на " + CONFIG.channelLabel + ".";
        }
      }catch(e){ msg.className = "tgp-msg err"; msg.textContent = "Ошибка: " + e.message; }
    });
  }
  setInterval(() => {
    const sig = ($(".pv-modal.on") ? "m" : "") + ($("#scr-plus") && $("#scr-plus").style.display !== "none" ? "p" : "");
    if(sig !== lastState){
      lastState = sig;
      if(!sig && $("#tgp-card")) $("#tgp-card").remove();
    }
    injectPaywall();
    injectPlusCard();
  }, 600);
})();