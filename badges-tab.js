"use strict";
/* badges-tab.js — достижения отдельной вкладкой; старый блок на «Прогрессе» прячется */
(function(){
const $=id=>document.getElementById(id);
function getS(){try{if(typeof S!=="undefined"&&S&&S.badges)return S;}catch(e){}
  try{const s=JSON.parse(localStorage.getItem("tongue-v1"))||{};if(!s.badges)s.badges={};return s;}catch(e){return{badges:{}};}}

/* ---------- 1. Кнопка в боковом меню и в мобильной панели ---------- */
(function addNav(){
  const foot=document.querySelector(".side .side-foot");
  if(foot&&!$("nav-badges-btn")){
    const b=document.createElement("button");
    b.className="nav-btn";b.id="nav-badges-btn";b.dataset.nav="badges";
    b.innerHTML='<svg class="ic" aria-hidden="true"><use href="#i-trophy"/></svg>Достижения';
    foot.insertAdjacentElement("beforebegin",b);
  }
  const tab=document.querySelector(".tabbar");
  if(tab&&!$("tab-badges-btn")){
    const b=document.createElement("button");
    b.className="nav-btn";b.id="tab-badges-btn";b.dataset.nav="badges";
    b.innerHTML='<svg class="ic" aria-hidden="true"><use href="#i-trophy"/></svg>Награды';
    tab.appendChild(b);
  }
})();

/* ---------- 2. Новый экран ---------- */
if(!$("scr-badges")){
  const wrap=document.querySelector("#main .wrap");
  if(wrap){
    const sec=document.createElement("section");
    sec.className="screen";sec.id="scr-badges";sec.setAttribute("aria-label","Достижения");
    sec.innerHTML='<h2 class="section-title" style="margin-top:0"><svg class="ic" aria-hidden="true"><use href="#i-trophy"/></svg>Достижения</h2>'
     +'<p class="sub" id="bd-summary" style="margin-bottom:16px"></p>'
     +'<div class="grid cols2" id="bd-grid"></div>';
    wrap.appendChild(sec);
  }
}

/* ---------- 3. Убрать старый блок с «Прогресса» ---------- */
function hideOld(){
  const bd=$("badges");
  if(bd){
    bd.style.display="none";
    const head=bd.previousElementSibling;
    if(head&&/достижени/i.test(head.textContent||""))head.style.display="none";
  }
}

/* ---------- 4. Отрисовка ---------- */
const DESC={
 first:"Выучи самое первое слово",
 ten:"Держи в колоде 10 слов",
 fifty:"Держи в колоде 50 слов",
 streak3:"Практикуйся 3 дня подряд",
 streak7:"Практикуйся 7 дней подряд",
 xp500:"Набери 500 XP",
 tense5:"Пройди 5 времён на 75% и выше",
 speaker:"Произнеси фразу с точностью 90%+",
 plan:"Выполни весь план за один день"
};
function renderBadges(){
  const grid=$("bd-grid");if(!grid)return;
  let list=[];
  try{if(typeof BADGES!=="undefined")list=BADGES;}catch(e){}
  if(!list.length){grid.innerHTML='<div class="empty"><p>Список достижений недоступен.</p></div>';return;}
  const st=getS(),earned=st.badges||{};
  const fmt=new Intl.DateTimeFormat("ru",{day:"numeric",month:"long"});
  let got=0;
  grid.innerHTML=list.map(b=>{
    const date=earned[b.id];
    if(date)got++;
    return '<div class="card" style="'+(date?"":"opacity:.45")+'">'
     +'<h3><svg class="ic" aria-hidden="true"><use href="#i-'+b.icon+'"/></svg>'+b.name+"</h3>"
     +'<p class="sub">'+(DESC[b.id]||"")+"</p>"
     +'<p class="sub num" style="margin-top:10px;font-weight:600;color:'+(date?"#fff":"var(--muted)")+'">'
     +(date?"Получено "+fmt.format(new Date(date)):"Ещё не открыто")+"</p></div>";
  }).join("");
  const sum=$("bd-summary");
  if(sum)sum.textContent="Открыто "+got+" из "+list.length+". Новые достижения появляются сами — просто учись.";
}

/* ---------- 5. Встраиваемся в обновления и открываем вкладку ---------- */
const prev=window.renderProgress;
window.renderProgress=function(){
  try{if(prev)prev();}catch(e){}
  try{hideOld();renderBadges();}catch(e){console.error("badges-tab:",e);}
};
document.addEventListener("click",e=>{
  if(e.target.closest('[data-nav="badges"]'))setTimeout(()=>{hideOld();renderBadges();},0);
});
try{hideOld();renderBadges();}catch(e){}
console.log("badges-tab.js: вкладка достижений готова");
})();