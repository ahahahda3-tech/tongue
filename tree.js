"use strict";
/* galaxy.js — звёздная система растёт со знаниями английского */
(function(){
console.log("galaxy.js загружен");

// Уровни звёздной системы
const LEVELS = [
  {name:"Beginner", min:0, stars:5, color:"#6366f1"},
  {name:"Elementary", min:50, stars:20, color:"#818cf8"},
  {name:"Pre-Intermediate", min:150, stars:50, color:"#a855f7"},
  {name:"Intermediate", min:300, stars:120, color:"#ec4899"},
  {name:"Upper-Intermediate", min:500, stars:250, color:"#f59e0b"},
  {name:"Advanced", min:800, stars:500, color:"#10b981"}
];

function getCurrentLevel(wordsCount){
  for(let i=LEVELS.length-1; i>=0; i--){
    if(wordsCount >= LEVELS[i].min) return LEVELS[i];
  }
  return LEVELS[0];
}

// Canvas для галактики
function drawGalaxy(canvas, wordsCount, daysCount){
  const ctx = canvas.getContext("2d");
  const W = canvas.width = canvas.offsetWidth * 2;
  const H = canvas.height = canvas.offsetHeight * 2;
  ctx.scale(2, 2);
  
  const level = getCurrentLevel(wordsCount);
  const stars = [];
  
  // Генерируем звёзды
  for(let i=0; i<level.stars; i++){
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.random() * Math.min(W/2, H/2) * 0.9;
    stars.push({
      x: W/2 + Math.cos(angle) * radius,
      y: H/2 + Math.sin(angle) * radius,
      size: Math.random() * 2 + 0.5,
      opacity: Math.random() * 0.8 + 0.2,
      twinkle: Math.random() * 0.02 + 0.01,
      phase: Math.random() * Math.PI * 2
    });
  }
  
  // Кометы (дни практики)
  const comets = [];
  for(let i=0; i<Math.min(daysCount, 10); i++){
    comets.push({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 2,
      vy: (Math.random() - 0.5) * 2,
      trail: []
    });
  }
  
  let frame = 0;
  function animate(){
    ctx.clearRect(0, 0, W/2, H/2);
    
    // Фон - глубокий космос
    const gradient = ctx.createRadialGradient(W/4, H/4, 0, W/4, H/4, W/2);
    gradient.addColorStop(0, "#0a0a2e");
    gradient.addColorStop(0.5, "#050510");
    gradient.addColorStop(1, "#000");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W/2, H/2);
    
    // Центральная звезда (солнце)
    const sunPulse = Math.sin(frame * 0.02) * 5 + 15;
    ctx.fillStyle = level.color;
    ctx.shadowBlur = 30;
    ctx.shadowColor = level.color;
    ctx.beginPath();
    ctx.arc(W/4, H/4, sunPulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    
    // Звёзды с мерцанием
    stars.forEach(s => {
      const opacity = s.opacity * (0.7 + Math.sin(frame * s.twinkle + s.phase) * 0.3);
      ctx.fillStyle = `rgba(255,255,255,${opacity})`;
      ctx.beginPath();
      ctx.arc(s.x/2, s.y/2, s.size, 0, Math.PI * 2);
      ctx.fill();
    });
    
    // Кометы с хвостом
    comets.forEach(c => {
      c.trail.push({x: c.x, y: c.y});
      if(c.trail.length > 15) c.trail.shift();
      
      c.x += c.vx;
      c.y += c.vy;
      
      // Отскок от границ
      if(c.x < 0 || c.x > W) c.vx *= -1;
      if(c.y < 0 || c.y > H) c.vy *= -1;
      
      // Хвост
      c.trail.forEach((p, i) => {
        const alpha = i / c.trail.length;
        ctx.fillStyle = `rgba(255,255,255,${alpha * 0.5})`;
        ctx.beginPath();
        ctx.arc(p.x/2, p.y/2, 1, 0, Math.PI * 2);
        ctx.fill();
      });
      
      // Голова кометы
      ctx.fillStyle = "#fff";
      ctx.shadowBlur = 10;
      ctx.shadowColor = "#fff";
      ctx.beginPath();
      ctx.arc(c.x/2, c.y/2, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    });
    
    frame++;
    requestAnimationFrame(animate);
  }
  animate();
}

// Экспорт
window.Galaxy = {
  draw: drawGalaxy,
  getLevel: getCurrentLevel,
  LEVELS: LEVELS
};

console.log("galaxy.js готов");
})();