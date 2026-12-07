// Regras das fotos e vídeo dos produtos: validar, salvar no disco e apagar.
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const { del, head } = require('@vercel/blob');
const { handleUpload } = require('@vercel/blob/client');
const regras = require('../config/midia');
const config = require('../config');
const logger = require('../utils/logger');
const ErroHttp = require('../utils/erroHttp');
const { detectar } = require('../utils/tipoArquivo');
const { duracaoMp4 } = require('../utils/duracaoVideo');
const produtoModel = require('../models/produtoModel');
const midiaModel = require('../models/produtoMidiaModel');

// Monta a mídia como o frontend vai receber
function formatar(midia) {
  const url = /^https?:\/\//i.test(midia.arquivo)
    ? midia.arquivo
    : regras.urlBase + midia.arquivo;
  return { id: midia.id, tipo: midia.tipo, url };
}

// Remove mídia persistente em Blob ou arquivo local.
async function apagarArquivo(arquivo) {
  if (/^https:\/\//i.test(arquivo)) {
    if (!config.blobToken) {
      throw new Error('BLOB_READ_WRITE_TOKEN é obrigatório para remover mídia do Blob.');
    }
    await del(arquivo, { token: config.blobToken });
    return;
  }

  try {
    await fs.unlink(path.join(regras.pastaUploads, arquivo));
  } catch (erro) {
    if (erro.code !== 'ENOENT') throw erro;
  }
}

async function limparBlobComLog(arquivo) {
  try {
    await apagarArquivo(arquivo);
  } catch (erro) {
    logger.erro(`Falha ao remover Blob órfão: ${erro.message}`);
  }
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

function lerPayloadUpload(payload) {
  try {
    const dados = JSON.parse(payload || '{}');
    if (!Number.isInteger(dados.productId)) throw new Error('productId inválido');
    return dados;
  } catch {
    throw new ErroHttp(400, 'Metadados de upload inválidos');
  }
}

function validarMetadataUpload(dados, contagem) {
  const tipoPorMime = {
    'image/jpeg': 'imagem',
    'image/png': 'imagem',
    'image/webp': 'imagem',
    'video/mp4': 'video',
  };
  const tipo = tipoPorMime[dados.contentType];
  if (!tipo) {
    throw new ErroHttp(415, 'Formato não aceito. Use imagem JPG, PNG ou WebP, ou vídeo MP4.');
  }
  if (!Number.isSafeInteger(dados.size) || dados.size <= 0) {
    throw new ErroHttp(400, 'Tamanho de arquivo inválido');
  }

  if (tipo === 'imagem') {
    if (dados.size > regras.maxImagemBytes) {
      throw new ErroHttp(413, `Cada imagem pode ter no máximo ${regras.maxImagemBytes / 1024 / 1024} MB`);
    }
    if (contagem.imagens >= regras.maxImagens) {
      throw new ErroHttp(400, `Cada produto pode ter no máximo ${regras.maxImagens} imagens`);
    }
  } else {
    if (dados.size > regras.maxVideoBytes) {
      throw new ErroHttp(413, `O vídeo pode ter no máximo ${regras.maxVideoBytes / 1024 / 1024} MB`);
    }
    if (contagem.videos >= regras.maxVideos) {
      throw new ErroHttp(400, 'Este produto já tem um vídeo. Remova o atual para enviar outro.');
    }
    if (
      !Number.isFinite(dados.duration) ||
      dados.duration < regras.videoMinSegundos ||
      dados.duration > regras.videoMaxSegundos
    ) {
      throw new ErroHttp(
        400,
        `O vídeo precisa ter entre ${regras.videoMinSegundos} e ${regras.videoMaxSegundos} segundos`
      );
    }
  }

  return tipo;
}

function validarCaminhoBlob(pathname, produtoId, contentType) {
  const extensaoPorMime = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'video/mp4': 'mp4',
  };
  const extensao = extensaoPorMime[contentType];
  const padrao = new RegExp(`^products/${produtoId}/[0-9a-f-]{36}\\.${extensao}$`, 'i');
  if (!extensao || !padrao.test(pathname)) {
    throw new ErroHttp(400, 'Caminho de upload inválido');
  }
}

