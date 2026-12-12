"use strict";
/* intro.js v3 — оптимизированная заставка Astra: без shadowBlur в цикле,
   свечение кэшируется в спрайты. Лагов быть не должно. */
(function(){
  const WORD = "TONGUE";
  const DURATION = 4500;
  const METEOR_RATE = 180;    // мс между метеорами (больше = легче)
  const MAX_METEORS = 10;     // жёсткий лимит одновременных метеоров
  const BG_COUNT = 55;        // фоновые буквы-звёзды (без свечения)
  const TRAIL_LEN = 10;       // длина хвоста метеора

  const overlay = document.createElement("div");
  overlay.id = "intro";
  overlay.style.cssText = "position:fixed;inset:0;z-index:9999;display:grid;place-items:center;overflow:hidden;transition:opacity .9s;cursor:pointer;background:#02030d";
  document.body.appendChild(overlay);

  const canvas = document.createElement("canvas");
  overlay.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  let W, H, nebulaGrad = null;
  const DPR = 1; // фиксируем 1 вместо devicePixelRatio — большой прирост FPS

  // --- кэш светящихся спрайтов букв ---
  const spriteCache = new Map();
  function glowSprite(ch, size, hue){
    const key = ch + "|" + Math.round(size) + "|" + Math.round(hue);
    const hit = spriteCache.get(key);
    if(hit) return hit;
    const pad = Math.ceil(size * 0.9);
    const c = document.createElement("canvas");
    c.width = c.height = Math.ceil(size * 1.6) + pad * 2;
    const g = c.getContext("2d");
    g.font = `700 ${size}px 'Unbounded', 'Arial Black', sans-serif`;
    g.textBaseline = "middle";
    g.textAlign = "center";
    g.shadowColor = `hsl(${hue},100%,65%)`;
    g.shadowBlur = size * 0.6;
    g.fillStyle = "#fff";
    g.fillText(ch, c.width/2, c.height/2);
    g.fillText(ch, c.width/2, c.height/2); // двойная = ярче
    spriteCache.set(key, c);
    return c;
  }

  function resize(){
    W = canvas.width = innerWidth * DPR;
    H = canvas.height = innerHeight * DPR;
    canvas.style.width = innerWidth + "px";
    canvas.style.height = innerHeight + "px";
    // градиент туманности — создаём ОДИН раз, не каждый кадр
    nebulaGrad = ctx.createRadialGradient(W/2, H*0.45, 0, W/2, H*0.45, Math.max(W,H)*0.6);
    nebulaGrad.addColorStop(0, "rgba(70,110,255,0.12)");
    nebulaGrad.addColorStop(0.5, "rgba(130,70,255,0.06)");
    nebulaGrad.addColorStop(1, "rgba(0,0,0,0)");
    layoutWord();
    // фоновые буквы пересчитываем под новый размер
    for(const s of bgLetters){ s.x = Math.random()*W; s.y = Math.random()*H; }
  }
  addEventListener("resize", resize);

  const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const rand = (a,b)=>a+Math.random()*(b-a);
  const pick = ()=>ALPHABET[Math.floor(Math.random()*26)];

  /* фоновые буквы-звёзды: БЕЗ shadowBlur — просто цвет + alpha (быстро) */
  const bgLetters = Array.from({length: BG_COUNT}, ()=>({
    ch: pick(), x:0, y:0,
    size: rand(7, 15),
    a: Math.random(), da: rand(0.004, 0.018), dir: Math.random()>0.5?1:-1,
    hue: rand(200, 270)
  }));

  /* метеоры */
  const meteors = [];
  function spawnMeteor(){
    if(meteors.length >= MAX_METEORS) return;
    const angle = rand(Math.PI*0.15, Math.PI*0.35);
    const speed = rand(5, 9);
    const size = rand(16, 26);
    const hue = rand(190, 280);
    meteors.push({
      ch: pick(),
      x: rand(-W*0.2, W*0.9),
      y: rand(-H*0.3, -30),
      vx: Math.cos(angle)*speed,
      vy: Math.sin(angle)*speed,
      size, hue,
      sprite: glowSprite(pick(), size, hue), // кэшируем голову ОДИН раз
      life: 1, decay: rand(0.006, 0.012),
      trail: []
    });
  }
  let lastSpawn = 0;

  /* буквы слова */
  let wordLetters = [], fontSize = 100;
  function layoutWord(){
    fontSize = Math.min(W*0.13, H*0.22, 140);
    ctx.font = `900 ${fontSize}px 'Unbounded', 'Arial Black', sans-serif`;
    const total = ctx.measureText(WORD).width;
    let cx = (W - total)/2;
    const cy = H/2;
    wordLetters = [];
    for(let i=0;i<WORD.length;i++){
      const ch = WORD[i];
      const w = ctx.measureText(ch).width;
      wordLetters.push({
        ch, x: rand(-100, W+100), y: rand(-100, H+100),
        tx: cx, ty: cy, w,
        delay: 400 + i*160,
        arrived: false, burst: 0,
        sprite: null
      });
      cx += w + fontSize*0.04;
    }
  }

  resize();

  const t0 = performance.now();
  function tick(now){
    const t = now - t0;
    ctx.clearRect(0,0,W,H);

    // туманность — готовый градиент, просто fillRect
    ctx.fillStyle = nebulaGrad;
    ctx.fillRect(0,0,W,H);

    ctx.textBaseline = "middle";
    ctx.textAlign = "left";

    /* фоновые звёзды: без теней */
    for(const s of bgLetters){
      s.a += s.da*s.dir;
      if(s.a>1){s.a=1;s.dir=-1}
      if(s.a<0.06){s.a=0.06;s.dir=1}
      ctx.globalAlpha = s.a*0.75;
      ctx.font = `300 ${s.size}px 'Unbounded', sans-serif`;
      ctx.fillStyle = `hsl(${s.hue},90%,80%)`;
      ctx.fillText(s.ch, s.x, s.y);
    }

    /* спавн метеоров */
    if(t < DURATION - 800 && now - lastSpawn > METEOR_RATE){
      lastSpawn = now;
      spawnMeteor();
      if(Math.random()<0.35) spawnMeteor();
    }

    /* метеоры: хвост БЕЗ теней, голова — спрайт */
    for(let i=meteors.length-1;i>=0;i--){
      const m = meteors[i];
      m.trail.push({x:m.x, y:m.y});
      if(m.trail.length>TRAIL_LEN) m.trail.shift();
      m.x += m.vx; m.y += m.vy;
      m.life -= m.decay;

      // хвост — полупрозрачные буквы, без shadowBlur
      for(let j=0;j<m.trail.length;j++){
        const p = m.trail[j];
        const f = j/m.trail.length;
        ctx.globalAlpha = m.life * f * 0.45;
        ctx.font = `${m.size*f*0.85}px 'Unbounded', sans-serif`;
        ctx.fillStyle = `hsl(${m.hue},100%,${60+f*25}%)`;
        ctx.fillText(m.ch, p.x, p.y);
      }

      // голова — кэшированный спрайт (drawImage вместо shadowBlur)
      ctx.globalAlpha = m.life;
      const sp = m.sprite;
      ctx.drawImage(sp, m.x - sp.width/2, m.y - sp.height/2);

      if(m.life<=0 || m.x>W+200 || m.y>H+200) meteors.splice(i,1);
    }

    /* буквы слова */
    ctx.font = `900 ${fontSize}px 'Unbounded', 'Arial Black', sans-serif`;
    for(const L of wordLetters){
      if(t < L.delay) continue;
      const dx = L.tx - L.x, dy = L.ty - L.y;
      if(Math.hypot(dx,dy) > 2){
        L.x += dx*0.09; L.y += dy*0.09;
      } else if(!L.arrived){
        L.arrived = true;
        L.burst = 1;
        // кэшируем светящуюся букву слова ОДИН раз
        L.sprite = glowSprite(L.ch, fontSize, 220);
      }
      ctx.globalAlpha = Math.min(1, (t-L.delay)/300);
      if(L.arrived && L.sprite){
        const sp = L.sprite;
        // лёгкое "дыхание" через масштаб
        const pulse = 1 + Math.sin(t*0.003 + L.tx)*0.02;
        const dw = sp.width*pulse, dh = sp.height*pulse;
        ctx.drawImage(sp, L.x + L.w/2 - dw/2, L.y - dh/2, dw, dh);
      } else {
        ctx.fillStyle = "#fff";
        ctx.fillText(L.ch, L.x, L.y);
      }

      if(L.burst > 0){
        ctx.globalAlpha = L.burst*0.6;
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(L.x + L.w/2, L.y, (1-L.burst)*fontSize + 10, 0, Math.PI*2);
        ctx.stroke();
        L.burst -= 0.03;
      }
    }

    /* финальная вспышка */
    if(t > DURATION - 700){
      ctx.globalAlpha = ((t-(DURATION-700))/700)*0.85;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0,0,W,H);
    }

    if(t < DURATION) requestAnimationFrame(tick);
    else { overlay.style.opacity = "0"; setTimeout(()=>overlay.remove(), 900); }
  }
  requestAnimationFrame(tick);

  overlay.addEventListener("click", ()=>{
    overlay.style.opacity = "0";
    setTimeout(()=>overlay.remove(), 900);
  });
})();