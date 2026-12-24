// Backup JSON e extratos CSV/OFX: só lê e valida, não grava nada.
const Importer = (() => {
  const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
  const isType = (s) => s === 'income' || s === 'expense';
  const isId = (s) => typeof s === 'string' && s.length > 0;
  const cents = (n) => Number.isInteger(n) && n > 0 && n <= 1e11;

  function backup(text) {
    const d = JSON.parse(text);
    const ok =
      d?.app === 'meu-caixa' &&
      [d.transactions, d.categories, d.recurrences].every(Array.isArray) &&
      d.categories.every(
        (c) => isId(c.id) && isType(c.type) && [c.name, c.color, c.icon].every((v) => typeof v === 'string'),
      ) &&
      d.transactions.every(
        (t) =>
          isId(t.id) &&
          isType(t.type) &&
          cents(t.amountCents) &&
          isDate(t.date) &&
          typeof t.description === 'string' &&
          isId(t.categoryId),
      ) &&
      d.recurrences.every(
        (r) =>
          isId(r.id) &&
          isType(r.type) &&
          cents(r.amountCents) &&
          /^\d{4}-\d{2}$/.test(r.lastMonth) &&
          r.day >= 1 &&
          r.day <= 31,
      );
    const cardsOk =
      d?.cards === undefined ||
      (Array.isArray(d.cards) &&
        d.cards.every(
          (c) =>
            isId(c.id) &&
            typeof c.bank === 'string' &&
            typeof c.color === 'string' &&
            ['credit', 'debit'].includes(c.type) &&
            Number.isInteger(c.limitCents),
        ));
    if (!ok || !cardsOk) throw Error('Este arquivo não é um backup válido do Meu Caixa.');
    return d;
  }
  function money(s) {
    s = String(s)
      .replace(/R\$|\s|\+/g, '')
      .replace('−', '-');
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    else s = s.replace(/,/g, '');
    return s ? Math.round(Number(s) * 100) : NaN;
  }
  function day(s) {
    const br = String(s).match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    const d = br ? `${br[3]}-${br[2]}-${br[1]}` : String(s).slice(0, 10);
    return isDate(d) && !isNaN(Date.parse(d)) ? d : null;
  }
  function rows(text) {
    const first = text.split(/\r?\n/)[0];
    const sep = [';', '\t', ','].find((c) => first.includes(c)) || ';';
    const out = [[]];
    let value = '',
      quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c !== '"') value += c;
        else if (text[i + 1] === '"') {
          value += c;
          i++;
        } else quoted = false;
      } else if (c === '"' && !value) quoted = true;
      else if (c === sep || c === '\n') {
        out.at(-1).push(value.trim());
        value = '';
        if (c === '\n') out.push([]);
      } else if (c !== '\r') value += c;
    }
    out.at(-1).push(value.trim());
    return out.filter((r) => r.some(Boolean));
  }
  const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  function csv(text) {
    const [head, ...body] = rows(text.replace(/^\ufeff/, ''));
    const names = (head || []).map(plain);
    const col = (re) => names.findIndex((n) => re.test(n));
    const d = col(/^(data|date)/),
      v = col(/^(valor|amount|value)/),
      desc = col(/desc|hist|title|memo|lancamento|detalhe/);
    if (d < 0 || v < 0 || desc < 0) throw Error('O CSV precisa de colunas de data, descrição e valor.');
    const type = col(/^tipo/),
      cat = col(/^categoria/);
    return body.map((r) => {
      const kind = plain(r[type] || '');
      return {
        date: day(r[d]),
        signed: money(r[v] ?? ''),
        description: r[desc] || '',
        category: r[cat],
        type: kind === 'receita' ? 'income' : kind === 'despesa' ? 'expense' : null,
      };
    });
  }
  function ofx(text) {
    return text
      .split(/<STMTTRN>/i)
      .slice(1)
      .map((block) => {
        const tag = (n) => block.match(new RegExp(`<${n}>([^<\r\n]*)`, 'i'))?.[1].trim() || '';
        const d = tag('DTPOSTED');
        return {
          date: day(`${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`),
          signed: money(tag('TRNAMT')),
          description: (tag('MEMO') || tag('NAME')).replace(/&amp;/g, '&'),
          fitid: tag('FITID'),
        };
      });
  }
  // Retorna { kind:'backup', data } ou { kind:'statement', items, skipped }.
  async function read(file, cardBill) {
    const bytes = await file.arrayBuffer();
    let text;
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      text = new TextDecoder('windows-1252').decode(bytes);
    }
    const ext = file.name.split('.').pop().toLowerCase();
    if (ext === 'json') return { kind: 'backup', data: backup(text) };
    const all = ext === 'ofx' ? ofx(text) : csv(text),
      seen = {};
    const items = all
      .filter((x) => x.date && cents(Math.abs(x.signed)))
      .map((x) => {
        const type = x.type || ((cardBill ? x.signed > 0 : x.signed < 0) ? 'expense' : 'income');
        const key = `${x.date}|${x.signed}|${x.fitid || x.description}`;
        seen[key] = (seen[key] || 0) + 1; // o id estável evita duplicar ao reimportar
        return {
          id: `imp:${key}|${seen[key]}`,
          date: x.date,
          type,
          amountCents: Math.abs(x.signed),
          description: x.description.slice(0, 80) || 'Sem descrição',
          category: x.category,
        };
      });
    if (!items.length) throw Error('Nenhuma transação válida encontrada no arquivo.');
    return { kind: 'statement', items, skipped: all.length - items.length };
  }
  return { read };
})();
