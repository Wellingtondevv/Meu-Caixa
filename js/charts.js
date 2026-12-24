// Gráficos: recebem dados já agregados pelos serviços.
const Charts = (() => {
  const made = {};
  const label = (d) =>
    d
      .split('-')
      .reverse()
      .join('/')
      .slice(0, d.length > 7 ? 5 : 7);
  function draw(id, type, data, extra = {}) {
    made[id]?.destroy();
    const css = getComputedStyle(document.documentElement);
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
    draw('cBars', 'bar', {
      labels: r.buckets.map((b) => label(b[0])),
      datasets: [
        [T('Receitas'), 'income', '--in'],
        [T('Despesas'), 'expense', '--out'],
      ].map(([n, k, c]) => ({
        label: n,
        data: r.buckets.map((b) => b[1][k] / 100),
        backgroundColor: v(c),
        borderRadius: 5,
        maxBarThickness: 28,
      })),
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
