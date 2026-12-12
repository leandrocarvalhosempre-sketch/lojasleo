// Model de pedidos: só funções que mexem nas tabelas "pedidos" e "pedido_itens".
const db = require('../database/database');

// Cria o pedido (sem os itens) e devolve o id
async function criar(dados) {
  const e = dados.entrega;
  const resultado = await db.executar(
    `INSERT INTO pedidos
      (usuario_id, status, total_centavos, frete_centavos, tipo_entrega, cliente_nome, cliente_email,
       entrega_nome, entrega_telefone, entrega_cep, entrega_logradouro, entrega_numero,
       entrega_complemento, entrega_bairro, entrega_cidade, entrega_uf, observacoes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      dados.usuarioId, 'aguardando_pagamento', dados.totalCentavos, dados.freteCentavos, dados.tipoEntrega,
      dados.clienteNome, dados.clienteEmail,
      e.nome, e.telefone, e.cep, e.logradouro, e.numero,
      e.complemento || null, e.bairro, e.cidade, e.uf, dados.observacoes || null,
    ]
  );
  return resultado.id;
}

// Adiciona um item ao pedido (com cópia do nome e do preço da hora da compra)
async function adicionarItem({ pedidoId, produtoId, nomeProduto, precoCentavos, quantidade }) {
  await db.executar(
    `INSERT INTO pedido_itens (pedido_id, produto_id, nome_produto, preco_centavos, quantidade)
     VALUES (?, ?, ?, ?, ?)`,
    [pedidoId, produtoId, nomeProduto, precoCentavos, quantidade]
  );
}

// Itens de vários pedidos de uma vez (em blocos, para não estourar o limite de parâmetros)
async function listarItensPorPedidos(ids) {
  const itens = [];
  for (let i = 0; i < ids.length; i += 500) {
    const bloco = ids.slice(i, i + 500);
    const interrogacoes = bloco.map(() => '?').join(', ');
    itens.push(
      ...(await db.buscarTodos(
        `SELECT * FROM pedido_itens WHERE pedido_id IN (${interrogacoes}) ORDER BY id`,
        bloco
      ))
    );
  }
  return itens;
}

// Pedidos de UM cliente (os mais novos primeiro)
function listarPorUsuario(usuarioId) {
  return db.buscarTodos('SELECT * FROM pedidos WHERE usuario_id = ? ORDER BY id DESC', [usuarioId]);
}

// Todos os pedidos (admin): os 200 mais recentes
function listarTodos() {
  return db.buscarTodos('SELECT * FROM pedidos ORDER BY id DESC LIMIT 200');
}

// Pedidos criados desde uma data (formato "AAAA-MM-DD HH:MM:SS", horário UTC). Usado nos relatórios.
function listarDesde(dataSql) {
  return db.buscarTodos('SELECT * FROM pedidos WHERE criado_em >= ? ORDER BY id LIMIT 5000', [dataSql]);
}

// Busca um pedido pelo id
function buscarPorId(id) {
  return db.buscarUm('SELECT * FROM pedidos WHERE id = ?', [id]);
}

// Muda o status. Se "marcarPago" for true, grava também a data do pagamento.
async function atualizarStatus(id, { status, codigoRastreio, marcarPago }) {
  const pagoEm = marcarPago ? ', pago_em = CURRENT_TIMESTAMP' : '';
  const resultado = await db.executar(
    `UPDATE pedidos
     SET status = ?, codigo_rastreio = ?${pagoEm}, atualizado_em = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [status, codigoRastreio || null, id]
  );
  return resultado.alteracoes > 0;
}

// Exclui um pedido (os itens somem junto). Usado só para desfazer um pedido que deu erro.
async function excluir(id) {
  await db.executar('DELETE FROM pedidos WHERE id = ?', [id]);
}

// Conta os pedidos por status: { aguardando_pagamento: 2, pago: 1, ... }
async function contarPorStatus() {
  const linhas = await db.buscarTodos('SELECT status, COUNT(*) AS total FROM pedidos GROUP BY status');
  const contagem = {};
  for (const linha of linhas) contagem[linha.status] = Number(linha.total);
  return contagem;
}

module.exports = {
  criar,
  adicionarItem,
  listarItensPorPedidos,
  listarPorUsuario,
  listarTodos,
  listarDesde,
  buscarPorId,
  atualizarStatus,
  excluir,
  contarPorStatus,
};
