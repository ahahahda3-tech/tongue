"use strict";
/* auth.js — вход через Google для Tongue */
(function(){
console.log("auth.js загружен");

// Проверяем наличие Supabase
if(!window.SUPABASE_URL || !window.SUPABASE_KEY){
  console.error("auth.js: нет SUPABASE_URL или SUPABASE_KEY в index.html");
  return;
}

// Загружаем Supabase SDK
const sdk = document.createElement("script");
sdk.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
sdk.onload = initAuth;
document.head.appendChild(sdk);

function initAuth(){
  if(typeof window.supabase === "undefined"){
    console.error("auth.js: не загрузился Supabase SDK");
    return;
  }

  // Создаём клиент
  window.AUTH = {
    client: window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_KEY),
    user: () => null,
    logout: async () => {
      await window.AUTH.client.auth.signOut();
      location.reload();
    }
  };

  // Проверяем текущую сессию
  checkSession();
}

async function checkSession(){
  const { data: { session } } = await window.AUTH.client.auth.getSession();
  
  if(session){
    // Пользователь авторизован
    window.AUTH.user = () => session.user.email;
    
    // Добавляем кнопку выхода в сайдбар
    addLogoutButton(session.user.email);
    
    // Если есть экран входа - скрываем его
    const loginScreen = document.getElementById("login-screen");
    if(loginScreen) loginScreen.style.display = "none";
  } else {
    // Пользователь не авторизован - показываем экран входа
    showLoginScreen();
  }
}

function addLogoutButton(email){
  const foot = document.querySelector(".side-foot");
  if(!foot || document.getElementById("auth-logout")) return;
  
  const btn = document.createElement("button");
  btn.className = "btn ghost small";
  btn.id = "auth-logout";
  btn.style.cssText = "width:100%;margin-top:10px";
  btn.textContent = "Выйти: " + email;
  btn.addEventListener("click", () => window.AUTH.logout());
  foot.appendChild(btn);
}

function showLoginScreen(){
  // Проверяем, нет ли уже экрана входа
  if(document.getElementById("login-screen")) return;
  
  const screen = document.createElement("div");
  screen.id = "login-screen";
  screen.style.cssText = "position:fixed;inset:0;z-index:300;background:var(--bg);display:flex;align-items:center;justify-content:center;padding:20px";
  
  screen.innerHTML = `
    <div class="card" style="max-width:400px;width:100%;text-align:center;padding:40px">
      <h1 style="font-size:32px;margin-bottom:16px">👋 Добро пожаловать</h1>
      <p class="sub" style="margin-bottom:32px">Войди через Google, чтобы сохранять прогресс и участвовать в лидерборде</p>
      
      <button class="btn big" id="google-login" style="background:#fff;color:#000;width:100%;padding:20px;font-size:18px">
        <svg width="24" height="24" viewBox="0 0 24 24" style="vertical-align:middle;margin-right:12px">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
        Войти через Google
      </button>
      
      <p class="sub" style="margin-top:20px;font-size:12px">Продолжая, ты соглашаешься с условиями использования</p>
    </div>
  `;
  
  document.body.appendChild(screen);
  
  document.getElementById("google-login").addEventListener("click", async () => {
    const { error } = await window.AUTH.client.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: location.origin + location.pathname
      }
    });
    
    if(error){
      alert("Ошибка входа: " + error.message);
    }
  });
}

// Автоматическая проверка при изменении хэша
window.addEventListener("hashchange", checkSession);

})();