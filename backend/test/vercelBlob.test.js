const assert = require('node:assert/strict');
const Module = require('node:module');
const { after, test } = require('node:test');

const pathname = 'products/7/550e8400-e29b-41d4-a716-446655440000.jpg';
const blobUrl = `https://store.public.blob.vercel-storage.com/${pathname}`;
const produto = { id: 7, ativo: 0 };
let optionsUpload;
let midias = [];

const carregarModulo = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === '@vercel/blob/client') {
    return {
      handleUpload: async (options) => {
        optionsUpload = options;
        return { type: 'blob.generate-client-token' };
      },
    };
  }
  if (request === '@vercel/blob') {
    return {
      head: async (caminho) => ({
        url: blobUrl,
        pathname: caminho,
        contentType: 'image/jpeg',
        size: 1024,
      }),
    };
  }
  if (request === '../models/produtoModel') {
    return { buscarPorId: async () => produto };
  }
  if (request === '../models/produtoMidiaModel') {
    return {
      contarPorTipo: async () => ({
        imagens: midias.filter((midia) => midia.tipo === 'imagem').length,
        videos: midias.filter((midia) => midia.tipo === 'video').length,
      }),
      buscarPorArquivo: async (arquivo) =>
        midias.find((midia) => midia.arquivo === arquivo) || null,
      criar: async (midia) => {
        const id = midias.length + 1;
        midias.push({ id, produto_id: midia.produtoId, ...midia });
        return id;
      },
      buscarPorId: async (id) => midias.find((midia) => midia.id === id),
    };
  }
  return carregarModulo.call(this, request, parent, isMain);
};

const midiaService = require('../services/midiaService');

after(() => {
  Module._load = carregarModulo;
});

test('emite permissões Blob somente para arquivo válido do produto solicitado', async () => {
  midias = [];
  const resultado = await midiaService.gerarTokenUpload(7, {}, {});
  assert.deepEqual(resultado, { type: 'blob.generate-client-token' });

  const regrasToken = await optionsUpload.onBeforeGenerateToken(
    pathname,
    JSON.stringify({
      productId: 7,
      contentType: 'image/jpeg',
      size: 1024,
      duration: null,
    }),
    false
  );
  assert.deepEqual(regrasToken.allowedContentTypes, ['image/jpeg']);
  assert.equal(regrasToken.maximumSizeInBytes, 5 * 1024 * 1024);
  assert.equal(regrasToken.addRandomSuffix, false);

  await assert.rejects(
    optionsUpload.onBeforeGenerateToken(
      pathname,
      JSON.stringify({
        productId: 8,
        contentType: 'image/jpeg',
        size: 1024,
        duration: null,
      }),
      false
    ),
    /Arquivo inválido/
  );
});

test('registra no banco apenas o Blob confirmado pelo serviço e evita duplicatas', async () => {
  midias = [];
  const dados = {
    productId: 7,
    pathname,
    url: blobUrl,
    contentType: 'image/jpeg',
    size: 1024,
    duration: null,
  };

  const primeira = await midiaService.registrarBlob(7, dados);
  const segunda = await midiaService.registrarBlob(7, dados);

  assert.deepEqual(primeira, { id: 1, tipo: 'imagem', url: blobUrl });
  assert.deepEqual(segunda, primeira);
  assert.equal(midias.length, 1);
});
