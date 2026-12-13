"use strict";
(function(){
  console.log("galaxy.js загружен");

  function draw(canvas, words, days){
    if(!canvas) return;
    
    const ctx = canvas.getContext("2d");
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * 2;
    canvas.height = rect.height * 2;
    const W = canvas.width;
    const H = canvas.height;
    const cx = W/2;
    const cy = H/2;

    // Звёзды фона
    const stars = [];
    for(let i=0; i<200; i++){
      stars.push({
        x: Math.random()*W,
        y: Math.random()*H,
        r: Math.random()*2+0.5,
        a: Math.random(),
        speed: Math.random()*0.02+0.01
      });
    }

    // Планеты
    const planets = [
      {orbit: W*0.15, size: 12, color: "#818cf8", speed: 0.008, angle: 0},
      {orbit: W*0.25, size: 16, color: "#a855f7", speed: 0.005, angle: 2},
      {orbit: W*0.35, size: 20, color: "#ec4899", speed: 0.003, angle: 4}
    ];

    let frame = 0;
    function animate(){
      // Тёмный космический фон с градиентом
      const bg = ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(W,H)*0.7);
      bg.addColorStop(0, "#1a1f3a");
      bg.addColorStop(0.5, "#0f1429");
      bg.addColorStop(1, "#050814");
      ctx.fillStyle = bg;
      ctx.fillRect(0,0,W,H);

      // Туманность
      const neb = ctx.createRadialGradient(cx,cy,0,cx,cy,W*0.4);
      neb.addColorStop(0, "rgba(99,102,241,0.15)");
      neb.addColorStop(0.5, "rgba(168,85,247,0.08)");
      neb.addColorStop(1, "transparent");
      ctx.fillStyle = neb;
      ctx.fillRect(0,0,W,H);

      // Мерцающие звёзды
      stars.forEach(s=>{
        s.a += s.speed;
        if(s.a>1) s.a=0;
        ctx.globalAlpha = s.a*0.8;
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(s.x,s.y,s.r,0,Math.PI*2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Орбиты планет (полупрозрачные круги)
      planets.forEach(p=>{
        ctx.strokeStyle = "rgba(129,140,248,0.2)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx,cy,p.orbit,0,Math.PI*2);
        ctx.stroke();
      });

      // Планеты с свечением
      planets.forEach(p=>{
        p.angle += p.speed;
        const x = cx + Math.cos(p.angle)*p.orbit;
        const y = cy + Math.sin(p.angle)*p.orbit;
        
        // Свечение
        ctx.shadowBlur = 20;
        ctx.shadowColor = p.color;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x,y,p.size,0,Math.PI*2);
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // Центральная звезда (пульсирует)
      const pulse = Math.sin(frame*0.05)*5 + 25;
      ctx.shadowBlur = 40;
      ctx.shadowColor = "#6366f1";
      ctx.fillStyle = "#6366f1";
      ctx.beginPath();
      ctx.arc(cx,cy,pulse,0,Math.PI*2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Яркое ядро
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(cx,cy,8,0,Math.PI*2);
      ctx.fill();

      frame++;
      requestAnimationFrame(animate);
    }
    animate();
  }

  window.Galaxy = { draw };
  console.log("galaxy.js готов");
})();