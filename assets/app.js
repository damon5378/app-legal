/* ── Единственное место, где нужно поменять свои данные ───────────── */
window.FOURM_CONFIG = {
  appName: '4M',
  supportEmail: 'support@4m.app',          // ← ЗАМЕНИ на реальный ящик
  siteUrl: 'https://USERNAME.github.io/4m-legal', // ← ЗАМЕНИ на свой URL
  aiProviderName: 'a third-party large-language-model provider', // ← впиши название провайдера
  legalVersion: '2.0',
  effectiveDate: '15 December 2026',
  deletionDays: 30
};
/* ─────────────────────────────────────────────────────────────────── */

(function () {
  'use strict';
  const C = window.FOURM_CONFIG;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* Подстановка конфигурации в разметку */
  $$('[data-cfg]').forEach(el => {
    const v = C[el.dataset.cfg];
    if (v == null) return;
    if (el.tagName === 'A' && el.dataset.cfg === 'supportEmail') el.href = 'mailto:' + v;
    el.textContent = v;
  });
  $$('[data-year]').forEach(el => el.textContent = new Date().getFullYear());

  /* Мобильное меню */
  const burger = $('.burger'), nav = $('nav');
  if (burger && nav) {
    burger.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', String(open));
      burger.textContent = open ? '✕' : '☰';
    });
    $$('nav a').forEach(a => a.addEventListener('click', () => {
      nav.classList.remove('open'); burger.textContent = '☰';
    }));
  }

  /* Оглавление: генерация + scroll-spy */
  const sections = $$('main section[id]');
  const tocBody = $('.toc-body');
  if (tocBody && sections.length) {
    sections.forEach((s, i) => {
      const h = s.querySelector('h2');
      if (!h) return;
      const num = h.querySelector('.n');
      const label = h.cloneNode(true);
      label.querySelectorAll('.n,.cp').forEach(n => n.remove());
      const a = document.createElement('a');
      a.href = '#' + s.id;
      a.textContent = (num ? num.textContent + '. ' : '') + label.textContent.trim();
      a.dataset.for = s.id;
      tocBody.appendChild(a);
    });
    const links = $$('.toc a');
    const spy = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        links.forEach(l => l.classList.toggle('on', l.dataset.for === e.target.id));
      });
    }, { rootMargin: '-88px 0px -68% 0px', threshold: 0 });
    sections.forEach(s => spy.observe(s));
  }
  const toc = $('.toc');
  if (toc) {
    const h4 = toc.querySelector('h4');
    h4 && h4.addEventListener('click', () => {
      if (window.innerWidth <= 960) toc.classList.toggle('open');
    });
  }

  /* Появление секций */
  const reveal = new IntersectionObserver((es, obs) => {
    es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); obs.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: .04 });
  sections.forEach(s => reveal.observe(s));
  setTimeout(() => sections.forEach(s => s.classList.add('in')), 1400); // страховка

  /* Прогресс чтения + кнопка наверх */
  const bar = $('#progress'), top = $('#top');
  const onScroll = () => {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    const p = max > 0 ? (h.scrollTop / max) * 100 : 0;
    if (bar) bar.style.width = p + '%';
    if (top) top.classList.toggle('show', h.scrollTop > 700);
  };
  document.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  top && top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* Тост */
  let toastTimer;
  window.toast = function (msg) {
    let t = $('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
  };

  /* Копирование ссылки на раздел */
  $$('h2 .cp').forEach(btn => btn.addEventListener('click', async () => {
    const id = btn.closest('section').id;
    const url = location.origin + location.pathname + '#' + id;
    try { await navigator.clipboard.writeText(url); toast('Link copied'); }
    catch { location.hash = id; toast('Anchor updated in address bar'); }
  }));

  /* Время чтения */
  const rt = $('[data-readtime]');
  if (rt) {
    const words = ($('main')?.innerText || '').trim().split(/\s+/).length;
    rt.textContent = Math.max(1, Math.round(words / 220)) + ' min read';
  }

  /* ── Форма запроса на удаление ───────────────────────────────── */
  const form = $('#del-form');
  if (form) {
    const email = $('#del-email'), acct = $('#del-account'), reason = $('#del-reason'),
      note = $('#del-note'), agree = $('#del-agree'), submit = $('#del-submit'),
      done = $('#done'), preview = $('#del-preview'), copyBtn = $('#del-copy'), mailBtn = $('#del-mail');
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    const build = () => {
      const lines = [
        'ACCOUNT DELETION REQUEST — ' + C.appName,
        '----------------------------------------',
        'Contact email: ' + email.value.trim(),
        'Account email: ' + (acct.value.trim() || '(same as contact email)'),
        'Reason: ' + reason.value,
        'Additional details: ' + (note.value.trim() || '—'),
        '',
        'I confirm that I am the owner of this account and request permanent',
        'deletion of the account and all associated personal data.',
        '',
        'Requested: ' + new Date().toISOString()
      ];
      return lines.join('\n');
    };
    const subject = () => encodeURIComponent('[' + C.appName + '] Account deletion request');

    const mark = (el, ok) => el.classList.toggle('bad', !ok);
    const validate = () => {
      const okMail = re.test(email.value.trim());
      const okAcct = !acct.value.trim() || re.test(acct.value.trim());
      const okAgree = agree.checked;
      mark(email, okMail); mark(acct, okAcct);
      $('#err-email').classList.toggle('show', !okMail);
      $('#err-account').classList.toggle('show', !okAcct);
      $('#err-agree').classList.toggle('show', !okAgree);
      return okMail && okAcct && okAgree;
    };
    [email, acct].forEach(el => el.addEventListener('input', () => {
      el.classList.remove('bad');
      el.nextElementSibling?.classList.remove('show');
    }));
    agree.addEventListener('change', () => $('#err-agree').classList.remove('show'));

    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!validate()) { toast('Please fix the highlighted fields'); return; }
      const body = build();
      preview.textContent = body;
      mailBtn.href = 'mailto:' + C.supportEmail + '?subject=' + subject() + '&body=' + encodeURIComponent(body);
      done.classList.add('show');
      done.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      toast('Request prepared');
    });

    copyBtn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(preview.textContent); toast('Request text copied'); }
      catch {
        const r = document.createRange(); r.selectNodeContents(preview);
        const s = getSelection(); s.removeAllRanges(); s.addRange(r);
        toast('Selected — press Ctrl/Cmd+C');
      }
    });
    submit.addEventListener('mouseenter', () => { submit.disabled = false; });
  }
})();
