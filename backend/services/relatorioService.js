// Relatórios de vendas para o painel do admin e exportação em CSV.
// Considera "venda" os pedidos com pagamento confirmado (pago, enviado ou entregue).
const { gerarCsv } = require('../utils/csv');
const pedidoModel = require('../models/pedidoModel');
const usuarioModel = require('../models/usuarioModel');
const pedidoService = require('./pedidoService');

const PERIODOS = [7, 30, 90, 365]; // dias aceitos
const STATUS_COM_RECEITA = ['pago', 'enviado', 'entregue'];
const TODOS_STATUS = ['aguardando_pagamento', 'pago', 'enviado', 'entregue', 'cancelado'];
const NOMES_STATUS = {
  aguardando_pagamento: 'Aguardando pagamento',
  pago: 'Pago',
  enviado: 'Enviado',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
};
const FUSO = 'America/Sao_Paulo'; // os dias do relatório seguem o horário de Brasília

// Aceita só os períodos permitidos (o padrão é 30 dias)
function normalizarDias(valor) {
  const dias = Number(valor);
  return PERIODOS.includes(dias) ? dias : 30;
}

// Data de início do período, no formato do banco ("AAAA-MM-DD HH:MM:SS", UTC)
function desdeSql(dias) {
  return new Date(Date.now() - dias * 86400000).toISOString().slice(0, 19).replace('T', ' ');
}

// Converte a data do banco (UTC) em dia local "AAAA-MM-DD"
function diaLocal(dataSql) {
  const data = new Date(String(dataSql).replace(' ', 'T') + 'Z');
  return data.toLocaleDateString('sv-SE', { timeZone: FUSO });
}

// Soma dias a um dia "AAAA-MM-DD" (usa meio-dia para fugir de problemas de horário)
function somarDias(dia, quantidade) {
  const data = new Date(dia + 'T12:00:00Z');
  data.setUTCDate(data.getUTCDate() + quantidade);
  return data.toISOString().slice(0, 10);
}

// Em qual grupo o dia entra: o próprio dia, a semana (começa na segunda) ou o mês
function chaveDoGrupo(dia, agrupamento) {
  if (agrupamento === 'mes') return dia.slice(0, 7);
  if (agrupamento === 'semana') {
    const diaDaSemana = (new Date(dia + 'T12:00:00Z').getUTCDay() + 6) % 7; // segunda = 0
    return somarDias(dia, -diaDaSemana);
  }
  return dia;
}

// Resumo de vendas de um período
async function vendas(diasPedidos) {
  const dias = normalizarDias(diasPedidos);
  const agrupamento = dias <= 30 ? 'dia' : dias <= 90 ? 'semana' : 'mes';
  const pedidos = await pedidoService.comItens(await pedidoModel.listarDesde(desdeSql(dias)));

  const porStatus = Object.fromEntries(TODOS_STATUS.map((s) => [s, 0]));
  pedidos.forEach((p) => {
    porStatus[p.status] += 1;
  });
  const vendidos = pedidos.filter((p) => STATUS_COM_RECEITA.includes(p.status));
  const receitaCentavos = vendidos.reduce((soma, p) => soma + Math.round(p.total * 100), 0);

  // Série: todos os grupos do período, mesmo os sem vendas
  const serie = new Map();
  const hoje = new Date().toLocaleDateString('sv-SE', { timeZone: FUSO });
  for (let i = dias - 1; i >= 0; i -= 1) {
    const chave = chaveDoGrupo(somarDias(hoje, -i), agrupamento);
    if (!serie.has(chave)) serie.set(chave, { chave, pedidos: 0, receitaCentavos: 0 });
  }
  vendidos.forEach((p) => {
    const grupo = serie.get(chaveDoGrupo(diaLocal(p.criado_em), agrupamento));
    if (grupo) {
      grupo.pedidos += 1;
      grupo.receitaCentavos += Math.round(p.total * 100);
    }
  });

  // Produtos mais vendidos (usa o nome gravado no pedido)
  const produtos = new Map();
  vendidos.forEach((p) =>
    p.itens.forEach((item) => {
      const atual = produtos.get(item.nome) || { nome: item.nome, quantidade: 0, receitaCentavos: 0 };
      atual.quantidade += item.quantidade;
      atual.receitaCentavos += Math.round(item.subtotal * 100);
      produtos.set(item.nome, atual);
    })
  );
  const topProdutos = [...produtos.values()]
    .sort((a, b) => b.quantidade - a.quantidade || b.receitaCentavos - a.receitaCentavos)
    .slice(0, 10)
    .map((t) => ({ nome: t.nome, quantidade: t.quantidade, receita: t.receitaCentavos / 100 }));

  return {
    dias,
    agrupamento,
    pedidos: pedidos.length,
    vendas: vendidos.length,
    receita: receitaCentavos / 100,
    ticket_medio: vendidos.length ? receitaCentavos / vendidos.length / 100 : 0,
    por_status: porStatus,
    serie: [...serie.values()].map((g) => ({ chave: g.chave, pedidos: g.pedidos, receita: g.receitaCentavos / 100 })),
    top_produtos: topProdutos,
    clientes_novos: await usuarioModel.contarDesde(desdeSql(dias)),
  };
}

// Dinheiro no formato do Excel brasileiro: 79,90
function dinheiro(valor) {
  return valor.toFixed(2).replace('.', ',');
}

// Gera o CSV com todos os pedidos do período (uma linha por pedido)
async function pedidosCsv(diasPedidos) {
  const dias = normalizarDias(diasPedidos);
  const pedidos = await pedidoService.comItens(await pedidoModel.listarDesde(desdeSql(dias)));

  const linhas = pedidos.map((p) => ({
    id: p.id,
    data: new Date(p.criado_em.replace(' ', 'T') + 'Z').toLocaleString('pt-BR', {
      timeZone: FUSO, dateStyle: 'short', timeStyle: 'short',
    }),
    status: NOMES_STATUS[p.status] || p.status,
    cliente: p.cliente.nome,
    email: p.cliente.email,
    telefone: p.entrega.telefone,
    itens: p.itens.map((i) => `${i.quantidade}x ${i.nome}`).join(' | '),
    subtotal: dinheiro(p.subtotal),
    frete: dinheiro(p.frete),
    total: dinheiro(p.total),
    entrega: p.tipo_entrega === 'retirada' ? 'Retirada na loja' : 'Entrega',
    endereco:
      p.tipo_entrega === 'retirada'
        ? ''
        : `${p.entrega.logradouro}, ${p.entrega.numero} - ${p.entrega.bairro}, ${p.entrega.cidade}/${p.entrega.uf} - CEP ${p.entrega.cep}`,
    rastreio: p.codigo_rastreio || '',
  }));

  const colunas = [
    { titulo: 'Pedido', campo: 'id' },
    { titulo: 'Data', campo: 'data' },
    { titulo: 'Status', campo: 'status' },
    { titulo: 'Cliente', campo: 'cliente' },
    { titulo: 'E-mail', campo: 'email' },
    { titulo: 'Telefone', campo: 'telefone' },
    { titulo: 'Itens', campo: 'itens' },
    { titulo: 'Subtotal (R$)', campo: 'subtotal' },
    { titulo: 'Frete (R$)', campo: 'frete' },
    { titulo: 'Total (R$)', campo: 'total' },
    { titulo: 'Tipo de entrega', campo: 'entrega' },
    { titulo: 'Endereço', campo: 'endereco' },
    { titulo: 'Rastreio', campo: 'rastreio' },
  ];
  return { dias, csv: gerarCsv(linhas, colunas) };
}

module.exports = { vendas, pedidosCsv };
