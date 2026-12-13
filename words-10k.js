"use strict";
/* words-10k.js — вливает words-10k-data.js в базовую колоду Tongue.
   Сам находит массив слов, повторяет его форму, пропускает дубли.
   Подключать ПОСЛЕ words-10k-data.js, в конце списка скриптов. */
(function(){
  if(window.__words10kMerged) return;

  function parsePairs(){
    const raw = window.WORDS_10K;
    if(typeof raw !== "string" || !raw) return null;
    const out = [];
    for(const line of raw.split("\n")){
      const i = line.indexOf("|");
      if(i < 1) continue;
      const en = line.slice(0, i).trim().toLowerCase();
      const ru = line.slice(i + 1).trim();
      if(en && ru) out.push([en, ru]);
    }
    return out;
  }
  const EN_KEYS = ["en","word","w","eng","english","term","text"];
  const RU_KEYS = ["ru","t","translation","rus","russian","tr","meaning","def"];
  function keyOf(obj, list){
    for(const k of list) if(typeof obj[k] === "string") return k;
    return null;
  }
  function findArray(){
    if(typeof window.WORDS_10K_TARGET === "string" && Array.isArray(window[window.WORDS_10K_TARGET]))
      return window[window.WORDS_10K_TARGET];
    let best = null;
    const consider = v => {
      if(!Array.isArray(v) || v.length < 200) return;
      const s = v[0];
      if(!s || typeof s !== "object" || Array.isArray(s)) return;
      if(!keyOf(s, EN_KEYS)) return;
      if(!best || v.length > best.length) best = v;
    };
    for(const k of Object.keys(window)){
      let v;
      try{ v = window[k]; }catch(e){ continue; }
      consider(v);
      if(v && typeof v === "object" && !Array.isArray(v)){
        for(const k2 of ["words","base","deck","list","items"]){
          try{ consider(v[k2]); }catch(e){}
        }
      }
    }
    return best;
  }
  const mergedArrays = new WeakSet();
  function merge(){
    const pairs = parsePairs();
    if(!pairs){ return false; }
    const arr = findArray();
    if(!arr){ return false; }
    const sample = arr[0];
    const enKey = keyOf(sample, EN_KEYS) || "en";
    const ruKey = keyOf(sample, RU_KEYS) || "ru";
    const have = new Set();
    for(const it of arr){
      const v = it && it[enKey];
      if(typeof v === "string") have.add(v.toLowerCase());
    }
    let added = 0;
    for(const [en, ru] of pairs){
      if(have.has(en)) continue;
      have.add(en);
      const obj = {};
      for(const k of Object.keys(sample)){
        const v = sample[k];
        if(k === enKey) obj[k] = en;
        else if(k === ruKey) obj[k] = ru;
        else if(typeof v === "string") obj[k] = "";
        else if(typeof v === "number") obj[k] = 0;
        else if(typeof v === "boolean") obj[k] = false;
        else if(Array.isArray(v)) obj[k] = [];
        else obj[k] = null;
      }
      if(!(enKey in obj)) obj[enKey] = en;
      if(!(ruKey in obj)) obj[ruKey] = ru;
      obj.__src = "10k";
      arr.push(obj);
      added++;
    }
    mergedArrays.add(arr);
    window.__words10kMerged = true;
    window.__words10kStats = {added, total: arr.length, enKey, ruKey};
    console.log("words-10k: +" + added + " слов, всего в колоде " + arr.length + " (поле слова: " + enKey + ", перевода: " + ruKey + ")");
    try{ window.dispatchEvent(new CustomEvent("words:extended", {detail:{added, total: arr.length}})); }catch(e){}
    return true;
  }
  let tries = 0;
  function attempt(){
    if(merge()) return;
    if(++tries < 12) setTimeout(attempt, 500);
    else console.warn("words-10k: массив слов не найден. Задай window.WORDS_10K_TARGET = 'ИМЯ_МАССИВА' до подключения скрипта.");
  }
  attempt();
})();