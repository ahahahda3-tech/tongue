"use strict";
/* auth-multi.js — вход не только через Google: почта+пароль, магическая ссылка, Telegram.
   Сессия общая с auth.js (тот же Supabase-storage), после успеха — reload, чтобы приложение подхватило. */
(function(){
  if(window.__authMulti) return;
  window.__authMulti = true;

  const $ = (s, r) => (r || document).querySelector(s);
  let sb = null, root = null, mode = "signin", busy = false;

  function client(){
    if(sb) return sb;
    sb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_KEY);
    return sb;
  }
  const ERR = {
    "Invalid login credentials": "Неверная почта или пароль",
    "Email not confirmed": "Почта не подтверждена — проверь письмо или войди магической ссылкой",
    "User already registered": "Такая почта уже зарегистрирована — войди вместо регистрации",
    "Rate limit exceeded": "Слишком много попыток, подожди минуту",
    "Unable to validate email address: invalid format": "Похоже, в почте опечатка",
  };
  const msg = e => ERR[e && e.message] || (e && e.message) || "Неизвестная ошибка";

  function injectCSS(){
    if(document.getElementById("am-css")) return;
    const st = document.createElement("style"); st.id = "am-css";
    st.textContent = `
    .am-root{position:fixed;inset:0;z-index:300;display:grid;place-items:center;padding:18px;overflow-y:auto;
      background:radial-gradient(900px 460px at 85% -10%,rgba(109,124,255,.2),transparent 60%),
        radial-gradient(700px 400px at -10% 110%,rgba(244,114,182,.16),transparent 60%),#05060f;
      font-family:Inter,system-ui,sans-serif;color:#e7e9ff;}
    .am-root:before{content:"";position:fixed;inset:0;pointer-events:none;opacity:.05;mix-blend-mode:overlay;
      background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E");}
    .am-card{width:min(430px,100%);padding:30px 28px;border-radius:22px;position:relative;
      background:linear-gradient(160deg,#0d1236,#0a0e2a 60%,#0b1030);border:1px solid rgba(122,132,255,.3);
      box-shadow:0 30px 80px rgba(0,0,0,.7),inset 0 1px 0 rgba(255,255,255,.06);}
    .am-logo{display:flex;align-items:center;gap:12px;margin-bottom:6px;}
    .am-logo .dot{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;font:900 18px Unbounded,Inter;
      color:#04050e;background:linear-gradient(135deg,#22d3ee,#6d7cff);box-shadow:0 0 22px rgba(34,211,238,.5);}
    .am-logo b{font:900 20px Unbounded,Inter;letter-spacing:.5px;}
    .am-sub{color:#9aa3d0;font-size:12.5px;margin:0 0 20px;line-height:1.5;}
    .am-tabs{display:flex;gap:6px;padding:5px;border-radius:14px;background:rgba(10,14,42,.7);border:1px solid rgba(122,132,255,.2);margin-bottom:18px;}
    .am-tabs button{flex:1;padding:9px 6px;border-radius:10px;border:none;cursor:pointer;font:700 12px Inter;
      background:transparent;color:#9aa3d0;transition:.2s;}
    .am-tabs button.on{color:#fff;background:linear-gradient(90deg,rgba(109,124,255,.5),rgba(244,114,182,.4));box-shadow:0 0 14px rgba(109,124,255,.4);}
    .am-field{margin-bottom:12px;}
    .am-field label{display:block;font:600 11px Inter;letter-spacing:1px;text-transform:uppercase;color:#9aa3d0;margin-bottom:6px;}
    .am-field input{width:100%;padding:13px 14px;border-radius:12px;border:1px solid rgba(122,132,255,.3);
      background:rgba(10,14,42,.7);color:#e7e9ff;font:600 14px Inter;transition:.2s;}
    .am-field input:focus{outline:none;border-color:#22d3ee;box-shadow:0 0 16px rgba(34,211,238,.3);}
    .am-btn{width:100%;padding:14px;border-radius:12px;border:none;cursor:pointer;font:900 14px Inter;letter-spacing:.4px;
      color:#04050e;background:linear-gradient(90deg,#22d3ee,#6d7cff);box-shadow:0 5px 0 #0f766e;transition:.15s;margin-top:4px;}
    .am-btn:hover:not(:disabled){transform:translateY(-2px);}
    .am-btn:active:not(:disabled){transform:translateY(2px);box-shadow:0 1px 0 #0f766e;}
    .am-btn:disabled{opacity:.5;cursor:wait;}
    .am-btn.g{background:#fff;color:#1f2430;box-shadow:0 5px 0 #b9c0cc;display:flex;align-items:center;justify-content:center;gap:10px;}
    .am-btn.tg{background:linear-gradient(90deg,#229ED9,#22d3ee);color:#fff;box-shadow:0 5px 0 #146c94;}
    .am-alt{display:flex;justify-content:space-between;align-items:center;margin-top:12px;font:600 12px Inter;}
    .am-alt button{border:none;background:none;color:#22d3ee;cursor:pointer;font:700 12px Inter;padding:4px;}
    .am-alt button:hover{text-decoration:underline;}
    .am-div{display:flex;align-items:center;gap:10px;margin:16px 0;color:#5b628c;font:700 10px Inter;letter-spacing:2px;}
    .am-div:before,.am-div:after{content:"";flex:1;height:1px;background:rgba(122,132,255,.2);}
    .am-err{display:none;margin-top:12px;padding:11px 13px;border-radius:11px;font:600 12px Inter;line-height:1.5;
      background:rgba(251,113,133,.12);border:1px solid rgba(251,113,133,.5);color:#ffd7dd;}
    .am-err.on{display:block;}
    .am-ok{display:none;margin-top:12px;padding:11px 13px;border-radius:11px;font:600 12px Inter;line-height:1.5;
      background:rgba(52,211,153,.12);border:1px solid rgba(52,211,153,.5);color:#d9fbe9;}
    .am-ok.on{display:block;}
    .am-tgbox{min-height:52px;display:grid;place-items:center;padding:6px 0;}
    .am-spin{width:16px;height:16px;border-radius:50%;border:2px solid rgba(4,5,14,.3);border-top-color:#04050e;
      display:inline-block;vertical-align:-3px;animation:amSpin .8s linear infinite;}
    @keyframes amSpin{to{transform:rotate(360deg)}}
    .am-hide{display:none !important;}
    `;
    document.head.appendChild(st);
  }

  function build(){
    if(root) return root;
    injectCSS();
    root = document.createElement("div");
    root.className = "am-root";
    root.innerHTML =
      '<div class="am-card">' +
      '<div class="am-logo"><span class="dot">T</span><b>Tongue</b></div>' +
      '<p class="am-sub">Входи как удобно: Google, почта с паролем, магическая ссылка без пароля или твой Telegram-аккаунт.</p>' +
      '<div class="am-tabs">' +
        '<button data-tab="google" class="on">Google</button>' +
        '<button data-tab="email">Почта</button>' +
        '<button data-tab="tg">Telegram</button>' +
      '</div>' +
      '<div data-pane="google">' +
        '<button class="am-btn g" id="am-google"><svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.4 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.4 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>Продолжить с Google</button>' +
      '</div>' +
      '<div data-pane="email" class="am-hide">' +
        '<div class="am-field"><label>Почта</label><input id="am-email" type="email" autocomplete="email" placeholder="you@mail.ru"></div>' +
        '<div class="am-field" id="am-passwrap"><label>Пароль</label><input id="am-pass" type="password" autocomplete="current-password" placeholder="••••••••"></div>' +
        '<button class="am-btn" id="am-submit">Войти</button>' +
        '<div class="am-alt"><button id="am-magic">✉ Войти магической ссылкой без пароля</button>' +
        '<button id="am-toggle">Нет аккаунта? Регистрация</button></div>' +
      '</div>' +
      '<div data-pane="tg" class="am-hide">' +
        '<p class="am-sub" style="margin:0 0 10px">Нажми кнопку Telegram — вход произойдёт через твоего бота, аккаунт привяжется к Telegram ID.</p>' +
        '<div class="am-tgbox" id="am-tgwidget"></div>' +
      '</div>' +
      '<div class="am-err" id="am-err"></div><div class="am-ok" id="am-ok"></div>' +
      '</div>';
    document.body.appendChild(root);

    root.querySelectorAll(".am-tabs button").forEach(b => b.addEventListener("click", () => {
      root.querySelectorAll(".am-tabs button").forEach(x => x.classList.toggle("on", x === b));
      root.querySelectorAll("[data-pane]").forEach(p => p.classList.toggle("am-hide", p.dataset.pane !== b.dataset.tab));
      hideMsg();
      if(b.dataset.tab === "tg") mountTg();
    }));
    $("#am-google", root).addEventListener("click", google);
    $("#am-submit", root).addEventListener("click", submitEmail);
    $("#am-magic", root).addEventListener("click", magic);
    $("#am-toggle", root).addEventListener("click", () => {
      mode = mode === "signin" ? "signup" : "signin";
      $("#am-submit", root).textContent = mode === "signin" ? "Войти" : "Создать аккаунт";
      $("#am-passwrap", root).classList.toggle("am-hide", false);
      $("#am-toggle", root).textContent = mode === "signin" ? "Нет аккаунта? Регистрация" : "Уже есть аккаунт? Вход";
      hideMsg();
    });
    $("#am-pass", root).addEventListener("keydown", e => { if(e.key === "Enter") submitEmail(); });
    return root;
  }
  function showErr(t){ const e = $("#am-err", root); e.textContent = t; e.classList.add("on"); $("#am-ok", root).classList.remove("on"); }
  function showOk(t){ const o = $("#am-ok", root); o.textContent = t; o.classList.add("on"); $("#am-err", root).classList.remove("on"); }
  function hideMsg(){ $("#am-err", root).classList.remove("on"); $("#am-ok", root).classList.remove("on"); }
  function setBusy(btn, on){ busy = on; btn.disabled = on; }

  async function google(){
    const btn = $("#am-google", root); setBusy(btn, true); hideMsg();
    const { error } = await client().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: location.origin + location.pathname },
    });
    if(error){ showErr(msg(error)); setBusy(btn, false); }
  }
  async function submitEmail(){
    const btn = $("#am-submit", root); setBusy(btn, true); hideMsg();
    const email = $("#am-email", root).value.trim();
    const pass = $("#am-pass", root).value;
    if(!email || !pass){ showErr("Введи почту и пароль"); setBusy(btn, false); return; }
    const c = client();
    const { data, error } = mode === "signin"
      ? await c.auth.signInWithPassword({ email, password: pass })
      : await c.auth.signUp({ email, password: pass, options: { data: { name: email.split("@")[0] } } });
    setBusy(btn, false);
    if(error){ showErr(msg(error)); return; }
    if(mode === "signup" && data.user && !data.session){
      showOk("Аккаунт создан. Проверь почту и подтверди адрес — после этого войди с паролем.");
      return;
    }
    location.reload();
  }
  async function magic(){
    const btn = $("#am-magic", root); setBusy(btn, true); hideMsg();
    const email = $("#am-email", root).value.trim();
    if(!email){ showErr("Сначала введи почту"); setBusy(btn, false); return; }
    const { error } = await client().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: location.origin + location.pathname },
    });
    setBusy(btn, false);
    if(error){ showErr(msg(error)); return; }
    showOk("Магическая ссылка улетела на " + email + ". Открой письмо — и ты внутри.");
  }

  /* Telegram-виджет */
  let tgMounted = false;
  window.onAmTgAuth = async function(user){
    hideMsg();
    try{
      const res = await fetch(window.SUPABASE_URL + "/functions/v1/tg-login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "apikey": window.SUPABASE_KEY },
        body: JSON.stringify(user),
      });
      const j = await res.json().catch(() => ({}));
      if(!res.ok || !j.url){ showErr("Telegram-вход не удался: " + (j.error || res.status)); return; }
      location.href = j.url;
    }catch(e){ showErr("Ошибка сети: " + e.message); }
  };
  function mountTg(){
    if(tgMounted) return;
    const host = $("#am-tgwidget", root);
    if(!host || !window.TG_PLUS_BOT && !window.__tgBotName) {
      host.innerHTML = '<span style="color:#9aa3d0;font:600 12px Inter">Укажи имя бота в auth-multi.js (CONFIG.bot)</span>';
    }
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://telegram.org/js/telegram-widget.js?22";
    s.setAttribute("data-telegram-login", CONFIG.bot);
    s.setAttribute("data-size", "large");
    s.setAttribute("data-radius", "12");
    s.setAttribute("data-userpic", "false");
    s.setAttribute("data-onauth", "onAmTgAuth(user)");
    host.innerHTML = "";
    host.appendChild(s);
    tgMounted = true;
  }

  const CONFIG = { bot: "TonguePlusBot" };   // то же имя, что в tg-plus.js

  async function gate(){
    build();
    const { data } = await client().auth.getSession();
    if(data && data.session){ root.remove(); root = null; return; }
    client().auth.onAuthStateChange((ev, sess) => {
      if(sess && root){ root.remove(); root = null; }
      else if(!sess && !root) build();
    });
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", gate);
  else gate();
})();