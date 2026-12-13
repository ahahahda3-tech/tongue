"use strict";
(function(){
  function addBtn(){
    const side = document.querySelector(".side") || document.querySelector("nav.side");
    if(!side || document.getElementById("nav-profile")) return;
    const btn = document.createElement("button");
    btn.className = "nav-btn";
    btn.id = "nav-profile";
    btn.setAttribute("data-nav","profile");
    btn.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-user"/></svg>Профиль';
    btn.addEventListener("click", ()=>{
      if(typeof window.showProfile==="function") window.showProfile();
      else console.error("showProfile не найден");
    });
    const before = side.querySelector('[data-nav="progress"]') || side.querySelector('[data-nav="badges"]');
    if(before) side.insertBefore(btn, before);
    else side.appendChild(btn);
    console.log("profile-fix: кнопка Профиль добавлена");
  }
  if(document.readyState==="loading")
    document.addEventListener("DOMContentLoaded", ()=>setTimeout(addBtn,200));
  else setTimeout(addBtn,200);
})();