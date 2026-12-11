// Model de pedidos: só funções que mexem nas tabelas "pedidos" e "pedido_itens".
const db = require('../database/database');

// Cria o pedido (sem os itens) e devolve o id
async function criar(dados) {
  const e = dados.entrega;
  const resultado = await db.executar(
    `INSERT INTO pedidos
      (usuario_id, status, total_centavos, subtotal_centavos, frete_centavos, tipo_entrega, cliente_nome, cliente_email,
       entrega_nome, entrega_telefone, entrega_cep, entrega_logradouro, entrega_numero,
       entrega_complemento, entrega_bairro, entrega_cidade, entrega_uf, observacoes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      dados.usuarioId, 'aguardando_pagamento', dados.totalCentavos, dados.subtotalCentavos,
      dados.freteCentavos, dados.tipoEntrega,
      dados.clienteNome, dados.clienteEmail,
      e.nome, e.telefone, e.cep, e.logradouro, e.numero,
      e.complemento || null, e.bairro, e.cidade, e.uf, dados.observacoes || null,
    ]
  );
  return resultado.id;
}

async function ajustarEstoque(produtoId, quantidade) {
  const resultado = await db.executar(
    `UPDATE produtos
     SET estoque = CASE WHEN estoque IS NULL THEN NULL ELSE estoque - ? END
     WHERE id = ? AND (estoque IS NULL OR estoque >= ?)`,
    [quantidade, produtoId, quantidade]
  );
  return resultado.alteracoes > 0;
}

async function restaurarEstoque(produtoId, quantidade) {
  await db.executar(
    'UPDATE produtos SET estoque = estoque + ? WHERE id = ? AND estoque IS NOT NULL',
    [quantidade, produtoId]
  );
}

// Adiciona um item ao pedido (com cópia do nome e do preço da hora da compra)
async function adicionarItem({ pedidoId, produtoId, nomeProduto, precoCentavos, quantidade }) {
  await db.executar(
    `INSERT INTO pedido_itens (pedido_id, produto_id, nome_produto, preco_centavos, quantidade)
     VALUES (?, ?, ?, ?, ?)`,
    [pedidoId, produtoId, nomeProduto, precoCentavos, quantidade]
  );
}

// Itens de vários pedidos de uma vez
function listarItensPorPedidos(ids) {
  if (ids.length === 0) return Promise.resolve([]);
  const interrogacoes = ids.map(() => '?').join(', ');
  return db.buscarTodos(
    `SELECT * FROM pedido_itens WHERE pedido_id IN (${interrogacoes}) ORDER BY id`,
    ids
  );
}

// Pedidos de UM cliente (os mais novos primeiro)
function listarPorUsuario(usuarioId) {
  return db.buscarTodos('SELECT * FROM pedidos WHERE usuario_id = ? ORDER BY id DESC', [usuarioId]);
}

// Todos os pedidos (admin): os 200 mais recentes
function listarTodos() {
  return db.buscarTodos('SELECT * FROM pedidos ORDER BY id DESC LIMIT 200');
}

// Busca um pedido pelo id
function buscarPorId(id) {
  return db.buscarUm('SELECT * FROM pedidos WHERE id = ?', [id]);
}

// Muda o status. Se "marcarPago" for true, grava também a data do pagamento.
async function atualizarStatus(id, { status, codigoRastreio, marcarPago, statusAnterior }) {
  const pagoEm = marcarPago ? ', pago_em = CURRENT_TIMESTAMP' : '';
  const resultado = await db.executar(
    `UPDATE pedidos
     SET status = ?, codigo_rastreio = ?${pagoEm}, atualizado_em = CURRENT_TIMESTAMP
     WHERE id = ? AND status = ?`,
    [status, codigoRastreio || null, id, statusAnterior]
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
  ajustarEstoque,
  restaurarEstoque,
  adicionarItem,
  listarItensPorPedidos,
  listarPorUsuario,
  listarTodos,
  buscarPorId,
  atualizarStatus,
  excluir,
  contarPorStatus,
};
