// Utilitários de interface, sem regras de negócio.
const UI = (() => {
  const $ = (id) => document.getElementById(id);
  const money = (cents) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  function toast(message) {
    const box = $('toasts');
    const el = Object.assign(document.createElement('div'), { className: 'toast', textContent: message });
    if (box.matches(':popover-open')) box.hidePopover();
    box.append(el);
    box.showPopover(); // fica acima dos modais
    setTimeout(() => el.classList.add('leaving'), 2700);
    setTimeout(() => el.remove(), 3000);
  }

  // stop = { label, checked } mostra a caixa de seleção extra.
  function confirmDelete(title, text, stop) {
    const dialog = $('dConfirm');
    $('cTitle').textContent = title;
    $('cText').textContent = text;
    $('cStopBox').hidden = !stop;
    $('cStopText').textContent = stop?.label || '';
    $('cStop').checked = !!stop?.checked;
    dialog.returnValue = '';
    dialog.showModal();
    return new Promise((ok) =>
      dialog.addEventListener('close', () => ok(dialog.returnValue === 'yes'), { once: true }),
    );
  }

  // Conta do valor anterior até o novo, para mostrar o que mudou.
  function countTo(el, target) {
    const from = Number(el.dataset.value || 0);
    const start = performance.now();
    el.dataset.value = target;
    cancelAnimationFrame(el.frame);
    if (calm.matches || from === target) return void (el.textContent = money(target));
    const step = (now) => {
      const p = Math.min(Math.max((now - start) / 600, 0), 1);
      el.textContent = money(Math.round(from + (target - from) * (1 - (1 - p) ** 3)));
      if (p < 1) el.frame = requestAnimationFrame(step);
    };
    el.frame = requestAnimationFrame(step);
  }

  // Anima a saída de um item antes de removê-lo.
  const leave = (el) =>
    calm.matches
      ? Promise.resolve()
      : el.animate({ opacity: 0, transform: 'translateX(40px)' }, { duration: 220, fill: 'forwards' }).finished;

  // Menu do topo (celular) e menus dos cartões: fecham ao tocar fora.
  const menu = (open) => {
    $('menu').classList.toggle('show', open);
    $('bMenu').setAttribute('aria-expanded', open);
  };
  $('bMenu').onclick = () => menu(!$('menu').classList.contains('show'));
  const outside = (e) => {
    if (!e.target.closest('#bMenu, #menu') || e.target.closest('#menu button')) menu(false);
    document.querySelectorAll('details.more[open]').forEach((d) => {
      if (!d.contains(e.target) || e.target.closest('[data-act]')) d.open = false;
    });
  };
  document.addEventListener('click', outside);

  // iPhone: trava o fundo sem pular a página enquanto houver janela aberta.
  let y = null;
  const lock = () => {
    const open = !!document.querySelector('dialog[open]');
    if (open && y === null) {
      y = scrollY;
      Object.assign(document.body.style, { position: 'fixed', top: `-${y}px`, width: '100%' });
    } else if (!open && y !== null) {
      document.body.removeAttribute('style');
      scrollTo(0, y);
      y = null;
    }
  };
  document.querySelectorAll('dialog').forEach((d) => new MutationObserver(lock).observe(d, { attributeFilter: ['open'] }));
  // Teclado: a janela se ajusta à área visível e o campo focado fica à vista.
  const vv = window.visualViewport;
  const fit = () => {
    const root = document.documentElement.style;
    root.setProperty('--vvh', `${vv.height}px`);
    root.setProperty('--kb', `${Math.max(0, innerHeight - vv.height - vv.offsetTop)}px`);
  };
  if (vv) {
    vv.addEventListener('resize', fit);
    vv.addEventListener('scroll', fit);
    fit();
  }
  document.addEventListener('focusin', (e) => {
    if (e.target.matches('dialog input, dialog select'))
      setTimeout(() => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300);
  });

  return { $, money, esc, toast, confirmDelete, countTo, leave };
})();
