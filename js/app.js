// Interface: eventos e renderização.
const { $, money, esc, toast, confirmDelete, countTo, leave } = UI;
const fTx = $('fTx'),
  fCat = $('fCatForm');
const field = (f, n) => f.elements.namedItem(n);
let current;

const filters = () => ({
  period: $('period').value,
  from: $('from').value,
  to: $('to').value,
  type: $('fType').value,
  categoryId: $('fCat').value,
  status: $('fStatus').value,
});
const options = (list) =>
  list.map((c) => `<option value="${esc(c.id)}">${esc(c.icon)} ${esc(T(c.name))}</option>`).join('');

function renderList(animate = false) {
  $('list').classList.toggle('animate', animate === true);
  const [key, dir] = $('sort').value.split('-'),
    term = $('search').value.trim().toLowerCase();
  const prop = key === 'amount' ? 'amountCents' : key;
  const list = current.list
    .filter((t) => `${t.description} ${S.category(t.categoryId).name}`.toLowerCase().includes(term))
    .sort(
      (a, b) =>
        (prop === 'amountCents' ? a[prop] - b[prop] : a[prop].localeCompare(b[prop])) * (dir === 'asc' ? 1 : -1),
    );
  $('list').innerHTML =
    list
      .map((t, i) => {
        const c = S.category(t.categoryId);
        return `<li data-id="${esc(t.id)}" style="--i:${Math.min(i, 10)}">
    <span class="icon" style="border-color:${esc(c.color)}">${esc(c.icon)}</span>
    <div class="info">${esc(t.description)}<small>${esc(T(c.name))}${S.state.cards.some((k) => k.id === t.cardId) ? ', ' + esc(S.state.cards.find((k) => k.id === t.cardId).bank) : ''}${{ pix: ', Pix', debit: ', ' + T('Débito'), credit: ', ' + T('Crédito') }[t.method] || ''}, ${t.date.split('-').reverse().join('/')}${t.recurring ? ', 🔁 ' + T('mensal') : ''}${t.installment ? `, <em>${T('Parcela {0}/{1}', t.installment.number, t.installment.total)}</em>` : ''}</small>
    <small class="${t.status === 'pending' && t.dueDate < S.today() ? 'expense' : ''}">${t.status === 'paid' ? T('Pago') : `${T(t.dueDate < S.today() ? 'Atrasado' : 'Pendente')}, ${T(t.method === 'credit' ? 'fatura vence' : 'para')} ${t.dueDate.split('-').reverse().join('/')}`}</small>
    <b class="${t.type}">${t.type === 'income' ? '+' : '−'} ${money(t.amountCents)}</b></div>
    <button data-act="pay" title="${T(t.status === 'paid' ? 'Marcar como pendente' : 'Marcar como pago')}" aria-label="Pago" aria-pressed="${t.status === 'paid'}">✓</button><button data-act="edit" aria-label="Editar">✏️</button><button data-act="del" aria-label="Excluir">🗑️</button></li>`;
      })
      .join('') || `<li>${T('Nenhuma transação encontrada. Toque em “Nova transação” ou ajuste os filtros.')}</li>`;
}
function render() {
  const chosen = $('fCat').value;
  $('fCat').innerHTML = `<option value="">${T('Todas as categorias')}</option>` + options(S.state.categories);
  $('fCat').value = S.category(chosen) ? chosen : '';
  current = S.query(filters());
  const res = current.income - current.expense;
  countTo($('sBal'), current.balance);
  countTo($('sInc'), current.income);
  countTo($('sExp'), current.expense);
  countTo($('sRes'), res);
  $('sRes').className = res < 0 ? 'expense' : 'income';
  $('sRate').textContent = current.income ? T('{0}% da receita', Math.round((res / current.income) * 100)) : '';
  countTo($('sDue'), current.toPay);
  countTo($('sFore'), current.forecast);
  $('sFore').className = current.forecast < 0 ? 'expense' : '';
  $('sLate').textContent = current.overdue ? T('{0} em atraso', current.overdue) : T('Nada em atraso');
  Charts.render(current);
  renderList(true);
  const next = S.state.transactions
    .filter((t) => t.type === 'expense' && t.status === 'pending')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);
  $('upcoming').innerHTML =
    next
      .map(
        (t) =>
          `<li><span class="icon" style="border-color:${esc(S.category(t.categoryId).color)}">${esc(S.category(t.categoryId).icon)}</span><div class="info">${esc(t.description)}<small class="${t.dueDate < S.today() ? 'expense' : ''}">${T(t.dueDate < S.today() ? 'Atrasado' : 'Pendente')}, ${t.dueDate.split('-').reverse().join('/')}</small></div><b>${money(t.amountCents)}</b></li>`,
      )
      .join('') || `<li>${T('Nenhuma conta pendente.')}</li>`;
  Cards.render();
  $('cats').innerHTML = S.state.categories
    .map(
      (
        c,
        i,
      ) => `<li data-id="${esc(c.id)}"><span class="icon" style="border-color:${esc(c.color)}">${esc(c.icon)}</span>
    <div class="info">${esc(T(c.name))}<small>${T(c.type === 'income' ? 'Receita' : 'Despesa')}</small></div>
    <button data-act="up" aria-label="${T('Subir')}" ${S.state.categories[i - 1]?.type === c.type ? '' : 'disabled'}>▲</button><button data-act="down" aria-label="${T('Descer')}" ${S.state.categories[i + 1]?.type === c.type ? '' : 'disabled'}>▼</button>
    <button data-act="edit" aria-label="Editar">✏️</button>${c.id.startsWith('other-') ? '' : '<button data-act="del" aria-label="Excluir">🗑️</button>'}</li>`,
    )
    .join('');
}
function fillCategories(selected) {
  field(fTx, 'categoryId').innerHTML = options(S.state.categories.filter((c) => c.type === field(fTx, 'type').value));
  if (selected) field(fTx, 'categoryId').value = selected;
}
function openTx(t, card) {
  fTx.reset();
  typedPaid = false;
  fTx.querySelector('.error').textContent = '';
  $('txTitle').textContent = T(t ? 'Editar transação' : 'Nova transação');
  field(fTx, 'id').value = t?.id || '';
  field(fTx, 'group').value = '';
  for (const n of ['type', 'status', 'recurring']) field(fTx, n).closest('label').hidden = false;
  field(fTx, 'type').value = t?.type || 'expense';
  field(fTx, 'amount').value = t ? (t.amountCents / 100).toFixed(2).replace('.', ',') : '';
  field(fTx, 'description').value = t?.description || '';
  field(fTx, 'date').value = t?.date || S.today();
  field(fTx, 'recurring').checked = !!t && S.state.recurrences.some((r) => r.id === t.seriesId);
  field(fTx, 'dueDate').value = t?.dueDate || S.today();
  field(fTx, 'status').value = t?.status || 'paid';
  field(fTx, 'method').value = t?.method || (t && t.dueDate !== t.date ? 'credit' : 'pix');
  if (card) field(fTx, 'method').value = card.type;
  lastDate = field(fTx, 'date').value;
  toggleSplit();
  toggleMethod(card?.id || t?.cardId);
  if (card && card.type === 'credit') field(fTx, 'status').value = 'pending';
  fillCategories(t?.categoryId);
  $('dTx').showModal();
  $('dTx').scrollTop = 0;
}
async function run(action, message) {
  try {
    await action();
    render();
    toast(T(message));
    return true;
  } catch (e) {
    toast(T('Não foi possível concluir: ') + T(e.message));
    return false;
  }
}
function submit(form, save, message, done) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    if (form === fTx) {
      data.recurring = field(form, 'recurring').checked;
      data.split = !$('splitBox').hidden && field(form, 'split').checked;
    }
    const button = form.querySelector('.primary');
    button.disabled = true; // evita duplo envio
    try {
      await save(data);
      render();
      toast(T(message));
      done();
    } catch (err) {
      form.querySelector('.error').textContent = T(err.message);
    } finally {
      button.disabled = false;
    }
  });
}
submit(fTx, S.saveTransaction, 'Transação salva', () => $('dTx').close());
submit(fCat, S.saveCategory, 'Categoria salva', () => fCat.reset());
fCat.addEventListener('reset', () => {
  field(fCat, 'id').value = '';
  field(fCat, 'type').disabled = false;
  fCat.querySelector('.error').textContent = '';
});
// Editar a compra inteira: o valor é o total e a data é a da compra.
function openPurchase(group) {
  const first = group[0];
  openTx(first);
  field(fTx, 'group').value = first.installment.groupId;
  field(fTx, 'amount').value = (first.installment.totalCents / 100).toFixed(2).replace('.', ',');
  field(fTx, 'parts').value = first.installment.total;
  $('partsBox').hidden = false;
  for (const n of ['type', 'status', 'recurring']) field(fTx, n).closest('label').hidden = true;
  $('txTitle').textContent = T('Editar compra parcelada');
}
function toggleSplit() {
  $('splitBox').hidden = !!field(fTx, 'id').value || field(fTx, 'type').value !== 'expense';
  $('partsBox').hidden = $('splitBox').hidden || !field(fTx, 'split').checked;
  $('paidBox').hidden = $('partsBox').hidden;
  suggestPaid();
}
// Cartão com dia fixo: o vencimento é calculado pela data da compra.
function syncDue() {
  const card = field(fTx, 'method').value === 'credit' && S.cardOf(field(fTx, 'cardId').value),
    bought = field(fTx, 'date').value;
  field(fTx, 'dueDate').readOnly = !!card;
  if (!card || !bought) return;
  const old = S.state.transactions.find((t) => t.id === field(fTx, 'id').value),
    n = (!field(fTx, 'group').value && old?.installment?.number) || 1;
  const [y, m, d] = bought.split('-').map(Number),
    base = new Date(y, m - n, 1),
    first = `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}-${String(Math.min(d, new Date(y, m - n + 1, 0).getDate())).padStart(2, '0')}`;
  field(fTx, 'dueDate').value =
    old && old.date === bought && old.cardId === card.id ? old.dueDate : S.invoice(first, card, n - 1).due;
}
// Sugere como pagas as parcelas de meses anteriores, até a pessoa digitar outro número.
let typedPaid = false;
function suggestPaid() {
  const parts = Math.min(Number(field(fTx, 'parts').value) || 0, 360);
  const credit = field(fTx, 'method').value === 'credit';
  const due = (credit && field(fTx, 'dueDate').value) || field(fTx, 'date').value;
  if (!typedPaid && due) field(fTx, 'paidParts').value = S.pastParts(due, parts);
}
field(fTx, 'paidParts').oninput = () => (typedPaid = true);
field(fTx, 'parts').oninput = field(fTx, 'dueDate').oninput = suggestPaid;
field(fTx, 'split').onchange = toggleSplit;
function toggleMethod(selected) {
  const income = field(fTx, 'type').value === 'income';
  $('creditTab').hidden = income;
  if (income && field(fTx, 'method').value === 'credit') field(fTx, 'method').value = 'pix';
  const method = field(fTx, 'method').value;
  $('dueBox').hidden = method !== 'credit';
  const list = income ? [] : S.state.cards.filter((c) => c.type === method);
  $('cardBox').hidden = !list.length;
  field(fTx, 'cardId').innerHTML =
    '<option value="">' +
    T('Sem cartão') +
    '</option>' +
    list.map((c) => `<option value="${esc(c.id)}">${esc(c.bank)}</option>`).join('');
  field(fTx, 'cardId').value = list.some((c) => c.id === selected) ? selected : '';
  syncDue();
}
fTx.querySelectorAll('[name=method]').forEach(
  (r) =>
    (r.onchange = () => {
      toggleMethod(field(fTx, 'cardId').value); // compra nova no crédito começa pendente
      suggestPaid();
      if (!field(fTx, 'id').value) field(fTx, 'status').value = r.value === 'credit' ? 'pending' : 'paid';
    }),
);
field(fTx, 'type').onchange = () => {
  fillCategories();
  toggleSplit();
  toggleMethod();
};
// O vencimento acompanha a data até ser alterado à parte.
let lastDate;
field(fTx, 'date').onfocus = (e) => (lastDate = e.target.value);
field(fTx, 'date').onchange = (e) => {
  if (field(fTx, 'dueDate').value === lastDate) field(fTx, 'dueDate').value = e.target.value;
  lastDate = e.target.value;
  syncDue();
  suggestPaid();
};
field(fTx, 'cardId').onchange = () => {
  syncDue();
  suggestPaid();
};
function tab(name) {
  for (const [id, button] of [
    ['home', 'tabHome'],
    ['cards', 'tabCards'],
    ['help', 'tabHelp'],
  ]) {
    $(id).hidden = id !== name;
    $(button).setAttribute('aria-selected', id === name);
  }
  $('bAdd').hidden = name !== 'home';
}
$('tabHome').onclick = () => tab('home');
$('tabCards').onclick = () => tab('cards');
$('tabHelp').onclick = () => tab('help');
$('bAdd').onclick = () => openTx();
$('bCats').onclick = () => {
  fCat.reset();
  $('dCat').showModal();
};
$('cYes').onclick = () => $('dConfirm').close('yes');
$('cNo').onclick = () => $('dConfirm').close();
document.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => b.closest('dialog').close()));
['period', 'from', 'to', 'fType', 'fCat', 'fStatus'].forEach(
  (id) =>
    ($(id).onchange = () => {
      $('custom').hidden = $('period').value !== 'custom';
      render();
    }),
);
$('search').oninput = () => renderList();
$('sort').onchange = () => renderList(true);

