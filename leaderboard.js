"use strict";
/* leaderboard.js — таблица лидеров для Tongue */
(function(){
console.log("leaderboard.js загружен");

// Добавляем функцию в глобальную область
window.showLeaderboard = function(){
  const app = document.querySelector(".app");
  if(!app) return;
  
  let period = "today"; // today, week, alltime
  
  async function loadLeaderboard(){
    let query = "";
    let title = "";
    
    switch(period) {
      case "today":
        query = "leaderboard_today";
        title = "🏆 Сегодня";
        break;
      case "week":
        query = "leaderboard_week"; 
        title = "📅 Эта неделя";
        break;
      case "alltime":
        query = "leaderboard_alltime";
        title = "👑 Всё время";
        break;
    }
    
    try {
      const { data, error } = await window.AUTH.client.from(query).select("*");
      
      if (error) {
        console.error("Ошибка загрузки лидерборда:", error);
        return [];
      }
      
      return data || [];
    } catch (e) {
      console.error("Ошибка при загрузке:", e);
      return [];
    }
  }
  
  async function render(){
    const data = await loadLeaderboard();
    const currentUser = window.ACC ? window.ACC.user() : null;
    const myStats = data.find(d => d.name === currentUser);
    
    const html = `
      <div class="screen" id="scr-leaderboard">
        <div class="side-head">
          <button class="btn ghost small" id="lb-back" style="margin-bottom:20px;padding:8px 14px;font-size:13px">← Назад</button>
          
          <div style="display:flex;gap:8px;margin-bottom:24px">
            ${["today","week","alltime"].map(p => `
              <button class="btn ${period===p?'':'ghost'}" data-period="${p}" style="flex:1;padding:10px">
                ${p==="today"?"Сегодня":p==="week"?"Неделя":"Всё"}
              </button>
            `).join("")}
          </div>
          
          <h2 style="text-align:center;margin-bottom:20px">${title}</h2>
          
          ${myStats ? `
            <div class="card" style="margin-bottom:24px;padding:20px;background:rgba(99,102,241,.1);border-color:var(--primary)">
              <div style="text-align:center">
                <div class="num" style="font-size:32px;color:var(--primary)">
                  ${period==="today"?myStats.words_count:period==="week"?myStats.total_words:myStats.total_words}
                </div>
                <div class="sub">Твой результат</div>
                ${period==="week"?`<div class="sub" style="margin-top:4px">${myStats.active_days||0} активных дней</div>`:""}
                ${period==="alltime"?`<div class="sub" style="margin-top:4px">${myStats.total_days||0} дней • Лучший день: ${myStats.best_day||0}</div>`:""}
              </div>
            </div>
          ` : ""}
          
          <div style="display:grid;gap:12px">
            ${data.slice(0, 10).map((item, i) => `
              <div class="card" style="padding:16px;display:flex;align-items:center;gap:16px">
                <div style="font-size:24px;font-weight:700;width:30px;text-align:center;color:${i<3?'var(--warning)':'var(--muted)'}">
                  ${i===0?"🥇":i===1?"🥈":i===2?"🥉":`#${i+1}`}
                </div>
                <div style="flex:1">
                  <div style="font-weight:600;font-size:16px">${item.name}${item.name===currentUser?" (ты)":""}</div>
                  ${period==="week"?`<div class="sub">${item.active_days||0} дней активности</div>`:""}
                  ${period==="alltime"?`<div class="sub">${item.total_days||0} дней • Лучший: ${item.best_day||0}</div>`:""}
                </div>
                <div style="text-align:right">
                  <div class="num" style="font-size:20px;color:var(--primary)">
                    ${period==="today"?item.words_count:period==="week"?item.total_words:item.total_words}
                  </div>
                  <div class="sub">слов</div>
                </div>
              </div>
            `).join("")}
          </div>
          
          ${data.length === 0 ? `
            <div class="card" style="padding:40px;text-align:center">
              <div style="font-size:48px;margin-bottom:12px">📊</div>
              <p class="sub">Пока нет данных. Начни учить слова!</p>
            </div>
          ` : ""}
        </div>
      </div>
    `;
    
    app.innerHTML = html;
    
    // Обработчики событий
    document.getElementById("lb-back").addEventListener("click", goHome);
    document.querySelectorAll("[data-period]").forEach(btn => {
      btn.addEventListener("click", ()=>{
        period = btn.dataset.period;
        render();
      });
    });
  }
  
  function goHome(){
    location.hash = "#home";
    setTimeout(()=>{
      if(typeof renderPlan === "function") renderPlan();
    }, 100);
  }
  
  render();
};

// Добавляем кнопку в меню
function addLeaderboardButton(){
  const nav = document.querySelector(".side-nav");
  if(!nav || document.getElementById("nav-leaderboard")) return;
  
  const btn = document.createElement("button");
  btn.className = "nav-btn";
  btn.id = "nav-leaderboard";
  btn.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-trophy"/></svg>Лидерборд';
  btn.addEventListener("click", showLeaderboard);
  nav.appendChild(btn);
}

if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded", addLeaderboardButton);
else addLeaderboardButton();

console.log("leaderboard.js: кнопка добавлена в меню");
})();