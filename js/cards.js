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
    month = S.today().slice(0, 7); // '' = todos os meses
  const monthName = (m) =>
    new Date(m + '-01T00:00:00').toLocaleDateString(LANG === 'pt' ? 'pt-BR' : LANG, { month: 'long', year: 'numeric' });
  const inMonth = (list) => list.filter((t) => t.dueDate.startsWith(month));
  // Seletor com os meses que têm despesa no cartão, mais o mês atual.
  function picker() {
    const months = new Set([
      S.today().slice(0, 7),
      ...S.state.transactions.filter((t) => t.cardId && t.type === 'expense').map((t) => t.dueDate.slice(0, 7)),
    ]);
    if (month) months.add(month);
    const option = (value, label) => `<option value="${value}" ${value === month ? 'selected' : ''}>${label}</option>`;
    return `<label>${T('Mês da parcela')}<select data-month>${option('', T('Todos os meses'))}${[...months]
      .sort()
      .map((m) => option(m, monthName(m)))
      .join('')}</select></label>`;
  }
  const pickMonth = (e) => {
    if (e.target.matches('[data-month]')) {
      month = e.target.value;
      render();
    }
  };
  $('cardMonth').onchange = $('vBody').onchange = pickMonth;
  function usage(c) {
    if (c.type !== 'credit') return '';
    const used = total(expenses(c).filter((t) => t.status === 'pending')),
      pct = Math.round((used / c.limitCents) * 100);
    return `<div class="bar ${pct > 100 ? 'over' : pct >= 80 ? 'near' : ''}"><u style="width:${Math.min(pct, 100)}%"></u></div>
      <p>${T('Usado {0} de {1} ({2}%)', money(used), money(c.limitCents), pct)}<br><b>${used > c.limitCents ? T('Limite ultrapassado em {0}', money(used - c.limitCents)) : T('Disponível {0}', money(c.limitCents - used))}</b></p>`;
  }
  const plastic = (c) =>
    `<div class="plastic" style="--c:${esc(c.color)}"><b>${esc(c.bank)}</b><i></i><span>${T(c.type === 'credit' ? 'Crédito' : 'Débito')}, ${T(c.format === 'virtual' ? 'Virtual' : 'Físico')}</span></div>`;
  function render() {
    $('cardMonth').innerHTML = S.state.cards.length ? picker() : '';
    $('cardList').innerHTML =
      S.state.cards
        .map(
          (c) => `<article class="card" data-id="${esc(c.id)}">
      <button class="open" data-act="view" title="${T('Toque no cartão para ver as despesas')}">${plastic(c)}</button>${usage(c)}${month ? `<p>${T('Fatura de {0}: {1}', monthName(month), `<b>${money(total(inMonth(expenses(c))))}</b>`)}</p>` : ''}
      <p class="actions"><button data-act="add" class="primary">${T('Adicionar despesa')}</button><button data-act="edit">${T('Editar')}</button><button data-act="del">${T('Excluir')}</button></p></article>`,
        )
        .join('') || `<p>${T('Nenhum cartão ainda. Cadastre o primeiro.')}</p>`;
    if ($('dView').open) view(viewing);
  }
  // Tudo sobre o cartão: totais, parcelamentos e cada despesa.
  function view(c) {
    viewing = c;
    const list = expenses(c).sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
      groups = {};
    list.filter((t) => t.installment).forEach((t) => (groups[t.installment.groupId] ||= []).push(t));
    const item = (t, small, value, button) =>
      `<li data-id="${esc(t.id)}"><div class="info">${esc(t.description)}${small}<b>${value}</b></div>${button}<button data-act="remove" aria-label="${T('Excluir')}" title="${T('Excluir')}">🗑️</button></li>`;
    const check = (t) =>
      `<button data-act="pay" aria-label="${T('Pago')}" aria-pressed="${t.status === 'paid'}">✓</button>`;
    // Cada parcelamento vira um item só; o ✓ paga a parcela atual.
    const plans = Object.values(groups).map((g) => {
      g.sort((a, b) => a.installment.number - b.installment.number);
      const next = g.find((t) => t.status !== 'paid'),
        t = next || g[g.length - 1],
        n = t.installment.total;
      const paid = g.filter((x) => x.status === 'paid').length;
      const small = next ? `${T('Parcela {0}/{1}', t.installment.number, n)}, ${br(t.dueDate)}` : T('Quitado');
      return item(
        t,
        `<small>${small}</small><div class="bar"><u style="width:${(paid / g.length) * 100}%"></u></div><small>${T('Total: {0}', money(t.installment.totalCents))}</small>`,
        `${n}x ${money(t.amountCents)}`,
        next ? check(t) : '',
      );
    });
    const singles = list
      .filter((t) => !t.installment)
      .map((t) =>
        item(
          t,
          `<small>${br(t.dueDate)}, ${T(t.status === 'paid' ? 'Pago' : 'Pendente')}</small>`,
          money(t.amountCents),
          check(t),
        ),
      );
    // Com um mês escolhido, mostra só a parcela que vence nele.
    const ofMonth = inMonth(list);
    const rows = !month
      ? [...plans, ...singles]
      : ofMonth.map((t) =>
          item(
            t,
            `<small>${t.installment ? `${T('Parcela {0}/{1}', t.installment.number, t.installment.total)}, ` : ''}${br(t.dueDate)}, ${T(t.status === 'paid' ? 'Pago' : 'Pendente')}</small>`,
            money(t.amountCents),
            check(t),
          ),
        );
    const shown = month ? ofMonth : list;
    $('vTitle').textContent = c.bank;
    $('vBody').innerHTML =
      `${picker()}<p>${T('A pagar: {0}', money(total(shown.filter((t) => t.status === 'pending'))))}<br>${T('Já pago: {0}', money(total(shown.filter((t) => t.status === 'paid'))))}</p>
      <h2>${T('Despesas')}</h2><ul>${rows.join('') || `<li>${T(month ? 'Nenhuma despesa neste mês.' : 'Nenhuma despesa neste cartão.')}</li>`}</ul>`;
  }
  $('vBody').onclick = async (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act) return;
    const t = S.state.transactions.find((t) => t.id === e.target.closest('li').dataset.id);
    if (act === 'pay') {
      await S.togglePaid(t);
      return refresh();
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
    $('limitBox').hidden = el('type').value !== 'credit';
  }
  el('type').onchange = limit;
  el('bank').oninput = () => {
    if (colors[el('bank').value]) el('color').value = colors[el('bank').value];
  };
  $('cardReset').onclick = reset;
  form.onsubmit = async (e) => {
    e.preventDefault();
    try {
      await S.saveCard(Object.fromEntries(new FormData(form)));
      reset();
      $('cardNew').open = false;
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
      view(c);
      return $('dView').showModal();
    }
    if (act === 'add') return openTx(null, c);
    if (act === 'edit') {
      ['id', 'bank', 'type', 'format', 'color'].forEach((k) => (el(k).value = c[k]));
      el('limit').value = c.limitCents ? (c.limitCents / 100).toFixed(2).replace('.', ',') : '';
      limit();
      $('cardNew').open = true;
      return el('bank').focus();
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
