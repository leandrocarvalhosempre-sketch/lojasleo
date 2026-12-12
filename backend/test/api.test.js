const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { after, before, test } = require('node:test');

const diretorioTemporario = fs.mkdtempSync(path.join(os.tmpdir(), 'lojasleo-api-'));
process.env.AMBIENTE = 'desenvolvimento';
process.env.DB_CLIENT = 'sqlite';
process.env.DB_ARQUIVO = path.join(diretorioTemporario, 'teste.sqlite');
process.env.JWT_SEGREDO = 'segredo-de-teste-api';
process.env.ADMIN_EMAIL = 'admin@teste.local';
process.env.ADMIN_SENHA = 'SenhaDeTeste1';
process.env.SMTP_HOST = '';
process.env.SMTP_USUARIO = '';
process.env.SMTP_SENHA = '';
delete process.env.VERCEL;

const regrasMidia = require('../config/midia');
regrasMidia.pastaUploads = path.join(diretorioTemporario, 'uploads');

const app = require('../app');
const db = require('../database/database');
const servidor = http.createServer(app);
let base;
let admin;
let sequenciaIp = 1;

const sufixo = Math.random().toString(36).slice(2, 8);
const imagemJpeg = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
  Buffer.alloc(64),
]);
const entrega = {
  nome: 'Ana Souza',
  telefone: '11988887777',
  cep: '01310100',
  logradouro: 'Av. Paulista',
  numero: '1000',
  bairro: 'Bela Vista',
  cidade: 'São Paulo',
  uf: 'SP',
};

async function chamar(metodo, caminho, corpo, token, tipo = 'application/json') {
  const headers = {
    'Content-Type': tipo,
    'X-Forwarded-For': `10.0.${Math.floor(sequenciaIp / 256)}.${sequenciaIp % 256}`,
  };
  sequenciaIp += 1;
  if (token) headers.Authorization = `Bearer ${token}`;

  const resposta = await fetch(base + caminho, {
    method: metodo,
    headers,
    body:
      corpo === undefined
        ? undefined
        : tipo === 'application/json'
          ? JSON.stringify(corpo)
          : corpo,
  });
  const texto = Buffer.from(await resposta.arrayBuffer()).toString('utf8');
  let dados = {};
  try {
    dados = JSON.parse(texto);
  } catch {
    // CSV e outros formatos não JSON são devolvidos em texto.
  }
  return { status: resposta.status, dados, cabecalhos: resposta.headers, texto };
}

async function novoCliente(nome, email) {
  const cadastro = await chamar('POST', '/api/auth/cadastro', {
    nome,
    email,
    senha: '12345678',
    aceitoTermos: true,
  });
  assert.equal(cadastro.status, 201);
  assert.ok(cadastro.dados.tokenDesenvolvimento);
  assert.equal(
    (await chamar('POST', '/api/auth/verificar-email', {
      token: cadastro.dados.tokenDesenvolvimento,
    })).status,
    200
  );
  const login = await chamar('POST', '/api/auth/login', { email, senha: '12345678' });
  assert.equal(login.status, 200);
  return login.dados.token;
}

async function novoProduto(nome, preco, estoque = null, categoria = null) {
  const dados = { nome, preco, estoque };
  if (categoria !== null) dados.categoria = categoria;
  const criado = await chamar(
    'POST',
    '/api/produtos',
    dados,
    admin
  );
  assert.equal(criado.status, 201);
  const id = criado.dados.produto.id;
  const foto = await chamar(
    'POST',
    `/api/produtos/${id}/midias`,
    imagemJpeg,
    admin,
    'image/jpeg'
  );
  assert.equal(foto.status, 201);
  const publicado = await chamar(
    'PUT',
    `/api/produtos/${id}`,
    { ...dados, ativo: true },
    admin
  );
  assert.equal(publicado.status, 200);
  return id;
}

