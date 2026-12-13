"use strict";
/* auth.js — вход через Google (Supabase) для Tongue.
   Публичный API:
     window.AUTH.client          — клиент Supabase
     window.AUTH.user()          — email или null (как раньше)
     window.AUTH.id()            — uuid пользователя или null
     window.AUTH.displayName()   — имя для показа (НЕ email: он не должен попадать в лидерборд)
     window.ACC.user()           — совместимость: profile.js / leaderboard.js ждали этот объект
   Событие "auth:ready" (detail.signedIn) срабатывает, когда состояние входа известно. */
(function(){
const GUEST_KEY = "tongue-guest";

if(!window.SUPABASE_URL || !window.SUPABASE_KEY){
  console.error("auth.js: нет SUPABASE_URL или SUPABASE_KEY в index.html");
  return;
}

const sdk = document.createElement("script");
sdk.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
sdk.onload = initAuth;
sdk.onerror = () => console.error("auth.js: не загрузился Supabase SDK");
document.head.appendChild(sdk);

let current = null; // текущая сессия

function nameFrom(user){
  if(!user) return null;
  const m = user.user_metadata || {};
  const raw = m.full_name || m.name || (user.email ? user.email.split("@")[0] : "") || "Игрок";
  return String(raw).trim().slice(0, 40) || "Игрок";
}

function initAuth(){
  if(typeof window.supabase === "undefined"){
    console.error("auth.js: не загрузился Supabase SDK");
    return;
  }

  window.AUTH = {
    client: window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_KEY),
    user: () => (current && current.user.email) || null,
    id: () => (current && current.user.id) || null,
    displayName: () => nameFrom(current && current.user),
    showLogin: () => { try{ localStorage.removeItem(GUEST_KEY); }catch(e){} showLoginScreen(); },
    logout: async () => {
      try{ localStorage.removeItem(GUEST_KEY); }catch(e){}
      await window.AUTH.client.auth.signOut();
      location.reload();
    }
  };
  /* совместимость со старым модулем аккаунта */
  window.ACC = { user: () => window.AUTH.displayName() };

  window.AUTH.client.auth.onAuthStateChange((_event, session) => { applySession(session); });
  window.AUTH.client.auth.getSession().then(({ data }) => applySession(data.session));
}

function applySession(session){
  current = session || null;
  const loginScreen = document.getElementById("login-screen");

  if(current){
    if(loginScreen) loginScreen.remove();
    addLogoutButton(window.AUTH.displayName());
    const g = document.getElementById("greet-title");
    if(g) g.textContent = "Привет, " + window.AUTH.displayName() + "!";
  } else {
    const out = document.getElementById("acct-logout");
    if(out) out.remove();
    let guest = false;
    try{ guest = localStorage.getItem(GUEST_KEY) === "1"; }catch(e){}
    if(!guest) showLoginScreen();
  }
  window.dispatchEvent(new CustomEvent("auth:ready", { detail: { signedIn: !!current } }));
}

function addLogoutButton(name){
  const foot = document.querySelector(".side-foot");
  if(!foot) return;
  let btn = document.getElementById("acct-logout");
  if(!btn){
    btn = document.createElement("button");
    /* id именно "acct-logout": voice-settings.js вычищает из сайдбара все кнопки, кроме этой */
    btn.id = "acct-logout";
    btn.className = "btn ghost small";
    btn.style.cssText = "width:100%;margin-top:10px";
    btn.addEventListener("click", () => window.AUTH.logout());
    foot.appendChild(btn);
  }
  btn.textContent = "Выйти: " + name;
}

function showLoginScreen(){
  if(document.getElementById("login-screen")) return;

  const screen = document.createElement("div");
  screen.id = "login-screen";
  screen.setAttribute("role", "dialog");
  screen.setAttribute("aria-modal", "true");
  screen.setAttribute("aria-label", "Вход");
  screen.style.cssText = "position:fixed;inset:0;z-index:300;background:var(--bg);display:flex;align-items:center;justify-content:center;padding:20px";

  screen.innerHTML = `
    <div class="card" style="max-width:400px;width:100%;text-align:center;padding:40px">
      <h1 style="font-size:32px;margin-bottom:16px">👋 Добро пожаловать</h1>
      <p class="sub" style="margin-bottom:32px">Войди через Google, чтобы участвовать в лидерборде. Прогресс можно вести и без входа.</p>
      <button class="btn big" id="google-login" style="background:#fff;color:#000;width:100%;padding:20px;font-size:18px">
        <svg width="24" height="24" viewBox="0 0 24 24" style="vertical-align:middle;margin-right:12px" aria-hidden="true">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
        Войти через Google
      </button>
      <button class="btn ghost" id="guest-continue" style="width:100%;margin-top:12px">Продолжить без входа</button>
      <p class="sub" style="margin-top:20px;font-size:12px">Продолжая, ты соглашаешься с условиями использования</p>
    </div>`;

  document.body.appendChild(screen);

  document.getElementById("guest-continue").addEventListener("click", () => {
    try{ localStorage.setItem(GUEST_KEY, "1"); }catch(e){}
    screen.remove();
  });

  document.getElementById("google-login").addEventListener("click", async () => {
    const { error } = await window.AUTH.client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: location.origin + location.pathname }
    });
    if(error) alert("Ошибка входа: " + error.message);
  });
}
})();
