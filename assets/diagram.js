// Homepage hero diagram: a small living solar system around "Your data".
// Hover, tap, focus or drag a system to light it up. Without JS it is a static picture.
{
  const root = document.querySelector('.diagram');
  const svg = root.querySelector('svg');
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const caption = document.getElementById('diagram-caption');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const SIZE = 480, C = 240, TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const wires = svg.querySelectorAll('.wires path');
  const nodes = [...svg.querySelectorAll('.node')].map((el, i) => {
    const [hx, hy] = el.dataset.at.split(' ').map(Number);
    return { el, wire: wires[i], hx, hy, x: hx, y: hy, vx: 0, vy: 0, phase: i * 1.7, cx: C, cy: C };
  });
  const gyros = [...svg.querySelectorAll('.gyro')];
  const stars = Array.from({ length: 80 }, () => ({ x: rand(0, SIZE), y: rand(0, SIZE), r: rand(.4, 1.5), p: rand(0, TAU), depth: rand(4, 16) }));
  let comets = [], sparks = [], ripples = [];
  let pointer = null, drag = null, active = null, lastAuto = 0, last = 0, raf = 0, visible = false;
  let px = 0, py = 0; // smoothed parallax

  const toLocal = e => {
    const r = svg.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * SIZE, y: (e.clientY - r.top) / r.height * SIZE };
  };

  const fit = () => {
    const w = Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 2));
    if (!w) return;
    canvas.width = canvas.height = w;
    if (!raf) draw(0);
  };

  const launch = (node, inbound, onward) => comets.push({ node, inbound, onward, t: 0, trail: [] });

  const burst = (x, y, n) => {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = rand(40, 150);
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 });
    }
  };

  const activate = node => {
    if (active === node) return;
    active?.el.classList.remove('hot'); active?.wire.classList.remove('hot');
    active = node;
    node.el.classList.add('hot'); node.wire.classList.add('hot');
    caption.textContent = node.el.dataset.says;
  };

  const fire = node => {
    activate(node);
    if (calm.matches) return;
    burst(node.x, node.y, 18);
    launch(node, true, 'all');
  };

  nodes.forEach(node => {
    const { el } = node;
    el.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch' && !drag) activate(node); });
    el.addEventListener('focus', () => activate(node));
    el.addEventListener('click', () => fire(node));
    el.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fire(node); }
    });
    // Drag with a mouse or pen only, so touch can still scroll the page.
    el.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch' || e.button || calm.matches) return;
      const p = toLocal(e);
      drag = { node, dx: node.x - p.x, dy: node.y - p.y };
      el.setPointerCapture(e.pointerId);
    });
    const drop = () => { drag = null; };
    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', drop);
    el.addEventListener('lostpointercapture', drop);
  });
  root.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') pointer = toLocal(e); });
  root.addEventListener('pointerleave', () => { pointer = null; });

  // Point on a node's curved wire; t=0 at the node, t=1 at the core.
  const along = (n, t) => {
    const u = 1 - t;
    return { x: u * u * n.x + 2 * u * t * n.cx + t * t * C, y: u * u * n.y + 2 * u * t * n.cy + t * t * C };
  };

  const step = (dt, time) => {
    px += ((pointer ? (pointer.x - C) / C : 0) - px) * Math.min(1, dt * 4);
    py += ((pointer ? (pointer.y - C) / C : 0) - py) * Math.min(1, dt * 4);

    nodes.forEach(n => {
      let tx = n.hx + Math.cos(time * .6 + n.phase) * 5 + px * 5;
      let ty = n.hy + Math.sin(time * .8 + n.phase) * 7 + py * 5;
      let k = 60;
      if (drag?.node === n && pointer) { tx = pointer.x + drag.dx; ty = pointer.y + drag.dy; k = 260; }
      n.vx += (tx - n.x) * k * dt; n.vy += (ty - n.y) * k * dt;
      const damp = Math.exp(-(k > 100 ? 18 : 4) * dt); // loose spring: it wobbles home when dropped
      n.vx *= damp; n.vy *= damp;
      n.x = clamp(n.x + n.vx * dt, 80, SIZE - 80); n.y = clamp(n.y + n.vy * dt, 26, SIZE - 26);
      n.el.setAttribute('transform', `translate(${n.x.toFixed(1)} ${n.y.toFixed(1)})`);

      const dx = C - n.x, dy = C - n.y, len = Math.hypot(dx, dy) || 1;
      const bend = 24 + Math.sin(time + n.phase) * 14;
      n.cx = (n.x + C) / 2 - dy / len * bend - n.vx * .12;
      n.cy = (n.y + C) / 2 + dx / len * bend - n.vy * .12;
      n.wire.setAttribute('d', `M${n.x.toFixed(1)} ${n.y.toFixed(1)}Q${n.cx.toFixed(1)} ${n.cy.toFixed(1)} ${C} ${C}`);
    });

    gyros.forEach((g, i) => {
      g.setAttribute('rx', (104 + i * 14) * (.25 + .75 * Math.abs(Math.cos(time * (.35 + i * .12) + i))));
      g.setAttribute('transform', `rotate(${(time * (i % 2 ? -14 : 10) + i * 60).toFixed(1)} ${C} ${C})`);
    });

    if (time - lastAuto > 1.1) {
      lastAuto = time;
      launch(nodes[Math.floor(Math.random() * nodes.length)], true, 'one');
    }

    const arrivals = [];
    comets = comets.filter(c => {
      c.t += dt * 1.1;
      const p = along(c.node, c.inbound ? c.t : 1 - c.t);
      c.trail.push(p); if (c.trail.length > 16) c.trail.shift();
      if (c.t < 1) return true;
      arrivals.push(c);
      return false;
    });
    arrivals.forEach(c => {
      if (!c.inbound) { burst(c.node.x, c.node.y, 5); return; }
      const others = nodes.filter(n => n !== c.node);
      if (c.onward === 'all') { ripples.push({ r: 66, life: 1 }); others.forEach(n => launch(n, false)); }
      else launch(others[Math.floor(Math.random() * others.length)], false);
    });
    sparks = sparks.filter(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= .96; s.vy *= .96; return (s.life -= dt * 1.5) > 0; });
    ripples = ripples.filter(r => { r.r += 170 * dt; return (r.life -= dt * .9) > 0; });
  };

  const dot = (x, y, r, color, alpha) => {
    ctx.globalAlpha = alpha; ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  };

  function draw(time) {
    const s = canvas.width / SIZE;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.clearRect(0, 0, SIZE, SIZE);
    stars.forEach(p => dot(p.x - px * p.depth, p.y - py * p.depth, p.r, '#F3F0E8', .3 + .3 * Math.sin(time * 1.4 + p.p)));
    ripples.forEach(r => {
      ctx.globalAlpha = r.life * .7; ctx.strokeStyle = '#B89B70'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(C, C, r.r, 0, TAU); ctx.stroke();
    });
    comets.forEach(c => c.trail.forEach((p, i) => {
      const f = (i + 1) / c.trail.length;
      dot(p.x, p.y, .6 + f * 2.6, f === 1 ? '#F3F0E8' : '#B89B70', f * f);
    }));
    sparks.forEach(p => dot(p.x, p.y, 1.8 * p.life, '#D9C39E', p.life));
    ctx.globalAlpha = 1;
  }

  const frame = now => {
    const dt = Math.min((now - last) / 1000, 1 / 30); last = now;
    step(dt, now / 1000); draw(now / 1000);
    raf = requestAnimationFrame(frame);
  };
  const sync = () => {
    const run = visible && !calm.matches;
    if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  };

  new ResizeObserver(fit).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(root);
  calm.addEventListener('change', sync);
}
