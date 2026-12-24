// Regras de negócio. Valores em centavos (inteiros) e datas 'AAAA-MM-DD'.
const S = (() => {
  const state = { transactions: [], categories: [], recurrences: [], cards: [] };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const iso = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = () => iso(new Date());
  const date = (s) => new Date(s + 'T00:00:00');
  const signed = (t) => (t.type === 'income' ? t.amountCents : -t.amountCents);
  const sum = (list, fn) => list.reduce((a, t) => a + fn(t), 0);
  const category = (id) => state.categories.find((c) => c.id === id);
  const defaults = [
    ['other-expense', 'Outros', 'expense', '#78909c', '📦'],
    ['other-income', 'Outras receitas', 'income', '#5c8d89', '💵'],
    ['food', 'Alimentação', 'expense', '#e07a3f', '🍽️'],
    ['home', 'Moradia', 'expense', '#4a78c2', '🏠'],
    ['transport', 'Transporte', 'expense', '#8a63b8', '🚌'],
    ['health', 'Saúde', 'expense', '#d1495b', '💊'],
    ['fun', 'Lazer', 'expense', '#d4a017', '🎬'],
    ['salary', 'Salário', 'income', '#168a5b', '💼'],
  ].map(([id, name, type, color, icon]) => ({ id, name, type, color, icon }));

  // Data n meses depois, respeitando meses curtos (31/01 + 1 = 28/02).
  function addMonths(s, n) {
    const d = date(s),
      y = d.getFullYear(),
      m = d.getMonth() + n;
    return iso(new Date(y, m, Math.min(d.getDate(), new Date(y, m + 1, 0).getDate())));
  }
  const addDays = (s, n) => {
    const d = date(s);
    d.setDate(d.getDate() + n);
    return iso(d);
  };
  const monthEnd = () => range('month')[1];
  // Vencimento no dia fixo do cartão, n meses depois do mês da compra (meses curtos usam o último dia).
  function dueOn(purchase, n, day) {
    const d = date(purchase),
      y = d.getFullYear(),
      m = d.getMonth() + n;
    return iso(new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate())));
  }
  // REGRA ÚNICA DE FATURA. Compra antes do fechamento entra no ciclo do mês; no dia do
  // fechamento ou depois, no próximo. Cartão sem fechamento mantém a regra antiga.
  const clampDay = (y, m, day) => new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate()));
  function invoice(purchase, card, n = 0) {
    if (!card.closingDay) return { due: dueOn(purchase, n + 1, card.dueDay), closing: null };
    const d = date(purchase),
      y = d.getFullYear();
    const m = d.getMonth() + (d >= clampDay(y, d.getMonth(), card.closingDay) ? 1 : 0) + n;
    return {
      closing: iso(clampDay(y, m, card.closingDay)),
      due: iso(clampDay(y, m + (card.dueDay > card.closingDay ? 0 : 1), card.dueDay)),
    };
  }
  // Fechamento da fatura que vence no mês 'AAAA-MM'.
  function closingFor(card, month) {
    if (!card.closingDay || !card.dueDay) return null;
    const [y, m] = month.split('-').map(Number);
    return iso(clampDay(y, m - 1 - (card.dueDay > card.closingDay ? 0 : 1), card.closingDay));
  }
  const cardOf = (cardId) => state.cards.find((c) => c.id === cardId && c.type === 'credit' && c.dueDay);
  const dueDayOf = (cardId) => state.cards.find((c) => c.id === cardId && c.type === 'credit')?.dueDay;
  // Registros antigos ganham status e vencimento. Nada é removido.
  async function migrate() {
    const old = state.transactions.filter((t) => !t.status);
    old.forEach((t) => {
      t.status = t.date <= today() ? 'paid' : 'pending';
      t.dueDate ||= t.date;
    });
    await DB.write(old.map((t) => ['transactions', 'put', t]));
  }
  async function load() {
    for (const k in state) state[k] = await DB.all(k);
    if (!state.categories.length) {
      await DB.write(defaults.map((c) => ['categories', 'put', c]));
      state.categories = defaults;
    }
    // Ordem escolhida pelo usuário, agrupada por tipo (despesas primeiro).
    state.categories.sort((a, b) => a.type.localeCompare(b.type) || (a.order ?? 999) - (b.order ?? 999));
    await migrate();
    await generateRecurring();
  }
  // Cria as ocorrências mensais vencidas. O id série+mês impede duplicatas.
  async function generateRecurring() {
    const ops = [];
    for (const r of state.recurrences) {
      let [y, m] = r.lastMonth.split('-').map(Number);
      for (;;) {
        if (++m > 12) {
          m = 1;
          y++;
        }
        const day = Math.min(r.day, new Date(y, m, 0).getDate()),
          d = iso(new Date(y, m - 1, day));
        if (d > monthEnd()) break;
        const { id, day: _, lastMonth, dueOffset = 0, ...data } = r,
          month = d.slice(0, 7);
        ops.push([
          'transactions',
          'put',
          {
            ...data,
            id: `${id}:${month}`,
            seriesId: id,
            date: d,
            dueDate: cardOf(data.cardId) ? invoice(d, cardOf(data.cardId)).due : addDays(d, dueOffset),
            status: 'pending',
            recurring: true,
          },
        ]);
        r.lastMonth = month;
        ops.push(['recurrences', 'put', { ...r }]);
      }
    }
    if (ops.length) {
      await DB.write(ops);
      state.transactions = await DB.all('transactions');
    }
  }
  function parseMoney(text) {
    let s = String(text).replace(/R\$|\s/g, '');
    const thousands = /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s);
    if (!thousands && !/^\d+([.,]\d{1,2})?$/.test(s)) return NaN;
    if (thousands) s = s.replace(/\./g, '');
    return Math.round(Number(s.replace(',', '.')) * 100);
  }
  async function saveTransaction(f) {
    const amountCents = parseMoney(f.amount),
      description = f.description.trim(),
      cat = category(f.categoryId);
    if (!(amountCents > 0 && amountCents <= 1e11)) throw Error('Informe um valor positivo, como 1.234,56.');
    if (!description) throw Error('Escreva uma descrição.');
    if (!cat || cat.type !== f.type) throw Error('Escolha uma categoria do mesmo tipo.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date) || f.date < '1900-01-01') throw Error('Informe uma data válida.');
    const old = state.transactions.find((t) => t.id === f.id);
    const method =
      ['debit', 'credit'].includes(f.method) && !(f.method === 'credit' && f.type === 'income') ? f.method : 'pix';
    // Só o crédito tem vencimento próprio; nos demais é a própria data.
    const cardId = state.cards.find((c) => c.id === f.cardId && c.type === method && f.type === 'expense')?.id || null;
    const card = cardOf(cardId);
    // Sem mudar data, cartão e forma, o vencimento gravado é preservado.
    const same = (x) => x && x.date === f.date && x.cardId === cardId && (x.method || method) === method;
    const num = old?.installment?.number || 1;
    const dueDate = card
        ? same(old)
          ? old.dueDate
          : invoice(addMonths(f.date, 1 - num), card, num - 1).due
        : (method === 'credit' && f.dueDate) || f.date,
      status = f.status === 'pending' ? 'pending' : 'paid';
    // Edição de uma compra parcelada inteira: refaz as parcelas mantendo o que já foi pago.
    const group = f.group
      ? state.transactions
          .filter((x) => x.installment?.groupId === f.group)
          .sort((a, b) => a.installment.number - b.installment.number)
      : [];
    const editing = group.length > 0;
    const parts = editing || (!old && f.type === 'expense' && f.split) ? Number(f.parts) : 1;
    if (editing || (f.split && !old)) {
      if (!(Number.isInteger(parts) && parts >= 2 && parts <= 360 && amountCents >= parts))
        throw Error('Informe de 2 a 360 parcelas.');
      if (f.recurring) throw Error('Uma compra parcelada não pode se repetir todo mês.');
      const already = Number(f.paidParts || 0);
      if (!(Number.isInteger(already) && already >= 0 && already <= parts))
        throw Error('As parcelas já pagas não podem passar do total.');
      const groupId = editing ? f.group : uid(),
        moved = editing && f.date !== group[0].date,
        base = Math.floor(amountCents / parts);
      const statusOf = (i, due) => {
        if (!editing) return i < already ? 'paid' : i ? 'pending' : status;
        // Data da compra corrigida: parcelas de meses anteriores ficam pagas.
        if (moved && due.slice(0, 7) < today().slice(0, 7)) return 'paid';
        return group.find((x) => x.installment.number === i + 1)?.status || 'pending';
      };
      const kept = same(group[0]) && (card || dueDate === group[0].dueDate);
      const dueAt = (i) =>
        (kept && group.find((x) => x.installment.number === i + 1)?.dueDate) ||
        (card ? invoice(f.date, card, i).due : addMonths(dueDate, i));
      await DB.write([
        ...group.map((x) => ['transactions', 'delete', x.id]),
        ...Array.from({ length: parts }, (_, i) => [
          'transactions',
          'put',
          {
            id: `${groupId}:${i + 1}`,
            type: 'expense',
            method,
            cardId,
            description,
            categoryId: f.categoryId,
            amountCents: i ? base : amountCents - base * (parts - 1), // sobra de centavos na 1ª
            date: addMonths(f.date, i),
            dueDate: dueAt(i),
            status: statusOf(i, dueAt(i)),
            recurring: false,
            seriesId: null,
            installment: { groupId, number: i + 1, total: parts, totalCents: amountCents },
          },
        ]),
      ]);
      return load();
    }
    const data = { method, cardId, type: f.type, amountCents, description, categoryId: f.categoryId };
    const t = {
      ...data,
      id: old?.id || uid(),
      date: f.date,
      recurring: f.recurring,
      seriesId: old?.seriesId || null,
      dueDate,
      status,
      installment: old?.installment || null,
    };
    const ops = [];
    const rule = state.recurrences.find((r) => r.id === t.seriesId);
    if (f.recurring) {
      t.seriesId ||= uid();
      ops.push([
        'recurrences',
        'put',
        {
          ...data,
          id: t.seriesId,
          day: date(f.date).getDate(),
          dueOffset: Math.round((date(dueDate) - date(f.date)) / 864e5),
          lastMonth: rule?.lastMonth || f.date.slice(0, 7),
        },
      ]);
    } else if (rule) ops.push(['recurrences', 'delete', rule.id]);
    ops.push(['transactions', 'put', t]);
    await DB.write(ops);
    await load();
  }
  async function deleteTransaction(t, stopSeries) {
    const ops = [['transactions', 'delete', t.id]];
    if (stopSeries && t.seriesId) ops.push(['recurrences', 'delete', t.seriesId]);
    if (stopSeries && t.installment)
      state.transactions
        .filter((x) => x.id !== t.id && x.installment?.groupId === t.installment.groupId)
        .forEach((x) => ops.push(['transactions', 'delete', x.id]));
    await DB.write(ops);
    await load();
  }
  async function togglePaid(t) {
    await DB.write([['transactions', 'put', { ...t, status: t.status === 'paid' ? 'pending' : 'paid' }]]);
    await load();
  }
  async function markPaid(list) {
    await DB.write(list.map((t) => ['transactions', 'put', { ...t, status: 'paid' }]));
    await load();
  }
  // Quantas parcelas vencem em meses anteriores ao atual.
  const pastParts = (due, parts) =>
    Array.from({ length: parts }, (_, i) => addMonths(due, i).slice(0, 7)).filter((m) => m < today().slice(0, 7))
      .length;
  const backup = () =>
    JSON.stringify({ app: 'meu-caixa', version: 2, exportedAt: new Date().toISOString(), ...state }, null, 2);
  async function importData(result, replace) {
    const ops = [];
    let added;
    if (result.kind === 'backup') {
      const d = result.data;
      for (const k in state) {
        if (!d[k]) continue; // backups antigos não têm cartões
        if (replace) ops.push([k, 'clear']);
        d[k].forEach((v) => ops.push([k, 'put', v]));
      }
      defaults
        .filter((c) => c.id.startsWith('other-'))
        .forEach((c) => {
          if (![...d.categories, ...(replace ? [] : state.categories)].some((x) => x.id === c.id))
            ops.push(['categories', 'put', c]);
        });
      added = d.transactions.length;
    } else {
      if (replace) ops.push(['transactions', 'clear'], ['recurrences', 'clear']);
      const have = new Set(replace ? [] : state.transactions.map((t) => t.id));
      const fresh = result.items.filter((x) => !have.has(x.id));
      fresh.forEach(({ category: name, ...x }) => {
        const cat = state.categories.find((c) => c.type === x.type && c.name === name);
        ops.push([
          'transactions',
          'put',
          {
            ...x,
            categoryId: cat?.id || 'other-' + x.type,
            dueDate: x.date,
            status: x.date <= today() ? 'paid' : 'pending',
            recurring: false,
            seriesId: null,
          },
        ]);
      });
      added = fresh.length;
    }
    await DB.write(ops);
    await load();
    return added;
  }
  async function saveCard(f) {
    const bank = f.bank.trim(),
      type = f.type === 'debit' ? 'debit' : 'credit';
    const limitCents = type === 'credit' ? parseMoney(f.limit) : 0;
    if (!bank) throw Error('Informe o banco do cartão.');
    if (type === 'credit' && !(limitCents > 0)) throw Error('Informe o limite, como 2.000,00.');
    const dueDay = type === 'credit' ? Number(f.dueDay) : null,
      closingDay = type === 'credit' ? Number(f.closingDay) : null;
    if (type === 'credit' && !(Number.isInteger(closingDay) && closingDay >= 1 && closingDay <= 31))
      throw Error('Informe o dia do fechamento, de 1 a 31.');
    if (type === 'credit' && !(Number.isInteger(dueDay) && dueDay >= 1 && dueDay <= 31))
      throw Error('Informe o dia do vencimento, de 1 a 31.');
    const id = f.id || uid();
    const ops = [['cards', 'put', { id, bank, type, format: f.format, limitCents, color: f.color, dueDay, closingDay }]];
    // Ao trocar fechamento ou vencimento, só as despesas PENDENTES são recalculadas.
    const prev = state.cards.find((c) => c.id === id);
    if (dueDay && (dueDay !== prev?.dueDay || closingDay !== prev?.closingDay))
      state.transactions
        .filter((t) => t.cardId === id && t.type === 'expense' && t.status === 'pending')
        .forEach((t) => {
          const n = (t.installment?.number || 1) - 1;
          const first =
            n &&
            state.transactions.find(
              (x) => x.installment?.groupId === t.installment.groupId && x.installment.number === 1,
            );
          const bought = n ? first?.date || addMonths(t.date, -n) : t.date;
          ops.push(['transactions', 'put', { ...t, dueDate: invoice(bought, { dueDay, closingDay }, n).due }]);
        });
    await DB.write(ops);
    await load();
  }
  async function deleteCard(c) {
    const unlink = (s) => state[s].filter((x) => x.cardId === c.id).map((x) => [s, 'put', { ...x, cardId: null }]);
    await DB.write([...unlink('transactions'), ...unlink('recurrences'), ['cards', 'delete', c.id]]);
    await load();
  }
  async function saveCategory(f) {
    const name = f.name.trim(),
      old = category(f.id),
      type = old ? old.type : f.type;
    if (!name) throw Error('Dê um nome à categoria.');
    if (state.categories.some((c) => c.id !== f.id && c.type === type && c.name.toLowerCase() === name.toLowerCase()))
      throw Error('Já existe uma categoria com esse nome.');
    await DB.write([
      [
        'categories',
        'put',
        {
          id: old?.id || uid(),
          name,
          type,
          color: f.color,
          icon: f.icon.trim() || '🏷️',
          order: old ? old.order : 1000 + state.categories.length,
        },
      ],
    ]);
    await load();
  }
  // Troca a categoria de lugar com a vizinha do mesmo tipo (step: -1 sobe, 1 desce).
  async function moveCategory(c, step) {
    const list = state.categories.filter((x) => x.type === c.type),
      i = list.findIndex((x) => x.id === c.id),
      j = i + step;
    if (!list[j]) return;
    [list[i], list[j]] = [list[j], list[i]];
    await DB.write(list.map((x, order) => ['categories', 'put', { ...x, order }]));
    await load();
  }
  // Ao excluir, os lançamentos vão para "Outros" do mesmo tipo.
  async function deleteCategory(c) {
    const to = 'other-' + c.type;
    const move = (s) => state[s].filter((x) => x.categoryId === c.id).map((x) => [s, 'put', { ...x, categoryId: to }]);
    await DB.write([...move('transactions'), ...move('recurrences'), ['categories', 'delete', c.id]]);
    await load();
  }
  function range(period, from, to) {
    const n = new Date(),
      y = n.getFullYear(),
      m = n.getMonth();
    if (period === 'day') return [today(), today()];
    if (period === 'week') {
      // segunda a domingo
      const a = new Date(y, m, n.getDate() - ((n.getDay() + 6) % 7));
      return [iso(a), iso(new Date(a.getFullYear(), a.getMonth(), a.getDate() + 6))];
    }
    if (period === 'month') return [iso(new Date(y, m, 1)), iso(new Date(y, m + 1, 0))];
    if (period === 'year') return [`${y}-01-01`, `${y}-12-31`];
    from ||= '1900-01-01';
    to ||= '9999-12-31';
    return from <= to ? [from, to] : [to, from];
  }
  function query({ period, from, to, type, categoryId, status }) {
    const [a, b] = range(period, from, to);
    const match = (t) =>
      (!type || t.type === type) && (!categoryId || t.categoryId === categoryId) && (!status || t.status === status);
    // "Pendentes" também traz o que está atrasado de antes do período.
    const list = state.transactions.filter(
      (t) => match(t) && (status === 'pending' ? t.dueDate <= b : t.date >= a && t.date <= b),
    );
    const income = sum(
      list.filter((t) => t.type === 'income'),
      (t) => t.amountCents,
    );
    const expense = sum(
      list.filter((t) => t.type === 'expense'),
      (t) => t.amountCents,
    );
    const paid = state.transactions.filter((t) => t.status === 'paid');
    const balance = sum(paid, signed);
    const open = state.transactions.filter((t) => t.status === 'pending' && t.dueDate <= monthEnd());
    const toPay = sum(
      open.filter((t) => t.type === 'expense'),
      (t) => t.amountCents,
    );
    const overdue = open.filter((t) => t.type === 'expense' && t.dueDate < today()).length;
    const forecast = balance + sum(open, signed);
    const byCategory = {};
    list
      .filter((t) => t.type === 'expense')
      .forEach((t) => (byCategory[t.categoryId] = (byCategory[t.categoryId] || 0) + t.amountCents));
    // Agrupa por dia; acima de 62 dias de intervalo, por mês.
    const dates = list.map((t) => t.date).sort();
    const size = dates.length && (date(dates.at(-1)) - date(dates[0])) / 864e5 > 62 ? 7 : 10;
    const buckets = {};
    list.forEach((t) => ((buckets[t.date.slice(0, size)] ||= { income: 0, expense: 0 })[t.type] += t.amountCents));
    // Saldo acumulado: parte de tudo que veio antes do período (sem filtros).
    let running = sum(
      paid.filter((t) => t.date < a),
      signed,
    );
    const moves = {};
    paid.filter((t) => t.date >= a && t.date <= b).forEach((t) => (moves[t.date] = (moves[t.date] || 0) + signed(t)));
    const evolution = Object.keys(moves)
      .sort()
      .map((d) => [d, (running += moves[d])]);
    return {
      toPay,
      overdue,
      forecast,
      list,
      income,
      expense,
      balance,
      byCategory,
      buckets: Object.entries(buckets).sort(),
      evolution,
    };
  }
  function csv(list) {
    // Aspas escapadas; apóstrofo neutraliza fórmulas em planilhas.
    const q = (v) =>
      `"${String(v ?? '')
        .replace(/^[=+\-@\t\r]/, "'$&")
        .replace(/"/g, '""')}"`;
    const rows = list.map((t) =>
      [
        t.date,
        t.type === 'income' ? 'Receita' : 'Despesa',
        t.description,
        category(t.categoryId)?.name,
        (t.amountCents / 100).toFixed(2).replace('.', ','),
        t.recurring ? 'Sim' : 'Não',
        t.status === 'paid' ? 'Pago' : 'Pendente',
        t.dueDate,
        t.installment ? `${t.installment.number} de ${t.installment.total}` : '',
        { pix: 'Pix', debit: 'Débito', credit: 'Crédito' }[t.method],
      ]
        .map(q)
        .join(';'),
    );
    return (
      '\ufeffData;Tipo;Descrição;Categoria;Valor;Recorrente;Status;Vencimento;Parcela;Pagamento\r\n' + rows.join('\r\n')
    );
  }
  return {
    state,
    load,
    category,
    today,
    query,
    csv,
    saveTransaction,
    deleteTransaction,
    saveCategory,
    moveCategory,
    deleteCategory,
    togglePaid,
    markPaid,
    pastParts,
    dueOn,
    dueDayOf,
    invoice,
    closingFor,
    cardOf,
    saveCard,
    deleteCard,
    backup,
    importData,
  };
})();
