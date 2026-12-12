"use strict";
/* reading-fix.js — чинит кнопку "В колоду" в чтении + добавляет режим изучения слов */
(function(){
console.log("reading-fix.js загружен");

/* =============================================
   ЧАСТЬ 1: Чиним кнопку "В колоду" в попапе
   ============================================= */
/* Перехватываем создание попапа и вешаем обработчик на capture-фазе */
function patchWordPop(){
  const origShow = window.showWordPop;
  if(typeof origShow !== "function"){
    console.warn("reading-fix: showWordPop не найден, пробуем через DOM");
    return;
  }
  window.showWordPop = function(el){
    origShow(el);
    /* после создания попапа — вешаем capture-обработчик на кнопку "В колоду" */
    setTimeout(()=>{
      const pop = document.querySelector(".word-pop");
      if(!pop) return;
      const addBtn = pop.querySelector('[data-act="add"]');
      if(addBtn && !addBtn.dataset.patched){
        addBtn.dataset.patched = "1";
        addBtn.addEventListener("click", e=>{
          e.stopPropagation();
          e.preventDefault();
          const w = el.dataset.w;
          if(!w) return;
          const st = (typeof S !== "undefined") ? S : null;
          if(st){
            if(!st.deck[w]) st.deck[w] = {ease:2.5, interval:0, due:Date.now(), reps:0, lapses:0};
            try{ if(typeof save === "function") save(); }catch(e){}
          }
          if(typeof addXP === "function") addXP(4, "слово из чтения: "+w);
          el.classList.add("saved");
          if(pop) pop.remove();
          if(typeof renderStats === "function") renderStats();
          console.log("reading-fix: слово добавлено в колоду:", w);
        }, true); // capture = true!
      }
    }, 50);
  };
}
patchWordPop();

/* =============================================
   ЧАСТЬ 2: Кнопка "Изучать слова рассказа" на странице чтения
   ============================================= */
function addStudyButton(){
  const storyCard = document.getElementById("story-text");
  if(!storyCard) return;
  const card = storyCard.closest(".card");
  if(!card) return;
  
  /* ищем заголовок карточки */
  const titleEl = document.getElementById("story-title");
  if(!titleEl) return;
  
  /* создаём кнопку рядом с заголовком */
  const btn = document.createElement("button");
  btn.className = "btn ghost small";
  btn.textContent = "📚 Изучать слова";
  btn.style.cssText = "margin-left:10px";
  btn.addEventListener("click", ()=>{
    startStoryStudy();
  });
  titleEl.insertAdjacentElement("afterend", btn);
}

function startStoryStudy(){
  const storyText = document.getElementById("story-text");
  if(!storyText) return;
  
  /* собираем слова из текста */
  const spans = storyText.querySelectorAll(".w");
  const wordsInText = new Set();
  spans.forEach(sp=>{
    const w = sp.dataset.w;
    if(w) wordsInText.add(w);
  });
  
  /* фильтруем: только те, что в колоде */
  const st = (typeof S !== "undefined") ? S : null;
  if(!st || !st.deck){
    if(typeof toast === "function") toast("Колода пуста");
    return;
  }
  
  const deckWords = [...wordsInText].filter(w=> st.deck[w]);
  
  if(deckWords.length === 0){
    if(typeof toast === "function") toast("В этом рассказе нет слов из твоей колоды");
    return;
  }
  
  /* запускаем тренажёр */
  if(typeof startWords === "function"){
    /* переходим на экран слов и запускаем режим */
    if(typeof go === "function") go("words");
    setTimeout(()=>{
      if(typeof startTrainer === "function"){
        startTrainer(deckWords, "study");
      } else {
        /* fallback: используем startWords с режимом typing */
        startWords("typing");
      }
    }, 300);
  } else {
    /* если startWords нет — просто показываем слова */
    alert("Слова для изучения: " + deckWords.slice(0, 20).join(", ") + (deckWords.length > 20 ? "..." : ""));
  }
}

/* =============================================
   ЧАСТЬ 3: Кнопка "Режим изучения" в разделе Слова
   ============================================= */
function addStudyModeButton(){
  const wordsMenu = document.getElementById("words-menu");
  if(!wordsMenu) return;
  
  /* находим сетку с карточками */
  const grids = wordsMenu.querySelectorAll(".grid.cols2");
  if(grids.length < 2) return;
  
  /* добавляем новую карточку во вторую сетку */
  const secondGrid = grids[1];
  const studyCard = document.createElement("div");
  studyCard.className = "card";
  studyCard.innerHTML = `
    <h3><svg class="ic" aria-hidden="true"><use href="#i-eye"/></svg>Режим изучения</h3>
    <p class="sub" style="margin-bottom:14px">Все слова из колоды по одному. Смотришь перевод, пример, самооцениваешь.</p>
    <button class="btn ghost" id="btn-study-all">Изучать колоду</button>
  `;
  secondGrid.appendChild(studyCard);
  
  document.getElementById("btn-study-all").addEventListener("click", ()=>{
    const st = (typeof S !== "undefined") ? S : null;
    if(!st || !st.deck){
      if(typeof toast === "function") toast("Колода пуста");
      return;
    }
    const allWords = Object.keys(st.deck).filter(w=> (typeof W !== "undefined") && W[w]);
    if(allWords.length === 0){
      if(typeof toast === "function") toast("В колоде нет слов");
      return;
    }
    if(typeof startWords === "function"){
      startWords("study");
    }
  });
}

/* =============================================
   ЧАСТЬ 4: Добавляем режим "study" в тренажёр
   ============================================= */
function patchStartWords(){
  const origStart = window.startWords;
  if(typeof origStart !== "function") return;
  
  window.startWords = function(mode){
    if(mode === "study"){
      const st = (typeof S !== "undefined") ? S : null;
      if(!st || !st.deck){
        if(typeof toast === "function") toast("Колода пуста");
        return;
      }
      const allWords = Object.keys(st.deck).filter(w=> (typeof W !== "undefined") && W[w]);
      if(allWords.length === 0){
        if(typeof toast === "function") toast("В колоде нет слов");
        return;
      }
      /* запускаем как "new" — показываем слово с переводом сразу */
      origStart.call(this, "new");
      /* но подменяем очередь на все слова колоды */
      setTimeout(()=>{
        if(typeof TR !== "undefined" && TR){
          TR.queue = allWords.sort(()=>Math.random()-0.5);
          TR.total = TR.queue.length;
          TR.pos = 0;
          if(typeof showCard === "function") showCard();
        }
      }, 100);
      return;
    }
    origStart.call(this, mode);
  };
}
patchStartWords();

/* =============================================
   ЗАПУСК
   ============================================= */
/* ждём загрузки DOM */
if(document.readyState === "loading"){
  document.addEventListener("DOMContentLoaded", ()=>{
    setTimeout(()=>{
      addStudyButton();
      addStudyModeButton();
    }, 500);
  });
} else {
  setTimeout(()=>{
    addStudyButton();
    addStudyModeButton();
  }, 500);
}

console.log("reading-fix.js: кнопка 'В колоду' починена, режим изучения добавлен");
})();