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
  let w, h, x, y, target, frame, last, time = 0, direction = 1;
  let paused = reduced.matches, visible = true;

  // Seeded scenery stays still between wing beats.
  function landscape() {
    w = sky.width = flight.width = Math.round(sky.clientWidth / 2);
    h = sky.height = flight.height = Math.round(sky.clientHeight / 2);
    x = w * .37;
    y = h * .4;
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

  // Original pixel sprite. Wings hinge behind the shoulders.
  const body = [
    '                          ss    s',
    '                          ggs  gs',
    '                        s gbbsgbss',
    '                       ggbbbbbbbbg',
    '                     s  bbbbbbyybbsss',
    '                  s  gbgbbbbbbbbbbbbb',
    '               s  gbbbbbggbbbbgggggb',
    ' b           s gbbbbbbbbgggbbb',
    ' bb        sgbbbbbbbbbbbggggb',
    '  gbbs  sgbbbbbbbbbbbbbgggg',
    '   gbbbbbbbbggbbbbgggggbbb',
    '     gggggg  bbbggggg   bbg',
    '            bb  bb       b',
    '           bbg   bbg'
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
  function paint() {
    ctx.clearRect(0,0,w,h);
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y));
    ctx.scale(direction,1);
    ctx.save();
    ctx.translate(3,1);
    ctx.scale(-1,.46+.69*Math.cos(time*6));
    pixels(wing,-1,-15);
    ctx.restore();
    pixels(body,-19,-7);
    ctx.restore();
  }
  function tick(now) {
    const dt = Math.min((now-last)/1000,.05);
    last = now;
    time += dt;
    const tx = target?.x ?? w*(.5+.37*Math.sin(time*.36-.36));
    const ty = target?.y ?? h*(.4+.09*Math.sin(time*1.5));
    if(Math.abs(tx-x)>2) direction = Math.sign(tx-x);
    const follow = 1-Math.exp(-dt*5);
    x += (tx-x)*follow;
    y += (ty-y)*follow;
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
      y: Math.max(17,Math.min(h-9,e.offsetY/2))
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