function validarUrlBlob(url, produtoId, contentType) {
  let endereco;
  try {
    endereco = new URL(url);
  } catch {
    throw new ErroHttp(400, 'URL de mídia inválida');
  }
  if (
    endereco.protocol !== 'https:' ||
    !endereco.hostname.endsWith('.public.blob.vercel-storage.com')
  ) {
    throw new ErroHttp(400, 'A mídia precisa estar armazenada no Vercel Blob público');
  }
  let pathname;
  try {
    pathname = decodeURIComponent(endereco.pathname).replace(/^\/+/, '');
  } catch {
    throw new ErroHttp(400, 'Caminho da mídia inválido');
  }
  validarCaminhoBlob(pathname, produtoId, contentType);
  return { url: endereco.toString(), pathname };
}

async function gerarTokenUpload(produtoId, request, body) {
  if (!config.blobToken) {
    throw new ErroHttp(503, 'Configure o Vercel Blob antes de enviar mídias');
  }
  if (!(await produtoModel.buscarPorId(produtoId))) {
    throw new ErroHttp(404, 'Produto não encontrado');
  }

  return handleUpload({
    request,
    body,
    onBeforeGenerateToken: async (pathname, clientPayload) => {
      const dados = lerPayloadUpload(clientPayload);
      if (dados.productId !== produtoId) {
        throw new ErroHttp(400, 'Produto do upload não corresponde à rota');
      }
      validarCaminhoBlob(pathname, produtoId, dados.contentType);
      const tipo = validarMetadataUpload(
        dados,
        await midiaModel.contarPorTipo(produtoId)
      );

      return {
        allowedContentTypes: [dados.contentType],
        maximumSizeInBytes: dados.size,
        addRandomSuffix: false,
        tokenPayload: JSON.stringify({ productId: produtoId, tipo }),
      };
    },
  });
}

async function adicionarBlob(produtoId, dados) {
  if (!config.blobToken) {
    throw new ErroHttp(503, 'Configure o Vercel Blob antes de enviar mídias');
  }
  if (!(await produtoModel.buscarPorId(produtoId))) {
    throw new ErroHttp(404, 'Produto não encontrado');
  }
  if (dados.productId !== produtoId) {
    throw new ErroHttp(400, 'Produto do upload não corresponde à rota');
  }

  const contagem = await midiaModel.contarPorTipo(produtoId);
  const tipo = validarMetadataUpload(dados, contagem);
  const arquivo = validarUrlBlob(dados.url, produtoId, dados.contentType);

  try {
    const informacoes = await head(arquivo.url, { token: config.blobToken });
    if (
      informacoes.pathname !== arquivo.pathname ||
      informacoes.contentType !== dados.contentType ||
      informacoes.size !== dados.size
    ) {
      throw new ErroHttp(400, 'Os dados da mídia não correspondem ao arquivo enviado');
    }

    const resposta = await fetch(arquivo.url, { redirect: 'error' });
    if (!resposta.ok) throw new ErroHttp(502, 'Não foi possível verificar o arquivo enviado');
    const buffer = Buffer.from(await resposta.arrayBuffer());
    if (buffer.length !== informacoes.size) {
      throw new ErroHttp(400, 'O tamanho do arquivo enviado não corresponde ao esperado');
    }

    const tipoReal = detectar(buffer);
    if (!tipoReal || tipoReal.tipo !== tipo) {
      throw new ErroHttp(415, 'O conteúdo do arquivo não corresponde ao formato informado');
    }
    if (tipo === 'imagem') validarImagem(buffer, contagem);
    else validarVideo(buffer, contagem);
  } catch (erro) {
    await limparBlobComLog(arquivo.url);
    throw erro;
  }

  try {
    const id = await midiaModel.criar({
      produtoId,
      tipo,
      arquivo: arquivo.url,
    });
    return formatar(await midiaModel.buscarPorId(id));
  } catch (erro) {
    await limparBlobComLog(arquivo.url);
    throw erro;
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
  gerarTokenUpload,
  adicionarBlob,
  remover,
  agruparPorProduto,
  listarArquivosDoProduto,
  apagarArquivo,
};
