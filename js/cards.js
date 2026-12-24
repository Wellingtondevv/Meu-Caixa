// Aba Cartões: cadastro, desenho do cartão e uso do limite.
const Cards = (() => {
  const { $, money, esc, toast, confirmDelete } = UI;
  const form = $('fCard'),
    el = (n) => form.elements.namedItem(n);
  const colors = {
    Nubank: '#6d1fa8',
    Inter: '#c75a00',
    'C6 Bank': '#242424',
    Itaú: '#b85400',
    Bradesco: '#b3123a',
    Santander: '#c4161c',
    'Banco do Brasil': '#1d3f8f',
    Caixa: '#0a5fa8',
    PicPay: '#118a4e',
    'Mercado Pago': '#0a74b0',
    Neon: '#00718c',
  };
  $('banks').innerHTML = Object.keys(colors)
    .map((b) => `<option value="${b}">`)
    .join('');

  const refresh = () => window.render(); // redesenha o app inteiro (app.js)
  const total = (list) => list.reduce((a, t) => a + t.amountCents, 0);
  const br = (d) => d.split('-').reverse().join('/');
  const expenses = (c) => S.state.transactions.filter((t) => t.cardId === c.id && t.type === 'expense');
  let viewing,
    month = ''; // '' = todos os meses (o filtro fica só nos detalhes)
  let only = ''; // filtro dos detalhes: '' | 'pending' | 'paid'
  const monthName = (m) => {
    const s = new Date(m + '-01T00:00:00').toLocaleDateString(LANG === 'pt' ? 'pt-BR' : LANG, {
      month: 'long',
      year: 'numeric',
    });
    return s.charAt(0).toUpperCase() + s.slice(1);
  };
  const ym = (t) => t.dueDate.slice(0, 7);
  // Parcelas antigas ainda pendentes (nunca as do mês atual ou futuras).
  const olderPending = (g) => {
    const now = S.today().slice(0, 7),
      limit = month && month < now ? month : now;
    return g.filter((t) => t.status === 'pending' && ym(t) < limit);
  };
  const inMonth = (list) => list.filter((t) => t.dueDate.startsWith(month));
  // Seletor com os meses que têm despesa no cartão, mais o mês atual.
  function picker() {
    const months = new Set([
      S.today().slice(0, 7),
      ...S.state.transactions.filter((t) => t.cardId && t.type === 'expense').map((t) => t.dueDate.slice(0, 7)),
    ]);
    if (month) months.add(month);
    // Botões no lugar do select: o seletor nativo do iPhone travava ao redesenhar a janela.
    const option = (value, label) =>
      `<button type="button" data-month="${value}" aria-pressed="${value === month}">${label}</button>`;
    return `<p class="monthlabel">${T('Mês da fatura')}</p><div class="months">${option('', T('Todos os meses'))}${[...months]
      .sort()
      .map((m) => option(m, monthName(m)))
      .join('')}</div>`;
  }
  // Próxima fatura em aberto e uso do limite (no débito, o gasto do mês).
  function usage(c) {
    const list = expenses(c);
    const amount = (label, value, note) =>
      `<div class="invoice"><span>${label}</span><strong>${money(value)}</strong><small>${note}</small></div>`;
    if (c.type !== 'credit') {
      const now = S.today().slice(0, 7),
        spent = list.filter((t) => t.date.startsWith(now));
      return amount(T('Gasto em {0}', monthName(now)), total(spent), T('Débito'));
    }
    const open = list.filter((t) => t.status === 'pending'),
      next = open.map(ym).sort()[0],
      used = total(open),
      pct = Math.round((used / c.limitCents) * 100);
    const day = !c.closingDay
      ? T('Toque em Editar e informe o dia do fechamento')
      : next
        ? T('Fecha em {0}, vence em {1}', br(S.closingFor(c, next)), br(open.find((t) => ym(t) === next).dueDate))
        : T('Fecha dia {0}, vence dia {1}', c.closingDay, c.dueDay);
    return `${amount(next ? T('Fatura de {0}', monthName(next)) : T('Nenhuma fatura em aberto'), total(open.filter((t) => ym(t) === next)), day)}
      <div class="bar ${pct > 100 ? 'over' : pct >= 80 ? 'near' : ''}"><u style="width:${Math.min(pct, 100)}%"></u></div>
      <p class="limit"><span>${T('Usado {0} de {1} ({2}%)', money(used), money(c.limitCents), pct)}</span><b>${used > c.limitCents ? T('Limite ultrapassado em {0}', money(used - c.limitCents)) : T('Disponível {0}', money(c.limitCents - used))}</b></p>`;
  }
  const plastic = (c) =>
    `<div class="plastic" style="--c:${esc(c.color)}"><b>${esc(c.bank)}</b><i></i><span>${T(c.type === 'credit' ? 'Crédito' : 'Débito')}, ${T(c.format === 'virtual' ? 'Virtual' : 'Físico')}</span></div>`;
  function render() {
    $('cardList').innerHTML =
      S.state.cards
        .map(
          (c) => `<article class="card" data-id="${esc(c.id)}">
      <button class="open" data-act="view" title="${T('Toque no cartão para ver as despesas')}">${plastic(c)}</button>
      <div class="cardinfo">${usage(c)}
      <div class="actions"><button data-act="add" class="primary">${T('Adicionar despesa')}</button><details class="more"><summary aria-label="Menu"><span class="burger" aria-hidden="true"><i></i></span></summary><div><button data-act="view">${T('Ver despesas')}</button><button data-act="edit">${T('Editar cartão')}</button><button data-act="del" class="quiet">${T('Excluir')}</button></div></details></div></div></article>`,
        )
        .join('') || `<p>${T('Nenhum cartão ainda. Cadastre o primeiro.')}</p>`;
    if ($('dView').open) view(viewing);
  }
  const statusText = (t) =>
    T(t.status === 'paid' ? 'Pago' : t.dueDate < S.today() ? 'Atrasado' : 'Pendente');
  const check = (t) =>
    `<button data-act="pay" aria-label="${T('Pago')}" title="${T(t.status === 'paid' ? 'Marcar como pendente' : 'Marcar como pago')}" aria-pressed="${t.status === 'paid'}">✓</button>`;
  const pencil = `<button data-act="change" aria-label="${T('Editar')}" title="${T('Editar')}">✏️</button>`;
  const trash = `<button data-act="remove" aria-label="${T('Excluir')}" title="${T('Excluir')}">🗑️</button>`;
  // Compra parcelada: resumo da compra e a parcela do mês escolhido.
  function plan(g) {
    const first = g[0],
      n = first.installment.total,
      paid = g.filter((t) => t.status === 'paid').length,
      left = total(g.filter((t) => t.status === 'pending'));
    // Mês escolhido: só a parcela dele. Em "Todos os meses": da primeira até a do mês atual.
    const until = month || S.today().slice(0, 7),
      rows = g.filter((t) => (month ? ym(t) === month : ym(t) <= until) && (!only || t.status === only));
    if (!rows.length && (month || only === 'paid' || !left)) return '';
    const steps = g
      .map((t) => `<i class="${t.status === 'paid' ? 'done' : ''}${ym(t) === month ? ' now' : ''}"></i>`)
      .join('');
    return `<li class="plan" data-id="${esc(first.id)}">
      <div class="planhead"><div class="info">${esc(first.description)}<small>${T('{0}x, total {1}', n, money(first.installment.totalCents))}</small></div>${pencil}${trash}</div>
      <div class="steps" aria-hidden="true">${steps}</div>
      <small>${left ? T('{0} de {1} pagas. Faltam {2}', paid, g.length, money(left)) : T('Quitado')}</small>
      ${ym(first) > until ? `<small>${T('Primeira parcela em {0}', monthName(ym(first)))}</small>` : ''}
      <ul>${rows
        .map(
          (t) =>
            `<li data-id="${esc(t.id)}" class="${ym(t) === month ? 'now' : ''}"><div class="info">${T('Parcela {0}/{1}', t.installment.number, n)}, ${monthName(ym(t))}<small class="${t.status === 'pending' && t.dueDate < S.today() ? 'expense' : ''}">${statusText(t)}, ${br(t.dueDate)}</small></div><b>${money(t.amountCents)}</b>${check(t)}</li>`,
        )
        .join('')}</ul>
      ${olderPending(g).length ? `<button data-act="payold">${T('Marcar parcelas anteriores como pagas')}</button>` : ''}</li>`;
  }
  // Deixa o mês escolhido visível na faixa de meses.
  function showMonth() {
    const strip = $('vBody').querySelector('.months'),
      on = strip?.querySelector('[aria-pressed="true"]');
    if (on) strip.scrollLeft = on.offsetLeft - strip.offsetLeft - (strip.clientWidth - on.offsetWidth) / 2;
  }
  // Tudo sobre o cartão: totais, parcelamentos e cada despesa.
  function view(c) {
    viewing = c;
    const list = expenses(c).sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
      groups = {};
    list.filter((t) => t.installment).forEach((t) => (groups[t.installment.groupId] ||= []).push(t));
    // No mês escolhido entram as compras com parcela nele,
    // além das despesas avulsas do mês ou atrasadas.
    const plans = Object.values(groups)
      .map((g) => g.sort((a, b) => a.installment.number - b.installment.number))
      .filter((g) => !month || g.some((t) => ym(t) === month));
    const singles = list.filter(
      (t) => !t.installment && (!month || ym(t) === month || (ym(t) < month && t.status === 'pending')),
    );
    const scope = [...plans.flat().filter((t) => !month || ym(t) === month), ...singles];
    const tile = (status, label) => {
      const items = scope.filter((t) => t.status === status),
        old = total(items.filter((t) => month && ym(t) < month));
      return `<button class="tile ${status}" data-filter="${status}" aria-pressed="${only === status}"><span>${T(label)}</span><strong>${money(total(items))}</strong><small>${old ? T('{0} de meses anteriores', money(old)) : T(items.length === 1 ? '1 lançamento' : '{0} lançamentos', items.length)}</small></button>`;
    };
    const all = total(scope),
      pct = all ? Math.round((total(scope.filter((t) => t.status === 'paid')) / all) * 100) : 0;
    const rows = [
      ...plans.map(plan),
      ...singles
        .filter((t) => !only || t.status === only)
        .map(
          (t) =>
            `<li data-id="${esc(t.id)}"><div class="info">${esc(t.description)}<small class="${t.status === 'pending' && t.dueDate < S.today() ? 'expense' : ''}">${statusText(t)}, ${br(t.dueDate)}</small></div><b>${money(t.amountCents)}</b>${check(t)}${pencil}${trash}</li>`,
        ),
    ].join('');
    const empty =
      only === 'pending'
        ? 'Nada falta pagar.'
        : only === 'paid'
          ? 'Nada foi pago ainda.'
          : month
            ? 'Nenhuma despesa neste mês.'
            : 'Nenhuma despesa neste cartão.';
    const heading = only === 'pending' ? 'Falta pagar' : only === 'paid' ? 'Já pago' : 'Despesas';
    $('vTitle').textContent = c.bank;
    const bill = expenses(c).filter((t) => ym(t) === month);
    let head = '';
    if (month && c.type === 'credit' && c.dueDay) {
      const [y, m] = month.split('-').map(Number),
        due = `${month}-${String(Math.min(c.dueDay, new Date(y, m, 0).getDate())).padStart(2, '0')}`,
        closing = S.closingFor(c, month),
        free = c.limitCents - total(expenses(c).filter((t) => t.status === 'pending'));
      head = `<div class="bill"><span>${T('Fatura de {0}', monthName(month))}</span><strong>${money(total(bill))}</strong>
        <dl><div><dt>${T('Fechamento')}</dt><dd>${closing ? br(closing) : '?'}</dd></div><div><dt>${T('Vencimento')}</dt><dd>${br(due)}</dd></div><div><dt>${T('Limite disponível')}</dt><dd>${money(free)}</dd></div></dl></div>`;
    }
    $('vBody').innerHTML = `${picker()}${head}
      <div class="tiles">${tile('pending', 'A pagar')}${tile('paid', 'Já pago')}</div>
      <div class="bar"><u style="width:${pct}%"></u></div>
      <small>${T('{0}% pago', pct)}. ${T(only ? 'Toque de novo para ver tudo.' : 'Toque em um valor para ver os itens.')}</small>
      <h2 class="listtitle">${T(heading)}</h2><ul>${rows || `<li>${T(empty)}</li>`}</ul>`;
    showMonth();
  }
  $('vBody').onclick = async (e) => {
    const chip = e.target.closest('[data-month]');
    if (chip) {
      month = chip.dataset.month;
      view(viewing);
      return $('vBody').querySelector(`[data-month="${month}"]`).focus({ preventScroll: true });
    }
    const filter = e.target.closest('[data-filter]')?.dataset.filter;
    if (filter) {
      only = only === filter ? '' : filter;
      view(viewing);
      return $('vBody').querySelector(`[data-filter="${filter}"]`).focus();
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act) return;
    const t = S.state.transactions.find((t) => t.id === e.target.closest('[data-id]').dataset.id);
    if (act === 'pay') {
      await S.togglePaid(t);
      return refresh();
    }
    if (act === 'change') {
      if (!t.installment) return openTx(t);
      const group = S.state.transactions.filter((x) => x.installment?.groupId === t.installment.groupId);
      return openPurchase(group.sort((a, b) => a.installment.number - b.installment.number));
    }
    if (act === 'payold') {
      const group = S.state.transactions.filter((x) => x.installment?.groupId === t.installment.groupId);
      await S.markPaid(olderPending(group));
      refresh();
      return toast(T('Parcelas anteriores marcadas como pagas'));
    }
    // Compra parcelada sai inteira (todas as parcelas).
    const rec = S.state.recurrences.some((r) => r.id === t.seriesId);
    const text = t.installment
      ? `“${t.description}”, ${money(t.installment.totalCents)}. ${T('Excluir todas as {0} parcelas', t.installment.total)}.`
      : `“${t.description}”, ${money(t.amountCents)}.`;
    if (
      !(await confirmDelete(
        T('Excluir transação?'),
        `${text} ${T('Essa ação não pode ser desfeita.')}`,
        rec && { label: T('Também encerrar a repetição mensal'), checked: true },
      ))
    )
      return;
    await S.deleteTransaction(t, !!t.installment || (rec && $('cStop').checked));
    refresh();
    toast(T('Transação excluída'));
  };
  function reset() {
    form.reset();
    el('id').value = '';
    form.querySelector('.error').textContent = '';
    limit();
  }
  function limit() {
    $('limitBox').hidden = $('dueDayBox').hidden = $('closingBox').hidden = el('type').value !== 'credit';
  }
  el('type').onchange = limit;
  el('bank').oninput = () => {
    if (colors[el('bank').value]) el('color').value = colors[el('bank').value];
  };
  $('bCard').onclick = () => {
    reset();
    $('cardTitle').textContent = T('Cadastrar cartão');
    $('dCard').showModal();
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    try {
      await S.saveCard(Object.fromEntries(new FormData(form)));
      $('dCard').close();
      reset();
      render();
      toast(T('Cartão salvo'));
    } catch (err) {
      form.querySelector('.error').textContent = T(err.message);
    }
  };
  $('cardList').onclick = async (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act) return;
    const c = S.state.cards.find((x) => x.id === e.target.closest('article').dataset.id);
    if (act === 'view') {
      only = '';
      month =
        c.type === 'credit'
          ? expenses(c).filter((t) => t.status === 'pending').map(ym).sort()[0] || S.today().slice(0, 7)
          : '';
      view(c);
      $('dView').showModal();
      return showMonth();
    }
    if (act === 'add') return openTx(null, c);
    if (act === 'edit') {
      ['id', 'bank', 'type', 'format', 'color'].forEach((k) => (el(k).value = c[k]));
      el('dueDay').value = c.dueDay || '';
      el('closingDay').value = c.closingDay || '';
      form.querySelector('.error').textContent = '';
      el('limit').value = c.limitCents ? (c.limitCents / 100).toFixed(2).replace('.', ',') : '';
      limit();
      $('cardTitle').textContent = T('Editar cartão');
      return $('dCard').showModal();
    }
    if (await confirmDelete(T('Excluir cartão?'), `${c.bank}. ${T('As despesas continuam na lista, sem cartão.')}`)) {
      await S.deleteCard(c);
      reset();
      refresh();
      toast(T('Cartão excluído'));
    }
  };
  return { render };
})();
