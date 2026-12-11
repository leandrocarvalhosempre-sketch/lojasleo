const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { after, before, test } = require('node:test');
const sqlite3 = require('sqlite3').verbose();

const diretorioTemporario = fs.mkdtempSync(path.join(os.tmpdir(), 'lojasleo-test-'));
process.env.VERCEL = '1';
process.env.AMBIENTE = 'desenvolvimento';
process.env.DB_CLIENT = 'sqlite';
process.env.DB_ARQUIVO = path.join(diretorioTemporario, 'loja.sqlite');
process.env.JWT_SEGREDO = 'test-only-secret-long-enough-123456';
process.env.ADMIN_EMAIL = 'admin@example.test';
process.env.ADMIN_SENHA = 'TestPassword123!';

const app = require('../app');
const db = require('../database/database');
const servidor = http.createServer(app);
let baseUrl;

before(async () => {
  const bancoLegado = new sqlite3.Database(process.env.DB_ARQUIVO);
  const executar = (sql) =>
    new Promise((resolve, reject) => {
      bancoLegado.run(sql, (erro) => (erro ? reject(erro) : resolve()));
    });
  await executar(`
    CREATE TABLE produtos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      descricao TEXT,
      preco_centavos INTEGER NOT NULL,
      ativo INTEGER NOT NULL DEFAULT 1,
      criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await executar(`
    CREATE TABLE pedidos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'aguardando_pagamento',
      total_centavos INTEGER NOT NULL,
      cliente_nome TEXT NOT NULL,
      cliente_email TEXT NOT NULL,
      entrega_nome TEXT NOT NULL,
      entrega_telefone TEXT NOT NULL,
      entrega_cep TEXT NOT NULL,
      entrega_logradouro TEXT NOT NULL,
      entrega_numero TEXT NOT NULL,
      entrega_complemento TEXT,
      entrega_bairro TEXT NOT NULL,
      entrega_cidade TEXT NOT NULL,
      entrega_uf TEXT NOT NULL,
      observacoes TEXT,
      codigo_rastreio TEXT,
      pago_em TEXT,
      criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await new Promise((resolve, reject) => {
    bancoLegado.close((erro) => (erro ? reject(erro) : resolve()));
  });
  await new Promise((resolve) => servidor.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${servidor.address().port}`;
});

after(async () => {
  await new Promise((resolve) => servidor.close(resolve));
  await db.fechar();
  fs.rmSync(diretorioTemporario, { recursive: true, force: true });
});

async function requisitar(caminho, opcoes = {}, statusEsperado = 200) {
  const resposta = await fetch(baseUrl + caminho, opcoes);
  const tipo = resposta.headers.get('content-type') || '';
  const corpo = tipo.includes('json') ? await resposta.json() : await resposta.text();
  assert.equal(resposta.status, statusEsperado, `${caminho}: ${JSON.stringify(corpo)}`);
  return { resposta, corpo };
}

test('configura loja, estoque, entrega e relatórios', async () => {
  const painel = await requisitar('/html/admin.html');
  assert.match(painel.corpo, /id="secao-config"/);
  assert.match(painel.corpo, /id="secao-relatorios"/);
  const scriptConfiguracoes = await requisitar('/js/admin-config.js');
  assert.match(scriptConfiguracoes.corpo, /Configurações salvas/);

  const saude = await requisitar('/api/saude');
  assert.match(saude.resposta.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.equal((await requisitar('/api/loja')).corpo.loja.frete_fixo, 0);

  const login = await requisitar('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: process.env.ADMIN_EMAIL, senha: process.env.ADMIN_SENHA }),
  });
  const cabecalhosAdmin = {
    authorization: `Bearer ${login.corpo.token}`,
    'content-type': 'application/json',
  };
  await requisitar(
    '/api/loja',
    {
      method: 'PUT',
      headers: cabecalhosAdmin,
      body: JSON.stringify({
        whatsapp: '11999998888',
        email_contato: 'loja@example.test',
        endereco: 'Rua A, 10',
        horario: '9h às 18h',
        aviso: 'Bem-vindo',
        razao_social: 'Loja de teste',
        cnpj: '123',
        frete_fixo: 6,
        frete_gratis_acima: 100,
        aceita_retirada: true,
      }),
    }
  );
  assert.equal((await requisitar('/api/loja')).corpo.loja.whatsapp, '11999998888');

  const criado = await requisitar(
    '/api/produtos',
    {
      method: 'POST',
      headers: cabecalhosAdmin,
      body: JSON.stringify({
        nome: 'Produto de teste',
        descricao: 'Descrição',
        preco: 50,
        categoria: 'Teste',
        estoque: 2,
      }),
    },
    201
  );
  const produtoId = criado.corpo.produto.id;
  await requisitar(
    '/api/produtos',
    {
      method: 'POST',
      headers: cabecalhosAdmin,
      body: JSON.stringify({
        nome: 'Estoque inválido',
        preco: 10,
        estoque: -1,
      }),
    },
    400
  );
  await db.executar(
    'INSERT INTO produto_midias (produto_id, tipo, arquivo) VALUES (?, ?, ?)',
    [produtoId, 'imagem', 'fixture.jpg']
  );
  await requisitar(`/api/produtos/${produtoId}`, {
    method: 'PUT',
    headers: cabecalhosAdmin,
    body: JSON.stringify({
      nome: 'Produto de teste',
      descricao: 'Descrição',
      preco: 50,
      categoria: 'Teste',
      estoque: 2,
      ativo: true,
    }),
  });
  const produtos = await requisitar('/api/produtos?q=teste&categoria=Teste');
  const produto = produtos.corpo.produtos[0];
  assert.equal(produto.estoque, 2);
  assert.equal(produto.esgotado, false);
  assert.deepEqual((await requisitar('/api/produtos/categorias')).corpo.categorias, ['Teste']);

  const retirada = await requisitar(
    '/api/pedidos',
    {
      method: 'POST',
      headers: cabecalhosAdmin,
      body: JSON.stringify({
        itens: [{ produtoId: produto.id, quantidade: 1 }],
        tipoEntrega: 'retirada',
        entrega: { nome: 'Cliente teste', telefone: '11999998888' },
      }),
    },
    201
  );
  assert.equal(retirada.corpo.pedido.total, 50);
  await requisitar(`/api/pedidos/meus/${retirada.corpo.pedido.id}/cancelar`, {
    method: 'POST',
    headers: cabecalhosAdmin,
  });

  const entrega = await requisitar(
    '/api/pedidos',
    {
      method: 'POST',
      headers: cabecalhosAdmin,
      body: JSON.stringify({
        itens: [{ produtoId: produto.id, quantidade: 1 }],
        tipoEntrega: 'entrega',
        entrega: {
          nome: 'Cliente teste',
          telefone: '11999998888',
          cep: '12345678',
          logradouro: 'Rua B',
          numero: '20',
          bairro: 'Centro',
          cidade: 'São Paulo',
          uf: 'SP',
        },
      }),
    },
    201
  );
  assert.equal(entrega.corpo.pedido.total, 56);
  assert.equal(entrega.corpo.pedido.frete, 6);
  await requisitar(`/api/pedidos/${entrega.corpo.pedido.id}/status`, {
    method: 'PATCH',
    headers: cabecalhosAdmin,
    body: JSON.stringify({ status: 'pago' }),
  });

  await requisitar('/api/loja', {
    method: 'PUT',
    headers: cabecalhosAdmin,
    body: JSON.stringify({
      whatsapp: '11999998888',
      email_contato: 'loja@example.test',
      endereco: 'Rua A, 10',
      horario: '9h às 18h',
      aviso: 'Bem-vindo',
      razao_social: 'Loja de teste',
      cnpj: '123',
      frete_fixo: 6,
      frete_gratis_acima: 50,
      aceita_retirada: true,
    }),
  });
  const freteGratis = await requisitar(
    '/api/pedidos',
    {
      method: 'POST',
      headers: cabecalhosAdmin,
      body: JSON.stringify({
        itens: [{ produtoId: produto.id, quantidade: 1 }],
        tipoEntrega: 'entrega',
        entrega: {
          nome: 'Cliente teste',
          telefone: '11999998888',
          cep: '12345678',
          logradouro: 'Rua B',
          numero: '20',
          bairro: 'Centro',
          cidade: 'São Paulo',
          uf: 'SP',
        },
      }),
    },
    201
  );
  assert.equal(freteGratis.corpo.pedido.total, 50);
  assert.equal(freteGratis.corpo.pedido.frete, 0);
  await requisitar(`/api/pedidos/${freteGratis.corpo.pedido.id}/status`, {
    method: 'PATCH',
    headers: cabecalhosAdmin,
    body: JSON.stringify({ status: 'pago' }),
  });

  const relatorio = await requisitar('/api/relatorios/vendas?dias=7', {
    headers: cabecalhosAdmin,
  });
  assert.equal(relatorio.corpo.relatorio.vendas, 2);
  assert.equal(relatorio.corpo.relatorio.receita, 106);
  assert.equal((await requisitar('/api/produtos')).corpo.produtos[0].estoque, 0);
  await requisitar(
    '/api/pedidos',
    {
      method: 'POST',
      headers: cabecalhosAdmin,
      body: JSON.stringify({
        itens: [{ produtoId: produto.id, quantidade: 1 }],
        tipoEntrega: 'entrega',
        entrega: {
          nome: 'Cliente teste',
          telefone: '11999998888',
          cep: '12345678',
          logradouro: 'Rua B',
          numero: '20',
          bairro: 'Centro',
          cidade: 'São Paulo',
          uf: 'SP',
        },
      }),
    },
    400
  );

  const csv = await requisitar('/api/relatorios/pedidos.csv?dias=7', {
    headers: cabecalhosAdmin,
  });
  assert.match(csv.corpo, /"Pedido";"Data";"Status"/);
  const semAcesso = await requisitar('/api/relatorios/vendas?dias=7', {}, 401);
  assert.equal(semAcesso.corpo.sucesso, false);
  await requisitar('/api/relatorios/vendas?dias=14', { headers: cabecalhosAdmin }, 400);
});
