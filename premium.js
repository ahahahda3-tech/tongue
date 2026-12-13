"use strict";
/* premium.js — Tongue Plus: подписка, гейты, дневные лимиты, аудит продукта.
   Free:  Речь/Аудирование закрыты, 3 времени, 10 слов/день.
   Plus:  всё открыто, 12 времён, 50 слов/день.
   Один слой поверх .main, пейволл-модалка, замки на карточках, veil на deep-links.
   Без звука. Прогресс подписки в localStorage. */
(function(){
  if(window.__tonguePlus) return;
  window.__tonguePlus = true;

  /* ================= утилиты ================= */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  const todayKey = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0"); };
  const DAY = 86400000;

  /* ================= состояние подписки ================= */
  const LS_PLAN = "tongue_plus_v1", LS_DAY = "tongue_words_day_v1";
  let plan = { tier: "free", until: 0, started: 0, source: "" };
  try{ const raw = localStorage.getItem(LS_PLAN); if(raw) plan = Object.assign(plan, JSON.parse(raw)); }catch(e){}
  let day = { d: todayKey(), n: 0 };
  try{ const raw = localStorage.getItem(LS_DAY); if(raw){ const p = JSON.parse(raw); if(p && p.d === todayKey()) day = p; } }catch(e){}
  function savePlan(){ try{ localStorage.setItem(LS_PLAN, JSON.stringify(plan)); }catch(e){} }
  function saveDay(){ try{ localStorage.setItem(LS_DAY, JSON.stringify(day)); }catch(e){} }
  function isPlus(){ return plan.tier === "plus" && plan.until > Date.now(); }
  function daysLeft(){ return Math.max(0, Math.ceil((plan.until - Date.now()) / DAY)); }
  function limit(){ return isPlus() ? 50 : 10; }
  const LS_TRIAL = "tongue_trial_used_v1";
  /* Пробный период — один раз на устройство (раньше его можно было включать бесконечно).
     ВАЖНО: пока подписка живёт в localStorage, любую защиту легко обойти — настоящую проверку
     нужно делать на сервере (Supabase + платёжный провайдер). См. README. */
  function startTrial(){
    let used = false;
    try{ used = localStorage.getItem(LS_TRIAL) === "1"; }catch(e){}
    if(used){ toast("Пробный период уже использован на этом устройстве"); return false; }
    try{ localStorage.setItem(LS_TRIAL, "1"); }catch(e){}
    activate(7, "trial");
    return true;
  }
  function activate(days, source){
    plan = { tier: "plus", until: Date.now() + days * DAY, started: Date.now(), source };
    savePlan(); syncAll(); confetti();
    toast("Tongue Plus активирован · " + days + " дн. · 50 слов/день, все времена, Речь и Аудирование");
  }
  function cancel(){
    plan = { tier: "free", until: 0, started: 0, source: "" };
    savePlan(); syncAll();
    toast("Plus отключён. Бесплатно: 3 времени, 10 слов/день");
  }
  function checkExpiry(){
    if(plan.tier === "plus" && plan.until <= Date.now()){
      plan = { tier: "free", until: 0, started: 0, source: "" };
      savePlan(); syncAll();
      toast("Пробный Plus закончился. Оформи подписку или вернись завтра за 10 словами");
    }
  }

  /* ================= дневной счётчик слов ================= */
  function deckObj(){
    const S = window.S || {};
    return S.deck || S.words || S.learned || null;
  }
  let lastSize = null;
  function pollWords(){
    if(day.d !== todayKey()){ day = { d: todayKey(), n: 0 }; saveDay(); }
    const d = deckObj();
    if(!d || typeof d !== "object") return;
    const size = Object.keys(d).length;
    if(lastSize === null){ lastSize = size; return; }
    if(size > lastSize){ day.n += (size - lastSize); saveDay(); renderDayChip(); }
    lastSize = size;
  }

  /* ================= стили ================= */
  function injectCSS(){
    if(document.getElementById("pv-css")) return;
    const st = document.createElement("style");
    st.id = "pv-css";
    st.textContent = `
    :root{--pv-bg:#04050e;--pv-line:rgba(122,132,255,.26);--pv-txt:#e7e9ff;--pv-mut:#9aa3d0;
      --pv-ind:#6d7cff;--pv-cyan:#22d3ee;--pv-mag:#f472b6;--pv-amb:#fbbf24;--pv-grn:#34d399;--pv-red:#fb7185;}
    .main{position:relative;}
    #scr-plus{position:absolute;inset:0;z-index:6;overflow-y:auto;overflow-x:hidden;
      background:radial-gradient(900px 420px at 85% -10%,rgba(251,191,36,.12),transparent 60%),
        radial-gradient(700px 380px at -10% 110%,rgba(244,114,182,.10),transparent 60%),#05060f;
      padding:26px 30px 60px;color:var(--pv-txt);font-family:Inter,system-ui,sans-serif;
      scrollbar-color:#3b3f8f #070818;scrollbar-width:thin;}
    #scr-plus::-webkit-scrollbar{width:10px}
    #scr-plus::-webkit-scrollbar-track{background:#070818}
    #scr-plus::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#4b4fd0,#7a3bd0);border-radius:8px;border:2px solid #070818}
    #scr-plus::-webkit-scrollbar-thumb:hover{background:linear-gradient(180deg,#6d7cff,#a78bfa)}
    #scr-plus *{box-sizing:border-box}
    #scr-plus h1,#scr-plus h2,#scr-plus h3,#scr-plus .pv-num{font-family:Unbounded,Inter,sans-serif;}
    .pv-inner{max-width:980px;margin:0 auto;}
    .pv-card{background:linear-gradient(160deg,#0d1236,#0a0e2a 60%,#0b1030);border:1px solid var(--pv-line);
      border-radius:18px;padding:22px;position:relative;overflow:hidden;
      box-shadow:0 14px 44px rgba(3,4,18,.6),inset 0 1px 0 rgba(255,255,255,.05);}
    .pv-hero{display:flex;align-items:center;gap:18px;flex-wrap:wrap;padding:26px;margin-bottom:18px;
      background:radial-gradient(600px 220px at 12% -20%,rgba(251,191,36,.28),transparent 60%),
        radial-gradient(520px 240px at 88% 120%,rgba(244,114,182,.2),transparent 60%),linear-gradient(160deg,#0d1236,#0a0e2a);}
    .pv-crown{width:74px;height:74px;border-radius:22px;display:grid;place-items:center;font-size:34px;
      background:linear-gradient(135deg,#fbbf24,#f472b6);box-shadow:0 0 34px rgba(251,191,36,.5);flex:0 0 auto;}
    .pv-hero h1{margin:0;font-size:26px;font-weight:900;}
    .pv-hero h1 span{background:linear-gradient(90deg,#fbbf24,#f472b6);-webkit-background-clip:text;background-clip:text;color:transparent;}
    .pv-hero p{margin:6px 0 0;color:var(--pv-mut);font-size:13px;}
    .pv-status{margin-left:auto;display:flex;flex-direction:column;gap:6px;align-items:flex-end;}
    .pv-pill{display:inline-flex;align-items:center;gap:8px;padding:7px 14px;border-radius:999px;font:700 12px Inter;
      border:1px solid currentColor;}
    .pv-pill.free{color:var(--pv-mut);}
    .pv-pill.plus{color:var(--pv-amb);box-shadow:0 0 16px rgba(251,191,36,.3);}
    .pv-grid{display:grid;grid-template-columns:1.2fr .8fr;gap:16px;margin-bottom:16px;}
    @media(max-width:860px){.pv-grid{grid-template-columns:1fr}}
    .pv-matrix{width:100%;border-collapse:collapse;font-size:13px;}
    .pv-matrix th,.pv-matrix td{padding:11px 10px;text-align:left;border-bottom:1px solid rgba(122,132,255,.14);}
    .pv-matrix th{font:700 11px Inter;letter-spacing:1.5px;text-transform:uppercase;color:var(--pv-mut);}
    .pv-matrix th.plus,.pv-matrix td.plus{color:var(--pv-amb);}
    .pv-matrix td.ok{color:var(--pv-grn);}
    .pv-matrix td.no{color:var(--pv-mut);}
    .pv-matrix tr:last-child td{border-bottom:none;}
    .pv-price{display:flex;gap:10px;margin:14px 0;}
    .pv-price button{flex:1;padding:14px;border-radius:14px;border:2px solid var(--pv-line);cursor:pointer;
      background:rgba(10,14,42,.6);color:var(--pv-txt);font:700 14px Inter;transition:.2s;text-align:center;}
    .pv-price button small{display:block;font:600 11px Inter;color:var(--pv-mut);margin-top:4px;}
    .pv-price button.on{border-color:var(--pv-amb);background:rgba(251,191,36,.12);box-shadow:0 0 18px rgba(251,191,36,.3);}
    .pv-price button.on small{color:var(--pv-amb);}
    .pv-cta{width:100%;padding:16px;border-radius:14px;border:none;cursor:pointer;font:900 15px Inter;letter-spacing:.5px;
      color:#04050e;background:linear-gradient(90deg,#fbbf24,#f472b6);box-shadow:0 6px 0 #8a5a10;transition:.15s;}
    .pv-cta:hover{transform:translateY(-2px);}
    .pv-cta:active{transform:translateY(2px);box-shadow:0 2px 0 #8a5a10;}
    .pv-ghost{width:100%;margin-top:10px;padding:12px;border-radius:12px;border:1px solid var(--pv-line);cursor:pointer;
      background:rgba(109,124,255,.1);color:var(--pv-txt);font:700 13px Inter;transition:.2s;}
    .pv-ghost:hover{background:rgba(109,124,255,.25);}
    .pv-code{display:flex;gap:8px;margin-top:12px;}
    .pv-code input{flex:1;padding:12px;border-radius:12px;border:1px solid var(--pv-line);background:rgba(10,14,42,.7);
      color:var(--pv-txt);font:600 13px Inter;letter-spacing:1px;text-transform:uppercase;}
    .pv-code input:focus{outline:none;border-color:var(--pv-cyan);}
    .pv-code button{padding:12px 16px;border-radius:12px;border:1px solid var(--pv-line);cursor:pointer;
      background:rgba(34,211,238,.14);color:var(--pv-cyan);font:700 13px Inter;}
    .pv-note{color:var(--pv-mut);font-size:11px;margin-top:12px;line-height:1.5;}
    .pv-sec{display:flex;align-items:center;gap:12px;margin:26px 0 12px;font-size:17px;}
    .pv-sec:before{content:"";width:24px;height:2px;background:linear-gradient(90deg,var(--pv-amb),var(--pv-mag));box-shadow:0 0 10px var(--pv-amb);}
    .pv-audit{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;}
    @media(max-width:860px){.pv-audit{grid-template-columns:1fr}}
    .pv-aud{padding:18px;}
    .pv-aud h3{margin:0 0 4px;font-size:14px;display:flex;align-items:center;gap:8px;}
    .pv-aud .tag{font:900 9px Inter;letter-spacing:1.5px;padding:3px 8px;border-radius:999px;border:1px solid currentColor;}
    .pv-aud.keep h3,.pv-aud.keep .tag{color:var(--pv-grn);}
    .pv-aud.cut h3,.pv-aud.cut .tag{color:var(--pv-red);}
    .pv-aud.add h3,.pv-aud.add .tag{color:var(--pv-cyan);}
    .pv-aud ul{list-style:none;margin:12px 0 0;padding:0;}
    .pv-aud li{padding:9px 0;border-bottom:1px solid rgba(122,132,255,.12);font-size:12px;line-height:1.5;}
    .pv-aud li:last-child{border-bottom:none;}
    .pv-aud li b{display:block;font-size:12px;}
    .pv-aud li span{color:var(--pv-mut);}
    .pv-aud li em{display:inline-block;margin-top:4px;font:700 9px Inter;font-style:normal;letter-spacing:1px;
      color:var(--pv-ind);border:1px solid rgba(109,124,255,.4);border-radius:999px;padding:2px 7px;}
    .pv-applied{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;}
    .pv-applied span{padding:6px 12px;border-radius:999px;font:600 11px Inter;color:var(--pv-grn);
      border:1px solid rgba(52,211,153,.4);background:rgba(52,211,153,.08);}
    .pv-back{width:100%;margin-top:22px;padding:14px;border-radius:14px;border:1px solid var(--pv-line);cursor:pointer;
      background:rgba(109,124,255,.1);color:var(--pv-txt);font:700 14px Inter;transition:.2s;}
    .pv-back:hover{background:rgba(109,124,255,.25);}
    /* замки и чипы */
    .pv-lockbadge{margin-left:6px;font-size:11px;color:var(--pv-amb);}
    .pv-cardlock{position:absolute;inset:0;z-index:5;border-radius:inherit;display:flex;flex-direction:column;
      align-items:center;justify-content:center;gap:8px;text-align:center;padding:14px;
      background:rgba(4,5,14,.72);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);}
    .pv-cardlock .ic{font-size:26px;filter:drop-shadow(0 0 12px rgba(251,191,36,.6));}
    .pv-cardlock b{font:700 13px Inter;color:var(--pv-txt);}
    .pv-cardlock small{color:var(--pv-mut);font-size:11px;}
    .pv-cardlock button{margin-top:4px;padding:8px 16px;border-radius:999px;border:none;cursor:pointer;
      font:900 11px Inter;letter-spacing:.5px;color:#04050e;background:linear-gradient(90deg,#fbbf24,#f472b6);}
    .pv-daychip{display:inline-flex;align-items:center;gap:10px;margin:0 0 14px;padding:9px 16px;border-radius:999px;
      border:1px solid rgba(34,211,238,.4);background:rgba(34,211,238,.08);color:var(--pv-cyan);font:700 12px Inter;}
    .pv-daychip .bar{width:90px;height:6px;border-radius:4px;background:rgba(0,0,0,.5);overflow:hidden;}
    .pv-daychip .bar i{display:block;height:100%;background:linear-gradient(90deg,var(--pv-cyan),var(--pv-mag));transition:width .4s;}
    .pv-daychip.full{border-color:rgba(251,113,133,.5);background:rgba(251,113,133,.1);color:var(--pv-red);}
    .pv-tenseschip{display:inline-flex;align-items:center;gap:8px;margin:0 0 14px;padding:9px 16px;border-radius:999px;
      border:1px solid rgba(251,191,36,.4);background:rgba(251,191,36,.08);color:var(--pv-amb);font:700 12px Inter;}
    /* veil и модалки */
    .pv-veil{position:absolute;inset:0;z-index:7;display:flex;align-items:center;justify-content:center;padding:20px;
      background:rgba(4,5,14,.86);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);}
    .pv-veil .box{max-width:460px;text-align:center;padding:34px;}
    .pv-veil .ic{font-size:44px;filter:drop-shadow(0 0 18px rgba(251,191,36,.6));}
    .pv-veil h2{margin:12px 0 6px;font-size:22px;}
    .pv-veil p{color:var(--pv-mut);font-size:13px;margin:0 0 18px;line-height:1.6;}
    .pv-modal{position:fixed;inset:0;z-index:80;display:none;place-items:center;padding:18px;
      background:rgba(2,3,10,.84);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);}
    .pv-modal.on{display:grid;}
    .pv-modal .box{width:min(560px,100%);max-height:92vh;overflow-y:auto;padding:28px;
      scrollbar-color:#3b3f8f #070818;scrollbar-width:thin;}
    .pv-modal .box::-webkit-scrollbar{width:8px}
    .pv-modal .box::-webkit-scrollbar-thumb{background:#4b4fd0;border-radius:8px}
    .pv-modal .x{position:absolute;top:14px;right:14px;border:none;background:none;color:var(--pv-mut);
      font-size:18px;cursor:pointer;padding:6px 10px;border-radius:8px;}
    .pv-modal .x:hover{color:var(--pv-red);background:rgba(251,113,133,.12);}
    .pv-benef{list-style:none;margin:16px 0;padding:0;}
    .pv-benef li{display:flex;gap:10px;align-items:flex-start;padding:8px 0;font-size:13px;line-height:1.5;}
    .pv-benef li i{font-style:normal;color:var(--pv-amb);}
    .pv-benef li span{color:var(--pv-mut);}
    .pv-toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);z-index:90;max-width:min(560px,92vw);
      padding:13px 20px;border-radius:14px;background:#1a2050;border:1px solid rgba(251,191,36,.45);color:var(--pv-txt);
      font:600 13px Inter;text-align:center;box-shadow:0 12px 30px rgba(0,0,0,.6);opacity:0;pointer-events:none;transition:.3s;}
    .pv-toast.on{opacity:1;}
    .pv-conf{position:fixed;inset:0;z-index:95;pointer-events:none;overflow:hidden;}
    .pv-conf i{position:absolute;top:-12px;width:8px;height:12px;border-radius:2px;animation:pvFall linear forwards;}
    @keyframes pvFall{to{transform:translateY(110vh) rotate(720deg);opacity:.2;}}
    @media(prefers-reduced-motion:reduce){.pv-conf i{animation:none;display:none}}
    `;
    document.head.appendChild(st);
  }

  /* ================= тосты и конфетти ================= */
  let toastEl = null;
  function toast(msg){
    if(!toastEl){ toastEl = document.createElement("div"); toastEl.className = "pv-toast"; document.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.classList.add("on");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toastEl.classList.remove("on"), 3200);
  }
  function confetti(){
    const wrap = document.createElement("div");
    wrap.className = "pv-conf";
    const cols = ["#fbbf24","#f472b6","#22d3ee","#6d7cff","#34d399","#e7e9ff"];
    for(let i = 0; i < 70; i++){
      const p = document.createElement("i");
      p.style.left = Math.random() * 100 + "vw";
      p.style.background = cols[i % cols.length];
      p.style.animationDuration = (1.6 + Math.random() * 1.6) + "s";
      p.style.animationDelay = (Math.random() * .5) + "s";
      p.style.transform = "rotate(" + Math.random() * 360 + "deg)";
      wrap.appendChild(p);
    }
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 3600);
  }

  /* ================= пейволл-модалка ================= */
  let modal = null, priceMode = "year";
  function openPaywall(context){
    if(!modal){
      modal = document.createElement("div");
      modal.className = "pv-modal";
      modal.innerHTML = '<div class="pv-card box" style="position:relative">' +
        '<button class="x" data-pv="close">✕</button>' +
        '<div class="pv-crown" style="width:60px;height:60px;font-size:28px;border-radius:18px">👑</div>' +
        '<h2 style="margin:14px 0 4px;font-size:22px">Tongue <span style="background:linear-gradient(90deg,#fbbf24,#f472b6);-webkit-background-clip:text;background-clip:text;color:transparent">Plus</span></h2>' +
        '<p id="pv-ctx" style="color:var(--pv-mut);font-size:13px;margin:0"></p>' +
        '<ul class="pv-benef">' +
          '<li><i>🎙</i><div><b>Речь и Аудирование</b><br><span>Произношение с проверкой и живые диалоги на слух</span></div></li>' +
          '<li><i>⏳</i><div><b>Все 12 времён</b><br><span>Вместо трёх базовых — полная таблица с тренировками</span></div></li>' +
          '<li><i>📚</i><div><b>50 слов в день</b><br><span>Вместо 10 — темп как у платных треков Coddy</span></div></li>' +
          '<li><i>🌌</i><div><b>Галактика растёт быстрее</b><br><span>Больше звёзд и планет за те же дни</span></div></li>' +
        '</ul>' +
        '<div class="pv-price"><button data-pv="price-m" id="pv-pm">299 ₽ / мес<small>гибко, отмена в любой момент</small></button>' +
        '<button data-pv="price-y" id="pv-py">1 990 ₽ / год<small>выгода 44% · 166 ₽ / мес</small></button></div>' +
        '<button class="pv-cta" data-pv="trial">Попробовать Plus · 7 дней бесплатно</button>' +
        '<div class="pv-code"><input id="pv-code-in" placeholder="ПРОМОКОД" maxlength="24"><button data-pv="code">Активировать</button></div>' +
        '<button class="pv-ghost" data-pv="close">Продолжить бесплатно</button>' +
        '<p class="pv-note">Демо-сборка: платёжный шлюз не подключён. Пробный период и промокоды работают полностью и сохраняются на этом устройстве. Коды: TONGUE-PLUS, ASTRA.</p>' +
        '</div>';
      document.body.appendChild(modal);
      modal.addEventListener("click", e => {
        if(e.target === modal){ closePaywall(); return; }
        const act = e.target.closest("[data-pv]");
        if(!act) return;
        const a = act.dataset.pv;
        if(a === "close") closePaywall();
        else if(a === "price-m"){ priceMode = "month"; syncPrice(); }
        else if(a === "price-y"){ priceMode = "year"; syncPrice(); }
        else if(a === "trial"){ if(startTrial()) closePaywall(); }
        else if(a === "code"){
          const v = ($("#pv-code-in", modal).value || "").trim().toUpperCase();
          if(v === "TONGUE-PLUS" || v === "ASTRA"){ activate(30, "code"); closePaywall(); }
          else toast("Код не найден");
        }
      });
      syncPrice();
    }
    $("#pv-ctx", modal).textContent = context || "Открой полный доступ к английскому";
    modal.classList.add("on");
  }
  function syncPrice(){
    if(!modal) return;
    $("#pv-pm", modal).classList.toggle("on", priceMode === "month");
    $("#pv-py", modal).classList.toggle("on", priceMode === "year");
  }
  function closePaywall(){ if(modal) modal.classList.remove("on"); }
  document.addEventListener("keydown", e => { if(e.key === "Escape"){ closePaywall(); closeLimit(); } });

  /* ================= модалка лимита ================= */
  let limitModal = null;
  function openLimit(){
    if(!limitModal){
      limitModal = document.createElement("div");
      limitModal.className = "pv-modal";
      limitModal.innerHTML = '<div class="pv-card box" style="position:relative;text-align:center">' +
        '<button class="x" data-pvl="close">✕</button>' +
        '<div style="font-size:44px">🌙</div>' +
        '<h2 style="margin:10px 0 6px;font-size:21px">Слова на сегодня закончились</h2>' +
        '<p id="pvl-txt" style="color:var(--pv-mut);font-size:13px;line-height:1.6;margin:0 0 16px"></p>' +
        '<button class="pv-cta" data-pvl="plus">Открыть Plus · 50 слов/день</button>' +
        '<button class="pv-ghost" data-pvl="review">Повторить выученное — бесплатно</button>' +
        '<button class="pv-ghost" data-pvl="close">Вернуться завтра</button>' +
        '</div>';
      document.body.appendChild(limitModal);
      limitModal.addEventListener("click", e => {
        if(e.target === limitModal){ closeLimit(); return; }
        const act = e.target.closest("[data-pvl]");
        if(!act) return;
        const a = act.dataset.pvl;
        if(a === "close") closeLimit();
        else if(a === "plus"){ closeLimit(); openPaywall("Дневной лимит слов исчерпан — Plus поднимает его до 50"); }
        else if(a === "review"){
          closeLimit();
          const btn = $$("button").find(b => /повторени/i.test(b.textContent || "") && !b.disabled);
          if(btn) btn.click(); else toast("Повторение откроется, когда появятся карточки к повтору");
        }
      });
    }
    $("#pvl-txt", limitModal).textContent = "Сегодня выучено " + day.n + " из " + limit() + " слов. Лимит обновится в полночь. " +
      (isPlus() ? "В Plus лимит уже максимальный — 50 слов в день." : "В Plus — 50 слов в день, все времена, Речь и Аудирование.");
    const plusBtn = $('[data-pvl="plus"]', limitModal);
    if(plusBtn) plusBtn.style.display = isPlus() ? "none" : "";
    limitModal.classList.add("on");
  }
  function closeLimit(){ if(limitModal) limitModal.classList.remove("on"); }

  /* ================= замки на временах ================= */
  const FREE_TENSES = ["present simple", "past simple", "future simple", "настоящее простое", "прошедшее простое", "будущее простое"];
  const ALL_TENSES = ["present simple","present continuous","present perfect","present perfect continuous",
    "past simple","past continuous","past perfect","past perfect continuous",
    "future simple","future continuous","future perfect","future perfect continuous"];
  function tenseOf(text){
    const t = text.toLowerCase();
    let found = null;
    for(const name of ALL_TENSES){ if(t.includes(name) && (!found || name.length > found.length)) found = name; }
    return found;
  }
  function lockTenses(){
    const scr = document.getElementById("scr-tenses");
    if(!scr) return;
    if(!document.getElementById("pv-tenseschip")){
      const chip = document.createElement("div");
      chip.id = "pv-tenseschip";
      chip.className = "pv-tenseschip";
      scr.insertBefore(chip, scr.firstChild);
    }
    const chip = document.getElementById("pv-tenseschip");
    chip.innerHTML = isPlus() ? "👑 Plus: все 12 времён открыты" : "🔒 Бесплатно: 3 времени из 12 · остальные в Plus";
    const cards = $$(".card, [class*='card'], [class*='tense']", scr);
    const done = new Set();
    for(const card of cards){
      if(done.has(card)) continue;
      let anc = card.parentElement, nested = false;
      while(anc && anc !== scr){ if(done.has(anc)){ nested = true; break; } anc = anc.parentElement; }
      if(nested) continue;
      const name = tenseOf(card.textContent || "");
      if(!name) continue;
      done.add(card);
      const locked = !isPlus() && !FREE_TENSES.includes(name);
      const old = card.querySelector(":scope > .pv-cardlock");
      if(locked && !old){
        card.style.position = "relative";
        const ov = document.createElement("div");
        ov.className = "pv-cardlock";
        ov.innerHTML = '<span class="ic">🔒</span><b>' + esc(name.replace(/\b\w/g, c => c.toUpperCase())) + '</b>' +
          '<small>Доступно в Tongue Plus</small><button type="button">Открыть Plus</button>';
        ov.querySelector("button").addEventListener("click", e => {
          e.stopPropagation();
          openPaywall("Время " + name.replace(/\b\w/g, c => c.toUpperCase()) + " входит в Plus");
        });
        card.appendChild(ov);
      } else if(!locked && old){ old.remove(); }
    }
  }

  /* ================= veil на gated-экранах ================= */
  function syncVeil(){
    const h = location.hash.replace("#", "");
    const gated = (h === "speaking" || h === "listening");
    let veil = document.getElementById("pv-veil");
    if(gated && !isPlus()){
      if(!veil){
        const host = document.getElementById("main") || $(".main") || document.body;
        veil = document.createElement("div");
        veil.id = "pv-veil";
        veil.className = "pv-veil";
        veil.innerHTML = '<div class="pv-card box"><div class="ic">👑</div>' +
          '<h2>' + (h === "speaking" ? "Речь" : "Аудирование") + ' — в Tongue Plus</h2>' +
          '<p>Тренировка произношения с проверкой и живые диалоги на слух открыты подписчикам. Попробуй 7 дней бесплатно — без карты.</p>' +
          '<button class="pv-cta" data-pvv="plus">Попробовать Plus · 7 дней</button>' +
          '<button class="pv-ghost" data-pvv="home">Вернуться к бесплатным тренировкам</button></div>';
        host.appendChild(veil);
        veil.addEventListener("click", e => {
          const act = e.target.closest("[data-pvv]");
          if(!act) return;
          if(act.dataset.pvv === "plus") openPaywall((h === "speaking" ? "Речь" : "Аудирование") + " открыта в Plus");
          else location.hash = "#home";
        });
      }
    } else if(veil){ veil.remove(); }
  }

  /* ================= чип дневного лимита ================= */
  function renderDayChip(){
    const scr = document.getElementById("scr-words");
    if(!scr) return;
    let chip = document.getElementById("pv-daychip");
    if(!chip){
      chip = document.createElement("div");
      chip.id = "pv-daychip";
      chip.className = "pv-daychip";
      scr.insertBefore(chip, scr.firstChild);
    }
    const L = limit(), pct = Math.min(100, Math.round(day.n / L * 100));
    chip.classList.toggle("full", day.n >= L);
    chip.innerHTML = (day.n >= L ? "🌙" : "📚") + " Сегодня: " + day.n + " / " + L + " слов" +
      '<span class="bar"><i style="width:' + pct + '%"></i></span>' +
      (isPlus() ? " · Plus" : " · Free");
  }

  /* ================= навигация: замки и мост ================= */
  function syncNavLocks(){
    const side = $(".side") || $("nav.side");
    if(!side) return;
    [["speaking", "Речь"], ["listening", "Аудирование"]].forEach(([nav]) => {
      const btn = side.querySelector('[data-nav="' + nav + '"]');
      if(!btn) return;
      let badge = btn.querySelector(".pv-lockbadge");
      if(!isPlus()){
        if(!badge){ badge = document.createElement("span"); badge.className = "pv-lockbadge"; badge.textContent = "🔒"; btn.appendChild(badge); }
      } else if(badge){ badge.remove(); }
    });
    let plusBtn = side.querySelector("#pv-nav-plus");
    if(!plusBtn){
      plusBtn = document.createElement("button");
      plusBtn.className = "nav-btn"; plusBtn.id = "pv-nav-plus"; plusBtn.setAttribute("data-nav", "plus");
      plusBtn.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 8l4 4 5-6 5 6 4-4v9H3z"/></svg>Plus';
      const foot = side.querySelector(".side-foot");
      side.insertBefore(plusBtn, foot || null);
    }
    plusBtn.style.color = isPlus() ? "var(--pv-amb)" : "";
  }
  function bridge(e){
    const btn = e.target && e.target.closest ? e.target.closest("[data-nav]") : null;
    if(!btn) return;
    const nav = btn.getAttribute("data-nav");
    if((nav === "speaking" || nav === "listening") && !isPlus()){
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      openPaywall((nav === "speaking" ? "Речь" : "Аудирование") + " открыта только в Tongue Plus");
      return;
    }
    if(nav === "plus") setTimeout(showPlus, 0);
    else hidePlus();
  }
  function newWordBridge(e){
    const btn = e.target && e.target.closest ? e.target.closest("button") : null;
    if(!btn) return;
    const t = (btn.textContent || "").trim();
    if(!/^(учить новое|изучать колоду)$/i.test(t)) return;
    if(day.n >= limit()){
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      openLimit();
    }
  }

  /* ================= экран Plus + аудит ================= */
  let plusRoot = null, plusBuilt = false;
  const AUDIT = {
    keep: [
      ["Галактика вместо дерева прогресса", "Своя метафора роста, которой нет ни у Duolingo, ни у Coddy: видно, как знания превращаются в звёзды.", "Tongue"],
      ["Путь уровней с замками и звёздами", "Ядро Duolingo: понятная лестница, мгновенный feedback, желание пройти следующий узел.", "Duolingo"],
      ["Серия дней и рекорд серии", "Главный retention-механик обоих приложений: streak держит возвращаемость лучше любых напоминаний.", "Duolingo · Coddy"],
      ["Лидерборд и достижения с тирами", "Соревнование и коллекционирование дают долгую мотивацию после того, как novelty прошла.", "Duolingo"],
      ["Частотный костяк 10 000+ слов", "Реальная польза: сначала самые употребимые слова, как в платных треках Coddy.", "Coddy"],
      ["Тишина в словарном тренажёре", "Осознанный режим без озвучки: меньше шума, больше фокуса на памяти.", "Tongue"]
    ],
    cut: [
      ["Диалоги-сценки со скрытыми репликами", "Размытый текст и «показать ответ» учат угадыванию, а не речи. Уже удалено; заменить на живые аудио-диалоги в Plus.", "Duolingo Stories"],
      ["Мёртвый edge-tts сервер", "Постоянные failed-fetch в консоли и задержки: озвучка должна жить на speechSynthesis, лишний слой убрать.", "техдолг"],
      ["Заставка с дождём букв", "Лагала на слабых машинах и не несла смысла после первого раза. Уже заменена спокойной галактикой.", "производительность"],
      ["Дубль вкладки Прогресс", "Дублировал профиль и размывал навигацию. Уже слит в профиль: один экран — одна задача.", "Coddy"],
      ["XP и времена в шапке профиля", "Числа без действия отвлекают от главного: слова, дни, достижения. Уже убрано из карточек.", "фокус"]
    ],
    add: [
      ["Сердца за ошибки в уроке", "Как у Duolingo: цена ошибки делает выбор осмысленным, а не кликаньем наугад.", "Duolingo"],
      ["Заморозка серии за XP", "Coddy и Duolingo дают streak freeze: пропуск дня не сжигает месяц прогресса.", "Duolingo · Coddy"],
      ["Дневная цель с кольцом", "Маленькое обязательство (10/50 слов) + видимое кольцо выполнения = привычка.", "Coddy"],
      ["Лиги недели вместо общего топа", "Бронза→Алмаз по XP за неделю: соревнуешься с равными, а не с вечными лидерами.", "Duolingo"],
      ["Аудио-диалоги в Plus", "Замена удалённых сценок: слушай → отвечай вслух → сравнивай с эталоном, с проверкой произношения.", "Duolingo Stories"]
    ]
  };
  const APPLIED = ["Речь и Аудирование под подпиской", "3 времени бесплатно / 12 в Plus", "10 слов/день Free / 50 Plus",
    "Пейволл и пробные 7 дней", "Промокоды TONGUE-PLUS / ASTRA", "Диалоги-сценки удалены", "Прогресс слит в профиль",
    "Галактика в стиле Astra", "Путь уровней Duolingo-типа", "Колода 10 000+ слов", "Тишина в тренажёре"];
  function buildPlus(){
    if(plusBuilt && plusRoot && document.body.contains(plusRoot)) return;
    plusBuilt = true;
    injectCSS();
    const host = document.getElementById("main") || $(".main") || document.body;
    plusRoot = document.createElement("div");
    plusRoot.id = "scr-plus";
    plusRoot.style.display = "none";
    host.appendChild(plusRoot);
    plusRoot.innerHTML = '<div class="pv-inner">' +
      '<div class="pv-card pv-hero"><div class="pv-crown">👑</div>' +
      '<div><h1>Tongue <span>Plus</span></h1><p>Подписка, которая открывает речь, слух, все времена и темп 50 слов в день</p></div>' +
      '<div class="pv-status"><span class="pv-pill" id="pv-pill"></span><span id="pv-exp" style="color:var(--pv-mut);font-size:11px"></span></div></div>' +
      '<div class="pv-grid">' +
        '<div class="pv-card"><h3 style="margin:0 0 12px;font-size:15px">Что входит</h3>' +
        '<table class="pv-matrix"><tr><th>Возможность</th><th>Free</th><th class="plus">Plus</th></tr>' +
        '<tr><td>Словарный тренажёр и колода</td><td class="ok">✓</td><td class="plus">✓</td></tr>' +
        '<tr><td>Слов в день</td><td class="no">10</td><td class="plus">50</td></tr>' +
        '<tr><td>Времена английского</td><td class="no">3 из 12</td><td class="plus">все 12</td></tr>' +
        '<tr><td>Речь с проверкой произношения</td><td class="no">🔒</td><td class="plus">✓</td></tr>' +
        '<tr><td>Аудирование и аудио-диалоги</td><td class="no">🔒</td><td class="plus">✓</td></tr>' +
        '<tr><td>Галактика, путь, достижения, лидерборд</td><td class="ok">✓</td><td class="plus">✓</td></tr>' +
        '</table></div>' +
        '<div class="pv-card"><h3 style="margin:0 0 12px;font-size:15px" id="pv-manage-title">Оформление</h3>' +
        '<div class="pv-price"><button data-pvp="m" id="pv-pm2">299 ₽ / мес<small>отмена в любой момент</small></button>' +
        '<button data-pvp="y" id="pv-py2">1 990 ₽ / год<small>выгода 44%</small></button></div>' +
        '<button class="pv-cta" data-pvp="trial" id="pv-trial2">Попробовать 7 дней бесплатно</button>' +
        '<div class="pv-code"><input id="pv-code2" placeholder="ПРОМОКОД" maxlength="24"><button data-pvp="code">Активировать</button></div>' +
        '<button class="pv-ghost" data-pvp="cancel" id="pv-cancel2" style="display:none">Отключить Plus</button>' +
        '<p class="pv-note">Демо-сборка без платёжного шлюза: пробный период и коды работают полностью и хранятся на устройстве. Коды: TONGUE-PLUS, ASTRA.</p></div>' +
      '</div>' +
      '<h2 class="pv-sec">Аудит продукта: Tongue vs Duolingo vs Coddy</h2>' +
      '<div class="pv-audit">' +
        '<div class="pv-card pv-aud keep"><h3><span class="tag">KEEP</span>Что круто — оставить</h3><ul>' +
          AUDIT.keep.map(a => '<li><b>' + a[0] + '</b><span>' + a[1] + '</span><em>' + a[2] + '</em></li>').join("") + '</ul></div>' +
        '<div class="pv-card pv-aud cut"><h3><span class="tag">CUT</span>Что убрать</h3><ul>' +
          AUDIT.cut.map(a => '<li><b>' + a[0] + '</b><span>' + a[1] + '</span><em>' + a[2] + '</em></li>').join("") + '</ul></div>' +
        '<div class="pv-card pv-aud add"><h3><span class="tag">ADD</span>Что добавить</h3><ul>' +
          AUDIT.add.map(a => '<li><b>' + a[0] + '</b><span>' + a[1] + '</span><em>' + a[2] + '</em></li>').join("") + '</ul></div>' +
      '</div>' +
      '<h2 class="pv-sec">Уже применено в этом рейде</h2>' +
      '<div class="pv-applied">' + APPLIED.map(a => '<span>✓ ' + a + '</span>').join("") + '</div>' +
      '<button class="pv-back" data-pvp="home">← Вернуться к тренировкам</button>' +
      '</div>';
    plusRoot.addEventListener("click", e => {
      const act = e.target.closest("[data-pvp]");
      if(!act) return;
      const a = act.dataset.pvp;
      if(a === "m"){ priceMode = "month"; syncPrice2(); }
      else if(a === "y"){ priceMode = "year"; syncPrice2(); }
      else if(a === "trial"){ startTrial(); renderPlus(); }
      else if(a === "code"){
        const v = ($("#pv-code2", plusRoot).value || "").trim().toUpperCase();
        if(v === "TONGUE-PLUS" || v === "ASTRA"){ activate(30, "code"); renderPlus(); }
        else toast("Код не найден");
      }
      else if(a === "cancel"){ if(confirm("Отключить Plus и вернуться к бесплатному тарифу?")){ cancel(); renderPlus(); } }
      else if(a === "home") location.hash = "#home";
    });
    syncPrice2();
  }
  function syncPrice2(){
    if(!plusRoot) return;
    $("#pv-pm2", plusRoot).classList.toggle("on", priceMode === "month");
    $("#pv-py2", plusRoot).classList.toggle("on", priceMode === "year");
  }
  function renderPlus(){
    const pill = $("#pv-pill", plusRoot);
    const exp = $("#pv-exp", plusRoot);
    if(isPlus()){
      pill.className = "pv-pill plus";
      pill.textContent = "👑 Plus активен · " + daysLeft() + " дн.";
      exp.textContent = "до " + new Date(plan.until).toLocaleDateString("ru-RU") + (plan.source === "trial" ? " · пробный" : plan.source === "code" ? " · промокод" : "");
      $("#pv-trial2", plusRoot).style.display = "none";
      $("#pv-cancel2", plusRoot).style.display = "";
      $("#pv-manage-title", plusRoot).textContent = "Управление подпиской";
    } else {
      pill.className = "pv-pill free";
      pill.textContent = "Free · 10 слов/день · 3 времени";
      exp.textContent = "";
      $("#pv-trial2", plusRoot).style.display = "";
      $("#pv-cancel2", plusRoot).style.display = "none";
      $("#pv-manage-title", plusRoot).textContent = "Оформление";
    }
    syncPrice2();
  }
  function showPlus(){
    buildPlus();
    renderPlus();
    plusRoot.style.display = "block";
    plusRoot.scrollTop = 0;
  }
  function hidePlus(){ if(plusRoot) plusRoot.style.display = "none"; }
  function route(){
    const h = location.hash.replace("#", "");
    if(h === "plus") showPlus(); else hidePlus();
    syncVeil();
  }

  /* ================= синхронизация и жизненный цикл ================= */
  let selfMut = false, queued = false;
  function syncAll(){
    selfMut = true;
    checkExpiry();
    syncNavLocks();
    lockTenses();
    renderDayChip();
    syncVeil();
    if(plusRoot && plusRoot.style.display !== "none") renderPlus();
    setTimeout(() => { selfMut = false; }, 0);
  }
  function queueSync(){
    if(queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; syncAll(); });
  }
  function init(){
    injectCSS();
    buildPlus();
    syncAll();
    document.addEventListener("click", bridge, true);
    document.addEventListener("click", newWordBridge, true);
    window.addEventListener("hashchange", () => { route(); queueSync(); });
    if(window.MutationObserver){
      new MutationObserver(() => { if(!selfMut) queueSync(); })
        .observe(document.body, { childList: true, subtree: true });
    }
    setInterval(() => { pollWords(); checkExpiry(); syncAll(); }, 900);
    route();
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.TonguePlus = { isPlus, daysLeft, activate, cancel, limit, today: () => day.n };
})();