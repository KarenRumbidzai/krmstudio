{
  // header shadow + mobile menu
  const header = document.querySelector('.site-header');
  const onScroll = () => header.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const menu = document.querySelector('.menu');
  const nav = document.getElementById('site-nav');
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') === 'true';
    menu.setAttribute('aria-expanded', String(!open));
    nav.classList.toggle('open', !open);
  });

  // reveal on scroll
  const revealer = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealer.unobserve(e.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => revealer.observe(el));

  // contact form -> emailed by functions/api/contact.js
  const form = document.getElementById('check-form');
  if (form) {
    const need = new URLSearchParams(location.search).get('need');
    if (need) { const box = form.querySelector(`input[data-k="${CSS.escape(need)}"]`); if (box) box.checked = true; }

    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      const d = new FormData(form);
      const needs = d.getAll('need');
      const err = document.getElementById('form-err');
      const ok = ['name', 'business', 'phone', 'country'].every(k => (d.get(k) || '').trim()) && needs.length;
      const showError = msg => { err.textContent = msg; err.hidden = false; };
      err.hidden = true;
      if (!ok) { showError('Please fill in your name, business, phone and country, and pick at least one option.'); return; }
      if (!form.elements.email.checkValidity()) { showError('Please check your email address.'); return; }

      const btn = form.querySelector('button[type="submit"]');
      const done = document.getElementById('form-ok');
      done.hidden = true;
      btn.disabled = true;
      try {
        const res = await fetch(form.action, { method: 'POST', body: d, headers: { Accept: 'application/json' } });
        const body = await res.json();
        if (!body.ok) { showError(body.message); return; }
        document.getElementById('ok-name').textContent = d.get('name');
        done.hidden = false;
        form.reset();
      } catch {
        showError("Sorry, your request didn't send. Please try again, or message us on WhatsApp: +263 77 497 4660.");
      } finally {
        btn.disabled = false;
      }
    });
  }
}
