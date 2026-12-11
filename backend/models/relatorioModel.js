const db = require('../database/database');

function listarPedidosDesde(inicio) {
  return db.buscarTodos(
    `SELECT id, usuario_id, status, total_centavos, cliente_nome, cliente_email,
            tipo_entrega, subtotal_centavos, frete_centavos, criado_em
     FROM pedidos WHERE criado_em >= ? ORDER BY criado_em`,
    [inicio]
  );
}

function listarItensConfirmadosDesde(inicio) {
  return db.buscarTodos(
    `SELECT pi.nome_produto, pi.quantidade, pi.preco_centavos
     FROM pedido_itens pi
     JOIN pedidos p ON p.id = pi.pedido_id
     WHERE p.criado_em >= ? AND p.status IN ('pago', 'enviado', 'entregue')`,
    [inicio]
  );
}

async function contarClientesNovosDesde(inicio) {
  const linha = await db.buscarUm(
    "SELECT COUNT(*) AS total FROM usuarios WHERE perfil = 'usuario' AND criado_em >= ?",
    [inicio]
  );
  return Number(linha.total);
}

module.exports = {
  listarPedidosDesde,
  listarItensConfirmadosDesde,
  contarClientesNovosDesde,
};