before(async () => {
  await db.conectar();
  await require('../database/schema').criarTabelas();
  await require('../services/adminService').garantirAdmin();
  // IPs distintos evitam que esta bateria atinja os limites; o limitador é testado à parte.
  app.set('trust proxy', true);
  await new Promise((resolve) => servidor.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${servidor.address().port}`;

  assert.equal((await chamar('GET', '/api/saude')).status, 200);
  const resposta = await chamar('POST', '/api/auth/login', {
    email: process.env.ADMIN_EMAIL,
    senha: process.env.ADMIN_SENHA,
  });
  assert.equal(resposta.status, 200);
  admin = resposta.dados.token;
});

after(async () => {
  await new Promise((resolve, reject) => {
    if (!servidor.listening) return resolve();
    servidor.close((erro) => (erro ? reject(erro) : resolve()));
  });
  await db.fechar();
  fs.rmSync(diretorioTemporario, { recursive: true, force: true });
});

test('API envia headers de segurança', async () => {
  const resposta = await chamar('GET', '/api/saude');
  assert.equal(resposta.status, 200);
  assert.match(resposta.cabecalhos.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.equal(resposta.cabecalhos.get('x-content-type-options'), 'nosniff');
  assert.equal(resposta.cabecalhos.get('x-frame-options'), 'DENY');
});

test('cadastro valida os dados e exige confirmação de e-mail', async () => {
  const email = `ana-${sufixo}@teste.local`;
  const invalido = await chamar('POST', '/api/auth/cadastro', {
    nome: '',
    email,
    senha: '12345678',
  });
  assert.equal(invalido.status, 400);

  const cadastro = await chamar('POST', '/api/auth/cadastro', {
    nome: 'Ana Teste',
    email,
    senha: '12345678',
    aceitoTermos: true,
  });
  assert.equal(cadastro.status, 201);
  assert.equal(cadastro.dados.usuario.perfil, 'usuario');
  assert.equal(
    (await chamar('POST', '/api/auth/login', { email, senha: '12345678' })).status,
    403
  );
  assert.equal(
    (await chamar('POST', '/api/auth/verificar-email', {
      token: cadastro.dados.tokenDesenvolvimento,
    })).status,
    200
  );
  assert.equal(
    (await chamar('POST', '/api/auth/verificar-email', {
      token: cadastro.dados.tokenDesenvolvimento,
    })).status,
    400
  );
  assert.equal(
    (await chamar('POST', '/api/auth/login', { email, senha: '12345678' })).status,
    200
  );
});

test('rotas administrativas recusam visitantes e clientes', async () => {
  const cliente = await novoCliente('Beto Teste', `beto-${sufixo}@teste.local`);
  const rotas = [
    ['/api/usuarios', 'GET'],
    ['/api/pedidos', 'GET'],
    ['/api/mensagens', 'GET'],
    ['/api/relatorios/vendas', 'GET'],
    ['/api/produtos/admin', 'GET'],
  ];

  for (const [rota, metodo] of rotas) {
    assert.equal((await chamar(metodo, rota)).status, 401, `${rota} sem sessão`);
    assert.equal((await chamar(metodo, rota, undefined, cliente)).status, 403, `${rota} como cliente`);
  }
  assert.equal((await chamar('PUT', '/api/loja', {}, cliente)).status, 403);
});

test('produtos exigem mídia para publicação e permitem busca por categoria', async () => {
  const nome = `Camiseta ${sufixo}`;
  const criado = await chamar(
    'POST',
    '/api/produtos',
    { nome, preco: 79.9, categoria: 'Roupas' },
    admin
  );
  assert.equal(criado.status, 201);
  assert.equal(criado.dados.produto.ativo, false);

  const semImagem = await chamar(
    'PUT',
    `/api/produtos/${criado.dados.produto.id}`,
    { nome, preco: 79.9, ativo: true },
    admin
  );
  assert.equal(semImagem.status, 400);
  assert.equal(
    (await chamar(
      'POST',
      `/api/produtos/${criado.dados.produto.id}/midias`,
      Buffer.from('não é uma imagem'),
      admin,
      'image/jpeg'
    )).status,
    415
  );

  const publicado = await novoProduto(`Caneca ${sufixo}`, 35, null, 'Casa');
  const busca = await chamar('GET', `/api/produtos?q=${encodeURIComponent(`Caneca ${sufixo}`)}`);
  assert.ok(busca.dados.produtos.some((produto) => produto.id === publicado));
  const categoria = await chamar('GET', '/api/produtos?categoria=Casa');
  assert.ok(categoria.dados.produtos.some((produto) => produto.id === publicado));
  assert.ok((await chamar('GET', '/api/produtos/categorias')).dados.categorias.includes('Casa'));
});

test('pedidos validam estoque, calculam valores no servidor e isolam clientes', async () => {
  const cliente = await novoCliente('Carla Teste', `carla-${sufixo}@teste.local`);
  const outro = await novoCliente('Dora Teste', `dora-${sufixo}@teste.local`);
  const produto = await novoProduto(`Boné ${sufixo}`, 50, 5);

  const acima = await chamar(
    'POST',
    '/api/pedidos',
    { itens: [{ produtoId: produto, quantidade: 6 }], entrega },
    cliente
  );
  assert.equal(acima.status, 400);
  assert.match(acima.dados.mensagem, /estoque insuficiente/i);

  const criado = await chamar(
    'POST',
    '/api/pedidos',
    { itens: [{ produtoId: produto, quantidade: 2, preco: 0.01 }], entrega },
    cliente
  );
  assert.equal(criado.status, 201);
  assert.equal(criado.dados.pedido.total, 100);
  assert.equal(
    (await chamar(
      'POST',
      `/api/pedidos/meus/${criado.dados.pedido.id}/cancelar`,
      undefined,
      outro
    )).status,
    404
  );
  assert.equal(
    (await chamar(
      'POST',
      `/api/pedidos/meus/${criado.dados.pedido.id}/cancelar`,
      undefined,
      cliente
    )).status,
    200
  );

  const pedido = await chamar(
    'POST',
    '/api/pedidos',
    { itens: [{ produtoId: produto, quantidade: 1 }], entrega },
    cliente
  );
  const id = pedido.dados.pedido.id;
  assert.equal((await chamar('PATCH', `/api/pedidos/${id}/status`, { status: 'pago' }, admin)).status, 200);
  assert.equal(
    (await chamar('PATCH', `/api/pedidos/${id}/status`, { status: 'enviado', codigo_rastreio: 'BR123' }, admin)).status,
    200
  );
  assert.equal((await chamar('PATCH', `/api/pedidos/${id}/status`, { status: 'entregue' }, admin)).status, 200);
  assert.equal((await chamar('PATCH', `/api/pedidos/${id}/status`, { status: 'cancelado' }, admin)).status, 400);
});

test('configuração de frete, retirada, mensagens e recuperação de senha', async () => {
  const cliente = await novoCliente('Eva Teste', `eva-${sufixo}@teste.local`);
  const produto = await novoProduto(`Frete ${sufixo}`, 40);
  const config = { frete_fixo: 15, frete_gratis_acima: 100, aceita_retirada: false };
  assert.equal((await chamar('PUT', '/api/loja', config, admin)).status, 200);

  const comFrete = await chamar(
    'POST',
    '/api/pedidos',
    { itens: [{ produtoId: produto, quantidade: 1 }], entrega },
    cliente
  );
  assert.equal(comFrete.dados.pedido.frete, 15);
  assert.equal(comFrete.dados.pedido.total, 55);

  const retiradaFechada = {
    itens: [{ produtoId: produto, quantidade: 1 }],
    tipoEntrega: 'retirada',
    entrega: { nome: 'Eva', telefone: '11988887777' },
  };
  assert.equal((await chamar('POST', '/api/pedidos', retiradaFechada, cliente)).status, 400);
  await chamar('PUT', '/api/loja', { ...config, aceita_retirada: true }, admin);
  const retirada = await chamar('POST', '/api/pedidos', retiradaFechada, cliente);
  assert.equal(retirada.status, 201);
  assert.equal(retirada.dados.pedido.frete, 0);

  assert.equal(
    (await chamar('POST', '/api/mensagens', { texto: 'Olá, tudo bem?' }, cliente)).status,
    201
  );

  const esqueci = await chamar('POST', '/api/auth/esqueci-senha', { email: `eva-${sufixo}@teste.local` });
  assert.ok(esqueci.dados.tokenDesenvolvimento);
  assert.equal(
    (await chamar('POST', '/api/auth/redefinir-senha', {
      token: esqueci.dados.tokenDesenvolvimento,
      novaSenha: 'novaSenha123',
    })).status,
    200
  );
  assert.equal(
    (await chamar('POST', '/api/auth/login', {
      email: `eva-${sufixo}@teste.local`,
      senha: 'novaSenha123',
    })).status,
    200
  );

  await chamar('PUT', '/api/loja', {
    frete_fixo: 0,
    frete_gratis_acima: null,
    aceita_retirada: false,
  }, admin);
});

test('relatórios retornam vendas e CSV protegido contra fórmulas', async () => {
  const email = `relatorio-${sufixo}@teste.local`;
  const cliente = await novoCliente('+Hacker Teste', email);
  const produto = await novoProduto(`Relatório ${sufixo}`, 10);
  const pedido = await chamar(
    'POST',
    '/api/pedidos',
    { itens: [{ produtoId: produto, quantidade: 1 }], entrega },
    cliente
  );
  await chamar(
    'PATCH',
    `/api/pedidos/${pedido.dados.pedido.id}/status`,
    { status: 'pago' },
    admin
  );

  const relatorio = await chamar('GET', '/api/relatorios/vendas?dias=30', undefined, admin);
  assert.equal(relatorio.dados.relatorio.dias, 30);
  assert.ok(relatorio.dados.relatorio.vendas >= 1);
  assert.equal(
    relatorio.dados.relatorio.serie.reduce((total, item) => total + item.receita, 0),
    relatorio.dados.relatorio.receita
  );
  assert.equal((await chamar('GET', '/api/relatorios/vendas?dias=999', undefined, admin)).status, 200);

  const csv = await chamar('GET', '/api/relatorios/pedidos.csv?dias=30', undefined, admin);
  assert.match(csv.cabecalhos.get('content-type'), /text\/csv/);
  assert.ok(csv.texto.startsWith('\uFEFF"Pedido";"Data"'));
  assert.ok(csv.texto.includes('"\'+Hacker Teste"'));
});