$('list').onclick = async (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (!act) return;
  const t = S.state.transactions.find((x) => x.id === e.target.closest('li').dataset.id);
  if (act === 'pay')
    return run(() => S.togglePaid(t), t.status === 'paid' ? 'Marcada como pendente' : 'Marcada como paga');
  if (act === 'edit') return openTx(t);
  const rec = !!t.installment || S.state.recurrences.some((r) => r.id === t.seriesId);
  // Parcelas começam desmarcadas, para não apagar a compra inteira sem querer.
  const stop = rec && {
    label: t.installment
      ? T('Excluir todas as {0} parcelas', t.installment.total)
      : T('Também encerrar a repetição mensal'),
    checked: !t.installment,
  };
  if (
    await confirmDelete(
      T('Excluir transação?'),
      `“${t.description}”, ${money(t.amountCents)}. ${T('Essa ação não pode ser desfeita.')}`,
      stop,
    )
  ) {
    const all = rec && $('cStop').checked;
    await leave($('list').querySelector(`[data-id="${CSS.escape(t.id)}"]`));
    run(() => S.deleteTransaction(t, all), 'Transação excluída');
  }
};
$('cats').onclick = async (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (!act) return;
  const c = S.category(e.target.closest('li').dataset.id);
  if (act === 'up' || act === 'down') return run(() => S.moveCategory(c, act === 'up' ? -1 : 1), 'Ordem atualizada');
  if (act === 'edit') {
    ['id', 'name', 'icon', 'color', 'type'].forEach((k) => (field(fCat, k).value = c[k]));
    field(fCat, 'type').disabled = true;
    field(fCat, 'name').focus();
    return;
  }
  if (await confirmDelete(T('Excluir categoria?'), `“${T(c.name)}”. ${T('Os lançamentos irão para “Outros”.')}`))
    run(() => S.deleteCategory(c), 'Categoria excluída');
};
function download(name, content, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
let pending;
async function readFile() {
  const file = $('file').files[0];
  pending = null;
  $('bImport').disabled = true;
  $('preview').textContent = '';
  if (!file) return;
  try {
    pending = await Importer.read(file, $('cardBill').checked);
    const list = pending.kind === 'backup' ? pending.data.transactions : pending.items;
    $('preview').textContent = T(
      '{0} transações encontradas, {1} linhas ignoradas.',
      list.length,
      pending.skipped || 0,
    );
    $('bImport').disabled = false;
  } catch (e) {
    $('preview').textContent = T(e.message);
  }
}
$('file').onchange = $('cardBill').onchange = readFile;
$('bData').onclick = () => {
  $('file').value = '';
  readFile();
  $('mode').value = 'merge';
  $('dData').showModal();
};
const saveBackup = () => download(`meu-caixa-backup-${S.today()}.json`, S.backup(), 'application/json');
$('bBackup').onclick = () => {
  saveBackup();
  toast(T('Backup baixado'));
};
$('bImport').onclick = async () => {
  const replace = $('mode').value === 'replace';
  $('bImport').disabled = true;
  if (replace) saveBackup(); // cópia de segurança antes de sobrescrever
  try {
    const n = await S.importData(pending, replace);
    render();
    $('dData').close();
    toast(T('{0} transações importadas', n));
  } catch (e) {
    $('preview').textContent = T('Não foi possível importar: ') + T(e.message);
  }
};
$('bCsv').onclick = () => {
  if (!current?.list.length) return toast(T('Não há transações neste filtro para exportar.'));
  download(`transacoes-${S.today()}.csv`, S.csv(current.list), 'text/csv;charset=utf-8');
  toast(T('CSV exportado'));
};
function theme(name) {
  document.documentElement.dataset.theme = name;
  try {
    localStorage.setItem('theme', name);
  } catch {}
}
$('bTheme').onclick = () => {
  theme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  if (current) Charts.render(current);
};

(async () => {
  let saved;
  try {
    saved = localStorage.getItem('theme');
  } catch {}
  theme(saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  try {
    await DB.open();
    await S.load();
    await new Promise((ok) => setTimeout(ok, 350)); // tempo mínimo do skeleton
    document.body.classList.remove('loading');
    render();
  } catch (e) {
    document.body.classList.remove('loading');
    toast(T('Erro ao abrir o banco de dados: ') + e.message);
  }
})();
