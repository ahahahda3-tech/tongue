"use strict";
/* tree.js v2 — растущий саженец в горшке (стиль референса).
   Рост = слова (+1) + дни практики (+5). */
(function(){
function $id(i){return document.getElementById(i);}
if(!document.getElementById("tree-css"))
  document.head.insertAdjacentHTML("beforeend",'<style id="tree-css">'
   +'#tree-svg svg{animation:sway 6s ease-in-out infinite alternate;transform-origin:50% 76%}'
   +'@keyframes sway{from{transform:rotate(-1.3deg)}to{transform:rotate(1.3deg)}}'
   +'[hidden]{display:none!important}'
   +'</style>');

function getS(){try{if(typeof S!=="undefined"&&S&&S.deck)return S;}catch(e){}
  try{return JSON.parse(localStorage.getItem("tongue-v1"))||{deck:{},days:{}};}catch(e){return{deck:{},days:{}};}}
function wordsLearned(){try{if(typeof learnedCount==="function")return learnedCount();}catch(e){}
  return Object.keys(getS().deck||{}).length;}
function practiceDays(){
  const days=getS().days||{};let n=0;
  for(const k in days){
    const v=days[k];
    const acts=typeof v==="number"?v:((v.acts||0)+(v.wordsNew||0)+(v.reviews||0));
    if(acts>0)n++;
  }
  return n;
}
function todayWatered(){
  const days=getS().days||{},key=new Date().toISOString().slice(0,10),v=days[key];
  const acts=typeof v==="number"?v:((v&&v.acts||0)+(v&&v.wordsNew||0)+(v&&v.reviews||0));
  return acts>0;
}

/* ---------- стадии ---------- */
const STAGES=[
 {min:0,  name:"Семечко",           h:0,   leaves:0},
 {min:5,  name:"Росток",            h:34,  leaves:2},
 {min:15, name:"Саженец",           h:62,  leaves:5},
 {min:35, name:"Молодое растение",  h:95,  leaves:8},
 {min:75, name:"Взрослое растение", h:120, leaves:12},
 {min:150,name:"Цветение",          h:140, leaves:16, flowers:4},
 {min:300,name:"Плодоносящее",      h:155, leaves:20, flowers:3, fruits:5}
];
function stageOf(p){let s=STAGES[0];for(const x of STAGES)if(p>=x.min)s=x;return s;}

/* ---------- SVG-детали ---------- */
const DEFS='<defs>'
 +'<linearGradient id="lgA" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#4da53c"/><stop offset="1" stop-color="#8ed66b"/></linearGradient>'
 +'<linearGradient id="lgB" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#3b8f2f"/><stop offset="1" stop-color="#6abf4b"/></linearGradient>'
 +'<linearGradient id="stemG" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#2f7d2a"/><stop offset="1" stop-color="#52b04a"/></linearGradient>'
 +'<linearGradient id="potG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d99061"/><stop offset="1" stop-color="#a85c30"/></linearGradient>'
 +'<linearGradient id="potRim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2a071"/><stop offset="1" stop-color="#c07848"/></linearGradient>'
 +'<linearGradient id="soilG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b4630"/><stop offset="1" stop-color="#432a1a"/></linearGradient>'
 +'<linearGradient id="fruitG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9a5c"/><stop offset="1" stop-color="#e05a2b"/></linearGradient>'
 +'</defs>';
function leaf(tr,grad){
  return '<g transform="'+tr+'">'
   +'<path d="M0 0 C -16 -6 -26 -24 -20 -46 C -6 -34 3 -16 0 0 Z" fill="url(#'+grad+')"/>'
   +'<path d="M-2 -5 C -7 -17 -12 -29 -17 -40" stroke="rgba(255,255,255,.3)" stroke-width="1.5" fill="none"/>'
   +'</g>';
}
function flower(x,y){
  let s='<g transform="translate('+x+' '+y+')">';
  for(let i=0;i<5;i++){
    const a=i*72*Math.PI/180;
    s+='<circle cx="'+(Math.cos(a)*4.5).toFixed(1)+'" cy="'+(Math.sin(a)*4.5).toFixed(1)+'" r="3" fill="#fff"/>';
  }
  s+='<circle r="2.2" fill="#ffd54f"/></g>';
  return s;
}
function plantSVG(st){
  const H=st.h;
  let s='<svg viewBox="0 0 300 340" width="240" height="272" role="img" aria-label="Твоё растение">';
  s+=DEFS;
  s+='<ellipse cx="150" cy="324" rx="88" ry="10" fill="rgba(0,0,0,.45)"/>';
  /* горшок */
  s+='<path d="M92 250 L208 250 L196 318 Q195 322 190 322 L110 322 Q105 322 104 318 Z" fill="url(#potG)"/>';
  s+='<rect x="78" y="216" width="144" height="38" rx="12" fill="url(#potRim)"/>';
  s+='<rect x="86" y="221" width="128" height="6" rx="3" fill="rgba(255,255,255,.25)"/>';
  s+='<ellipse cx="150" cy="219" rx="58" ry="11" fill="url(#soilG)"/>';
  if(H===0){
    s+='<circle cx="150" cy="216" r="6" fill="#7a4f30"/>';
    s+='<path d="M150 214 q3 -6 8 -7" stroke="#8ed66b" stroke-width="2.5" fill="none" stroke-linecap="round"/>';
  }else{
    const top=216-H;
    s+='<path d="M150 220 C 147 '+(220-H*0.45)+' 153 '+(220-H*0.75)+' 150 '+top+'" stroke="url(#stemG)" stroke-width="'+(3.5+H/26).toFixed(1)+'" fill="none" stroke-linecap="round"/>';
    /* боковые листья снизу вверх */
    const n=Math.max(0,st.leaves-3);
    for(let i=0;i<n;i++){
      const frac=n===1?0:i/(n-1);
      const y=216-26-frac*Math.max(10,H-44);
      const left=i%2===0;
      const rot=left?(-14-(i*5)%12):(98+(i*7)%12);
      const sc=(1.15-frac*0.5).toFixed(2);
      s+=leaf('translate('+(150+(left?-3:3))+' '+y.toFixed(1)+') rotate('+rot+') scale('+sc+')', i%3===0?'lgA':'lgB');
    }
    /* верхушка */
    const tc=Math.min(3,st.leaves);
    const cfg=[[-16,.62,'lgB'],[16,.74,'lgA'],[102,.6,'lgB']];
    for(let i=0;i<tc;i++){
      s+=leaf('translate(150 '+top+') rotate('+cfg[i][0]+') scale('+cfg[i][1]+')', cfg[i][2]);
    }
    /* цветы */
    if(st.flowers){
      const FP=[[-26,-14],[24,-20],[0,-34],[-14,6],[16,4]];
      for(let i=0;i<st.flowers&&i<FP.length;i++)s+=flower(150+FP[i][0],top+FP[i][1]);
    }
    /* плоды */
    if(st.fruits){
      const FR=[[-30,2],[28,-4],[-12,-26],[18,-30],[2,10]];
      for(let i=0;i<st.fruits&&i<FR.length;i++)
        s+='<circle cx="'+(150+FR[i][0])+'" cy="'+(top+FR[i][1])+'" r="5.5" fill="url(#fruitG)"/>'
          +'<circle cx="'+(148+FR[i][0])+'" cy="'+(top+FR[i][1]-2)+'" r="1.6" fill="rgba(255,255,255,.7)"/>';
    }
  }
  s+='</svg>';
  return s;
}

/* ---------- карточка ---------- */
function ensureCard(){
  if($id("tree-card"))return $id("tree-card");
  const hm=$id("heatmap");
  const anchor=hm?hm.closest(".card"):null;
  const card=document.createElement("div");
  card.className="card";card.id="tree-card";
  card.innerHTML='<p class="eyebrow">Твоё растение</p>'
   +'<div style="display:flex;gap:22px;align-items:center;flex-wrap:wrap">'
   +'<div id="tree-svg"></div>'
   +'<div style="flex:1;min-width:220px">'
   +'<div id="tree-stage" style="font-family:var(--font-display);font-size:20px;font-weight:700"></div>'
   +'<p class="sub" id="tree-desc" style="margin:6px 0 12px"></p>'
   +'<div class="bar"><i id="tree-bar" style="width:0%"></i></div>'
   +'<p class="sub num" id="tree-points" style="margin-top:8px"></p>'
   +'<p class="sub" id="tree-water" style="margin-top:6px"></p>'
   +'</div></div>';
  if(anchor)anchor.insertAdjacentElement("beforebegin",card);
  else{const scr=$id("scr-progress");if(scr)scr.appendChild(card);}
  return card;
}
function hideHeatmap(){
  const hm=$id("heatmap");
  if(hm){const card=hm.closest(".card");if(card)card.style.display="none";}
  document.querySelectorAll("#scr-progress .section-title").forEach(h=>{
    if(/активность/i.test(h.textContent))h.style.display="none";
  });
}
function drawTree(){
  const card=ensureCard();if(!card)return;
  hideHeatmap();
  const w=wordsLearned(),d=practiceDays();
  const points=w+d*5;
  const st=stageOf(points);
  const idx=STAGES.indexOf(st),next=STAGES[idx+1]||null;
  $id("tree-svg").innerHTML=plantSVG(st);
  $id("tree-stage").textContent=st.name;
  $id("tree-desc").textContent=next
    ?"До стадии «"+next.name+"»: "+(next.min-points)+" очков роста."
    :"Максимальная стадия — растение выросло полностью!";
  $id("tree-bar").style.width=(next?Math.min(100,(points-st.min)/(next.min-st.min)*100):100)+"%";
  $id("tree-points").textContent="Очки роста: "+points+"  (слов: "+w+" · дней практики: "+d+", каждый +5)";
  $id("tree-water").textContent=todayWatered()
    ?"Сегодня растение полито — практика идёт."
    :"Сегодня ещё не практиковал: растение ждёт воды.";
}
const prev=window.renderProgress;
window.renderProgress=function(){
  try{if(prev)prev();}catch(e){}
  try{drawTree();}catch(e){console.error("tree.js:",e);}
};
try{drawTree();}catch(e){}
console.log("tree.js v2: саженец в горшке активен");
})();