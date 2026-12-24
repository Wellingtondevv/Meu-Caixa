// Gráficos: recebem dados já agregados pelos serviços.
const Charts = (() => {
  const made = {};
  const label = (d) => d.split('-').reverse().join('/').slice(0, 5);
  const locale = () => (LANG === 'pt' ? 'pt-BR' : LANG);
  // 'AAAA-MM-DD' vira "24 dez"; 'AAAA-MM' vira "Dez 2026".
  function period(d) {
    const month = d.length === 7;
    const s = new Date((month ? d + '-01' : d) + 'T00:00:00')
      .toLocaleDateString(locale(), month ? { month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' })
      .replace(/\./g, '').replace(/ de /g, ' ');
    return month ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  }
  const brl = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  // Receitas e despesas dos 6 meses até o atual; respeita tipo, categoria e status.
  const filtered = (month) => {
    const type = UI.$('fType').value,
      cat = UI.$('fCat').value,
      status = UI.$('fStatus').value;
    return S.state.transactions.filter(
      (t) =>
        t.date.startsWith(month) &&
        (!type || t.type === type) &&
        (!cat || t.categoryId === cat) &&
        (!status || t.status === status),
    );
  };
  const shift = (month, n) => {
    const [y, m] = month.split('-').map(Number),
      d = new Date(y, m - 1 + n, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  };
  const sum = (list, type) => list.filter((t) => t.type === type).reduce((a, t) => a + t.amountCents, 0);
  let shown; // mês aberto na janela
  function openMonth(month) {
    shown = month;
    const list = filtered(month).sort((a, b) => a.date.localeCompare(b.date)),
      income = sum(list, 'income'),
      expense = sum(list, 'expense');
    const name = new Date(month + '-01T00:00:00').toLocaleDateString(locale(), { month: 'long', year: 'numeric' });
    UI.$('mTitle').textContent = name.charAt(0).toUpperCase() + name.slice(1);
    const group = (title, type, value) =>
      `<h3><span>${T(title)}</span><b class="${type}">${UI.money(value)}</b></h3><ul>${
        list
          .filter((t) => t.type === type)
          .map((t) => {
            const c = S.category(t.categoryId);
            return `<li><span aria-hidden="true">${UI.esc(c.icon)}</span><div class="info">${UI.esc(t.description)}<small>${label(t.date)}, ${T(t.status === 'paid' ? 'Pago' : 'Pendente')}${t.installment ? ', ' + T('Parcela {0}/{1}', t.installment.number, t.installment.total) : ''}</small></div><b>${UI.money(t.amountCents)}</b></li>`;
          })
          .join('') || `<li>${T('Nada neste mês.')}</li>`
      }</ul>`;
    UI.$('mBody').innerHTML =
      `<p class="result">${T('Resultado')}: <b class="${income < expense ? 'expense' : 'income'}">${UI.money(income - expense)}</b></p>` +
      group('Receitas', 'income', income) +
      group('Despesas', 'expense', expense);
    if (!UI.$('dMonth').open) UI.$('dMonth').showModal();
  }
  document.getElementById('mPrev').onclick = () => openMonth(shift(shown, -1));
  document.getElementById('mNext').onclick = () => openMonth(shift(shown, 1));
  function draw(id, type, data, extra = {}) {
    made[id]?.destroy();
    const css = getComputedStyle(document.documentElement);
    Chart.defaults.font.family = '-apple-system, system-ui, sans-serif';
    Chart.defaults.animation = matchMedia('(prefers-reduced-motion: reduce)').matches ? false : { duration: 900, easing: 'easeOutQuart' };
    Chart.defaults.color = css.getPropertyValue('--muted');
    Chart.defaults.borderColor = css.getPropertyValue('--line');
    made[id] = new Chart(document.getElementById(id), {
      type,
      data,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
          tooltip: {
            callbacks: {
              label: (c) =>
                `${c.dataset.label || c.label}: ${c.raw.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`,
            },
          },
        },
        ...extra,
      },
    });
  }
  function render(r) {
    const css = getComputedStyle(document.documentElement),
      v = (n) => css.getPropertyValue(n).trim();
    const cats = Object.entries(r.byCategory).map(([id, n]) => ({ ...S.category(id), n: n / 100 }));
    document.getElementById('cDonut').parentElement.classList.toggle('empty', !cats.length);
    draw(
      'cDonut',
      'doughnut',
      {
        labels: cats.map((c) => `${c.icon} ${T(c.name)}`),
        datasets: [{ data: cats.map((c) => c.n), backgroundColor: cats.map((c) => c.color), borderWidth: 0 }],
      },
      { cutout: '68%' },
    );
    const now = S.today().slice(0, 7),
      months = [-5, -4, -3, -2, -1, 0].map((n) => shift(now, n));
    const bars = {
      labels: months.map(period),
      datasets: [
        [T('Receitas'), 'income', '--in'],
        [T('Despesas'), 'expense', '--out'],
      ].map(([n, k, c]) => ({
        label: n,
        data: months.map((m) => sum(filtered(m), k) / 100),
        backgroundColor: v(c),
        borderRadius: 6,
        maxBarThickness: 34,
      })),
    };
    draw('cBars', 'bar', bars, {
      interaction: { mode: 'index', intersect: false },
      onClick: (e, items) => items.length && openMonth(months[items[0].index]),
      onHover: (e, items) => (e.native.target.style.cursor = items.length ? 'pointer' : 'default'),
      scales: {
        x: { grid: { display: false } },
        y: {
          beginAtZero: true,
          border: { display: false },
          ticks: {
            maxTicksLimit: 5,
            callback: (n) => 'R$ ' + n.toLocaleString('pt-BR', { notation: 'compact', maximumFractionDigits: 1 }),
          },
        },
      },
      plugins: {
        legend: { position: 'bottom' },
        tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${brl(c.raw)}` } },
      },
    });
    draw('cLine', 'line', {
      labels: r.evolution.map((e) => label(e[0])),
      datasets: [
        {
          label: T('Saldo'),
          data: r.evolution.map((e) => e[1] / 100),
          borderColor: v('--brand'),
          backgroundColor: v('--brand') + '33',
          fill: true,
          tension: 0.25,
        },
      ],
    });
  }
  return { render };
})();
