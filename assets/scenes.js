// Before/after diagrams (.scene). They start in the "before" state, then settle into
// "after" when scrolled into view. Without JS they simply show "after".
document.querySelectorAll('.scene').forEach(scene => {
  const cap = scene.querySelector('.scene-cap');
  const btn = scene.querySelector('button');
  const show = before => {
    scene.classList.toggle('before', before);
    if (!btn) return;
    cap.textContent = before ? cap.dataset.before : cap.dataset.after;
    btn.textContent = before ? 'See after' : 'See before';
  };
  let timer;
  show(true);
  if (btn) {
    btn.hidden = false;
    btn.addEventListener('click', () => { clearTimeout(timer); io.disconnect(); show(!scene.classList.contains('before')); });
  }
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    timer = setTimeout(() => show(false), 1400);
  }, { threshold: .5 });
  io.observe(scene);
});
