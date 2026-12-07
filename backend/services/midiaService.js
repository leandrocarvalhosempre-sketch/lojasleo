// Regras das fotos e vídeo dos produtos: validar, salvar no disco e apagar.
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const regras = require('../config/midia');
const ErroHttp = require('../utils/erroHttp');
const { detectar } = require('../utils/tipoArquivo');
const { duracaoMp4 } = require('../utils/duracaoVideo');
const produtoModel = require('../models/produtoModel');
const midiaModel = require('../models/produtoMidiaModel');

// Monta a mídia como o frontend vai receber
function formatar(midia) {
  return { id: midia.id, tipo: midia.tipo, url: regras.urlBase + midia.arquivo };
}

// Apaga um arquivo do disco (se já não existir, tudo bem)
async function apagarArquivo(nomeArquivo) {
  await fs.unlink(path.join(regras.pastaUploads, nomeArquivo)).catch(() => {});
}

// Confere as regras de uma IMAGEM; lança erro se algo estiver errado
function validarImagem(buffer, contagem) {
  if (buffer.length > regras.maxImagemBytes) {
    throw new ErroHttp(413, `Cada imagem pode ter no máximo ${regras.maxImagemBytes / 1024 / 1024} MB`);
  }
  if (contagem.imagens >= regras.maxImagens) {
    throw new ErroHttp(400, `Cada produto pode ter no máximo ${regras.maxImagens} imagens`);
  }
}

// Confere as regras do VÍDEO (tamanho, quantidade e duração)
function validarVideo(buffer, contagem) {
  if (buffer.length > regras.maxVideoBytes) {
    throw new ErroHttp(413, `O vídeo pode ter no máximo ${regras.maxVideoBytes / 1024 / 1024} MB`);
  }
  if (contagem.videos >= regras.maxVideos) {
    throw new ErroHttp(400, 'Este produto já tem um vídeo. Remova o atual para enviar outro.');
  }

  const segundos = duracaoMp4(buffer);
  if (segundos === null) {
    throw new ErroHttp(400, 'Não foi possível ler a duração do vídeo. Envie um MP4 válido.');
  }
  if (segundos < regras.videoMinSegundos || segundos > regras.videoMaxSegundos) {
    throw new ErroHttp(
      400,
      `O vídeo precisa ter entre ${regras.videoMinSegundos} e ${regras.videoMaxSegundos} segundos (o seu tem ${Math.round(segundos)} s)`
    );
  }
}

// Recebe UM arquivo (imagem ou vídeo) e anexa ao produto
async function adicionar(produtoId, buffer) {
  if (!(await produtoModel.buscarPorId(produtoId))) {
    throw new ErroHttp(404, 'Produto não encontrado');
  }
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new ErroHttp(400, 'Nenhum arquivo recebido');
  }

  const tipoArquivo = detectar(buffer);
  if (!tipoArquivo) {
    throw new ErroHttp(415, 'Formato não aceito. Use imagem JPG, PNG ou WebP, ou vídeo MP4.');
  }

  const contagem = await midiaModel.contarPorTipo(produtoId);
  if (tipoArquivo.tipo === 'imagem') validarImagem(buffer, contagem);
  else validarVideo(buffer, contagem);

  // Nome aleatório: ninguém consegue adivinhar e não há conflito entre arquivos
  const nomeArquivo = `${crypto.randomUUID()}.${tipoArquivo.ext}`;
  await fs.mkdir(regras.pastaUploads, { recursive: true });
  await fs.writeFile(path.join(regras.pastaUploads, nomeArquivo), buffer);

  try {
    const id = await midiaModel.criar({
      produtoId,
      tipo: tipoArquivo.tipo,
      arquivo: nomeArquivo,
    });
    return formatar(await midiaModel.buscarPorId(id));
  } catch (erro) {
    await apagarArquivo(nomeArquivo); // não deixa arquivo órfão no disco
    throw erro;
  }
}

// Remove uma mídia do produto (registro + arquivo)
async function remover(produtoId, midiaId) {
  const midia = await midiaModel.buscarPorId(midiaId);
  if (!midia || midia.produto_id !== produtoId) {
    throw new ErroHttp(404, 'Mídia não encontrada');
  }

  // Produto visível precisa manter pelo menos 1 imagem
  if (midia.tipo === 'imagem') {
    const produto = await produtoModel.buscarPorId(produtoId);
    const contagem = await midiaModel.contarPorTipo(produtoId);
    if (produto.ativo === 1 && contagem.imagens <= 1) {
      throw new ErroHttp(
        400,
        'Produto visível precisa de pelo menos 1 imagem. Oculte o produto ou envie outra imagem antes.'
      );
    }
  }

  await midiaModel.excluir(midiaId);
  await apagarArquivo(midia.arquivo);
}

// Agrupa as mídias por produto: { idDoProduto: [mídia, mídia...] }
async function agruparPorProduto(idsProdutos) {
  const grupos = {};
  for (const midia of await midiaModel.listarPorProdutos(idsProdutos)) {
    (grupos[midia.produto_id] = grupos[midia.produto_id] || []).push(formatar(midia));
  }
  return grupos;
}

// Lista (em formato de arquivo no disco) as mídias de um produto: usado ao excluir
function listarArquivosDoProduto(produtoId) {
  return midiaModel.listarPorProduto(produtoId);
}

module.exports = {
  adicionar,
  remover,
  agruparPorProduto,
  listarArquivosDoProduto,
  apagarArquivo,
};
