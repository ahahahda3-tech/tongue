"use strict";
/* auth-one.js — единый вход: Google, почта+пароль, магическая ссылка, Telegram.
   Сам загружает supabase-js, сам показывает диагностику и русские ошибки.
   Убирает старые экраны .am-root/.as-root, чтобы не было двойного UI. */
(function(){
  if(window.__authOne) return;
  window.__authOne = true;

  const CONFIG = { bot: "TonguePlusBot" };   // имя бота из BotFather (без @)
  const DOMAIN = "@users.tongue.app";
  const LOGIN_RE = /^[a-z0-9_.-]{3,20}$/;
  const CDN = [
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2",
    "https://unpkg.com/@supabase/supabase-js@2"
  ];
  const $ = (s, r) => (r || document).querySelector(s);
  let sb = null, root = null, mode = "signin", busy = false;

  /* старые двойные экраны — долой */
  document.querySelectorAll(".am-root, .as-root").forEach(n => n.remove());

  function ensureSupabase(){
    return new Promise(resolve => {
      if(window.supabase && window.SUPABASE_URL && window.SUPABASE_KEY) return resolve(true);
      const t0 = Date.now();
      const poll = setInterval(() => {
        if(window.supabase && window.SUPABASE_URL && window.SUPABASE_KEY){ clearInterval(poll); resolve(true); }
        else if(Date.now() - t0 > 2500){ clearInterval(poll); load(); }
      }, 100);
      let i = 0;
      function load(){
        if(i >= CDN.length){ setTimeout(() => resolve(!!(window.supabase && window.SUPABASE_URL && window.SUPABASE_KEY)), 2500); return; }
        const s = document.createElement("script");
        s.src = CDN[i++];
        s.onload = () => resolve(!!(window.supabase && window.SUPABASE_URL && window.SUPABASE_KEY));
        s.onerror = load;
        document.head.appendChild(s);
      }
      setTimeout(() => { clearInterval(poll); resolve(!!(window.supabase && window.SUPABASE_URL && window.SUPABASE_KEY)); }, 10000);
    });
  }
  function client(){
    if(sb) return sb;
    sb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_KEY);
    return sb;
  }
  const ERR = {
    "Invalid login credentials": "Неверный логин/почта или пароль",
    "User already registered": "Такой логин или почта уже заняты — войди вместо регистрации",
    "Rate limit exceeded": "Слишком много попыток, подожди минуту",
    "Password should be at least 6 characters": "Пароль короче 6 символов",
    "Email not confirmed": "Почта не подтверждена: проверь письмо ИЛИ выключи Confirm email в Supabase → Authentication → Providers → Email",
    "Unable to validate email address: invalid format": "В почте опечатка",
    "Signup is disabled": "Регистрация выключена в настройках Supabase",
    "Provider not enabled": "Провайдер не включён: Supabase → Authentication → Providers",
  };
  const msg = e => ERR[e && e.message] || (e && e.message) || "Неизвестная ошибка";

  function injectCSS(){
    if(document.getElementById("ao-css")) return;
    const st = document.createElement("style"); st.id = "ao-css";
    st.textContent = `
    .ao-root{position:fixed;inset:0;z-index:300;display:grid;place-items:center;padding:18px;overflow-y:auto;
      background:radial-gradient(900px 460px at 85% -10%,rgba(109,124,255,.2),transparent 60%),
        radial-gradient(700px 400px at -10% 110%,rgba(244,114,182,.16),transparent 60%),#05060f;
      font-family:Inter,system-ui,sans-serif;color:#e7e9ff;}
    .ao-root:before{content:"";position:fixed;inset:0;pointer-events:none;opacity:.05;mix-blend-mode:overlay;
      background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E");}
    .ao-card{width:min(430px,100%);padding:30px 28px;border-radius:22px;position:relative;
      background:linear-gradient(160deg,#0d1236,#0a0e2a 60%,#0b1030);border:1px solid rgba(122,132,255,.3);
      box-shadow:0 30px 80px rgba(0,0,0,.7),inset 0 1px 0 rgba(255,255,255,.06);}
    .ao-logo{display:flex;align-items:center;gap:12px;margin-bottom:6px;}
    .ao-logo .dot{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;font:900 19px Unbounded,Inter;
      color:#04050e;background:linear-gradient(135deg,#22d3ee,#6d7cff);box-shadow:0 0 22px rgba(34,211,238,.5);}
    .ao-logo b{font:900 22px Unbounded,Inter;letter-spacing:.5px;}
    .ao-sub{color:#9aa3d0;font-size:12.5px;margin:0 0 18px;line-height:1.5;}
    .ao-tabs{display:flex;gap:6px;padding:5px;border-radius:14px;background:rgba(10,14,42,.7);border:1px solid rgba(122,132,255,.2);margin-bottom:18px;}
    .ao-tabs button{flex:1;padding:9px 6px;border-radius:10px;border:none;cursor:pointer;font:700 12px Inter;
      background:transparent;color:#9aa3d0;transition:.2s;}
    .ao-tabs button.on{color:#fff;background:linear-gradient(90deg,rgba(109,124,255,.5),rgba(244,114,182,.4));box-shadow:0 0 14px rgba(109,124,255,.4);}
    .ao-field{margin-bottom:12px;}
    .ao-field label{display:block;font:600 11px Inter;letter-spacing:1.2px;text-transform:uppercase;color:#9aa3d0;margin-bottom:6px;}
    .ao-wrap{position:relative;}
    .ao-field input{width:100%;padding:13px 44px 13px 14px;border-radius:12px;border:1px solid rgba(122,132,255,.3);
      background:rgba(10,14,42,.7);color:#e7e9ff;font:600 14px Inter;transition:.2s;}
    .ao-field input:focus{outline:none;border-color:#22d3ee;box-shadow:0 0 16px rgba(34,211,238,.3);}
    .ao-eye{position:absolute;right:8px;top:50%;transform:translateY(-50%);border:none;background:none;cursor:pointer;
      color:#9aa3d0;font-size:15px;padding:6px;border-radius:8px;}
    .ao-eye:hover{color:#22d3ee;background:rgba(34,211,238,.12);}
    .ao-btn{width:100%;padding:14px;border-radius:12px;border:none;cursor:pointer;font:900 14px Inter;letter-spacing:.4px;
      color:#04050e;background:linear-gradient(90deg,#22d3ee,#6d7cff);box-shadow:0 5px 0 #0f766e;transition:.15s;margin-top:4px;}
    .ao-btn:hover:not(:disabled){transform:translateY(-2px);}
    .ao-btn:active:not(:disabled){transform:translateY(2px);box-shadow:0 1px 0 #0f766e;}
    .ao-btn:disabled{opacity:.5;cursor:wait;}
    .ao-btn.g{background:#fff;color:#1f2430;box-shadow:0 5px 0 #b9c0cc;display:flex;align-items:center;justify-content:center;gap:10px;}
    .ao-alt{display:flex;justify-content:space-between;gap:10px;align-items:center;margin-top:12px;font:600 12px Inter;flex-wrap:wrap;}
    .ao-alt button{border:none;background:none;color:#22d3ee;cursor:pointer;font:700 12px Inter;padding:4px;text-align:left;}
    .ao-alt button:hover{text-decoration:underline;}
    .ao-div{display:flex;align-items:center;gap:10px;margin:16px 0 0;color:#5b628c;font:700 10px Inter;letter-spacing:2px;}
    .ao-div:before,.ao-div:after{content:"";flex:1;height:1px;background:rgba(122,132,255,.2);}
    .ao-err{display:none;margin-top:12px;padding:11px 13px;border-radius:11px;font:600 12px Inter;line-height:1.5;
      background:rgba(251,113,133,.12);border:1px solid rgba(251,113,133,.5);color:#ffd7dd;}
    .ao-err.on{display:block;}
    .ao-ok{display:none;margin-top:12px;padding:11px 13px;border-radius:11px;font:600 12px Inter;line-height:1.5;
      background:rgba(52,211,153,.12);border:1px solid rgba(52,211,153,.5);color:#d9fbe9;}
    .ao-ok.on{display:block;}
    .ao-dx{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px;}
    .ao-dx span{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;
      border:1px solid rgba(122,132,255,.25);font:700 10px Inter;color:#9aa3d0;}
    .ao-dx i{width:7px;height:7px;border-radius:50%;background:#5b628c;}
    .ao-dx span.ok i{background:#34d399;box-shadow:0 0 8px #34d399;}
    .ao-dx span.bad i{background:#fb7185;box-shadow:0 0 8px #fb7185;}
    .ao-dx span.ok{color:#d9fbe9}.ao-dx span.bad{color:#ffd7dd;border-color:rgba(251,113,133,.5)}
    .ao-tgbox{min-height:52px;display:grid;place-items:center;padding:6px 0;}
    .ao-spin{width:15px;height:15px;border-radius:50%;border:2px solid rgba(4,5,14,.3);border-top-color:#04050e;
      display:inline-block;vertical-align:-3px;animation:aoSpin .8s linear infinite;}
    @keyframes aoSpin{to{transform:rotate(360deg)}}
    .ao-hide{display:none !important;}
    `;
    document.head.appendChild(st);
  }

  function build(){
    if(root) return root;
    injectCSS();
    root = document.createElement("div");
    root.className = "ao-root";
    root.innerHTML =
      '<div class="ao-card">' +
      '<div class="ao-logo"><span class="dot">T</span><b>Tongue</b></div>' +
      '<p class="ao-sub">Входи как удобно: Google, почта с паролем, магическая ссылка без пароля или Telegram-аккаунт.</p>' +
      '<div class="ao-tabs">' +
        '<button data-tab="google" class="on">Google</button>' +
        '<button data-tab="email">Почта</button>' +
        '<button data-tab="tg">Telegram</button>' +
      '</div>' +
      '<div data-pane="google">' +
        '<button class="ao-btn g" id="ao-google"><svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.4 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.4 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>Продолжить с Google</button>' +
      '</div>' +
      '<div data-pane="email" class="ao-hide">' +
        '<div class="ao-field"><label>Почта или логин</label><div class="ao-wrap"><input id="ao-email" type="text" autocomplete="username" placeholder="you@mail.ru или artem2010"></div></div>' +
        '<div class="ao-field"><label>Пароль</label><div class="ao-wrap"><input id="ao-pass" type="password" autocomplete="current-password" placeholder="минимум 6 символов">' +
        '<button class="ao-eye" id="ao-eye" type="button" title="Показать пароль">👁</button></div></div>' +
        '<button class="ao-btn" id="ao-submit">Войти</button>' +
        '<div class="ao-alt"><button id="ao-magic">✉ Магическая ссылка без пароля</button>' +
        '<button id="ao-toggle">Нет аккаунта? Регистрация</button></div>' +
      '</div>' +
      '<div data-pane="tg" class="ao-hide">' +
        '<p class="ao-sub" style="margin:0 0 10px">Нажми кнопку Telegram — аккаунт привяжется к твоему TG ID, тем же ботом, что даёт Plus за подписку.</p>' +
        '<div class="ao-tgbox" id="ao-tgwidget"></div>' +
      '</div>' +
      '<div class="ao-err" id="ao-err"></div><div class="ao-ok" id="ao-ok"></div>' +
      '<div class="ao-dx" id="ao-dx"></div>' +
      '</div>';
    document.body.appendChild(root);

    root.querySelectorAll(".ao-tabs button").forEach(b => b.addEventListener("click", () => {
      root.querySelectorAll(".ao-tabs button").forEach(x => x.classList.toggle("on", x === b));
      root.querySelectorAll("[data-pane]").forEach(p => p.classList.toggle("ao-hide", p.dataset.pane !== b.dataset.tab));
      hideMsg();
      if(b.dataset.tab === "tg") mountTg();
    }));
    $("#ao-eye", root).addEventListener("click", () => {
      const p = $("#ao-pass", root);
      p.type = p.type === "password" ? "text" : "password";
    });
    $("#ao-google", root).addEventListener("click", google);
    $("#ao-submit", root).addEventListener("click", submitEmail);
    $("#ao-magic", root).addEventListener("click", magic);
    $("#ao-toggle", root).addEventListener("click", () => {
      mode = mode === "signin" ? "signup" : "signin";
      $("#ao-submit", root).textContent = mode === "signin" ? "Войти" : "Создать аккаунт";
      $("#ao-toggle", root).textContent = mode === "signin" ? "Нет аккаунта? Регистрация" : "Уже есть аккаунт? Вход";
      hideMsg();
    });
    $("#ao-pass", root).addEventListener("keydown", e => { if(e.key === "Enter") submitEmail(); });
    return root;
  }
  function showErr(t){ console.error("[auth-one]", t); const e = $("#ao-err", root); e.textContent = t; e.classList.add("on"); $("#ao-ok", root).classList.remove("on"); }
  function showOk(t){ const o = $("#ao-ok", root); o.textContent = t; o.classList.add("on"); $("#ao-err", root).classList.remove("on"); }
  function hideMsg(){ $("#ao-err", root).classList.remove("on"); $("#ao-ok", root).classList.remove("on"); }
  function setBusy(btn, on){ busy = on; btn.disabled = on; }

  /* ---------- диагностика прямо в карточке ---------- */
  async function diagnostics(){
    const box = $("#ao-dx", root); if(!box) return;
    const chip = (cls, label) => '<span class="' + cls + '"><i></i>' + label + '</span>';
    let server = "bad", serverLabel = "auth-сервер: нет ответа";
    try{
      const r = await fetch(window.SUPABASE_URL + "/auth/v1/health", { headers: { apikey: window.SUPABASE_KEY } });
      if(r.ok){ server = "ok"; serverLabel = "auth-сервер: ок"; }
      else serverLabel = "auth-сервер: HTTP " + r.status;
    }catch(e){ serverLabel = "auth-сервер: недоступен"; }
    box.innerHTML =
      chip("ok", "библиотека: ок") +
      chip(window.SUPABASE_URL && window.SUPABASE_KEY ? "ok" : "bad", "ключи: " + (window.SUPABASE_URL && window.SUPABASE_KEY ? "ок" : "не заданы")) +
      chip(server, serverLabel);
  }

  /* ---------- методы входа ---------- */
  async function google(){
    const btn = $("#ao-google", root); setBusy(btn, true); hideMsg();
    try{
      const { error } = await client().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: location.origin + location.pathname },
      });
      if(error){ showErr("Google: " + msg(error) + ". Если redirect_uri_mismatch — добавь в Google Cloud → Credentials → Authorized redirect URIs: " + window.SUPABASE_URL + "/auth/v1/callback"); setBusy(btn, false); }
    }catch(e){ showErr("Google: " + e.message); setBusy(btn, false); }
  }
  const toEmail = v => v.includes("@") ? v.trim().toLowerCase() : v.trim().toLowerCase() + DOMAIN;
  async function submitEmail(){
    const btn = $("#ao-submit", root); setBusy(btn, true); hideMsg();
    const raw = $("#ao-email", root).value.trim();
    const pass = $("#ao-pass", root).value;
    if(!raw){ showErr("Введи почту или логин"); setBusy(btn, false); return; }
    if(raw.includes("@") && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw)){ showErr("В почте опечатка"); setBusy(btn, false); return; }
    if(!raw.includes("@") && !LOGIN_RE.test(raw)){ showErr("Логин: 3–20 символов, латиница/цифры/._-"); setBusy(btn, false); return; }
    if(pass.length < 6){ showErr("Пароль должен быть не короче 6 символов"); setBusy(btn, false); return; }
    const email = toEmail(raw);
    try{
      const c = client();
      const { data, error } = mode === "signin"
        ? await c.auth.signInWithPassword({ email, password: pass })
        : await c.auth.signUp({ email, password: pass, options: { data: { name: raw.includes("@") ? raw.split("@")[0] : raw, provider: "login" } } });
      setBusy(btn, false);
      if(error){ showErr(msg(error)); return; }
      if(mode === "signup" && data.user && (!data.user.identities || data.user.identities.length === 0)){
        showErr("Такой логин или почта уже заняты — войди вместо регистрации"); return;
      }
      if(mode === "signup" && data.user && !data.session){
        showOk("Аккаунт создан. Письмо с подтверждением ушло на " + email + " — открой его и войди снова."); return;
      }
      location.reload();
    }catch(e){ showErr(e.message); setBusy(btn, false); }
  }
  async function magic(){
    const btn = $("#ao-magic", root); setBusy(btn, true); hideMsg();
    const raw = $("#ao-email", root).value.trim();
    if(!raw.includes("@")){ showErr("Магическая ссылка работает только с настоящей почтой (с собакой @)"); setBusy(btn, false); return; }
    try{
      const { error } = await client().auth.signInWithOtp({
        email: raw.toLowerCase(),
        options: { emailRedirectTo: location.origin + location.pathname },
      });
      setBusy(btn, false);
      if(error){ showErr(msg(error)); return; }
      showOk("Ссылка улетела на " + raw + ". Открой письмо — и ты внутри.");
    }catch(e){ showErr(e.message); setBusy(btn, false); }
  }

  /* ---------- Telegram ---------- */
  let tgMounted = false;
  window.onAoTgAuth = async function(user){
    hideMsg();
    try{
      const res = await fetch(window.SUPABASE_URL + "/functions/v1/tg-login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "apikey": window.SUPABASE_KEY },
        body: JSON.stringify(user),
      });
      const j = await res.json().catch(() => ({}));
      if(res.status === 404){ showErr("Функция tg-login не задеплоена: supabase functions deploy tg-login --no-verify-jwt"); return; }
      if(!res.ok || !j.url){
        showErr("Telegram: " + (j.error === "bad_signature" ? "виджет прислал старые данные — нажми кнопку Telegram ещё раз"
          : j.error === "stale_auth" ? "данные устарели — нажми кнопку Telegram ещё раз"
          : (j.error || ("HTTP " + res.status)) + " — проверь, что НОВЫЙ токен бота записан в supabase secrets"));
        return;
      }
      location.href = j.url;
    }catch(e){ showErr("Telegram: ошибка сети " + e.message); }
  };
  function mountTg(){
    if(tgMounted) return;
    const host = $("#ao-tgwidget", root); if(!host) return;
    if(!CONFIG.bot || CONFIG.bot === "YourBotName"){
      host.innerHTML = '<span style="color:#9aa3d0;font:600 12px Inter">Впиши имя бота в CONFIG.bot внутри auth-one.js</span>';
      return;
    }
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://telegram.org/js/telegram-widget.js?22";
    s.setAttribute("data-telegram-login", CONFIG.bot);
    s.setAttribute("data-size", "large");
    s.setAttribute("data-radius", "12");
    s.setAttribute("data-userpic", "false");
    s.setAttribute("data-onauth", "onAoTgAuth(user)");
    host.innerHTML = "";
    host.appendChild(s);
    tgMounted = true;
    setTimeout(() => {
      if(host && !host.querySelector("iframe")){
        host.insertAdjacentHTML("beforeend", '<div style="color:#ffd7dd;font:600 11px Inter;margin-top:8px">Виджет не появился: проверь /setdomain в BotFather (домен сайта) и имя бота в CONFIG.bot</div>');
      }
    }, 4000);
  }

  /* ---------- жизненный цикл ---------- */
  async function gate(){
    const okLib = await ensureSupabase();
    if(!okLib){
      injectCSS();
      const d = document.createElement("div");
      d.className = "ao-root";
      d.innerHTML = '<div class="ao-card"><div class="ao-logo"><span class="dot">T</span><b>Tongue</b></div>' +
        '<p class="ao-sub" style="margin:0">Не удалось загрузить Supabase. Добавь в <b>&lt;head&gt;</b> до всех скриптов:<br><br>' +
        '&lt;script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"&gt;&lt;/script&gt;<br>' +
        '&lt;script&gt;window.SUPABASE_URL="https://olmdaemfzhcksekdqxxa.supabase.co";window.SUPABASE_KEY="твой_ключ";&lt;/script&gt;<br><br>и обнови страницу.</p></div>';
      document.body.appendChild(d);
      return;
    }
    const { data } = await client().auth.getSession();
    if(data && data.session) return;
    build();
    diagnostics();
    client().auth.onAuthStateChange((ev, sess) => {
      if(sess && root){ root.remove(); root = null; }
      else if(!sess && !root){ build(); diagnostics(); }
    });
  }
  window.TongueLogin = {
    username: async () => {
      const { data } = await client().auth.getUser();
      if(!data || !data.user) return null;
      return (data.user.user_metadata && data.user.user_metadata.name) || String(data.user.email || "").split("@")[0];
    },
  };
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", gate);
  else gate();
})();