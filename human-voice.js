"use strict";
/* human-voice.js — живой голос через Google TTS, без сервера.
   Подключать ПОСЛЕДНИМ. Фолбэк на браузерный голос при ошибке. */
(function(){
const origSay = window.say;
let engine = localStorage.getItem("tongue-engine") || "google"; // google | browser
let rate = parseFloat(localStorage.getItem("tongue-hrate") || "1");

/* режет длинный текст на куски ≤180 символов по предложениям/словам */
function splitText(text){
  const parts=[];
  text.replace(/[^.!?]+[.!?]*/g,s=>{
    const t=s.trim();
    if(!t)return;
    if(t.length<=180){parts.push(t);return;}
    let cur="";
    t.split(/\s+/).forEach(w=>{
      if((cur+" "+w).length>180){parts.push(cur.trim());cur=w;}
      else cur+=" "+w;
    });
    if(cur.trim())parts.push(cur.trim());
  });
  return parts.length?parts:[text];
}
function urlFor(chunk){
  return "https://translate.google.com/translate_tts?ie=UTF-8&tl=en&client=tw-ob&q="
    + encodeURIComponent(chunk);
}
/* очередь воспроизведения кусков */
let queue=[], playing=false;
function pump(){
  if(playing||!queue.length)return;
  playing=true;
  const a=new Audio(urlFor(queue.shift()));
  a.playbackRate=rate;
  a.onended=()=>{playing=false;pump();};
  a.onerror=()=>{playing=false;queue=[];if(origSay)origSay("");};
  a.play().catch(()=>{playing=false;queue=[];if(origSay)origSay("");});
}

window.say=function(text,r){
  if(r)rate=r;
  if(engine==="browser"||typeof origSay==="function"&&engine==="browser"){
    if(origSay)origSay(text,r);
    return;
  }
  queue=splitText(text);
  pump();
};

/* ---------- переключатель в сайдбаре ---------- */
function buildUI(){
  const foot=document.querySelector(".side-foot");
  if(!foot||document.getElementById("hv-panel"))return;
  const p=document.createElement("div");
  p.id="hv-panel";
  p.style.cssText="border-top:1px solid var(--line);padding-top:10px;margin-top:10px";
  p.innerHTML='<p class="eyebrow" style="margin-bottom:6px">Озвучка</p>'
   +'<select id="hv-eng" style="width:100%;padding:7px;border-radius:8px;border:1px solid var(--line2);background:var(--raise);color:var(--ink);font-size:12px">'
   +'<option value="google">Живой голос (Google)</option><option value="browser">Браузер (робот)</option></select>'
   +'<label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--muted);margin-top:8px">Темп <input id="hv-rate" type="range" min="0.7" max="1.3" step="0.05" style="flex:1"></label>'
   +'<button id="hv-test" class="btn ghost small" style="width:100%;margin-top:8px">Прослушать</button>';
  foot.appendChild(p);
  const sel=document.getElementById("hv-eng");
  sel.value=engine;
  document.getElementById("hv-rate").value=rate;
  sel.addEventListener("change",()=>{engine=sel.value;localStorage.setItem("tongue-engine",engine);window.say("Now you hear me clearly.");});
  document.getElementById("hv-rate").addEventListener("input",e=>{rate=+e.target.value;localStorage.setItem("tongue-hrate",String(rate));});
  document.getElementById("hv-test").addEventListener("click",()=>window.say("Hello! This is a human voice, not a robot. I am learning English with Tongue."));
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",buildUI);
else buildUI();

console.log("human-voice: живой голос активен");
})();