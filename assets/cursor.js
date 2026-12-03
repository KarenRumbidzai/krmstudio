// Cursor effects. Pick one: 'rocket', 'comet', 'orbit', 'constellation' or 'off'.
// To preview another, add ?cursor=comet to any page address (remembered until the tab closes).
{
  const DEFAULT = 'rocket';
  const STYLES = ['rocket', 'comet', 'orbit', 'constellation', 'off'];

  let style = DEFAULT;
  try {
    const asked = new URLSearchParams(location.search).get('cursor');
    if (STYLES.includes(asked)) sessionStorage.setItem('cursor', asked);
    const saved = sessionStorage.getItem('cursor');
    if (STYLES.includes(saved)) style = saved;
  } catch { /* storage blocked: use the default */ }

  // Mouse users only, and never for people who prefer reduced motion.
  const allowed = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  if (style !== 'off' && allowed.matches) {
    const HOT = 'a, button, summary, .chk, [role="button"]';
    const REPLACES = style === 'rocket' || style === 'orbit'; // these hide the normal pointer over links
    const GOLD = '#B89B70', LIGHT = '#E6D3B1', NAVY = '#101D2C', TAU = Math.PI * 2;
    const rand = (a, b) => a + Math.random() * (b - a);

    const canvas = document.createElement('canvas');
    canvas.className = 'cursor-fx';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.append(canvas);
    const ctx = canvas.getContext('2d');
    const fit = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      canvas.width = innerWidth * d; canvas.height = innerHeight * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    addEventListener('resize', fit); fit();

    let x = 0, y = 0, hot = false, lean = 0, grow = 0, raf = 0, last = 0;
    let bits = [], rings = [], stars = [], launched = null;

    const setHot = v => {
      hot = v;
      document.documentElement.classList.toggle('cursor-hidden', v && REPLACES);
    };
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const spray = (n, speed, px = x, py = y) => {
      for (let i = 0; i < n; i++) {
        const a = rand(0, TAU), v = rand(speed * .3, speed);
        bits.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rand(1.2, 3), life: 1 });
      }
    };

    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const dx = e.clientX - x, dy = e.clientY - y, moved = Math.hypot(dx, dy);
      x = e.clientX; y = e.clientY;
      setHot(!!e.target.closest?.(HOT));
      lean = Math.max(-.6, Math.min(.6, lean + dx * .012));
      if (style === 'comet' && moved < 300) {
        for (let i = 0; i < Math.min(6, moved / 5); i++) {
          const t = Math.random();
          bits.push({ x: x - dx * t, y: y - dy * t, vx: rand(-8, 8), vy: rand(-8, 8), r: rand(1, hot ? 3.4 : 2.2), life: .8 });
        }
      }
      const s = stars[stars.length - 1];
      if (style === 'constellation' && (!s || Math.hypot(s.x - x, s.y - y) > 38)) stars.push({ x, y, life: 1 });
      wake();
    }, { passive: true });

    addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch') return;
      if (style === 'rocket' && hot) { launched = { x, y, v: 120 }; spray(22, 170, x + 14, y + 26); }
      else if (style === 'orbit') rings.push({ x, y, r: 8, life: 1 });
      else if (style === 'constellation') {
        for (let i = 0; i < 6; i++) stars.push({ x: x + Math.cos(i / 6 * TAU) * 34, y: y + Math.sin(i / 6 * TAU) * 34, life: 1 });
      } else spray(style === 'comet' ? 26 : 12, 170);
      wake();
    }, { passive: true });

    const rest = () => { setHot(false); bits = []; rings = []; stars = []; launched = null; grow = 0; wake(); };
    document.documentElement.addEventListener('pointerleave', rest);
    addEventListener('pageshow', e => { if (e.persisted) rest(); });

    const dot = (px, py, r, color, alpha) => {
      ctx.globalAlpha = Math.max(0, alpha); ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(px, py, Math.max(0, r), 0, TAU); ctx.fill();
    };
    const ring = (px, py, r, alpha) => {
      ctx.globalAlpha = Math.max(0, alpha); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.stroke();
    };

    // Drawn pointing up with its nose at (0,0), so the nose is exactly where you click.
    const rocket = (px, py, angle, size, flame) => {
      ctx.save();
      ctx.translate(px, py); ctx.rotate(angle); ctx.scale(size, size);
      ctx.globalAlpha = 1; ctx.lineWidth = 1.4; ctx.strokeStyle = '#F3F0E8'; ctx.lineJoin = 'round';
      ctx.fillStyle = LIGHT;
      ctx.beginPath(); ctx.moveTo(-4, 29); ctx.quadraticCurveTo(0, 34 + flame * 2, 0, 34 + flame); ctx.quadraticCurveTo(0, 34, 4, 29); ctx.fill();
      ctx.fillStyle = GOLD;
      ctx.beginPath(); ctx.moveTo(-6, 17); ctx.lineTo(-12, 29); ctx.lineTo(-5, 27); ctx.lineTo(5, 27); ctx.lineTo(12, 29); ctx.lineTo(6, 17); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = NAVY;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(9, 8, 8, 20, 5, 29); ctx.lineTo(-5, 29); ctx.bezierCurveTo(-8, 20, -9, 8, 0, 0); ctx.fill(); ctx.stroke();
      ctx.restore();
      dot(px - Math.sin(angle) * 13 * size, py + Math.cos(angle) * 13 * size, 2.8 * size, LIGHT, 1);
    };

    function frame(now) {
      const dt = Math.min((now - last) / 1000, 1 / 30), t = now / 1000; last = now;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      grow += ((hot ? 1 : 0) - grow) * Math.min(1, dt * 14);
      lean *= Math.exp(-5 * dt);

      bits = bits.filter(b => { b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= .96; b.vy *= .96; return (b.life -= dt * 1.7) > 0; });
      bits.forEach(b => dot(b.x, b.y, b.r * b.life, GOLD, b.life));
      rings = rings.filter(r => { r.r += 130 * dt; return (r.life -= dt * 1.8) > 0; });
      rings.forEach(r => ring(r.x, r.y, r.r, r.life));

      if (style === 'rocket') {
        if (launched) {
          launched.v += 1900 * dt; launched.y -= launched.v * dt;
          bits.push({ x: launched.x + rand(-4, 4), y: launched.y + 36, vx: rand(-25, 25), vy: rand(40, 120), r: rand(1.5, 3.5), life: 1 });
          rocket(launched.x, launched.y, 0, 1.1, 20 + rand(0, 8));
          if (launched.y < -60) { launched = null; grow = 0; }
        } else if (hot && grow > .05) {
          const a = -.5 + lean;
          rocket(x, y, a, .5 + grow * .6, 8 + rand(0, 6));
          if (Math.random() < .5) bits.push({ x: x - Math.sin(a) * 42, y: y + Math.cos(a) * 42, vx: -Math.sin(a) * 60 + rand(-12, 12), vy: Math.cos(a) * 60 + rand(-12, 12), r: rand(1, 2.4), life: .7 });
        }
      } else if (style === 'orbit' && hot) {
        dot(x, y, 4, GOLD, 1);
        ring(x, y, 10 + grow * 10, .9);
        for (let i = 0; i < 3; i++) dot(x + Math.cos(t * 5 + i / 3 * TAU) * (10 + grow * 10), y + Math.sin(t * 5 + i / 3 * TAU) * (10 + grow * 10), 3, GOLD, 1);
      } else if (style === 'comet' && hot) {
        ring(x, y, 12 + grow * 8 + Math.sin(t * 6) * 2, grow * .8);
      } else if (style === 'constellation') {
        stars = stars.filter(s => (s.life -= dt * .8) > 0);
        stars.forEach((s, i) => {
          if (i) {
            ctx.globalAlpha = s.life * .6; ctx.strokeStyle = GOLD; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(stars[i - 1].x, stars[i - 1].y); ctx.lineTo(s.x, s.y); ctx.stroke();
          }
          dot(s.x, s.y, 2.6, GOLD, s.life);
        });
        if (hot) ring(x, y, 12 + grow * 8, grow * .8);
      }
      ctx.globalAlpha = 1;

      const busy = hot || launched || bits.length || rings.length || stars.length;
      raf = busy ? requestAnimationFrame(frame) : 0;
      if (!busy) ctx.clearRect(0, 0, innerWidth, innerHeight);
    }
  }
}
