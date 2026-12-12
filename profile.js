"use strict";
/* profile.js — экран профиля с галактикой и статистикой */
(function(){
console.log("profile.js загружен");

function showProfile(){
  if(!window.ACC || !window.ACC.user()) return;
  
  const user = window.ACC.user();
  const S = window.S || {};
  const wordsCount = Object.keys(S.deck || {}).length;
  const daysCount = Object.keys(S.days || {}).length;
  const xp = S.xp || 0;
  const level = window.Galaxy.getLevel(wordsCount);
  
  const app = document.querySelector(".app");
  if(!app) return;
  
  app.innerHTML = `
    <div class="screen" id="scr-profile">
      <div class="side-head">
        <div style="text-align:center;margin-bottom:24px">
          <div style="width:80px;height:80px;border-radius:50%;background:var(--primary);display:grid;place-items:center;margin:0 auto 12px;font-size:32px;font-weight:700;color:#fff">
            ${(user.email || "U")[0].toUpperCase()}
          </div>
          <h1 style="font-size:24px;margin:0">${user.email || "Игрок"}</h1>
          <p class="sub" style="margin-top:6px">Уровень: <span class="num" style="color:${level.color}">${level.name}</span></p>
        </div>
        
        <div class="card" style="margin-bottom:16px;padding:20px">
          <p class="eyebrow" style="margin-bottom:12px">Твоя звёздная система</p>
          <div style="position:relative;height:300px;border-radius:var(--r-md);overflow:hidden;background:#000">
            <canvas id="galaxy-canvas" style="width:100%;height:100%"></canvas>
          </div>
          <p class="sub" style="margin-top:12px;text-align:center">
            Выучено слов: <span class="num" style="color:var(--primary)">${wordsCount}</span> · 
            Дней практики: <span class="num" style="color:var(--success)">${daysCount}</span> · 
            XP: <span class="num" style="color:var(--warning)">${xp}</span>
          </p>
        </div>
        
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px">
          <div class="card" style="padding:16px;text-align:center">
            <div class="num" style="font-size:28px;color:var(--primary)">${wordsCount}</div>
            <p class="sub">Слов в колоде</p>
          </div>
          <div class="card" style="padding:16px;text-align:center">
            <div class="num" style="font-size:28px;color:var(--success)">${daysCount}</div>
            <p class="sub">Дней подряд</p>
          </div>
          <div class="card" style="padding:16px;text-align:center">
            <div class="num" style="font-size:28px;color:var(--warning)">${xp}</div>
            <p class="sub">Очков опыта</p>
          </div>
          <div class="card" style="padding:16px;text-align:center">
            <div class="num" style="font-size:28px;color:#ec4899">${Object.keys(S.tenses || {}).length}</div>
            <p class="sub">Времён изучено</p>
          </div>
        </div>
        
        <div class="card" style="padding:16px;margin-bottom:16px">
          <p class="eyebrow" style="margin-bottom:8px">Прогресс до следующего уровня</p>
          <div class="bar" style="margin-bottom:6px">
            <i style="width:${Math.min(100, wordsCount / (level.min + 100) * 100)}%;background:${level.color}"></i>
          </div>
          <p class="sub">${wordsCount} / ${LEVELS[LEVELS.indexOf(level)+1]?.min || "MAX"}</p>
        </div>
        
        <button class="btn ghost" id="profile-logout" style="width:100%">Выйти из аккаунта</button>
      </div>
    </div>
  `;
  
  // Запускаем галактику
  setTimeout(() => {
    const canvas = document.getElementById("galaxy-canvas");
    if(canvas && window.Galaxy){
      window.Galaxy.draw(canvas, wordsCount, daysCount);
    }
  }, 100);
  
  // Кнопка выхода
  document.getElementById("profile-logout").addEventListener("click", async () => {
    if(window.AUTH && window.AUTH.logout){
      await window.AUTH.logout();
    }
  });
}

// Кнопка в меню
function addProfileButton(){
  const nav = document.querySelector(".side-nav");
  if(!nav || document.getElementById("nav-profile")) return;
  
  // Убираем старую кнопку прогресса
  const oldProgress = document.getElementById("nav-progress");
  if(oldProgress) oldProgress.remove();
  
  const btn = document.createElement("button");
  btn.className = "nav-btn";
  btn.id = "nav-profile";
  btn.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-user"/></svg>Профиль';
  btn.addEventListener("click", showProfile);
  
  // Вставляем в начало
  nav.insertBefore(btn, nav.firstChild);
}

if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded", addProfileButton);
else addProfileButton();

console.log("profile.js готов");
})();