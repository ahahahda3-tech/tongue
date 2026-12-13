"use strict";
/* leaderboard.js — таблица лидеров Tongue.
   · экран #scr-leaderboard лежит в index.html, сюда только рендерится содержимое (раньше код затирал весь .app);
   · все имена выводятся через textContent — чужое имя не может внедрить HTML;
   · после входа раз в несколько секунд отправляет в Supabase сколько слов ты сделал сегодня (таблица daily_stats).
   Схема БД: supabase/schema.sql */
(function(){
const PERIODS = [
  { id: "today",   label: "Сегодня", view: "leaderboard_today",   total: r => r.words_count },
  { id: "week",    label: "Неделя",  view: "leaderboard_week",    total: r => r.total_words },
  { id: "alltime", label: "Всё",     view: "leaderboard_alltime", total: r => r.total_words }
];
let period = "today";

function el(tag, props, ...kids){
  const n = document.createElement(tag);
  if(props) for(const k in props){
    if(k === "text") n.textContent = props[k];
    else if(k === "style") n.style.cssText = props[k];
    else n.setAttribute(k, props[k]);
  }
  kids.forEach(c => c != null && n.appendChild(typeof c === "string" ? document.createTextNode(c) : c));
  return n;
}

/* ---------- отправка статистики ---------- */
function wordsToday(){
  try{
    const v = S.days[todayStr()];                       // S и todayStr — из app.js
    if(!v || typeof v !== "object") return 0;
    return Math.min(5000, (v.wordsNew || 0) + (v.reviews || 0));
  }catch(e){ return 0; }
}
let lastSent = -1, timer = null;
async function syncNow(){
  clearTimeout(timer); timer = null;
  const A = window.AUTH;
  if(!A || !A.id()) return;
  const n = wordsToday();
  if(n === lastSent || (n === 0 && lastSent < 0)) return;   // пустой день не отправляем
  const { error } = await A.client.from("daily_stats").upsert(
    { user_id: A.id(), day: todayStr(), words_count: n, name: A.displayName(), updated_at: new Date().toISOString() },
    { onConflict: "user_id,day" });
  if(error) console.warn("leaderboard: не удалось отправить статистику:", error.message);
  else lastSent = n;
}
function scheduleSync(){ if(!timer) timer = setTimeout(syncNow, 4000); }

if(typeof window.addXP === "function"){
  const orig = window.addXP;
  window.addXP = function(){ const r = orig.apply(this, arguments); scheduleSync(); return r; };
}
document.addEventListener("visibilitychange", () => { if(document.visibilityState === "hidden") syncNow(); });
window.addEventListener("auth:ready", () => { lastSent = -1; syncNow(); });

/* ---------- экран ---------- */
async function load(p){
  const { data, error } = await window.AUTH.client.from(p.view).select("*");
  if(error) throw error;
  return data || [];
}

async function render(){
  const root = document.getElementById("scr-leaderboard");
  if(!root) return;
  root.textContent = "";
  root.appendChild(el("h2", { class: "section-title", style: "margin-top:0", text: "Лидерборд" }));

  if(!window.AUTH || !window.AUTH.id()){
    root.appendChild(el("div", { class: "card empty" },
      el("p", { text: "Лидерборд доступен после входа через Google." }),
      el("button", { class: "btn", id: "lb-login", style: "margin-top:14px", text: "Войти" })));
    const b = document.getElementById("lb-login");
    if(b) b.addEventListener("click", () => window.AUTH && window.AUTH.showLogin && window.AUTH.showLogin());
    return;
  }

  const tabs = el("div", { style: "display:flex;gap:8px;margin-bottom:16px" });
  PERIODS.forEach(p => {
    const b = el("button", { class: "btn small" + (p.id === period ? "" : " ghost"), style: "flex:1", text: p.label });
    b.addEventListener("click", () => { period = p.id; render(); });
    tabs.appendChild(b);
  });
  root.appendChild(tabs);

  const list = el("div", { class: "grid" });
  root.appendChild(list);
  list.appendChild(el("p", { class: "sub", text: "Загрузка…" }));

  const cur = PERIODS.find(p => p.id === period);
  let rows;
  try{ rows = await load(cur); }
  catch(e){
    list.textContent = "";
    const notSetUp = e && (e.code === "42P01" || e.code === "PGRST205" || /does not exist|schema cache/i.test(e.message || ""));
    list.appendChild(el("div", { class: "card empty" }, el("p", { text: notSetUp
      ? "Лидерборд ещё не настроен: выполни supabase/schema.sql в Supabase SQL Editor."
      : "Не удалось загрузить таблицу. Попробуй позже." })));
    console.warn("leaderboard:", e);
    return;
  }

  list.textContent = "";
  if(!rows.length){
    list.appendChild(el("div", { class: "card empty" }, el("p", { text: "Пока никого нет. Выучи пару слов — и ты первый!" })));
    return;
  }
  const me = window.AUTH.id();
  rows.slice(0, 20).forEach((r, i) => {
    const mine = r.user_id === me;
    const sub = cur.id === "week" ? (r.active_days || 0) + " акт. дней"
              : cur.id === "alltime" ? (r.total_days || 0) + " дней · лучший " + (r.best_day || 0) : "";
    list.appendChild(el("div", { class: "card", style: "display:flex;align-items:center;gap:14px;padding:14px 16px" + (mine ? ";border-color:#fff" : "") },
      el("div", { class: "num", style: "width:34px;text-align:center;font-weight:700", text: i < 3 ? ["🥇","🥈","🥉"][i] : "#" + (i + 1) }),
      el("div", { style: "flex:1;min-width:0" },
        el("div", { style: "font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap", text: String(r.name || "Игрок") + (mine ? " (ты)" : "") }),
        sub ? el("div", { class: "sub", text: sub }) : null),
      el("div", { style: "text-align:right" },
        el("div", { class: "num", style: "font-size:20px;font-weight:700", text: String(cur.total(r) || 0) }),
        el("div", { class: "sub", text: "слов" }))));
  });
}

document.addEventListener("click", e => {
  if(e.target.closest('[data-nav="leaderboard"],[data-go="leaderboard"]')) setTimeout(render, 0);
});
window.addEventListener("auth:ready", () => {
  const scr = document.getElementById("scr-leaderboard");
  if(scr && scr.classList.contains("on")) render();
});
window.showLeaderboard = function(){ if(typeof go === "function") go("leaderboard"); render(); };
})();
