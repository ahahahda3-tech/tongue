"use strict";
/* edge-tts.js — только если сервер реально нужен */
(function(){
const BASE="http://localhost:8080/tts";
let checked=false;

fetch(BASE+"?text=test",{method:"HEAD"}).then(r=>{
  if(r.ok){
    console.log("edge-tts: сервер доступен");
    // тут можно подключить реальную логику
  }
}).catch(()=>{
  console.log("edge-tts: сервер не запущен, пропускаем");
});
})();