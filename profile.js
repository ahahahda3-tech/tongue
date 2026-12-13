"use strict";
/* profile.js — Профиль Tongue в стиле Astra: полноэкранная спиральная галактика,
   стеклянный интерфейс поверх космоса, созвездия достижений.
   additionally: гарантированное удаление «Диалоги-сценки» из «Речь».
   Без звука, без экспорта, без секции прогресса. Один rAF, пред-rendered слои. */
(function(){

/* ================= РАНГИ И ДОСТИЖЕНИЯ ================= */
const RANKS = [
  {name:"Космическая пыль", icon:"·",  words:0,    streak:0,   tenses:0,  xp:0,     color:"#8b93c8"},
  {name:"Искра",            icon:"✦",  words:25,   streak:1,   tenses:0,  xp:50,    color:"#22d3ee"},
  {name:"Комета",           icon:"☄",  words:75,   streak:3,   tenses:1,  xp:150,   color:"#60a5fa"},
  {name:"Спутник",          icon:"🌑", words:150,  streak:5,   tenses:2,  xp:400,   color:"#a78bfa"},
  {name:"Планета",          icon:"🪐", words:300,  streak:7,   tenses:3,  xp:900,   color:"#f472b6"},
  {name:"Звезда",           icon:"⭐", words:500,  streak:14,  tenses:4,  xp:1800,  color:"#fbbf24"},
  {name:"Сверхновая",       icon:"💥", words:800,  streak:21,  tenses:6,  xp:3200,  color:"#fb7185"},
  {name:"Нейтронная звезда",icon:"🌀", words:1200, streak:30,  tenses:8,  xp:5200,  color:"#34d399"},
  {name:"Чёрная дыра",      icon:"🕳", words:1800, streak:45,  tenses:10, xp:8000,  color:"#c084fc"},
  {name:"Квазар",           icon:"⚡", words:2600, streak:60,  tenses:12, xp:12000, color:"#22d3ee"},
  {name:"Галактика",        icon:"🌌", words:3600, streak:90,  tenses:12, xp:18000, color:"#f472b6"},
  {name:"Вселенная",        icon:"∞",  words:5000, streak:120, tenses:12, xp:26000, color:"#e7e9ff"}
];
const TIERS = {
  bronze:{label:"Бронза", color:"#d08b4c"},
  silver:{label:"Серебро",color:"#c9d1e8"},
  gold:  {label:"Золото", color:"#fbbf24"},
  legend:{label:"Легенда",color:"#f472b6"}
};
const CATS = {words:"Слова", streak:"Серия", xp:"Опыт", tenses:"Времена"};
const ACH = [
  {cat:"words", tier:"bronze", icon:"✦", name:"Первая звезда",    desc:"Выучи первое слово",        goal:1,    get:s=>s.words},
  {cat:"words", tier:"bronze", icon:"✧", name:"Созвездие",        desc:"25 слов в колоде",          goal:25,   get:s=>s.words},
  {cat:"words", tier:"silver", icon:"☄", name:"Метеорный поток",  desc:"100 слов",                  goal:100,  get:s=>s.words},
  {cat:"words", tier:"silver", icon:"🌠",name:"Пояс астероидов",  desc:"250 слов",                  goal:250,  get:s=>s.words},
  {cat:"words", tier:"gold",   icon:"🪐",name:"Планетная система",desc:"500 слов",                  goal:500,  get:s=>s.words},
  {cat:"words", tier:"gold",   icon:"🌌",name:"Туманность Ориона",desc:"1000 слов",                 goal:1000, get:s=>s.words},
  {cat:"words", tier:"legend", icon:"∞", name:"Вся базовая колода",desc:"1896 слов — весь словарь", goal:1896, get:s=>s.words},
  {cat:"streak",tier:"bronze", icon:"🌅",name:"Первый рассвет",   desc:"Серия 3 дня",               goal:3,    get:s=>s.best},
  {cat:"streak",tier:"bronze", icon:"🔥",name:"Неделя огня",      desc:"Серия 7 дней",              goal:7,    get:s=>s.best},
  {cat:"streak",tier:"silver", icon:"🌗",name:"Две недели",       desc:"Серия 14 дней",             goal:14,   get:s=>s.best},
  {cat:"streak",tier:"silver", icon:"🌙",name:"Лунный цикл",      desc:"Серия 30 дней",             goal:30,   get:s=>s.best},
  {cat:"streak",tier:"gold",   icon:"☀️",name:"Солнечный цикл",   desc:"Серия 60 дней",             goal:60,   get:s=>s.best},
  {cat:"streak",tier:"legend", icon:"💫",name:"Сто дней света",   desc:"Серия 100 дней",            goal:100,  get:s=>s.best},
  {cat:"xp",    tier:"bronze", icon:"⚡",name:"Первый разряд",    desc:"100 XP",                    goal:100,  get:s=>s.xp},
  {cat:"xp",    tier:"silver", icon:"🔋",name:"Накопитель",       desc:"500 XP",                    goal:500,  get:s=>s.xp},
  {cat:"xp",    tier:"silver", icon:"⚙️",name:"Реактор",          desc:"1500 XP",                   goal:1500, get:s=>s.xp},
  {cat:"xp",    tier:"gold",   icon:"🌟",name:"Сверхзаряд",       desc:"5000 XP",                   goal:5000, get:s=>s.xp},
  {cat:"xp",    tier:"legend", icon:"🕳",name:"Сингулярность",    desc:"10000 XP",                  goal:10000,get:s=>s.xp},
  {cat:"tenses",tier:"bronze", icon:"⏳",name:"Хранитель времён", desc:"3 времени изучено",         goal:3,    get:s=>s.tenses},
  {cat:"tenses",tier:"gold",   icon:"🕰",name:"Повелитель времён",desc:"6 времён",                  goal:6,    get:s=>s.tenses},
  {cat:"tenses",tier:"legend", icon:"🧭",name:"Все 12 времён",    desc:"Полная таблица времён",     goal:12,   get:s=>s.tenses}
];

/* ================= СОСТОЯНИЕ ================= */
function count(o){ return o && typeof o==="object" ? Object.keys(o).length : 0; }
function streaks(daysObj){
  const keys=Object.keys(daysObj||{}).filter(k=>/^\d{4}-\d{2}-\d{2}$/.test(k)).sort();
  let best=0,run=0,prev=null,cur=0;
  const today=new Date(); today.setHours(0,0,0,0);
  const yest=new Date(today); yest.setDate(yest.getDate()-1);
  for(const k of keys){
    const d=new Date(k+"T00:00:00");
    run=(prev&&(d-prev)===86400000)?run+1:1;
    best=Math.max(best,run); prev=d;
    if(d.getTime()===today.getTime()||d.getTime()===yest.getTime()) cur=run;
  }
  return {cur,best};
}
function readState(){
  const S=window.S||{};
  const words=count(S.deck)||count(S.words)||count(S.learned);
  const days=count(S.days), xp=S.xp||0, tenses=count(S.tenses);
  const st=streaks(S.days);
  const vals={words,best:st.best,tenses,xp};
  let rankIdx=0;
  RANKS.forEach((r,i)=>{ if(words>=r.words&&st.best>=r.streak&&tenses>=r.tenses&&xp>=r.xp) rankIdx=i; });
  const u=(window.ACC&&window.ACC.user&&window.ACC.user())||null;
  const name=S.name||(typeof u==="string"?u.split("@")[0]:(u&&u.email?u.email.split("@")[0]:"Игрок"));
  const unlocked=ACH.filter(a=>a.get(vals)>=a.goal);
  return {S,words,days,xp,tenses,cur:st.cur,best:st.best,rank:RANKS[rankIdx],rankIdx,name,unlocked,vals};
}
let ST=null;

/* ================= СТИЛИ ================= */
function injectCSS(){
  if(document.getElementById("pg-css")) return;
  const st=document.createElement("style"); st.id="pg-css";
  st.textContent=`
  :root{--pg-bg:#04050e;--pg-line:rgba(122,132,255,.26);--pg-txt:#e7e9ff;--pg-mut:#9aa3d0;
    --pg-ind:#6d7cff;--pg-cyan:#22d3ee;--pg-mag:#f472b6;--pg-amb:#fbbf24;--pg-grn:#34d399;--pg-red:#fb7185;}
  html{scrollbar-color:#3b3f8f #070818;scrollbar-width:thin;}
  ::-webkit-scrollbar{width:10px;height:10px}
  ::-webkit-scrollbar-track{background:#070818}
  ::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#4b4fd0,#7a3bd0);border-radius:8px;border:2px solid #070818}
  ::-webkit-scrollbar-thumb:hover{background:linear-gradient(180deg,#6d7cff,#a78bfa)}
  .main{position:relative;}
  #scr-profile{position:absolute;inset:0;z-index:6;overflow:hidden;background:var(--pg-bg);
    color:var(--pg-txt);font-family:Inter,system-ui,sans-serif;}
  #scr-profile *{box-sizing:border-box}
  #scr-profile h1,#scr-profile h2,#scr-profile h3,#scr-profile .pg-num{font-family:Unbounded,Inter,sans-serif;}
  #pg-space{position:absolute;inset:0;width:100%;height:100%;display:block;}
  .pg-grain{position:absolute;inset:0;pointer-events:none;opacity:.05;mix-blend-mode:overlay;z-index:1;
    background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E");}
  .pg-vig{position:absolute;inset:0;pointer-events:none;z-index:1;
    background:radial-gradient(120% 90% at 50% 42%,transparent 55%,rgba(2,3,10,.72) 100%);}
  .pg-scroll{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;z-index:2;
    scrollbar-color:#3b3f8f #070818;scrollbar-width:thin;}
  .pg-scroll::-webkit-scrollbar{width:10px}
  .pg-scroll::-webkit-scrollbar-track{background:rgba(7,8,24,.6)}
  .pg-scroll::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#4b4fd0,#7a3bd0);border-radius:8px;border:2px solid #070818}
  .pg-scroll::-webkit-scrollbar-thumb:hover{background:linear-gradient(180deg,#6d7cff,#a78bfa)}
  .pg-hero{min-height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:26px 30px 30px;}
  .pg-topbar{display:flex;align-items:center;gap:16px;flex-wrap:wrap;}
  .pg-glass{background:rgba(8,11,32,.55);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);
    border:1px solid var(--pg-line);border-radius:18px;box-shadow:0 14px 44px rgba(2,3,12,.55),inset 0 1px 0 rgba(255,255,255,.06);}
  .pg-id{display:flex;align-items:center;gap:14px;padding:12px 20px 12px 12px;}
  .pg-ava{width:56px;height:56px;border-radius:50%;display:grid;place-items:center;font:700 22px Unbounded;color:#fff;
    border:2px solid rgba(255,255,255,.3);position:relative;flex:0 0 auto;}
  .pg-ava:before{content:"";position:absolute;inset:-8px;border-radius:50%;background:inherit;filter:blur(14px);opacity:.5;z-index:-1;animation:pgPulse 3.4s ease-in-out infinite;}
  @keyframes pgPulse{0%,100%{opacity:.35;transform:scale(1)}50%{opacity:.7;transform:scale(1.07)}}
  .pg-id h1{margin:0;font-size:20px;letter-spacing:.4px;}
  .pg-lvl{display:inline-flex;align-items:center;gap:7px;margin-top:4px;padding:3px 12px;border-radius:999px;
    border:1px solid currentColor;font:600 11px Inter;letter-spacing:.6px;}
  .pg-lvl i{width:6px;height:6px;border-radius:50%;background:currentColor;box-shadow:0 0 8px currentColor;}
  .pg-topbar .sp{flex:1}
  .pg-backtop{padding:11px 18px;border-radius:14px;border:1px solid var(--pg-line);cursor:pointer;
    background:rgba(8,11,32,.55);backdrop-filter:blur(14px);color:var(--pg-txt);font:700 12px Inter;transition:.2s;}
  .pg-backtop:hover{border-color:var(--pg-cyan);box-shadow:0 0 18px rgba(34,211,238,.3);transform:translateY(-1px);}
  .pg-heromid{flex:1;display:grid;place-items:up;pointer-events:none;}
  .pg-heromid .cap{font:600 11px Inter;letter-spacing:3px;text-transform:uppercase;color:rgba(154,163,208,.75);
    text-align:center;text-shadow:0 2px 12px rgba(0,0,0,.8);}
  .pg-bottom{display:flex;flex-direction:column;gap:16px;align-items:center;}
  .pg-stats{display:flex;gap:12px;flex-wrap:wrap;justify-content:center;}
  .pg-stat{padding:14px 26px;text-align:center;min-width:130px;transition:transform .25s,box-shadow .25s;}
  .pg-stat:hover{transform:translateY(-3px);box-shadow:0 18px 44px rgba(2,3,12,.7),0 0 22px rgba(109,124,255,.2);}
  .pg-num{font-size:28px;font-weight:700;line-height:1;}
  .pg-stat p{margin:6px 0 0;color:var(--pg-mut);font-size:11px;letter-spacing:1px;text-transform:uppercase;}
  .pg-scrollhint{display:flex;flex-direction:column;align-items:center;gap:4px;color:var(--pg-mut);font:600 10px Inter;letter-spacing:2px;}
  .pg-scrollhint .arr{width:14px;height:14px;border-right:2px solid var(--pg-cyan);border-bottom:2px solid var(--pg-cyan);
    transform:rotate(45deg);animation:pgBob 1.5s ease-in-out infinite;box-shadow:2px 2px 8px rgba(34,211,238,.4);}
  @keyframes pgBob{0%,100%{transform:rotate(45deg) translate(0,0);opacity:.5}50%{transform:rotate(45deg) translate(4px,4px);opacity:1}}
  .pg-section{max-width:1080px;margin:0 auto;padding:10px 30px 60px;}
  .pg-sec-title{display:flex;align-items:center;gap:12px;margin:26px 0 14px;font-size:18px;}
  .pg-sec-title:before{content:"";width:26px;height:2px;background:linear-gradient(90deg,var(--pg-cyan),var(--pg-mag));box-shadow:0 0 10px var(--pg-cyan);}
  .pg-panel{padding:22px;}
  .pg-ach-head{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;margin-bottom:16px;}
  .pg-ringwrap{display:flex;align-items:center;gap:10px;font:700 13px Inter;}
  .pg-ring{width:46px;height:46px;}
  .pg-ring .fg{transition:stroke-dashoffset .9s cubic-bezier(.2,.7,.2,1);}
  .pg-chips{display:flex;flex-wrap:wrap;gap:8px;}
  .pg-chipbtn{padding:7px 14px;border-radius:999px;border:1px solid var(--pg-line);cursor:pointer;
    background:rgba(10,14,42,.5);color:var(--pg-mut);font:600 12px Inter;transition:.2s;}
  .pg-chipbtn:hover{color:var(--pg-txt);border-color:var(--pg-cyan);transform:translateY(-1px);}
  .pg-chipbtn.on{color:#fff;background:linear-gradient(90deg,rgba(109,124,255,.45),rgba(244,114,182,.35));
    border-color:var(--pg-ind);box-shadow:0 0 14px rgba(109,124,255,.45);}
  .pg-onlyopen{display:inline-flex;align-items:center;gap:8px;font:600 12px Inter;color:var(--pg-mut);cursor:pointer;}
  .pg-onlyopen input{accent-color:var(--pg-mag);width:15px;height:15px;cursor:pointer;}
  .pg-ach-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px;}
  .pg-ach{padding:14px;display:flex;gap:12px;align-items:flex-start;transition:transform .25s,box-shadow .25s,border-color .25s;}
  .pg-ach:hover{transform:translateY(-3px);border-color:rgba(122,132,255,.5);box-shadow:0 14px 36px rgba(2,3,12,.7),0 0 18px rgba(109,124,255,.22);}
  .pg-ach .ic{width:42px;height:42px;flex:0 0 auto;border-radius:12px;display:grid;place-items:center;font-size:20px;
    background:rgba(109,124,255,.12);border:1px solid var(--pg-line);}
  .pg-ach.on .ic{background:linear-gradient(135deg,rgba(251,191,36,.3),rgba(244,114,182,.28));border-color:rgba(251,191,36,.55);box-shadow:0 0 16px rgba(251,191,36,.45);}
  .pg-ach.on:after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit;
    background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.08) 50%,transparent 60%);
    transform:translateX(-100%);animation:pgShine 4.5s ease-in-out infinite;}
  @keyframes pgShine{0%,60%{transform:translateX(-100%)}100%{transform:translateX(100%)}}
  .pg-ach b{font-size:13px;display:block;}
  .pg-ach small{color:var(--pg-mut);font-size:11px;display:block;margin-top:3px;}
  .pg-tier{display:inline-block;margin-top:6px;padding:2px 8px;border-radius:999px;font:700 9px Inter;letter-spacing:1px;border:1px solid currentColor;}
  .pg-ach .st{margin-top:7px;font:700 10px Inter;letter-spacing:1px;}
  .pg-ach.on .st{color:var(--pg-amb);}
  .pg-ach.off{opacity:.62;}
  .pg-ach.off .st{color:var(--pg-mut);}
  .pg-mini{height:5px;border-radius:4px;background:rgba(0,0,0,.5);margin-top:7px;overflow:hidden;}
  .pg-mini i{display:block;height:100%;background:linear-gradient(90deg,var(--pg-ind),var(--pg-cyan));border-radius:4px;transform-origin:left;animation:pgBar .9s cubic-bezier(.2,.7,.2,1);}
  @keyframes pgBar{from{transform:scaleX(0)}to{transform:scaleX(1)}}
  .pg-reveal{opacity:0;transform:translateY(24px);transition:opacity .7s cubic-bezier(.2,.7,.2,1),transform .7s cubic-bezier(.2,.7,.2,1);}
  .pg-reveal.in{opacity:1;transform:none;}
  .pg-foot{max-width:1080px;margin:0 auto;padding:0 30px 46px;}
  .pg-back{width:100%;padding:15px;font-size:14px;border-radius:14px;border:1px solid var(--pg-line);cursor:pointer;
    color:var(--pg-txt);background:rgba(8,11,32,.55);backdrop-filter:blur(14px);font:700 14px Inter;transition:.2s;}
  .pg-back:hover{border-color:var(--pg-cyan);box-shadow:0 0 18px rgba(34,211,238,.3);transform:translateY(-1px);}
  @media(max-width:760px){.pg-hero{padding:18px 14px 22px}.pg-section,.pg-foot{padding-left:14px;padding-right:14px}.pg-id h1{font-size:17px}}
  @media(prefers-reduced-motion:reduce){.pg-ava:before,.pg-ach.on:after,.pg-scrollhint .arr{animation:none}.pg-reveal{opacity:1;transform:none;transition:none}.pg-mini i{animation:none}}
  `;
  document.head.appendChild(st);
}

/* ================= ГАЛАКТИКА ================= */
const REDUCED=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const WEAK=(navigator.hardwareConcurrency||8)<=4;
let root=null,scrollEl=null,canvas=null,ctx=null,built=false;
let rafId=0,running=false,lastT=0,needRebuild=false;
let staticLayer=null,galaxyLayer=null,sparkles=[],fieldTwinks=[],coreGlow=null,bursts=[];
let W=0,H=0,DPR=1,galAng=0,px=0,py=0,tx=0,ty=0;
const spriteCache=new Map();
function hexA(hex,a){const n=parseInt(hex.slice(1),16);return "rgba("+(n>>16&255)+","+(n>>8&255)+","+(n&255)+","+a+")";}
function rnd(a,b){return a+Math.random()*(b-a);}
function gauss(){return (Math.random()+Math.random()+Math.random()-1.5);}
function sparkleSprite(px){
  const key="sp"+Math.round(px);
  if(spriteCache.has(key))return spriteCache.get(key);
  const s=Math.ceil(px*2.6),c=document.createElement("canvas");c.width=c.height=s;
  const g=c.getContext("2d"),m=s/2;
  const halo=g.createRadialGradient(m,m,0,m,m,m);
  halo.addColorStop(0,"rgba(255,255,255,.85)");halo.addColorStop(.25,"rgba(210,230,255,.28)");halo.addColorStop(1,"rgba(210,230,255,0)");
  g.fillStyle=halo;g.fillRect(0,0,s,s);
  const bar=(len,w,rot)=>{
    g.save();g.translate(m,m);g.rotate(rot);
    const lg=g.createLinearGradient(-len,0,len,0);
    lg.addColorStop(0,"rgba(255,255,255,0)");lg.addColorStop(.5,"rgba(255,255,255,.95)");lg.addColorStop(1,"rgba(255,255,255,0)");
    g.fillStyle=lg;g.fillRect(-len,-w/2,len*2,w);g.restore();
  };
  bar(m*.96,Math.max(1,px*.09),0);bar(m*.96,Math.max(1,px*.09),Math.PI/2);
  bar(m*.5,Math.max(1,px*.06),Math.PI/4);bar(m*.5,Math.max(1,px*.06),-Math.PI/4);
  g.fillStyle="#fff";g.beginPath();g.arc(m,m,Math.max(1.2,px*.12),0,7);g.fill();
  spriteCache.set(key,c);return c;
}
function buildGalaxy(size,st){
  const c=document.createElement("canvas");c.width=c.height=size;
  const g=c.getContext("2d"),cx=size/2;
  const turns=2.05+st.rankIdx*0.04, thetaMax=turns*2*Math.PI;
  const maxR=size*0.46, coreR=size*0.045;
  const armN=WEAK?700:1300;
  const bonus=Math.min(1000,Math.floor(st.words*0.8));
  const total=armN+bonus;
  const palette=[["#ffffff",60],["#ffe3b8",16],["#ffc07a",8],["#bfe0ff",10],["#8fc7ff",5],["#d9b8ff",1]];
  const pickCol=()=>{let r=Math.random()*100;for(const [col,w] of palette){if(r<w)return col;r-=w;}return "#ffffff";};
  let drawn=0;
  for(let i=0;i<total;i++){
    const t=Math.pow(Math.random(),0.82), arm=i%2;
    const theta=t*thetaMax, r=coreR+(maxR-coreR)*Math.pow(t,0.9), ang=arm*Math.PI+theta;
    const j=gauss()*size*0.016*(1.15-t*0.6);
    const x=cx+Math.cos(ang)*r+j, y=cx+Math.sin(ang)*r+j;
    g.globalAlpha=(0.28+0.72*(1-t*0.72))*rnd(.5,1);
    g.fillStyle=pickCol();
    g.beginPath();g.arc(x,y,(0.5+Math.random()*1.25)*(1.25-t*0.5),0,7);g.fill();drawn++;
    if(Math.random()<0.10){
      for(let k=0;k<4;k++){
        g.globalAlpha=rnd(.25,.8);
        g.beginPath();g.arc(x+gauss()*size*0.012,y+gauss()*size*0.012,rnd(.4,1.1),0,7);g.fill();drawn++;
      }
    }
  }
  const coreN=WEAK?150:260;
  for(let i=0;i<coreN;i++){
    const a=Math.random()*7, r=Math.abs(gauss())*coreR*1.5;
    g.globalAlpha=rnd(.45,1);
    g.fillStyle=Math.random()<.8?"#ffffff":"#ffe9c9";
    g.beginPath();g.arc(cx+Math.cos(a)*r,cx+Math.sin(a)*r,rnd(.4,1.3),0,7);g.fill();drawn++;
  }
  g.globalAlpha=1;
  const bloom=g.createRadialGradient(cx,cx,0,cx,cx,size*0.10);
  bloom.addColorStop(0,"rgba(255,255,255,.95)");bloom.addColorStop(.4,"rgba(220,235,255,.35)");bloom.addColorStop(1,"rgba(220,235,255,0)");
  g.fillStyle=bloom;g.beginPath();g.arc(cx,cx,size*0.10,0,7);g.fill();
  const halo=g.createRadialGradient(cx,cx,0,cx,cx,size*0.22);
  halo.addColorStop(0,hexA(st.rank.color,.20));halo.addColorStop(1,hexA(st.rank.color,0));
  g.fillStyle=halo;g.beginPath();g.arc(cx,cx,size*0.22,0,7);g.fill();
  const sp=[], nSp=5+Math.min(6,Math.floor(st.words/200));
  const spots=[0.22,0.45,0.68,0.88,0.34,0.6,0.8,0.52,0.95,0.15,0.77];
  for(let i=0;i<nSp;i++){
    const t=spots[i%spots.length], arm=i%2;
    const theta=t*thetaMax, r=coreR+(maxR-coreR)*Math.pow(t,0.9), ang=arm*Math.PI+theta+0.12;
    sp.push({x:Math.cos(ang)*r,y:Math.sin(ang)*r,s:size*rnd(0.016,0.03),ph:Math.random()*7,sp:rnd(.6,1.6)});
  }
  sp.push({x:-maxR*0.82,y:-maxR*0.5,s:size*0.024,ph:1.2,sp:1.1});
  sp.push({x:maxR*0.7,y:maxR*0.62,s:size*0.02,ph:3.4,sp:.9});
  return {c,sparkles:sp,count:drawn};
}
function rebuildStatic(){
  if(!canvas||!root)return;
  const st=ST||readState();
  const rect=root.getBoundingClientRect();
  DPR=Math.min(window.devicePixelRatio||1, rect.width<700?1.25:1.5);
  W=canvas.width=Math.max(2,Math.round(rect.width*DPR));
  H=canvas.height=Math.max(2,Math.round(rect.height*DPR));
  staticLayer=document.createElement("canvas");staticLayer.width=W;staticLayer.height=H;
  const g=staticLayer.getContext("2d");
  g.fillStyle="#020308";g.fillRect(0,0,W,H);
  const haze=[[W*0.12,H*0.85,"#0e3b46"],[W*0.88,H*0.15,"#12305e"],[W*0.5,H*0.45,"#0a1030"]];
  haze.forEach(([x,y,col])=>{
    const rg=g.createRadialGradient(x,y,0,x,y,Math.max(W,H)*0.55);
    rg.addColorStop(0,hexA(col,.20));rg.addColorStop(1,hexA(col,0));
    g.fillStyle=rg;g.fillRect(0,0,W,H);
  });
  const fieldN=WEAK?110:190;
  fieldTwinks=[];
  for(let i=0;i<fieldN;i++){
    const x=Math.random()*W,y=Math.random()*H,r=rnd(.4,1.5)*DPR;
    const col=Math.random()<.8?"#dfe6ff":(Math.random()<.5?"#ffd9a0":"#9fd8ff");
    g.globalAlpha=rnd(.2,.9);g.fillStyle=col;
    g.beginPath();g.arc(x,y,r,0,7);g.fill();
    if(i<12)fieldTwinks.push({x,y,r:r*1.6,ph:Math.random()*7,sp:rnd(.5,1.4)});
  }
  g.globalAlpha=1;
  const size=Math.round(Math.min(W,H)*1.34);
  const gal=buildGalaxy(size,st);
  galaxyLayer=gal.c;sparkles=gal.sparkles;
  const cg=document.createElement("canvas");cg.width=cg.height=160;
  const gg=cg.getContext("2d");
  const cr=gg.createRadialGradient(80,80,0,80,80,80);
  cr.addColorStop(0,"rgba(255,255,255,.55)");cr.addColorStop(.5,"rgba(200,220,255,.14)");cr.addColorStop(1,"rgba(200,220,255,0)");
  gg.fillStyle=cr;gg.fillRect(0,0,160,160);
  coreGlow=cg;
  const chip=root.querySelector("#pg-starcount");
  if(chip)chip.textContent=(gal.count+fieldN).toLocaleString("ru")+" звёзд";
  if(REDUCED)renderFrame(performance.now());
}
function renderFrame(t){
  const dt=Math.min(.05,(t-lastT)/1000||.016);lastT=t;
  px+=(tx-px)*.06; py+=(ty-py)*.06;
  ctx.clearRect(0,0,W,H);
  ctx.drawImage(staticLayer,0,0);
  for(const s of fieldTwinks){
    ctx.globalAlpha=.25+Math.abs(Math.sin(t*.001*s.sp+s.ph))*.6;
    ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,7);ctx.fill();
  }
  ctx.globalAlpha=1;
  if(!REDUCED)galAng+=dt*0.03;
  const cx=W/2+px+(REDUCED?0:Math.sin(t*.00012)*4*DPR);
  const cy=H*0.46+py+(REDUCED?0:Math.cos(t*.0001)*3*DPR);
  ctx.save();
  ctx.translate(cx,cy);ctx.scale(1,0.9);ctx.rotate(galAng);
  ctx.drawImage(galaxyLayer,-galaxyLayer.width/2,-galaxyLayer.height/2);
  for(const sp of sparkles){
    const tw=REDUCED?0.8:0.5+0.5*Math.sin(t*.001*sp.sp+sp.ph);
    const sc=0.85+0.3*tw, spr=sparkleSprite(sp.s*DPR), dw=spr.width*sc;
    ctx.globalAlpha=0.35+0.65*tw;
    ctx.drawImage(spr,sp.x-dw/2,sp.y-dw/2,dw,dw);
  }
  ctx.globalAlpha=1;ctx.restore();
  const pulse=REDUCED?1:1+Math.sin(t*.0016)*0.06, cw=160*DPR*0.9*pulse;
  ctx.globalAlpha=.7;ctx.drawImage(coreGlow,cx-cw/2,cy-cw/2,cw,cw);ctx.globalAlpha=1;
  for(let i=bursts.length-1;i>=0;i--){
    const b=bursts[i];
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.vx*=.985;b.vy*=.985;b.life-=dt*1.1;
    if(b.life<=0){bursts.splice(i,1);continue;}
    ctx.globalAlpha=Math.max(0,b.life);
    ctx.fillStyle=b.col;
    ctx.beginPath();ctx.arc(b.x,b.y,b.r*b.life,0,7);ctx.fill();
  }
  ctx.globalAlpha=1;
}
function frame(t){
  if(!running)return;
  if(!root||root.style.display==="none"||!document.body.contains(root)){stopLoop();return;}
  if(needRebuild){needRebuild=false;rebuildStatic();}
  renderFrame(t);
  rafId=requestAnimationFrame(frame);
}
function startLoop(){ if(running||!canvas||REDUCED)return; running=true;lastT=performance.now();rafId=requestAnimationFrame(frame); }
function stopLoop(){ running=false;cancelAnimationFrame(rafId);rafId=0; }
function burstAt(clientX,clientY){
  if(!canvas||REDUCED)return;
  const rect=canvas.getBoundingClientRect();
  const x=(clientX-rect.left)*DPR, y=(clientY-rect.top)*DPR;
  const cols=["#ffffff","#22d3ee","#f472b6","#fbbf24","#a78bfa"];
  for(let i=0;i<16;i++){
    const a=Math.random()*7, sp=rnd(30,150)*DPR;
    bursts.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:1,r:rnd(1,2.6)*DPR,col:cols[i%cols.length]});
  }
  if(bursts.length>240)bursts.splice(0,bursts.length-240);
}

