// admin-relatorios.js - seção "Relatórios": números de vendas, gráfico simples,
// mais vendidos, download em CSV (abre no Excel) e impressão/PDF.
// Depende de api.js, utilidades.js, pedido-comum.js, admin-resumo.js (criarCartaoResumo)
// e admin-menu.js (mostrarAviso).

const seletorPeriodo = document.getElementById('rel-dias');

// Nome do período para o título
const NOMES_PERIODO = { 7: 'últimos 7 dias', 30: 'últimos 30 dias', 90: 'últimos 90 dias', 365: 'últimos 12 meses' };

// "2026-12-07" -> "07/12"  |  semana: "sem. 07/12"  |  mês "2026-12" -> "12/2026"
function rotuloDoPeriodo(chave, agrupamento) {
  if (agrupamento === 'mes') return chave.slice(5, 7) + '/' + chave.slice(0, 4);
  const dia = chave.slice(8, 10) + '/' + chave.slice(5, 7);
  return agrupamento === 'semana' ? 'sem. ' + dia : dia;
}

// Gráfico de barras simples: uma linha por período, com a barra proporcional à receita
function desenharSerie(relatorio) {
  const area = document.getElementById('rel-serie');
  area.replaceChildren();

  const maior = Math.max(...relatorio.serie.map((g) => g.receita), 0);
  relatorio.serie.forEach((grupo) => {
    const linha = criarElemento('div', 'd-flex align-items-center gap-2 small');
    const barra = criarElemento('div', 'barra-relatorio');
    barra.style.width = maior > 0 && grupo.receita > 0 ? Math.max(2, (grupo.receita / maior) * 100) + '%' : '0';

    const trilho = criarElemento('div', 'flex-grow-1');
    trilho.appendChild(barra);
    linha.append(
      criarElemento('span', 'rotulo-barra text-muted', rotuloDoPeriodo(grupo.chave, relatorio.agrupamento)),
      trilho,
      criarElemento('span', 'valor-barra text-end', grupo.receita > 0 ? moeda.format(grupo.receita) : '—')
    );
    area.appendChild(linha);
  });
}

// Lista de pedidos por status
function desenharStatus(relatorio) {
  const area = document.getElementById('rel-status');
  area.replaceChildren();
  Object.entries(relatorio.por_status).forEach(([status, quantidade]) => {
    const linha = criarElemento('div', 'd-flex justify-content-between align-items-center small mb-1');
    linha.append(criarEtiquetaStatus(status), criarElemento('span', '', String(quantidade)));
    area.appendChild(linha);
  });
}

// Tabela dos produtos mais vendidos
function desenharTop(relatorio) {
  const area = document.getElementById('rel-top');
  area.replaceChildren();

  if (relatorio.top_produtos.length === 0) {
    area.appendChild(criarElemento('p', 'text-muted small mb-0', 'Nenhuma venda confirmada neste período.'));
    return;
  }
  relatorio.top_produtos.forEach((produto, indice) => {
    const linha = criarElemento('div', 'd-flex justify-content-between gap-3 small mb-1');
    linha.append(
      criarElemento('span', '', indice + 1 + '. ' + produto.nome),
      criarElemento('span', 'text-nowrap text-muted', produto.quantidade + ' un. \u00b7 ' + moeda.format(produto.receita))
    );
    area.appendChild(linha);
  });
}

// Busca o relatório do período escolhido e desenha tudo
async function carregarRelatorios() {
  const { relatorio } = await api('GET', '/relatorios/vendas?dias=' + seletorPeriodo.value);

  document.getElementById('rel-titulo').textContent =
    'Vendas = pedidos com pagamento confirmado (pago, enviado ou entregue). Período: ' + NOMES_PERIODO[relatorio.dias] + '.';
  document.getElementById('rel-cartoes').replaceChildren(
    criarCartaoResumo('Receita', moeda.format(relatorio.receita), relatorio.vendas + ' venda(s) confirmada(s)'),
    criarCartaoResumo('Ticket médio', moeda.format(relatorio.ticket_medio), 'por venda confirmada'),
    criarCartaoResumo('Pedidos', relatorio.pedidos, 'feitos no período'),
    criarCartaoResumo('Clientes novos', relatorio.clientes_novos, 'contas criadas no período')
  );
  desenharSerie(relatorio);
  desenharStatus(relatorio);
  desenharTop(relatorio);
}

seletorPeriodo.addEventListener('change', () => carregarRelatorios().catch((e) => mostrarAviso(e.message, 'danger')));

// Baixa os pedidos do período em CSV (abre no Excel)
document.getElementById('btn-csv').addEventListener('click', async () => {
  try {
    await apiBaixar('/relatorios/pedidos.csv?dias=' + seletorPeriodo.value, 'pedidos-' + seletorPeriodo.value + '-dias.csv');
  } catch (erro) {
    mostrarAviso(erro.message, 'danger');
  }
});

// Imprimir ou salvar em PDF (no diálogo de impressão do navegador, escolha "Salvar como PDF")
document.getElementById('btn-imprimir').addEventListener('click', () => window.print());
