// Кофейня «Пенка» — скрипты: меню, плавная прокрутка, подсветка раздела, галерея, форма
(function () {
  const header = document.getElementById('header');
  const nav = document.getElementById('nav');
  const burger = document.getElementById('burger');
  const links = [...nav.querySelectorAll('a[href^="#"]')];

  // Шапка темнеет при прокрутке
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Мобильное меню
  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    header.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { setMenu(false); closeLightbox(); } });

  // Плавная прокрутка ко всем якорям (с учётом высоты шапки)
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const target = id.length > 1 && document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      setMenu(false);
      const top = id === '#home' ? 0 : target.getBoundingClientRect().top + window.scrollY - header.offsetHeight + 1;
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
      history.replaceState(null, '', id);
    });
  });

  // Подсветка текущего раздела в меню
  const sections = links.map((l) => document.querySelector(l.getAttribute('href'))).filter(Boolean);
  const spy = () => {
    const y = window.scrollY + window.innerHeight * 0.35;
    let current = sections[0];
    sections.forEach((s) => { if (s.offsetTop <= y) current = s; });
    // раздел «Меню» не в навигации — пока он на экране, подсвечиваем «О нас»
    links.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === '#' + current.id));
  };
  spy();
  window.addEventListener('scroll', spy, { passive: true });

  // Галерея: открыть фото крупно
  const lb = document.getElementById('lightbox');
  const lbImg = lb.querySelector('img');
  let lastShot = null;
  function closeLightbox() {
    if (lb.hidden) return;
    lb.hidden = true;
    document.body.style.overflow = '';
    if (lastShot) lastShot.focus();
  }
  document.querySelectorAll('.shot').forEach((btn) => {
    btn.addEventListener('click', () => {
      lastShot = btn;
      const img = btn.querySelector('img');
      lbImg.src = btn.dataset.full;
      lbImg.alt = img.alt;
      lb.hidden = false;
      document.body.style.overflow = 'hidden';
      lb.querySelector('.lightbox__close').focus();
    });
  });
  lb.addEventListener('click', (e) => { if (e.target !== lbImg) closeLightbox(); });

  // Форма обратной связи: проверка полей и отправка
  const form = document.getElementById('form');
  const status = document.getElementById('form-status');
  const fields = {
    name: { el: form.querySelector('#f-name'), err: form.querySelector('#e-name'),
      check: (v) => v.trim().length >= 2 ? '' : 'Напишите имя — хотя бы две буквы' },
    email: { el: form.querySelector('#f-email'), err: form.querySelector('#e-email'),
      check: (v) => {
        v = v.trim();
        if (!v) return 'Укажите email, чтобы мы могли ответить';
        if (!v.includes('@')) return 'В адресе не хватает символа @';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Проверьте адрес: например, name@mail.ru';
        return '';
      } },
    message: { el: form.querySelector('#f-msg'), err: form.querySelector('#e-msg'),
      check: (v) => v.trim().length >= 5 ? '' : 'Напишите пару слов — что вам подсказать?' },
  };
  const validate = (f) => {
    const msg = f.check(f.el.value);
    f.err.textContent = msg;
    f.el.closest('.field').classList.toggle('is-error', !!msg);
    f.el.closest('.field').classList.toggle('is-ok', !msg);
    f.el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  };
  Object.values(fields).forEach((f) => {
    f.el.setAttribute('aria-describedby', f.err.id);
    f.el.addEventListener('blur', () => { if (f.el.value) validate(f); });
    f.el.addEventListener('input', () => { if (f.el.closest('.field').classList.contains('is-error')) validate(f); });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const results = Object.values(fields).map(validate);
    if (results.includes(false)) {
      const first = Object.values(fields).find((f) => f.el.getAttribute('aria-invalid') === 'true');
      first.el.focus();
      status.className = 'form__status err';
      status.textContent = 'Проверьте поля, отмеченные красным.';
      return;
    }
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Отправляем…';
    status.className = 'form__status';
    status.textContent = '';
    try {
      const res = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) throw new Error(data.message || 'send failed');
      form.reset();
      Object.values(fields).forEach((f) => f.el.closest('.field').classList.remove('is-ok'));
      status.className = 'form__status ok';
      status.textContent = 'Спасибо! Сообщение отправлено, ответим в течение часа.';
    } catch (err) {
      status.className = 'form__status err';
      status.innerHTML = 'Не получилось отправить. Позвоните нам: <a href="tel:+79991234567">+7 (999) 123-45-67</a>';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Отправить сообщение';
    }
  });
})();
