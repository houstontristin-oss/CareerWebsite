(() => {
  const links = [...document.querySelectorAll('nav a')];
  function markSection() {
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const endLink = location.hash === "#resume" ? links.at(-2) : links.at(-1);
    const current = links.filter(link =>
      document.querySelector(link.hash).getBoundingClientRect().top <= innerHeight * .32
    ).pop() || links[0];
    for (const link of links) {
      if (link === (atEnd ? endLink : current)) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  addEventListener('scroll', markSection, {passive:true});
  addEventListener('hashchange', markSection);

  const sky = document.querySelector('canvas');
  const flight = document.querySelector('#flight');
  const button = document.querySelector('#motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const bg = sky.getContext('2d');
  const ctx = flight.getContext('2d');
  let w, h, x, y, target, frame, last, time = 0;
  let paused = reduced.matches, visible = true;

  // Seeded scenery stays still between wing beats.
  function landscape() {
    w = sky.width = flight.width = Math.round(sky.clientWidth / 2);
    h = sky.height = flight.height = Math.round(sky.clientHeight / 2);
    x = w * .37;
    y = h * .4;
    resetSpine();
    target = null;
    let seed = 49;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const dusk = bg.createLinearGradient(0,0,0,h);
    dusk.addColorStop(0,'#11141e');
    dusk.addColorStop(.68,'#505869');
    dusk.addColorStop(1,'#c2a07f');
    bg.fillStyle = dusk;
    bg.fillRect(0,0,w,h);
    for (let i=0; i<w*.31; i++) {
      const sx = Math.floor(random()*w), sy = Math.floor(random()*h*.68);
      bg.fillStyle = 'rgba(255,239,215,' + (.2+random()*.7) + ')';
      bg.fillRect(sx,sy,1,1);
      if (i%21===0) {
        bg.fillRect(sx-1,sy,3,1);
        bg.fillRect(sx,sy-2,1,5);
      }
    }
    const mx = Math.round(w*.78), my = Math.round(h*.33);
    const halo = bg.createRadialGradient(mx,my,4,mx,my,47);
    halo.addColorStop(0,'#ffddaa44');
    halo.addColorStop(1,'#ffddaa00');
    bg.fillStyle = halo;
    bg.fillRect(mx-48,my-48,96,96);
    bg.fillStyle = '#ffe6bc';
    for(let j=-10;j<=10;j++) {
      const radius = Math.round(Math.sqrt(104-j*j));
      bg.fillRect(mx-radius,my+j,radius*2+1,1);
    }
    ['#414657','#333847','#272b36','#191a1d'].forEach((color,k) => {
      bg.fillStyle = color;
      let noise=0;
      for(let i=0;i<w;i++) {
        noise = noise*.91 + random()-.5;
        const ridge = Math.round(h*(.62+k*.1+.073*Math.sin(i/39+2*k)+.044*Math.sin(i/16+k)+.019*Math.sin(i/5))+noise);
        bg.fillRect(i,ridge,1,h);
        if(k>=2 && random()<.26) {
          const size = Math.round((.25+random())*(k===3?15:7));
          for(let j=0;j<size;j++) {
            const r = Math.floor(j*.21*(j%4===0?.6:1));
            bg.fillRect(i-r,ridge-size+j,1+r*2,1);
          }
        }
      }
    });
    bg.fillRect(0,h-2,w,2);
    paint();
    markSection();
  }

  const head = [
    ' ss    s',
    ' ggs  gs',
    '  gbbsgbss',
    'gbbbbbbbbg',
    'bbbbbbbyybbsss',
    'bbbbbbbbbbbbbb',
    'ggbbbbgggggb',
    'gggbbb'
  ];
  const wing = [
    '               ss',
    '            ssggb',
    '         ssggbbb',
    '       sggbbbbgb',
    '     sggbbbg ggb',
    '   sggbbggggggbb',
    '  sgbbggggbbgbbb',
    ' sgbgggbbbgggbbb',
    ' gbgbbbgggggbbb',
    ' bbbggggbbbbbgb',
    ' bggbbbbgggggb',
    ' bbbggggggggb',
    ' bbggg   ggbb',
    ' bg       gb',
    ' b         b'
  ].map(row => row.replace('g g','ggg'));
  const ink = {b:'#080910',g:'#505969',s:'#a4acb8',y:'#ffcf69'};
  function pixels(rows, ox, oy) {
    rows.forEach((row,j) => [...row].forEach((pixel,i) => {
      if (!ink[pixel]) return;
      ctx.fillStyle = ink[pixel];
      ctx.fillRect(ox+i,oy+j,1,1);
    }));
  }
  // Each joint trails the previous one at a fixed distance. Limit curvature
  // so a quick reversal turns the neck instead of folding it in half.
  const joints = Array.from({length: 25}, () => ({x:0, y:0}));
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  let heading, speed, bank;

  function resetSpine() {
    heading = speed = bank = 0;
    joints.forEach((p,i) => {
      p.x = x - i*2;
      p.y = y;
    });
  }

  function advance(dt) {
    time += dt;
    const tx = target?.x ?? w*(.5+.35*Math.sin(time*.36-.36));
    const ty = target?.y ?? h*(.41+.11*Math.sin(time*1.5));
    const distance = Math.hypot(tx-x,ty-y);
    const error = wrap(Math.atan2(ty-y,tx-x)-heading);
    const turn = distance > 2 ? clamp(error*9,-7,7) : 0;
    heading = wrap(heading+turn*dt);
    bank += (turn/7-bank)*(1-Math.exp(-dt*8));
    const cruise = distance < 2 ? 0 : Math.min(330, w*.65, distance*6);
    speed += (cruise*Math.max(.18,Math.cos(error))-speed)*(1-Math.exp(-dt*14));
    x = clamp(x+Math.cos(heading)*speed*dt,12,w-12);
    y = clamp(y+Math.sin(heading)*speed*dt,12,h-12);
    joints[0].x = x;
    joints[0].y = y;
    let angle = heading;
    for (let i=1;i<joints.length;i++) {
      const prev = joints[i-1], p = joints[i];
      const trailing = Math.atan2(prev.y-p.y,prev.x-p.x);
      angle += clamp(wrap(trailing-angle),-.24,.24);
      p.x = prev.x-2*Math.cos(angle);
      p.y = prev.y-2*Math.sin(angle);
    }
  }

  function paint() {
    ctx.clearRect(0,0,w,h);
    // A traveling wave keeps the tip moving even when the cursor rests.
    const spine = joints.map((p,i) => {
      const a = joints[Math.max(0,i-1)], b = joints[Math.min(i+1,joints.length-1)];
      const angle = Math.atan2(a.y-b.y,a.x-b.x);
      const wave = (.65+i*.17)*Math.sin(time*5-i*.36);
      return {x:p.x-wave*Math.sin(angle), y:p.y+wave*Math.cos(angle), angle};
    });
    const shoulder = spine[5];
    const facing = Math.cos(shoulder.angle)<0 ? -1 : 1;
    function flap(far) {
      ctx.save();
      ctx.translate(Math.round(shoulder.x),Math.round(shoulder.y));
      ctx.rotate(shoulder.angle);
      ctx.scale(1,facing);
      ctx.rotate(bank*.3);
      ctx.globalAlpha = far ? .63 : 1;
      ctx.scale(far ? -.68 : -1, .38+.7*Math.cos(time*6+(far ? .55 : 0)));
      pixels(wing,far ? -7 : -1,-15);
      ctx.restore();
    }
    flap(true);
    for (let i=spine.length-1;i>0;i--) {
      const a = spine[i], b = spine[i-1];
      const radius = i<6 ? 2+i*.3 : 3.8-(i-6)*.18;
      // Stamp overlapping pixel discs along the segment, including the thin tip.
      const steps = Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)) || 1;
      for (let j=0;j<=steps;j++) {
        const px = Math.round(a.x+(b.x-a.x)*j/steps);
        const py = Math.round(a.y+(b.y-a.y)*j/steps);
        const r = Math.round(radius);
        ctx.fillStyle = ink.b;
        ctx.fillRect(px-r,py-r,2*r+1,2*r+1);
        ctx.fillStyle = ink.g;
        ctx.fillRect(px,py+r,1,1);
        if (j===0 && i%3===0 && i<21) {
          ctx.fillRect(px,py-r-1,2,2);
          ctx.fillStyle = ink.s;
          ctx.fillRect(px,py-r-2,1,1);
        }
      }
    }
    flap(false);
    ctx.save();
    ctx.translate(Math.round(spine[0].x),Math.round(spine[0].y));
    ctx.rotate(heading);
    ctx.scale(1,Math.cos(heading)<0 ? -1 : 1);
    pixels(head,-5,-5);
    ctx.restore();
  }

  function tick(now) {
    const dt = Math.min((now-last)/1000,.05);
    last = now;
    // Keep fast pointer motion stable even on slower displays.
    const steps = Math.max(1,Math.ceil(dt*180));
    for (let i=0;i<steps;i++) advance(dt/steps);
    paint();
    frame = requestAnimationFrame(tick);
  }
  function playback() {
    cancelAnimationFrame(frame);
    button.hidden = false;
    button.textContent = paused ? 'Play flight' : 'Pause flight';
    if (!paused && visible && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function clearLight() {
    document.body.style.removeProperty('--x');
    target = null;
  }
  document.addEventListener('pointermove', e => {
    if (e.pointerType==='touch') return;
    if (!reduced.matches) {
      document.body.style.setProperty('--x',e.clientX+'px');
      document.body.style.setProperty('--y',e.clientY+'px');
    }
    target = e.target === flight ? {
      x: Math.max(20,Math.min(w-20,e.offsetX/2)),
      y: Math.max(18,Math.min(h-18,e.offsetY/2))
    } : null;
  });
  flight.addEventListener('pointerleave', () => target=null);
  document.documentElement.addEventListener('pointerleave',clearLight);
  addEventListener('blur',clearLight);
  button.onclick = () => { paused = !paused; playback(); };
  reduced.onchange = () => { paused = reduced.matches; clearLight(); playback(); };
  document.addEventListener('visibilitychange',playback);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    playback();
  }).observe(sky);
  addEventListener('resize',landscape);
  landscape();
  playback();
})();