/* ================= СБОРКА ================= */
let filterCat="all",onlyOpen=false;
function hostEl(){
  return document.getElementById("main")||document.querySelector(".main")||
    (document.querySelector(".wrap")&&document.querySelector(".wrap").parentNode)||document.body;
}
function build(){
  if(built&&root&&document.body.contains(root))return;
  built=true;
  injectCSS();
  root=document.createElement("div");
  root.id="scr-profile";root.style.display="none";
  hostEl().appendChild(root);
  root.innerHTML=
    '<canvas id="pg-space"></canvas><div class="pg-grain"></div><div class="pg-vig"></div>'+
    '<div class="pg-scroll" id="pg-scroll">'+
      '<div class="pg-hero">'+
        '<div class="pg-topbar">'+
          '<div class="pg-glass pg-id"><div class="pg-ava" id="pg-ava">И</div>'+
          '<div><h1 id="pg-name">Игрок</h1><span class="pg-lvl" id="pg-lvl"><i></i><span>Космическая пыль</span></span></div></div>'+
          '<span class="sp"></span>'+
          '<span class="pg-glass" style="padding:10px 16px;font:700 12px Inter;color:var(--pg-cyan)">✦ <span id="pg-starcount">0</span></span>'+
          '<button class="pg-backtop" id="pg-backtop">← На главную</button>'+
        '</div>'+
        '<div class="pg-bottom">'+
          '<div class="pg-stats">'+
            '<div class="pg-glass pg-stat"><div class="pg-num" id="pg-words" style="color:var(--pg-cyan);text-shadow:0 0 20px rgba(34,211,238,.6)">0</div><p>слов</p></div>'+
            '<div class="pg-glass pg-stat"><div class="pg-num" id="pg-days" style="color:var(--pg-grn);text-shadow:0 0 20px rgba(52,211,153,.6)">0</div><p>дней</p></div>'+
            '<div class="pg-glass pg-stat"><div class="pg-num" id="pg-ach" style="color:var(--pg-amb);text-shadow:0 0 20px rgba(251,191,36,.6)">0/21</div><p>достижений</p></div>'+
          '</div>'+
          '<div class="pg-scrollhint"><span>СОЗВЕЗДИЯ ДОСТИЖЕНИЙ</span><span class="arr"></span></div>'+
        '</div>'+
      '</div>'+
      '<div class="pg-section">'+
        '<h2 class="pg-sec-title pg-reveal" id="pg-ach-title">Достижения</h2>'+
        '<div class="pg-glass pg-panel pg-reveal">'+
          '<div class="pg-ach-head">'+
            '<span class="pg-ringwrap"><svg class="pg-ring" viewBox="0 0 40 40"><defs><linearGradient id="pgRingGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbbf24"/><stop offset="1" stop-color="#f472b6"/></linearGradient></defs><circle cx="20" cy="20" r="16" fill="none" stroke="rgba(122,132,255,.18)" stroke-width="4"/><circle class="fg" id="pg-ring-fg" cx="20" cy="20" r="16" fill="none" stroke="url(#pgRingGrad)" stroke-width="4" stroke-linecap="round" stroke-dasharray="100.53" stroke-dashoffset="100.53" transform="rotate(-90 20 20)"/></svg><span id="pg-ach-count">0 / 21</span></span>'+
            '<div class="pg-chips" id="pg-chips"></div>'+
            '<label class="pg-onlyopen"><input type="checkbox" id="pg-onlyopen">Только открытые</label>'+
          '</div>'+
          '<div class="pg-ach-grid" id="pg-ach-grid"></div>'+
        '</div>'+
      '</div>'+
      '<div class="pg-foot"><button class="pg-back" id="pg-back">← Вернуться к тренировкам</button></div>'+
    '</div>';
  canvas=root.querySelector("#pg-space");
  ctx=canvas.getContext("2d");
  scrollEl=root.querySelector("#pg-scroll");
  const goHome=()=>{ location.hash="#home"; };
  root.querySelector("#pg-backtop").addEventListener("click",goHome);
  root.querySelector("#pg-back").addEventListener("click",goHome);
  root.querySelector("#pg-onlyopen").addEventListener("change",e=>{onlyOpen=e.target.checked;renderAch(ST||readState());});
  scrollEl.addEventListener("pointermove",e=>{
    const r=root.getBoundingClientRect();
    tx=((e.clientX-r.left)/r.width-.5)*18*DPR;
    ty=((e.clientY-r.top)/r.height-.5)*12*DPR;
  });
  scrollEl.addEventListener("pointerleave",()=>{tx=0;ty=0;});
  scrollEl.addEventListener("click",e=>{
    if(e.target.closest("button,input,label,select,a"))return;
    burstAt(e.clientX,e.clientY);
  });
  if(window.ResizeObserver){
    new ResizeObserver(()=>{needRebuild=true;if(REDUCED&&root.style.display!=="none")rebuildStatic();}).observe(root);
  }
  window.addEventListener("resize",()=>{needRebuild=true;if(REDUCED&&root.style.display!=="none")rebuildStatic();});
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden)stopLoop();
    else if(root&&root.style.display!=="none")startLoop();
  });
  if(window.IntersectionObserver){
    const io=new IntersectionObserver(es=>{
      es.forEach(en=>{if(en.isIntersecting){en.target.classList.add("in");io.unobserve(en.target);}});
    },{root:scrollEl,threshold:.1});
    root.querySelectorAll(".pg-reveal").forEach(el=>io.observe(el));
  }else{
    root.querySelectorAll(".pg-reveal").forEach(el=>el.classList.add("in"));
  }
}

