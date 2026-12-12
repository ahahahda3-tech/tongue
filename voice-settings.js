"use strict";
/* voice-settings.js — настройки озвучки только в "Речь" и "Аудирование".
   Чистит сайдбар от старых панелей. Подключать ПОСЛЕДНИМ. */
(function(){

/* ---------- 1. чистим сайдбар: удаляем всё, кроме кнопки выхода ---------- */
function cleanSidebar(){
  const foot=document.querySelector(".side-foot");
  if(!foot)return;
  [...foot.children].forEach(ch=>{
    if(ch.id==="acct-logout")return;
    if(ch.tagName==="SELECT"||ch.tagName==="INPUT"||ch.tagName==="BUTTON"
       ||ch.id==="voice-panel"||ch.id==="hv-panel"||ch.id==="edge-voice-panel"
       ||ch.querySelector&&ch.querySelector("select")){
      ch.remove();
    }
  });
}
cleanSidebar();
/* если какой-то модуль перерисует сайдбар — чистим снова */
const foot=document.querySelector(".side-foot");
if(foot)new MutationObserver(cleanSidebar).observe(foot,{childList:true});

/* ---------- 2. панель настроек ---------- */
let engine=localStorage.getItem("tongue-engine")||"google";
let rate=parseFloat(localStorage.getItem("tongue-hrate")||"1");
let chosenVoice=localStorage.getItem("tongue-voice")||"";

function browserVoices(){
  if(!("speechSynthesis" in window))return[];
  return speechSynthesis.getVoices().filter(v=>(v.lang||"").startsWith("en"));
}
function panelHTML(){
  const vs=browserVoices();
  return '<div class="vs-panel" style="border:1px solid var(--line2);border-radius:var(--r-md);padding:14px;margin-bottom:16px;background:var(--surface)">'
   +'<p class="eyebrow" style="margin-bottom:8px">Озвучка</p>'
   +'<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">'
   +'<select class="vs-engine" style="flex:1;min-width:160px;padding:8px 10px;border-radius:8px;border:1px solid var(--line2);background:var(--raise);color:var(--ink);font-size:13px">'
   +'<option value="google"'+(engine==="google"?" selected":"")+'>Живой голос (Google)</option>'
   +'<option value="browser"'+(engine==="browser"?" selected":"")+'>Голос браузера</option></select>'
   +'<select class="vs-voice" style="flex:1;min-width:160px;padding:8px 10px;border-radius:8px;border:1px solid var(--line2);background:var(--raise);color:var(--ink);font-size:13px;'+(engine==="browser"?"":"display:none")+'">'
   +(vs.length?vs.map(v=>'<option value="'+v.name.replace(/"/g,"&quot;")+'"'+(v.name===chosenVoice?" selected":"")+'> '+v.name+'</option>').join(""):'<option value="">нет голосов</option>')
   +'</select>'
   +'</div>'
   +'<label style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--muted);margin-top:10px">Скорость'
   +'<input class="vs-rate" type="range" min="0.7" max="1.3" step="0.05" value="'+rate+'" style="flex:1">'
   +'<span class="vs-rate-val num">'+rate.toFixed(2)+'x</span></label>'
   +'<button class="btn ghost small vs-test" style="margin-top:10px">Прослушать</button>'
   +'</div>';
}

function wire(panel){
  const engSel=panel.querySelector(".vs-engine");
  const voiceSel=panel.querySelector(".vs-voice");
  const rateInp=panel.querySelector(".vs-rate");
  const rateVal=panel.querySelector(".vs-rate-val");
  engSel.addEventListener("change",()=>{
    engine=engSel.value;
    localStorage.setItem("tongue-engine",engine);
    voiceSel.style.display=engine==="browser"?"":"none";
    say("Now you hear me clearly.");
  });
  voiceSel.addEventListener("change",()=>{
    chosenVoice=voiceSel.value;
    localStorage.setItem("tongue-voice",chosenVoice);
    say("This is my new voice.");
  });
  rateInp.addEventListener("input",e=>{
    rate=+e.target.value;
    rateVal.textContent=rate.toFixed(2)+"x";
    localStorage.setItem("tongue-hrate",String(rate));
  });
  rateInp.addEventListener("change",()=>say("Hello! I am learning English with Tongue."));
  panel.querySelector(".vs-test").addEventListener("click",()=>say("Hello! This is a human voice, not a robot."));
}

function inject(){
  ["scr-speaking","scr-listening"].forEach(id=>{
    const scr=document.getElementById(id);
    if(!scr||scr.querySelector(".vs-panel"))return;
    const h2=scr.querySelector("h2, .section-title")||scr.firstElementChild;
    const wrap=document.createElement("div");
    wrap.innerHTML=panelHTML();
    const panel=wrap.firstElementChild;
    if(h2&&h2.parentNode)h2.parentNode.insertBefore(panel,h2.nextSibling);
    else scr.prepend(panel);
    wire(panel);
  });
}

/* голоса подгружаются асинхронно — перестроим список, когда появятся */
if("speechSynthesis" in window){
  speechSynthesis.onvoiceschanged=()=>{
    document.querySelectorAll(".vs-voice").forEach(sel=>{
      const cur=sel.value;
      sel.innerHTML=browserVoices().map(v=>'<option value="'+v.name.replace(/"/g,"&quot;")+'"'+(v.name===cur||v.name===chosenVoice?" selected":"")+'> '+v.name+'</option>').join("");
    });
  };
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",inject);
else inject();

console.log("voice-settings: сайдбар чист, настройки в Речь и Аудирование");
})();