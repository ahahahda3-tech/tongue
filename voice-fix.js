"use strict";
/* voice-fix.js — нормальная озвучка через Web Speech API.
   Чинит асинхронную загрузку голосов, ставит Natural-голоса, добавляет переключатель.
   Подключать ПОСЛЕДНИМ. */
(function(){
if(!("speechSynthesis" in window)){console.warn("voice-fix: нет TTS");return;}

let VOICES=[];
function refresh(){
  const all=speechSynthesis.getVoices()||[];
  if(all.length)VOICES=all;
}
refresh();
speechSynthesis.onvoiceschanged=refresh;

/* приоритет голосов: Natural/Online en-US > Google en > любой en > дефолт */
function rank(v){
  const n=v.name.toLowerCase();
  const l=v.lang||"";
  let s=0;
  if(/natural|neural|online/.test(n))s+=100;
  if(/google/.test(n))s+=60;
  if(l==="en-US")s+=30;else if(l.startsWith("en"))s+=15;
  if(/aria|jenny|guy|ava|liam/.test(n))s+=25;
  return s;
}
function bestVoice(){
  if(!VOICES.length)refresh();
  const en=VOICES.filter(v=>(v.lang||"").startsWith("en"));
  const pool=en.length?en:VOICES;
  if(!pool.length)return null;
  return pool.reduce((a,b)=>rank(b)>rank(a)?b:a);
}

/* сохранённый выбор пользователя */
let chosen=localStorage.getItem("tongue-voice")||"";
function currentVoice(){
  if(chosen){const v=VOICES.find(x=>x.name===chosen);if(v)return v;}
  return bestVoice();
}

let rate=parseFloat(localStorage.getItem("tongue-rate")||"0.95");

/* глобальная переопределённая say() */
window.say=function(text,r){
  try{
    speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(text);
    u.lang="en-US";
    u.rate=r||rate;
    u.pitch=1;
    const v=currentVoice();
    if(v)u.voice=v;
    speechSynthesis.speak(u);
  }catch(e){console.warn("voice-fix",e);}
};

/* ---------- переключатель в сайдбаре ---------- */
function buildUI(){
  if(document.getElementById("voice-panel"))return;
  const foot=document.querySelector(".side-foot");
  if(!foot)return;
  const p=document.createElement("div");
  p.id="voice-panel";
  p.style.cssText="border-top:1px solid var(--line);padding-top:10px;margin-top:10px";
  p.innerHTML='<p class="eyebrow" style="margin-bottom:6px">Голос</p>'
   +'<select id="vp-sel" style="width:100%;padding:7px;border-radius:8px;border:1px solid var(--line2);background:var(--raise);color:var(--ink);font-size:12px"></select>'
   +'<label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--muted);margin-top:8px">Скорость <input id="vp-rate" type="range" min="0.6" max="1.2" step="0.05" value="'+rate+'" style="flex:1"></label>'
   +'<button id="vp-test" class="btn ghost small" style="width:100%;margin-top:8px">Прослушать</button>';
  foot.appendChild(p);
  const sel=document.getElementById("vp-sel");
  function fill(){
    sel.innerHTML="";
    const en=VOICES.filter(v=>(v.lang||"").startsWith("en"));
    (en.length?en:VOICES).sort((a,b)=>rank(b)-rank(a)).forEach(v=>{
      const o=document.createElement("option");
      o.value=v.name;o.textContent=v.name+(rank(v)>=100?" ★":"");
      sel.appendChild(o);
    });
    const cv=currentVoice();
    if(cv)sel.value=cv.name;
  }
  fill();
  if(!VOICES.length)setTimeout(fill,500);
  speechSynthesis.addEventListener("voiceschanged",fill);
  sel.addEventListener("change",()=>{localStorage.setItem("tongue-voice",sel.value);window.say("This is how I sound now.");});
  document.getElementById("vp-rate").addEventListener("change",e=>{rate=+e.target.value;localStorage.setItem("tongue-rate",String(rate));});
  document.getElementById("vp-test").addEventListener("click",()=>window.say("Hello! This is the English pronunciation trainer."));
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",buildUI);
else buildUI();

console.log("voice-fix: голоса кэшируются, лучший:",(currentVoice()||{}).name);
})();