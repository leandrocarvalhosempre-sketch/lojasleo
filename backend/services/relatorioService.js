const ErroHttp = require('../utils/erroHttp');
const relatorioModel = require('../models/relatorioModel');

const DIAS_PERMITIDOS = [7, 30, 90, 365];
const STATUS_CONFIRMADOS = new Set(['pago', 'enviado', 'entregue']);

function inicioPeriodo(dias) {
  const data = new Date();
  data.setUTCHours(0, 0, 0, 0);
  data.setUTCDate(data.getUTCDate() - dias + 1);
  return data.toISOString().slice(0, 10) + ' 00:00:00';
}

function dataDoPedido(texto) {
  if (texto instanceof Date) return texto;
  const normalizado = String(texto).replace(' ', 'T');
  const data = new Date(/[zZ]|[+-]\d\d(?::?\d\d)?$/.test(normalizado) ? normalizado : normalizado + 'Z');
  if (Number.isNaN(data.getTime())) throw new Error('Data inválida encontrada em um pedido');
  return data;
}

function chavePeriodo(data, agrupamento) {
  const dia = data.toISOString().slice(0, 10);
  if (agrupamento === 'mes') return dia.slice(0, 7);
  if (agrupamento === 'semana') {
    const semana = new Date(data);
    semana.setUTCDate(semana.getUTCDate() - ((semana.getUTCDay() + 6) % 7));
    return semana.toISOString().slice(0, 10);
  }
  return dia;
}

function serieInicial(inicio, fim, agrupamento) {
  const grupos = new Map();
  const data = new Date(inicio.replace(' ', 'T') + 'Z');
  data.setUTCHours(0, 0, 0, 0);
  const ultimoDia = new Date(fim);
  ultimoDia.setUTCHours(0, 0, 0, 0);
  while (data <= ultimoDia) {
    const chave = chavePeriodo(data, agrupamento);
    if (!grupos.has(chave)) grupos.set(chave, 0);
    data.setUTCDate(data.getUTCDate() + 1);
  }
  return grupos;
}

function escaparCsv(valor) {
  let texto = String(valor === null || valor === undefined ? '' : valor);
  if (/^[\s]*[=+\-@]/.test(texto)) texto = "'" + texto;
  return '"' + texto.replace(/"/g, '""') + '"';
}

async function obter(dias) {
  const periodo = Number(dias);
  if (!DIAS_PERMITIDOS.includes(periodo)) {
    throw new ErroHttp(400, 'Período inválido. Escolha 7, 30, 90 ou 365 dias.');
  }
  const inicio = inicioPeriodo(periodo);
  const agora = new Date();
  const agrupamento = periodo <= 7 ? 'dia' : periodo <= 90 ? 'semana' : 'mes';
  const pedidos = await relatorioModel.listarPedidosDesde(inicio);
  const serie = serieInicial(inicio, agora, agrupamento);
  const porStatus = {};
  let receitaCentavos = 0;
  let vendas = 0;

  for (const pedido of pedidos) {
    porStatus[pedido.status] = (porStatus[pedido.status] || 0) + 1;
    if (STATUS_CONFIRMADOS.has(pedido.status)) {
      vendas += 1;
      receitaCentavos += Number(pedido.total_centavos);
      const chave = chavePeriodo(dataDoPedido(pedido.criado_em), agrupamento);
      serie.set(chave, (serie.get(chave) || 0) + Number(pedido.total_centavos));
    }
  }

  const itens = await relatorioModel.listarItensConfirmadosDesde(inicio);
  const top = new Map();
  for (const item of itens) {
    const atual = top.get(item.nome_produto) || { nome: item.nome_produto, quantidade: 0, receitaCentavos: 0 };
    atual.quantidade += Number(item.quantidade);
    atual.receitaCentavos += Number(item.preco_centavos) * Number(item.quantidade);
    top.set(item.nome_produto, atual);
  }

  return {
    dias: periodo,
    agrupamento,
    receita: receitaCentavos / 100,
    vendas,
    ticket_medio: vendas ? receitaCentavos / vendas / 100 : 0,
    pedidos: pedidos.length,
    clientes_novos: await relatorioModel.contarClientesNovosDesde(inicio),
    por_status: porStatus,
    serie: [...serie].map(([chave, receita]) => ({ chave, receita: receita / 100 })),
    top_produtos: [...top.values()]
      .sort((a, b) => b.quantidade - a.quantidade)
      .slice(0, 10)
      .map((item) => ({
        nome: item.nome,
        quantidade: item.quantidade,
        receita: item.receitaCentavos / 100,
      })),
  };
}

async function gerarCsv(dias) {
  const periodo = Number(dias);
  if (!DIAS_PERMITIDOS.includes(periodo)) {
    throw new ErroHttp(400, 'Período inválido. Escolha 7, 30, 90 ou 365 dias.');
  }
  const pedidos = await relatorioModel.listarPedidosDesde(inicioPeriodo(periodo));
  const linhas = [[
    'Pedido', 'Data', 'Status', 'Cliente', 'E-mail', 'Entrega', 'Subtotal', 'Frete', 'Total',
  ]];

  for (const pedido of pedidos) {
    linhas.push([
      pedido.id,
      pedido.criado_em,
      pedido.status,
      pedido.cliente_nome,
      pedido.cliente_email,
      pedido.tipo_entrega === 'retirada' ? 'Retirada' : 'Entrega',
      (Number(pedido.subtotal_centavos) / 100).toFixed(2),
      (Number(pedido.frete_centavos) / 100).toFixed(2),
      (Number(pedido.total_centavos) / 100).toFixed(2),
    ]);
  }
  return '\uFEFF' + linhas.map((linha) => linha.map(escaparCsv).join(';')).join('\r\n');
}

module.exports = { obter, gerarCsv };
