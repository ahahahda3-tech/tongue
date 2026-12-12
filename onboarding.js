"use strict";
/* onboarding.js — приветствие для первого захода */
(function(){
const KEY = "tongue-onboarded";
if(localStorage.getItem(KEY)) return;

const steps = [
  {
    title: "Привет! 👋",
    text: "Я Tongue — твой тренажёр английского. За 15 минут в день ты выучишь 1000 слов за полгода."
  },
  {
    title: "🌱 Твоё растение",
    text: "На экране 'Прогресс' растёт растение. Оно растёт от выученных слов (+1) и дней практики (+5). Поливай его каждый день!"
  },
  {
    title: "📚 Начни со слов",
    text: "Открой раздел 'Слова' → 'Новые слова'. Учи по 10 слов в день. Через неделю увидишь первые результаты."
  },
  {
    title: "🎯 План дня",
    text: "На главной — 5 шагов на день. Выполни все — получи достижение 'Полный план дня'. Удачи!"
  }
];

let i = 0;
function render(){
  const s = steps[i];
  let overlay = document.getElementById("onboarding");
  if(!overlay){
    overlay = document.createElement("div");
    overlay.id = "onboarding";
    overlay.className = "onboarding-overlay";
    document.body.appendChild(overlay);
  }
  overlay.innerHTML = `
    <div class="onboarding-card">
      <h2 style="font-size:22px;margin-bottom:12px">${s.title}</h2>
      <p style="color:var(--muted);font-size:15px;line-height:1.6;margin-bottom:20px">${s.text}</p>
      <div style="display:flex;gap:10px;justify-content:space-between;align-items:center">
        <span style="color:var(--muted);font-size:13px">${i+1} / ${steps.length}</span>
        <div style="display:flex;gap:8px">
          ${i>0?'<button class="btn ghost" id="ob-prev">Назад</button>':''}
          <button class="btn" id="ob-next">${i===steps.length-1?"Начать":"Дальше"}</button>
        </div>
      </div>
    </div>
  `;
  const next = document.getElementById("ob-next");
  const prev = document.getElementById("ob-prev");
  if(next) next.addEventListener("click", ()=>{
    if(i===steps.length-1){
      localStorage.setItem(KEY, "1");
      overlay.remove();
    } else { i++; render(); }
  });
  if(prev) prev.addEventListener("click", ()=>{ i--; render(); });
}
setTimeout(render, 800);
})();