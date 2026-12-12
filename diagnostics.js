"use strict";
/* diagnostics.js — кнопка диагностики в сайдбаре */
(function(){
if(!window.Tongue) return;

const foot = document.querySelector(".side-foot");
if(!foot) return;

const btn = document.createElement("button");
btn.className = "btn ghost small";
btn.style.cssText = "width:100%;margin-top:6px;font-size:12px";
btn.textContent = "🔍 Диагностика";
btn.addEventListener("click", ()=>{
  const report = window.Tongue.check();
  const ok = report.every(r=>r[1]);
  alert((ok?"✅ Всё работает!\n\n":"⚠️ Есть проблемы:\n\n") + 
        report.map(r=>r[0]+": "+r[1]).join("\n"));
});
foot.appendChild(btn);
})();