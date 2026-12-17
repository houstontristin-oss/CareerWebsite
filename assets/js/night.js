(() => {
  const sky = document.querySelector('header canvas');
  const flight = document.querySelector('#flight');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const bg = sky.getContext('2d');
  const ctx = flight.getContext('2d');
  let w, h, x, y, target, frame, last, time = 0;
  let visible = true;

  // Keep the rear ridges cached and give only the nearest trees flexible crowns.
  const trees = [];
  function wind(dt) {
    const vx = speed*Math.cos(heading);
    for (const tree of trees) {
      const dx = (tree.base-x)/48;
      const dy = (tree.ridge-tree.size-y)/36;
      const gust = Math.exp(-dx*dx-dy*dy)*Math.max(-1,Math.min(1,vx/130));
      // Damped spring with a fixed trunk. Tall trees respond more strongly.
      tree.velocity += (115*(gust*tree.size*.48-tree.bend)-12*tree.velocity)*dt;
      tree.bend += tree.velocity*dt;
    }
  }
  function paintTrees() {
    ctx.fillStyle = '#191a1d';
    for (const {base,ridge,size,bend} of trees) {
      for (let j=0;j<size;j++) {
        const radius = Math.floor(j*.21*(j%4===0 ? .6 : 1));
        const offset = Math.round(bend*(1-j/size)**2*2)/2;
        ctx.fillRect(base+offset-radius,ridge-size+j,2*radius+1,1);
      }
    }
  }
  function landscape() {
    w = sky.width = Math.round(sky.clientWidth / 2);
    h = sky.height = Math.round(sky.clientHeight / 2);
    flight.width = w*2;
    flight.height = h*2;
    ctx.setTransform(2,0,0,2,0,0);
    x = w * .37;
    y = h * .4;
    resetSpine();
    target = null;
    const mirror = document.querySelector('#mirror');
    mirror.width = w;
    mirror.height = h;
    trees.length = 0;
    drawScenery(bg, true);
    drawScenery(mirror.getContext('2d'), false);
    paint();
  }

  // Reuse the same seed for both ridgelines. Only the header gets moonlight.
  function drawScenery(bg, moonlit) {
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
    if (moonlit) {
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
          if (moonlit && k===3) {
            trees.push({base:i,ridge,size,bend:0,velocity:0});
            continue;
          }
          for(let j=0;j<size;j++) {
            const r = Math.floor(j*.21*(j%4===0?.6:1));
            bg.fillRect(i-r,ridge-size+j,1+r*2,1);
          }
        }
      }
    });
    bg.fillRect(0,h-2,w,2);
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
  const joints = Array.from({length: 31}, () => ({x:0, y:0}));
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
      const bend = i<9 ? .135 : .21;
      angle += clamp(wrap(trailing-angle),-bend,bend);
      p.x = prev.x-2*Math.cos(angle);
      p.y = prev.y-2*Math.sin(angle);
    }
  }

  // Draw the body as a single tapered ribbon. Both edges share the
  // same smoothed tangent, so the chest stays continuous in a turn.
  function paint() {
    ctx.clearRect(0,0,w,h);
    paintTrees();
    const spine = joints.map((p,i) => {
      const a=joints[Math.max(0,i-2)], b=joints[Math.min(i+2,joints.length-1)];
      const angle=Math.atan2(a.y-b.y,a.x-b.x);
      const wave=(.6+i*.135)*Math.sin(time*4.2-i*.32);
      const r=1.55+1.28*Math.exp(-(((i-7)/3.2)**2))+.72*Math.exp(-(((i-14)/2.7)**2));
      return {x:p.x-wave*Math.sin(angle),y:p.y+wave*Math.cos(angle),
              r:r*Math.min(1,(joints.length-i)/14)};
    });
    for (const [i,p] of spine.entries()) {
      const a=spine[Math.max(0,i-2)], b=spine[Math.min(i+2,spine.length-1)];
      p.angle=Math.atan2(a.y-b.y,a.x-b.x);
      p.nx=-Math.sin(p.angle);
      p.ny=Math.cos(p.angle);
    }
    // Keep the silhouette upright. Foreshorten the wings through vertical turns.
    const lift = Math.tanh(3*Math.cos(spine[7].angle));
    const side = lift<0 ? -1 : 1;
    const point = (p,d) => [p.x+p.nx*d,p.y+p.ny*d];
    function edge(sign,offset=1) {
      const points=spine.map(p=>point(p,sign*p.r*offset));
      if(sign<0) points.reverse();
      ctx.lineTo(...points[0]);
      for(let i=1;i<points.length-1;i++){
        const [ax,ay]=points[i],[bx,by]=points[i+1];
        ctx.quadraticCurveTo(ax,ay,(ax+bx)/2,(ay+by)/2);
      }
      ctx.lineTo(...points.at(-1));
    }
    function limb(i,far) {
      const p=spine[i];
      const swing=Math.sin(time*3+i+(far?Math.PI:0));
      ctx.save();
      ctx.translate(p.x,p.y);
      ctx.rotate(p.angle);
      ctx.scale(1,side);
      ctx.translate(far?1.9:-1.2,0);
      ctx.strokeStyle=far?'#202637':'#0c101a';
      ctx.lineWidth=1.45;
      ctx.beginPath();
      ctx.moveTo(0,0);
      ctx.lineTo(i<10 ? .8 : -1.6,3.3);
      ctx.lineTo((far?-.9:-1.7)+swing*.55,5.1);
      ctx.lineTo(-.7+swing*.55,6.4);
      ctx.lineTo(.5+swing*.55,6.15);
      ctx.stroke();
      ctx.restore();
    }
    function wing(far) {
      const p=spine[far?6:7];
      const beat=Math.sin(time*4.3+(far ? .24:0));
      ctx.save();
      ctx.translate(p.x,p.y);
      ctx.rotate(p.angle+bank*.13);
      ctx.scale(far ? .84 : 1,lift*(far ? 1.1 : 1));
      ctx.translate(far?2.6:0,-1.6);
      const reach=far?13:16, height=12+beat*3.4;
      ctx.beginPath();
      ctx.moveTo(0,1);
      ctx.quadraticCurveTo(1,-7,-3,-height*.76);
      ctx.quadraticCurveTo(-8,-height-1,-reach,-height);
      ctx.quadraticCurveTo(-reach+3,-height+3,-reach+1,-height*.46);
      ctx.quadraticCurveTo(-10,-height*.65,-10,-3);
      ctx.quadraticCurveTo(-6,-5,-5,-.6);
      ctx.closePath();
      ctx.fillStyle=far?'#32394a':'#111625';
      ctx.fill();
      ctx.strokeStyle=far?'#697384':'#99a6b7';
      ctx.lineWidth=.65;
      ctx.beginPath();
      ctx.moveTo(0,0);
      ctx.quadraticCurveTo(1,-7,-3,-height*.76);
      ctx.quadraticCurveTo(-8,-height-1,-reach,-height);
      ctx.stroke();
      ctx.strokeStyle='#535e74';
      for(const [u,v] of [[-reach+1,-height*.46],[-10,-3],[-5,-.6]]){
        ctx.beginPath();
        ctx.moveTo(-3,-height*.76);
        ctx.quadraticCurveTo(u*.88,-height*.74,u,v);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.lineJoin=ctx.lineCap='round';
    wing(true);
    limb(7,true);
    limb(14,true);
    for(let i=4;i<24;i+=2){
      const p=spine[i];
      ctx.beginPath();
      ctx.moveTo(...point(spine[i-1],-side*p.r*.72));
      ctx.lineTo(...point(spine[i+1],-side*(p.r+1.45)));
      ctx.lineTo(...point(spine[i+1],-side*p.r*.64));
      ctx.fillStyle='#8994a8';
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(...point(spine[0],spine[0].r));
    edge(1,1);
    edge(-1,1);
    ctx.closePath();
    ctx.fillStyle='#090d17';
    ctx.fill();
    ctx.beginPath();
    edge(side,.81);
    ctx.strokeStyle='#68748a';
    ctx.lineWidth=.58;
    ctx.stroke();
    limb(7,false);
    limb(14,false);
    wing(false);
    const nose=spine[0];
    ctx.save();
    ctx.translate(nose.x,nose.y);
    ctx.rotate(nose.angle);
    ctx.scale(.77,Math.cos(nose.angle)<0?-.77:.77);
    pixels(head,-5,-5);
    ctx.restore();
  }

  function tick(now) {
    // Let the sky idle at about 30 fps and respond at up to 60 fps.
    if (now - last < (target ? 1000/60 : 1000/30) - 1) {
      frame = requestAnimationFrame(tick);
      return;
    }
    const dt = Math.min((now-last)/1000,.05);
    last = now;
    // Keep fast pointer motion stable even on slower displays.
    const steps = Math.max(1,Math.ceil(dt*180));
    for (let i=0;i<steps;i++) {
      advance(dt/steps);
      wind(dt/steps);
    }
    paint();
    frame = requestAnimationFrame(tick);
  }
  function playback() {
    cancelAnimationFrame(frame);
    if (!reduced.matches && visible && !document.hidden) {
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
  reduced.onchange = () => { clearLight(); playback(); };
  document.addEventListener('visibilitychange',playback);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    playback();
  }).observe(sky);
  addEventListener('resize',landscape);
  landscape();
  playback();
})();
