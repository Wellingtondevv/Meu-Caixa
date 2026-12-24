// Idiomas: o português é a chave; [inglês, espanhol].
const I18N = {
  Despesas: ['Expenses', 'Gastos'],
  'Total: {0}': ['Total: {0}', 'Total: {0}'],
  Quitado: ['Paid off', 'Liquidado'],
  Subir: ['Move up', 'Subir'],
  Descer: ['Move down', 'Bajar'],
  'Ordem atualizada': ['Order updated', 'Orden actualizado'],
  Categorias: ['Categories', 'Categorías'],
  Backup: ['Backup', 'Copia de seguridad'],
  'Exportar CSV': ['Export CSV', 'Exportar CSV'],
  'Alternar tema': ['Toggle theme', 'Cambiar tema'],
  Painel: ['Dashboard', 'Panel'],
  Cartões: ['Cards', 'Tarjetas'],
  Ajuda: ['Help', 'Ayuda'],
  Hoje: ['Today', 'Hoy'],
  Semana: ['Week', 'Semana'],
  Mês: ['Month', 'Mes'],
  Ano: ['Year', 'Año'],
  Personalizado: ['Custom', 'Personalizado'],
  De: ['From', 'Desde'],
  Até: ['To', 'Hasta'],
  Tipo: ['Type', 'Tipo'],
  'Todos os tipos': ['All types', 'Todos los tipos'],
  Receitas: ['Income', 'Ingresos'],
  Categoria: ['Category', 'Categoría'],
  Status: ['Status', 'Estado'],
  'Pagas e pendentes': ['Paid and pending', 'Pagados y pendientes'],
  Pendentes: ['Pending', 'Pendientes'],
  Pagas: ['Paid', 'Pagados'],
  'Saldo atual': ['Current balance', 'Saldo actual'],
  'Somente o que está marcado como pago': ['Only what is marked as paid', 'Solo lo marcado como pagado'],
  'Receitas do período': ['Income in period', 'Ingresos del período'],
  'Despesas do período': ['Expenses in period', 'Gastos del período'],
  'Resultado do período': ['Result for period', 'Resultado del período'],
  'Falta pagar no mês': ['Left to pay this month', 'Falta pagar este mes'],
  'Saldo previsto no fim do mês': ['Expected balance at month end', 'Saldo previsto a fin de mes'],
  'Saldo atual e tudo o que está pendente': [
    'Current balance plus everything pending',
    'Saldo actual y todo lo pendiente',
  ],
  'Despesas por categoria': ['Expenses by category', 'Gastos por categoría'],
  'Sem despesas neste filtro.': ['No expenses for this filter.', 'Sin gastos en este filtro.'],
  'Receitas x despesas': ['Income vs expenses', 'Ingresos y gastos'],
  'Evolução do saldo': ['Balance over time', 'Evolución del saldo'],
  Transações: ['Transactions', 'Movimientos'],
  'Buscar descrição ou categoria': ['Search description or category', 'Buscar descripción o categoría'],
  Ordenar: ['Sort', 'Ordenar'],
  'Mais recentes': ['Newest', 'Más recientes'],
  'Mais antigas': ['Oldest', 'Más antiguos'],
  'Maior valor': ['Highest amount', 'Mayor valor'],
  'Menor valor': ['Lowest amount', 'Menor valor'],
  '+ Nova transação': ['+ New transaction', '+ Nuevo movimiento'],
  Despesa: ['Expense', 'Gasto'],
  Receita: ['Income', 'Ingreso'],
  'Forma de pagamento': ['Payment method', 'Forma de pago'],
  Débito: ['Debit', 'Débito'],
  Crédito: ['Credit', 'Crédito'],
  Cartão: ['Card', 'Tarjeta'],
  'Sem cartão': ['No card', 'Sin tarjeta'],
  'Valor (R$)': ['Amount (R$)', 'Valor (R$)'],
  Descrição: ['Description', 'Descripción'],
  Data: ['Date', 'Fecha'],
  'Vencimento da fatura': ['Bill due date', 'Vencimiento del resumen'],
  Pago: ['Paid', 'Pagado'],
  Pendente: ['Pending', 'Pendiente'],
  'Parcelar (o valor acima é o total)': [
    'Split into installments (amount above is the total)',
    'En cuotas (el valor es el total)',
  ],
  'Quantidade de parcelas': ['Number of installments', 'Cantidad de cuotas'],
  'Repetir todo mês': ['Repeat monthly', 'Repetir cada mes'],
  Cancelar: ['Cancel', 'Cancelar'],
  Salvar: ['Save', 'Guardar'],
  Nome: ['Name', 'Nombre'],
  'Ícone (emoji)': ['Icon (emoji)', 'Icono (emoji)'],
  Cor: ['Color', 'Color'],
  Fechar: ['Close', 'Cerrar'],
  Limpar: ['Clear', 'Limpiar'],
  'Salvar categoria': ['Save category', 'Guardar categoría'],
  Excluir: ['Delete', 'Eliminar'],
  Editar: ['Edit', 'Editar'],
  'Backup e importação': ['Backup and import', 'Copia e importación'],
  'Baixar backup (JSON)': ['Download backup (JSON)', 'Descargar copia (JSON)'],
  'Importar backup JSON ou extrato CSV/OFX': [
    'Import JSON backup or CSV/OFX statement',
    'Importar copia JSON o extracto CSV/OFX',
  ],
  'Como importar': ['Import mode', 'Cómo importar'],
  'Mesclar com os dados atuais': ['Merge with current data', 'Combinar con los datos actuales'],
  'Sobrescrever os dados atuais': ['Overwrite current data', 'Sobrescribir los datos actuales'],
  'É fatura de cartão (valor positivo é despesa)': [
    'Card bill (positive values are expenses)',
    'Es resumen de tarjeta (positivo es gasto)',
  ],
  Importar: ['Import', 'Importar'],
  '+ Cadastrar cartão': ['+ Add card', '+ Agregar tarjeta'],
  'Não pedimos número, validade nem código.': [
    'No number, expiry date or code needed.',
    'No pedimos número, fecha ni código.',
  ],
  'Banco (digital ou físico)': ['Bank (digital or traditional)', 'Banco (digital o tradicional)'],
  Formato: ['Format', 'Formato'],
  Físico: ['Physical', 'Física'],
  Virtual: ['Virtual', 'Virtual'],
  'Limite (R$)': ['Limit (R$)', 'Límite (R$)'],
  'Cor do cartão': ['Card color', 'Color de la tarjeta'],
  'Salvar cartão': ['Save card', 'Guardar tarjeta'],
  'Nenhum cartão ainda. Cadastre o primeiro.': [
    'No cards yet. Add your first one.',
    'Aún no hay tarjetas. Agrega la primera.',
  ],
  'Toque no cartão para ver as despesas': ['Tap the card to see its expenses', 'Toca la tarjeta para ver sus gastos'],
  'Adicionar despesa': ['Add expense', 'Agregar gasto'],
  'Usado {0} de {1} ({2}%)': ['Used {0} of {1} ({2}%)', 'Usado {0} de {1} ({2}%)'],
  'Disponível {0}': ['Available {0}', 'Disponible {0}'],
  'Limite ultrapassado em {0}': ['Over limit by {0}', 'Límite superado en {0}'],
  'A pagar: {0}': ['To pay: {0}', 'Por pagar: {0}'],
  'Já pago: {0}': ['Already paid: {0}', 'Ya pagado: {0}'],
  'Nenhuma despesa neste cartão.': ['No expenses on this card.', 'No hay gastos en esta tarjeta.'],
  'Parcela {0}/{1}': ['Installment {0}/{1}', 'Cuota {0}/{1}'],
  mensal: ['monthly', 'mensual'],
  Atrasado: ['Overdue', 'Atrasado'],
  'fatura vence': ['bill due', 'vence el resumen'],
  para: ['for', 'para'],
  'Marcar como pendente': ['Mark as pending', 'Marcar como pendiente'],
  'Marcar como pago': ['Mark as paid', 'Marcar como pagado'],
  'Nenhuma transação encontrada. Toque em “Nova transação” ou ajuste os filtros.': [
    'No transactions found. Tap “New transaction” or change the filters.',
    'No hay movimientos. Toca “Nuevo movimiento” o cambia los filtros.',
  ],
  'Todas as categorias': ['All categories', 'Todas las categorías'],
  '{0}% da receita': ['{0}% of income', '{0}% de los ingresos'],
  '{0} em atraso': ['{0} overdue', '{0} atrasados'],
  'Nada em atraso': ['Nothing overdue', 'Nada atrasado'],
  'Editar transação': ['Edit transaction', 'Editar movimiento'],
  'Nova transação': ['New transaction', 'Nuevo movimiento'],
  'Transação salva': ['Transaction saved', 'Movimiento guardado'],
  'Categoria salva': ['Category saved', 'Categoría guardada'],
  'Cartão salvo': ['Card saved', 'Tarjeta guardada'],
  'Transação excluída': ['Transaction deleted', 'Movimiento eliminado'],
  'Categoria excluída': ['Category deleted', 'Categoría eliminada'],
  'Cartão excluído': ['Card deleted', 'Tarjeta eliminada'],
  'Marcada como paga': ['Marked as paid', 'Marcado como pagado'],
  'Marcada como pendente': ['Marked as pending', 'Marcado como pendiente'],
  'Excluir transação?': ['Delete transaction?', '¿Eliminar movimiento?'],
  'Excluir categoria?': ['Delete category?', '¿Eliminar categoría?'],
  'Excluir cartão?': ['Delete card?', '¿Eliminar tarjeta?'],
  'Essa ação não pode ser desfeita.': ['This cannot be undone.', 'No se puede deshacer.'],
  'Os lançamentos irão para “Outros”.': ['Its entries will move to “Other”.', 'Sus movimientos pasarán a “Otros”.'],
  'As despesas continuam na lista, sem cartão.': [
    'Expenses stay in the list, without a card.',
    'Los gastos siguen en la lista, sin tarjeta.',
  ],
  'Excluir todas as {0} parcelas': ['Delete all {0} installments', 'Eliminar las {0} cuotas'],
  'Também encerrar a repetição mensal': ['Also stop the monthly repeat', 'Detener también la repetición'],
  'Não há transações neste filtro para exportar.': ['No transactions to export.', 'No hay movimientos para exportar.'],
  'CSV exportado': ['CSV exported', 'CSV exportado'],
  'Backup baixado': ['Backup downloaded', 'Copia descargada'],
  '{0} transações encontradas, {1} linhas ignoradas.': [
    '{0} transactions found, {1} rows skipped.',
    '{0} movimientos, {1} filas ignoradas.',
  ],
  '{0} transações importadas': ['{0} transactions imported', '{0} movimientos importados'],
  'Não foi possível concluir: ': ['Could not complete: ', 'No se pudo completar: '],
  Saldo: ['Balance', 'Saldo'],
  Outros: ['Other', 'Otros'],
  'Outras receitas': ['Other income', 'Otros ingresos'],
  Alimentação: ['Food', 'Alimentación'],
  Moradia: ['Housing', 'Vivienda'],
  Transporte: ['Transport', 'Transporte'],
  Saúde: ['Health', 'Salud'],
  Lazer: ['Leisure', 'Ocio'],
  Salário: ['Salary', 'Salario'],
  'Informe um valor positivo, como 1.234,56.': [
    'Enter a positive amount, like 1.234,56.',
    'Ingresa un valor positivo, como 1.234,56.',
  ],
  'Escreva uma descrição.': ['Enter a description.', 'Escribe una descripción.'],
  'Escolha uma categoria do mesmo tipo.': ['Pick a category of the same type.', 'Elige una categoría del mismo tipo.'],
  'Informe uma data válida.': ['Enter a valid date.', 'Ingresa una fecha válida.'],
  'Informe o banco do cartão.': ['Enter the card’s bank.', 'Indica el banco de la tarjeta.'],
  'Informe o limite, como 2.000,00.': ['Enter the limit, like 2.000,00.', 'Indica el límite, como 2.000,00.'],
  'Toque em “+ Nova transação”, escolha o tipo e a forma de pagamento e preencha valor, descrição, categoria e data.': [
    'Tap “+ New transaction”, choose type and payment method, then fill in amount, description, category and date.',
    'Toca “+ Nuevo movimiento”, elige tipo y forma de pago y completa valor, descripción, categoría y fecha.',
  ],
  'O botão ✓ alterna o status. Só o que está pago entra no saldo atual.': [
    'The ✓ button switches the status. Only paid items count in the current balance.',
    'El botón ✓ cambia el estado. Solo lo pagado entra en el saldo actual.',
  ],
  'Para contas fixas, como aluguel. Cada mês aparece como pendente.': [
    'For fixed bills such as rent. Each month shows up as pending.',
    'Para cuentas fijas, como el alquiler. Cada mes aparece pendiente.',
  ],
  'Mostra saldo atual, o que falta pagar, o saldo previsto e os gráficos do período filtrado.': [
    'Shows current balance, what is left to pay, expected balance and charts for the filtered period.',
    'Muestra saldo actual, lo que falta pagar, saldo previsto y gráficos del período.',
  ],
  'Filtre por período, tipo, categoria ou status, e busque pela descrição.': [
    'Filter by period, type, category or status, and search by description.',
    'Filtra por período, tipo, categoría o estado y busca por descripción.',
  ],
  'Crie categorias com ícone e cor. Ao excluir uma, os lançamentos vão para “Outros”.': [
    'Create categories with icon and color. Deleting one moves its entries to “Other”.',
    'Crea categorías con icono y color. Al eliminar una, sus movimientos van a “Otros”.',
  ],
  'Ficam só neste navegador. Baixe um backup de vez em quando. Também dá para importar extratos CSV ou OFX.': [
    'Data stays in this browser only. Download a backup now and then. You can also import CSV or OFX statements.',
    'Los datos quedan solo en este navegador. Descarga una copia a veces. También puedes importar CSV u OFX.',
  ],
  'Como podemos ajudar?': ['How can we help?', '¿Cómo podemos ayudar?'],
  'Cartões e parcelas': ['Cards and installments', 'Tarjetas y cuotas'],
  'Seus dados': ['Your data', 'Tus datos'],
  'Mês da parcela': ['Installment month', 'Mes de la cuota'],
  'Todos os meses': ['All months', 'Todos los meses'],
  'Fatura de {0}: {1}': ['Bill for {0}: {1}', 'Resumen de {0}: {1}'],
  'Nenhuma despesa neste mês.': ['No expenses this month.', 'No hay gastos este mes.'],
  'Cadastre o cartão na aba Cartões. Escolha o mês da parcela para ver a fatura e toque no cartão para ver as despesas.':
    [
      'Add a card in the Cards tab. Pick an installment month to see the bill, and tap the card to see its expenses.',
      'Agrega la tarjeta en Tarjetas. Elige el mes de la cuota para ver el resumen y toca la tarjeta para ver los gastos.',
    ],
  'Informe de 2 a 360 parcelas.': ['Enter 2 to 360 installments.', 'Indica de 2 a 360 cuotas.'],
  'Uma compra parcelada não pode se repetir todo mês.': [
    'An installment purchase cannot repeat monthly.',
    'Una compra en cuotas no puede repetirse cada mes.',
  ],
  'Dê um nome à categoria.': ['Name the category.', 'Ponle nombre a la categoría.'],
  'Já existe uma categoria com esse nome.': [
    'A category with this name already exists.',
    'Ya existe una categoría con ese nombre.',
  ],
  'Este arquivo não é um backup válido do Meu Caixa.': [
    'This file is not a valid Meu Caixa backup.',
    'Este archivo no es una copia válida de Meu Caixa.',
  ],
  'O CSV precisa de colunas de data, descrição e valor.': [
    'The CSV needs date, description and amount columns.',
    'El CSV necesita columnas de fecha, descripción y valor.',
  ],
  'Nenhuma transação válida encontrada no arquivo.': [
    'No valid transactions found in the file.',
    'No hay movimientos válidos en el archivo.',
  ],
  'Não foi possível importar: ': ['Could not import: ', 'No se pudo importar: '],
  'Erro ao abrir o banco de dados: ': ['Could not open the database: ', 'Error al abrir la base de datos: '],
};
let LANG = 'pt';
try {
  LANG = localStorage.getItem('lang') || 'pt';
} catch {}
if (!['pt', 'en', 'es'].includes(LANG)) LANG = 'pt';
const T = (key, ...values) =>
  values.reduce((s, v, i) => s.replace(`{${i}}`, v), (LANG !== 'pt' && I18N[key]?.[LANG === 'en' ? 0 : 1]) || key);
(() => {
  // traduz uma vez o HTML fixo; trocar de idioma recarrega a página
  const select = document.getElementById('lang');
  select.value = LANG;
  select.onchange = () => {
    try {
      localStorage.setItem('lang', select.value);
    } catch {}
    location.reload();
  };
  document.documentElement.lang = LANG === 'pt' ? 'pt-BR' : LANG;
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode()); ) {
    const k = n.textContent.replace(/\s+/g, ' ').trim();
    if (I18N[k]) n.textContent = n.textContent.replace(n.textContent.trim(), () => T(k));
  }
  document.querySelectorAll('[placeholder],[aria-label]').forEach((el) =>
    ['placeholder', 'aria-label'].forEach((a) => {
      if (el.hasAttribute(a)) el.setAttribute(a, T(el.getAttribute(a)));
    }),
  );
})();
