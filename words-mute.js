"use strict";
/* words-mute.js v3 — тишина в словарном тренажёре («Слова»), без побочных поломок.
   · Исправлена регулярка сигналов (пустая альтернатива прятала все кнопки).
   · Кнопки озвучки прячутся только по сильным сигналам и НИКОГДА в навигации.
   · file://-ссылки не удаляются, а переписываются в относительные (Security Error уходит,
     стили и скрипты остаются на месте).
   · Мутации guarded + диффятся: MutationObserver не зацикливается (таймаут устранён). */
(function(){
  if(window.__wordsMuteInstalled) return;
  window.__wordsMuteInstalled = true;

  /* аварийная очистка следов прошлой версии */
  document.querySelectorAll(".wm-hide").forEach(function(el){ el.classList.remove("wm-hide"); });
  document.body.classList.remove("wm-on");

  let override = false;
  let prevMuted = null;
  let lastChipHTML = "";
  let selfMut = false;
  let syncQueued = false;
  let scanQueued = false;

  const SIG = /озвуч|послуша|прослуша|произнош|speak|pronounce|tts|🔊|🔉|🔈|🗣/i;
  const ATTR_SIG = /speak|tts|voice|audio|say|sound/i;
  const FILE_RES = 'link[href^="file:"],script[src^="file:"],img[src^="file:"],' +
    'source[src^="file:"],audio[src^="file:"],video[src^="file:"]';

  /* ---------- режим слов ---------- */
  function wordsScreen(){
    const byId = document.getElementById("scr-words");
    if(byId) return byId;
    if(!wordsActive()) return null;
    const screens = document.querySelectorAll(".screen");
    for(const s of screens){ if(s.getClientRects().length) return s; }
    return null;
  }
  function wordsActive(){
    if(location.hash.replace("#","") === "words") return true;
    const nb = document.querySelector('[data-nav="words"]');
    if(nb && (nb.getAttribute("aria-current") === "page" ||
       nb.classList.contains("active") || nb.classList.contains("on"))) return true;
    const scr = document.getElementById("scr-words");
    return !!(scr && scr.getClientRects().length);
  }
  function muted(){ return wordsActive() && !override; }

  /* ---------- патчи звука (проверяют режим в момент вызова) ---------- */
  if(window.speechSynthesis){
    const ss = window.speechSynthesis;
    const origSpeak = ss.speak.bind(ss);
    ss.speak = function(u){
      if(muted()){ try{ ss.cancel(); }catch(e){} return; }
      return origSpeak(u);
    };
  }
  if(window.HTMLMediaElement){
    const origPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function(){
      if(muted()){
        try{ this.pause(); }catch(e){}
        return Promise.resolve();
      }
      return origPlay.apply(this, arguments);
    };
  }
  if(window.AudioBufferSourceNode){
    const origStart = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(){
      if(muted()) return;
      return origStart.apply(this, arguments);
    };
  }

  /* ---------- file:// → относительные пути (ничего не удаляем) ---------- */
  function fixFileRefs(){
    document.querySelectorAll(FILE_RES).forEach(function(el){
      const attr = el.hasAttribute("href") ? "href" : "src";
      const v = el.getAttribute(attr) || "";
      const base = v.split(/[\\/]/).pop();
      if(base && base.indexOf(".") > 0){
        selfMut = true;
        el.setAttribute(attr, base);
        setTimeout(function(){ selfMut = false; }, 0);
      }
    });
    document.querySelectorAll('a[href^="file:"]').forEach(function(a){
      selfMut = true;
      a.setAttribute("href", "#");
      setTimeout(function(){ selfMut = false; }, 0);
    });
    document.querySelectorAll("use,image").forEach(function(el){
      const x = el.getAttribute("xlink:href") || el.getAttribute("href") || "";
      if(x.indexOf("file:") === 0){
        selfMut = true;
        el.removeAttribute("xlink:href");
        el.removeAttribute("href");
        setTimeout(function(){ selfMut = false; }, 0);
      }
    });
  }

  /* ---------- стили ---------- */
  if(!document.getElementById("wm-css")){
    const st = document.createElement("style");
    st.id = "wm-css";
    st.textContent =
      "#wm-chip{display:inline-flex;align-items:center;gap:10px;margin:0 0 16px;padding:9px 16px;"+
      "border-radius:999px;border:1px solid rgba(251,191,36,.45);cursor:pointer;"+
      "background:linear-gradient(90deg,rgba(251,191,36,.14),rgba(244,114,182,.10));"+
      "color:#fbbf24;font:600 12px Inter,system-ui,sans-serif;letter-spacing:.4px;"+
      "box-shadow:0 0 18px rgba(251,191,36,.15);transition:transform .2s,box-shadow .2s,border-color .2s,color .2s;}"+
      "#wm-chip:hover{transform:translateY(-1px);box-shadow:0 0 26px rgba(251,191,36,.32);}"+
      "#wm-chip.on{border-color:rgba(52,211,153,.5);color:#34d399;"+
      "background:linear-gradient(90deg,rgba(52,211,153,.14),rgba(34,211,238,.10));"+
      "box-shadow:0 0 18px rgba(52,211,153,.18);}"+
      "#wm-chip .wm-dot{width:7px;height:7px;border-radius:50%;background:currentColor;"+
      "box-shadow:0 0 9px currentColor;animation:wmPulse 2s ease-in-out infinite;}"+
      "#wm-chip .wm-hint{color:rgba(231,233,255,.55);font-weight:500;font-size:11px;margin-left:4px;}"+
      "@keyframes wmPulse{0%,100%{opacity:.45}50%{opacity:1}}"+
      ".wm-hide{display:none !important;}";
    document.head.appendChild(st);
  }

  /* ---------- pill-статус (только внутри тренажёра) ---------- */
  function ensureChip(){
    if(!wordsActive()) return null;
    const scr = wordsScreen();
    if(!scr) return null;
    let chip = document.getElementById("wm-chip");
    if(!chip){
      selfMut = true;
      chip = document.createElement("button");
      chip.type = "button";
      chip.id = "wm-chip";
      chip.addEventListener("click", function(){ override = !override; sync(); });
      scr.insertBefore(chip, scr.firstChild);
      setTimeout(function(){ selfMut = false; }, 0);
    } else if(chip.parentNode !== scr){
      selfMut = true;
      scr.insertBefore(chip, scr.firstChild);
      setTimeout(function(){ selfMut = false; }, 0);
    }
    return chip;
  }

  /* ---------- скрытие ТОЛЬКО кнопок озвучки, навигация неприкосновенна ---------- */
  function isProtected(el){
    return el.id === "wm-chip" ||
      el.classList.contains("nav-btn") ||
      !!el.closest(".side, nav, [data-nav]");
  }
  function scanButtons(){
    const on = document.body.classList.contains("wm-on");
    const els = document.querySelectorAll("button,[role='button']");
    for(const el of els){
      if(isProtected(el)){ el.classList.remove("wm-hide"); continue; }
      const text = (el.textContent || "").trim();
      const meta = (el.title || "") + " " + (el.getAttribute("aria-label") || "");
      const ids = (el.className || "") + " " + (el.id || "");
      const hit = (text.length <= 40 && SIG.test(text)) || SIG.test(meta) || ATTR_SIG.test(ids);
      if(on && hit) el.classList.add("wm-hide");
      else el.classList.remove("wm-hide");
    }
  }
  function queueScan(){
    if(scanQueued) return;
    scanQueued = true;
    requestAnimationFrame(function(){ scanQueued = false; scanButtons(); });
  }
  function queueSync(){
    if(syncQueued) return;
    syncQueued = true;
    requestAnimationFrame(function(){ syncQueued = false; sync(); });
  }

  /* ---------- синхронизация (без мутаций в стабильном состоянии) ---------- */
  function sync(){
    let active, m;
    try{
      active = wordsActive();
      m = muted();
    }catch(e){ return; }
    document.body.classList.toggle("wm-on", m);
    const chip = ensureChip();
    if(chip){
      const disp = active ? "" : "none";
      if(chip.style.display !== disp) chip.style.display = disp;
      chip.classList.toggle("on", !m);
      const html = m
        ? '<span class="wm-dot"></span>🔇 Озвучка выключена в словарном тренажёре<span class="wm-hint">нажми, чтобы включить</span>'
        : '<span class="wm-dot"></span>🔊 Озвучка включена вручную<span class="wm-hint">нажми, чтобы выключить</span>';
      if(html !== lastChipHTML){
        lastChipHTML = html;
        selfMut = true;
        chip.innerHTML = html;
        setTimeout(function(){ selfMut = false; }, 0);
      }
      const title = m ? "В этом режиме слова показываются без голоса" : "Вернуть тишину в тренажёре";
      if(chip.title !== title) chip.title = title;
    } else {
      const old = document.getElementById("wm-chip");
      if(old && !active) old.style.display = "none";
    }
    if(m && prevMuted !== true){
      try{ if(window.speechSynthesis) speechSynthesis.cancel(); }catch(e){}
      document.querySelectorAll("audio,video").forEach(function(el){ try{ el.pause(); }catch(e){} });
    }
    if(m !== prevMuted){ prevMuted = m; queueScan(); }
    fixFileRefs();
  }

  /* ---------- наблюдатели и жизненный цикл ---------- */
  if(window.MutationObserver){
    new MutationObserver(function(){
      if(selfMut) return;
      queueSync();
      queueScan();
    }).observe(document.body, {
      childList:true, subtree:true,
      attributes:true, attributeFilter:["href","src","data","xlink:href"]
    });
  }
  document.addEventListener("click", function(e){
    const a = e.target && e.target.closest ? e.target.closest('a[href^="file:"]') : null;
    if(a){ e.preventDefault(); e.stopPropagation(); }
  }, true);
  window.addEventListener("hashchange", queueSync);
  setInterval(sync, 400);
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", sync);
  fixFileRefs();
  sync();
})();