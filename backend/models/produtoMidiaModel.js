// Model das mídias (fotos e vídeo) dos produtos: tabela "produto_midias".
const db = require('../database/database');

// Registra uma mídia e devolve o id
async function criar({ produtoId, tipo, arquivo }) {
  const resultado = await db.executar(
    'INSERT INTO produto_midias (produto_id, tipo, arquivo) VALUES (?, ?, ?)',
    [produtoId, tipo, arquivo]
  );
  return resultado.id;
}

// Mídias de um produto, na ordem em que foram enviadas (a 1ª imagem é a capa)
function listarPorProduto(produtoId) {
  return db.buscarTodos(
    'SELECT * FROM produto_midias WHERE produto_id = ? ORDER BY id',
    [produtoId]
  );
}

// Mídias de vários produtos de uma vez (evita uma consulta por produto)
function listarPorProdutos(ids) {
  if (ids.length === 0) return Promise.resolve([]);
  const interrogacoes = ids.map(() => '?').join(', ');
  return db.buscarTodos(
    `SELECT * FROM produto_midias WHERE produto_id IN (${interrogacoes}) ORDER BY id`,
    ids
  );
}

// Busca uma mídia pelo id
function buscarPorId(id) {
  return db.buscarUm('SELECT * FROM produto_midias WHERE id = ?', [id]);
}

function buscarPorArquivo(arquivo) {
  return db.buscarUm('SELECT * FROM produto_midias WHERE arquivo = ?', [arquivo]);
}

// Conta quantas imagens e quantos vídeos o produto já tem
async function contarPorTipo(produtoId) {
  const linha = await db.buscarUm(
    `SELECT
       COALESCE(SUM(CASE WHEN tipo = 'imagem' THEN 1 ELSE 0 END), 0) AS imagens,
       COALESCE(SUM(CASE WHEN tipo = 'video' THEN 1 ELSE 0 END), 0) AS videos
     FROM produto_midias WHERE produto_id = ?`,
    [produtoId]
  );
  return { imagens: Number(linha.imagens), videos: Number(linha.videos) };
}

// Exclui o registro de uma mídia
async function excluir(id) {
  await db.executar('DELETE FROM produto_midias WHERE id = ?', [id]);
}

module.exports = {
  criar,
  listarPorProduto,
  listarPorProdutos,
  buscarPorId,
  buscarPorArquivo,
  contarPorTipo,
  excluir,
};