/* ================= ДОСТИЖЕНИЯ UI ================= */
function renderChips(){
  const box=root.querySelector("#pg-chips");
  const keys=["all"].concat(Object.keys(CATS));
  box.innerHTML=keys.map(k=>'<button class="pg-chipbtn'+(filterCat===k?" on":"")+'" data-cat="'+k+'">'+(k==="all"?"Все":CATS[k])+'</button>').join("");
  box.querySelectorAll(".pg-chipbtn").forEach(b=>{
    b.addEventListener("click",()=>{filterCat=b.dataset.cat;renderChips();renderAch(ST||readState());});
  });
}
function renderAch(st){
  const list=ACH.filter(a=>{
    if(filterCat!=="all"&&a.cat!==filterCat)return false;
    if(onlyOpen&&a.get(st.vals)<a.goal)return false;
    return true;
  });
  const grid=root.querySelector("#pg-ach-grid");
  grid.innerHTML=list.length?list.map((a,i)=>{
    const val=a.get(st.vals),on=val>=a.goal,pct=Math.min(100,Math.round(val/a.goal*100));
    const t=TIERS[a.tier];
    return '<div class="pg-glass pg-ach '+(on?"on":"off")+'" style="animation-delay:'+(i*0.02)+'s">'+
      '<div class="ic">'+a.icon+'</div><div style="flex:1"><b>'+a.name+'</b><small>'+a.desc+'</small>'+
      '<span class="pg-tier" style="color:'+t.color+'">'+t.label+'</span>'+
      (on?'<div class="st">★ ОТКРЫТО</div>':'<div class="pg-mini"><i style="width:'+pct+'%"></i></div><div class="st">'+val+' / '+a.goal+'</div>')+
      '</div></div>';
  }).join(""):'<p style="grid-column:1/-1;padding:20px;color:var(--pg-mut);text-align:center">В этой категории пока пусто — вселенная ждёт твоих слов</p>';
  const p=st.unlocked.length/ACH.length;
  root.querySelector("#pg-ring-fg").style.strokeDashoffset=(100.53*(1-p)).toFixed(2);
  root.querySelector("#pg-ach-count").textContent=st.unlocked.length+" / "+ACH.length;
}
function countUp(el,target,suffix){
  const t0=performance.now(),dur=700;
  function step(t){
    const p=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-p,3);
    el.textContent=Math.round(target*e)+(suffix||"");
    if(p<1)requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
function refresh(){
  ST=readState();
  const st=ST;
  const ava=root.querySelector("#pg-ava");
  ava.textContent=st.name[0].toUpperCase();
  ava.style.background="linear-gradient(135deg,"+st.rank.color+",#a78bfa)";
  root.querySelector("#pg-name").textContent=st.name;
  const lvl=root.querySelector("#pg-lvl");
  lvl.style.color=st.rank.color;
  lvl.querySelector("span").textContent=st.rank.icon+" "+st.rank.name;
  countUp(root.querySelector("#pg-words"),st.words);
  countUp(root.querySelector("#pg-days"),st.days);
  countUp(root.querySelector("#pg-ach"),st.unlocked.length,"/"+ACH.length);
  renderChips();
  renderAch(st);
  needRebuild=true;
  if(REDUCED)rebuildStatic();
}

/* ================= УДАЛЕНИЕ «ДИАЛОГИ-СЦЕНКИ» ================= */
function isHeading(el){
  return /^H[1-4]$/.test(el.tagName)||/sec-title|eyebrow|section-title/.test(el.className||"");
}
function removeDialogues(){
  const heads=document.querySelectorAll("h1,h2,h3,h4,.sec-title,.eyebrow");
  for(const h of heads){
    const t=(h.textContent||"").trim();
    if(t.length>40||!/диалоги\s*[-–—]?\s*сценки/i.test(t))continue;
    const kill=[h];
    let n=h.nextElementSibling;
    while(n&&!isHeading(n)){kill.push(n);n=n.nextElementSibling;}
    const parent=h.parentElement;
    kill.forEach(el=>el.remove());
    if(parent&&parent!==document.body&&!parent.children.length&&
       !parent.classList.contains("screen")&&parent.id!=="main")parent.remove();
  }
  const btns=document.querySelectorAll("button");
  for(const b of btns){
    const t=(b.textContent||"").trim();
    if(!/^(показать мой ответ|другая сценка|прослушать диалог)$/i.test(t))continue;
    let node=b, hop=0;
    while(node.parentElement&&hop<3&&!node.parentElement.classList.contains("screen")&&
          node.parentElement.id!=="main"&&node.parentElement.children.length<=2){
      node=node.parentElement;hop++;
    }
    const row=node.parentElement;
    node.remove();
    if(row&&row!==document.body&&!row.children.length&&!row.classList.contains("screen")&&row.id!=="main")row.remove();
  }
}

/* ================= НАВИГАЦИЯ ================= */
let mutating=false;
function needsFix(side){
  return !!side.querySelector('[data-nav="progress"],[data-nav="badges"],[data-nav="achievements"],#nav-profile')||
    !side.querySelector("#pg-nav-profile")||
    side.querySelectorAll('[data-nav="profile"]').length>1;
}
function fixNav(){
  const side=document.querySelector(".side")||document.querySelector("nav.side");
  if(!side||!needsFix(side))return;
  mutating=true;
  side.querySelectorAll('[data-nav="progress"],[data-nav="badges"],[data-nav="achievements"],#nav-profile').forEach(b=>b.remove());
  side.querySelectorAll('[data-nav="profile"]').forEach(b=>{if(b.id!=="pg-nav-profile")b.remove();});
  if(!side.querySelector("#pg-nav-profile")){
    const btn=document.createElement("button");
    btn.className="nav-btn";btn.id="pg-nav-profile";btn.setAttribute("data-nav","profile");
    btn.innerHTML='<svg class="ic" aria-hidden="true"><use href="#i-user"/></svg>Профиль';
    const read=side.querySelector('[data-nav="reading"]');
    if(read&&read.nextSibling)side.insertBefore(btn,read.nextSibling);
    else side.insertBefore(btn,side.querySelector(".side-foot")||null);
  }
  setTimeout(()=>{mutating=false;},0);
}
function watchNav(){
  const side=document.querySelector(".side");
  if(!side||!window.MutationObserver)return;
  new MutationObserver(()=>{if(!mutating)fixNav();}).observe(side,{childList:true,subtree:true});
}
function hideProfile(){ if(root)root.style.display="none"; stopLoop(); }
function bridge(e){
  const btn=e.target&&e.target.closest?e.target.closest("[data-nav]"):null;
  if(!btn)return;
  const nav=btn.getAttribute("data-nav");
  if(nav==="profile")setTimeout(showProfile,0);
  else hideProfile();
}
function route(){
  const h=location.hash.replace("#","");
  if(h==="profile"||h==="progress")showProfile();
  else if(h==="badges"||h==="achievements")showProfile("pg-ach-title");
  else hideProfile();
}

/* ================= PUBLIC ================= */
window.showProfile=function(section){
  build();
  refresh();
  root.style.display="block";
  if(scrollEl)scrollEl.scrollTop=0;
  if(needRebuild){needRebuild=false;rebuildStatic();}
  startLoop();
  if(section){
    const el=root.querySelector("#"+section);
    if(el)setTimeout(()=>el.scrollIntoView({behavior:"smooth",block:"start"}),80);
  }
};
window.Galaxy={draw:function(){}};

let maintQueued=false;
function queueMaint(){
  if(maintQueued)return;
  maintQueued=true;
  requestAnimationFrame(()=>{maintQueued=false;removeDialogues();fixNav();});
}
function init(){
  injectCSS();build();fixNav();watchNav();removeDialogues();
  document.addEventListener("click",bridge,true);
  window.addEventListener("hashchange",route);
  if(window.MutationObserver){
    new MutationObserver(()=>{if(!mutating)queueMaint();}).observe(document.body,{childList:true,subtree:true});
  }
  setInterval(()=>{removeDialogues();fixNav();},1200);
  route();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
else init();

})();