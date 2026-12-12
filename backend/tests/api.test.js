// Testes automáticos da API. Rode com:  npm test   (dentro da pasta backend, ou na raiz)
// Eles sobem uma cópia do sistema com um banco TEMPORÁRIO (não mexem nos seus dados reais)
// e conferem os fluxos principais: cadastro, produtos, estoque, pedidos, mensagens,
// conta do cliente, relatórios e permissões.
//
// Dica: para testar um servidor que já está rodando (iniciado com DESLIGAR_LIMITES=1), use
//   BASE_URL=http://localhost:3000 TEST_ADMIN_EMAIL=... TEST_ADMIN_SENHA=... npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SUFIXO = Math.random().toString(36).slice(2, 8); // e-mails únicos a cada execução
const ADMIN = {
  email: process.env.TEST_ADMIN_EMAIL || 'admin@teste.local',
  senha: process.env.TEST_ADMIN_SENHA || 'SenhaDeTeste1',
};
// Um "JPEG" mínimo: o sistema confere a assinatura do arquivo (primeiros bytes), não a imagem inteira
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64)]);
const ENTREGA = {
  nome: 'Ana Souza', telefone: '11988887777', cep: '01310100', logradouro: 'Av. Paulista',
  numero: '1000', bairro: 'Bela Vista', cidade: 'São Paulo', uf: 'SP',
};

let base;
let servidor = null;
let admin; // token do administrador

// Faz uma requisição e devolve { status, dados, cabecalhos, texto }
async function chamar(metodo, caminho, corpo, token, tipo = 'application/json') {
  const cabecalhos = { 'Content-Type': tipo };
  if (token) cabecalhos.Authorization = 'Bearer ' + token;
  const resposta = await fetch(base + caminho, {
    method: metodo,
    headers: cabecalhos,
    body: corpo === undefined ? undefined : tipo === 'application/json' ? JSON.stringify(corpo) : corpo,
  });
  // Lemos os bytes e convertemos nós mesmos: o fetch().text() esconderia o BOM do arquivo CSV
  const texto = Buffer.from(await resposta.arrayBuffer()).toString('utf8');
  let dados = {};
  try {
    dados = JSON.parse(texto);
  } catch (erro) {
    // resposta que não é JSON (ex: CSV)
  }
  return { status: resposta.status, dados, cabecalhos: resposta.headers, texto };
}

// Cadastra, confirma o e-mail (pelo token de teste) e faz login. Devolve o token de login.
async function novoCliente(nome, email) {
  const cadastro = await chamar('POST', '/api/auth/cadastro', { nome, email, senha: '12345678', aceitoTermos: true });
  assert.equal(cadastro.status, 201);
  assert.ok(cadastro.dados.tokenDesenvolvimento, 'modo desenvolvimento deve devolver o token de teste');
  await chamar('POST', '/api/auth/verificar-email', { token: cadastro.dados.tokenDesenvolvimento });
  const login = await chamar('POST', '/api/auth/login', { email, senha: '12345678' });
  assert.equal(login.status, 200);
  return login.dados.token;
}

// Cria um produto, envia uma imagem e deixa visível na loja
async function novoProduto(nome, preco, estoque = null, categoria = null) {
  const criado = await chamar('POST', '/api/produtos', { nome, preco, estoque, categoria }, admin);
  assert.equal(criado.status, 201);
  const id = criado.dados.produto.id;
  const imagem = await chamar('POST', `/api/produtos/${id}/midias`, JPEG, admin, 'image/jpeg');
  assert.equal(imagem.status, 201);
  const publicado = await chamar('PUT', `/api/produtos/${id}`, { nome, preco, estoque, categoria, ativo: true }, admin);
  assert.equal(publicado.status, 200);
  return id;
}

const estoqueDe = async (id) =>
  (await chamar('GET', '/api/produtos/admin', undefined, admin)).dados.produtos.find((p) => p.id === id).estoque;

test.before(async () => {
  if (process.env.BASE_URL) {
    base = process.env.BASE_URL;
  } else {
    // Banco e pasta de arquivos temporários; e-mail desligado (assim os links aparecem na resposta)
    const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'lojasleo-teste-'));
    Object.assign(process.env, {
      DB_ARQUIVO: path.join(pasta, 'teste.sqlite'),
      PASTA_UPLOADS: path.join(pasta, 'uploads'),
      AMBIENTE: 'desenvolvimento',
      JWT_SEGREDO: 'segredo-de-teste',
      ADMIN_EMAIL: ADMIN.email,
      ADMIN_SENHA: ADMIN.senha,
      DESLIGAR_LIMITES: '1', // a bateria faz muitos logins seguidos; os limites têm teste próprio
      SMTP_HOST: '',
      SMTP_USUARIO: '',
      SMTP_SENHA: '',
    });
    const db = require('../database/database');
    await db.conectar();
    await require('../database/schema').criarTabelas();
    await require('../services/adminService').garantirAdmin();
    servidor = require('../app').listen(0);
    base = `http://127.0.0.1:${servidor.address().port}`;
  }
  admin = (await chamar('POST', '/api/auth/login', { email: ADMIN.email, senha: ADMIN.senha })).dados.token;
  assert.ok(admin, 'não foi possível entrar como admin de teste');
});

test.after(() => {
  if (servidor) servidor.close();
});

test('segurança: cabeçalhos de proteção em todas as respostas', async () => {
  const { cabecalhos } = await chamar('GET', '/api/saude');
  assert.match(cabecalhos.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.equal(cabecalhos.get('x-content-type-options'), 'nosniff');
  assert.equal(cabecalhos.get('x-frame-options'), 'DENY');
});

test('cadastro: exige aceite dos termos, e-mail confirmado e nunca cria admin', async () => {
  const email = `ana-${SUFIXO}@teste.local`;
  const semTermos = await chamar('POST', '/api/auth/cadastro', { nome: 'Ana', email, senha: '12345678' });
  assert.equal(semTermos.status, 400);

  const cadastro = await chamar('POST', '/api/auth/cadastro', { nome: 'Ana Teste', email, senha: '12345678', aceitoTermos: true });
  assert.equal(cadastro.status, 201);
  assert.equal(cadastro.dados.token, undefined, 'cadastro não deve logar');
  assert.equal(cadastro.dados.usuario.perfil, 'usuario');
  assert.equal(cadastro.dados.emailEnviado, false);
  assert.match(cadastro.dados.mensagem, /não foi possível enviar/i);

  const bloqueado = await chamar('POST', '/api/auth/login', { email, senha: '12345678' });
  assert.equal(bloqueado.status, 403);
  assert.equal(bloqueado.dados.codigo, 'EMAIL_NAO_VERIFICADO');

  const token = cadastro.dados.tokenDesenvolvimento;
  assert.equal((await chamar('POST', '/api/auth/verificar-email', { token })).status, 200);
  assert.equal((await chamar('POST', '/api/auth/verificar-email', { token })).status, 400, 'o link só vale uma vez');
  assert.equal((await chamar('POST', '/api/auth/login', { email, senha: '12345678' })).status, 200);
});

test('permissões: sem login = 401, cliente comum = 403 nas rotas do admin', async () => {
  const cliente = await novoCliente('Beto Teste', `beto-${SUFIXO}@teste.local`);
  for (const [metodo, caminho] of [['GET', '/api/usuarios'], ['GET', '/api/pedidos'], ['GET', '/api/mensagens'], ['GET', '/api/relatorios/vendas'], ['GET', '/api/produtos/admin']]) {
    assert.equal((await chamar(metodo, caminho)).status, 401, caminho + ' sem login');
    assert.equal((await chamar(metodo, caminho, undefined, cliente)).status, 403, caminho + ' como cliente');
  }
  assert.equal((await chamar('PUT', '/api/loja', {}, cliente)).status, 403);
});

test('produtos: nasce oculto, precisa de imagem para publicar, busca e categoria', async () => {
  const criado = await chamar('POST', '/api/produtos', { nome: 'Camiseta ' + SUFIXO, preco: 79.9, categoria: 'Roupas' }, admin);
  assert.equal(criado.dados.produto.ativo, false);
  const id = criado.dados.produto.id;

  const semImagem = await chamar('PUT', `/api/produtos/${id}`, { nome: 'Camiseta ' + SUFIXO, preco: 79.9, ativo: true }, admin);
  assert.equal(semImagem.status, 400, 'não publica sem imagem');
  assert.equal((await chamar('POST', `/api/produtos/${id}/midias`, Buffer.from('isto não é imagem 123456'), admin, 'image/jpeg')).status, 415);

  const publicado = await novoProduto('Caneca ' + SUFIXO, 35, null, 'Casa');
  const busca = await chamar('GET', `/api/produtos?q=${encodeURIComponent('Caneca ' + SUFIXO)}`);
  assert.deepEqual(busca.dados.produtos.map((p) => p.id), [publicado]);
  const categoria = await chamar('GET', '/api/produtos?categoria=Casa');
  assert.ok(categoria.dados.produtos.some((p) => p.id === publicado));
  assert.ok((await chamar('GET', '/api/produtos/categorias')).dados.categorias.includes('Casa'));
});

test('pedidos: preço vem do servidor, estoque baixa e volta ao cancelar', async () => {
  const cliente = await novoCliente('Carla Teste', `carla-${SUFIXO}@teste.local`);
  const produto = await novoProduto('Boné ' + SUFIXO, 50, 5);

  const acima = await chamar('POST', '/api/pedidos', { itens: [{ produtoId: produto, quantidade: 6 }], entrega: ENTREGA }, cliente);
  assert.equal(acima.status, 400);
  assert.match(acima.dados.mensagem, /restam 5/);

  const pedido = await chamar('POST', '/api/pedidos', { itens: [{ produtoId: produto, quantidade: 2, preco: 0.01 }], entrega: ENTREGA }, cliente);
  assert.equal(pedido.status, 201);
  assert.equal(pedido.dados.pedido.total, 100, 'o preço enviado pelo navegador deve ser ignorado');
  assert.equal(await estoqueDe(produto), 3);

  const cancelar = await chamar('POST', `/api/pedidos/meus/${pedido.dados.pedido.id}/cancelar`, undefined, cliente);
  assert.equal(cancelar.status, 200);
  assert.equal(await estoqueDe(produto), 5, 'o estoque deve voltar');
});

test('pedidos: fluxo de status do admin e isolamento entre clientes', async () => {
  const ana = await novoCliente('Ana Pedidos', `ana2-${SUFIXO}@teste.local`);
  const outro = await novoCliente('Outro Cliente', `outro-${SUFIXO}@teste.local`);
  const produto = await novoProduto('Mochila ' + SUFIXO, 120);

  const id = (await chamar('POST', '/api/pedidos', { itens: [{ produtoId: produto, quantidade: 1 }], entrega: ENTREGA }, ana)).dados.pedido.id;
  assert.equal((await chamar('POST', `/api/pedidos/meus/${id}/cancelar`, undefined, outro)).status, 404, 'pedido de outro cliente');
  assert.equal((await chamar('GET', '/api/pedidos/meus', undefined, outro)).dados.pedidos.length, 0);

  const status = (s, extra) => chamar('PATCH', `/api/pedidos/${id}/status`, { status: s, ...extra }, admin);
  assert.equal((await status('enviado')).status, 400, 'não pula etapas');
  assert.equal((await status('pago')).status, 200);
  assert.equal((await status('enviado', { codigo_rastreio: 'BR123' })).status, 200);
  assert.equal((await status('entregue')).status, 200);
  assert.equal((await status('cancelado')).status, 400, 'pedido entregue não muda mais');

  const meus = (await chamar('GET', '/api/pedidos/meus', undefined, ana)).dados.pedidos[0];
  assert.equal(meus.status, 'entregue');
  assert.equal(meus.codigo_rastreio, 'BR123');
});

test('frete e retirada: configurados pelo admin e aplicados pelo servidor', async () => {
  const cliente = await novoCliente('Dora Teste', `dora-${SUFIXO}@teste.local`);
  const produto = await novoProduto('Frete ' + SUFIXO, 40);
  const config = { frete_fixo: 15, frete_gratis_acima: 100, aceita_retirada: false };

  assert.equal((await chamar('PUT', '/api/loja', config, admin)).status, 200);
  const comFrete = await chamar('POST', '/api/pedidos', { itens: [{ produtoId: produto, quantidade: 1 }], entrega: ENTREGA }, cliente);
  assert.equal(comFrete.dados.pedido.frete, 15);
  assert.equal(comFrete.dados.pedido.total, 55);

  const gratis = await chamar('POST', '/api/pedidos', { itens: [{ produtoId: produto, quantidade: 3 }], entrega: ENTREGA }, cliente);
  assert.equal(gratis.dados.pedido.frete, 0, 'frete grátis acima de R$ 100');

  const retiradaFechada = { itens: [{ produtoId: produto, quantidade: 1 }], tipoEntrega: 'retirada', entrega: { nome: 'Dora', telefone: '11988887777' } };
  assert.equal((await chamar('POST', '/api/pedidos', retiradaFechada, cliente)).status, 400);
  await chamar('PUT', '/api/loja', { ...config, aceita_retirada: true }, admin);
  const retirada = await chamar('POST', '/api/pedidos', retiradaFechada, cliente);
  assert.equal(retirada.status, 201);
  assert.equal(retirada.dados.pedido.frete, 0);
  assert.equal(retirada.dados.pedido.tipo_entrega, 'retirada');
  await chamar('PUT', '/api/loja', { frete_fixo: 0, frete_gratis_acima: null, aceita_retirada: false }, admin); // volta ao padrão
});

test('mensagens: conversa entre cliente e loja dentro do site', async () => {
  const cliente = await novoCliente('Eva Teste', `eva-${SUFIXO}@teste.local`);
  assert.equal((await chamar('POST', '/api/mensagens', { texto: 'Olá, tudo bem?' })).status, 401, 'precisa estar logado');
  assert.equal((await chamar('POST', '/api/mensagens', { assunto: 'Prazo', texto: 'Qual o prazo de entrega?' }, cliente)).status, 201);

  const mensagem = (await chamar('GET', '/api/mensagens', undefined, admin)).dados.mensagens.find((m) => m.nome === 'Eva Teste');
  assert.equal(mensagem.lida, false);
  assert.equal((await chamar('POST', `/api/mensagens/${mensagem.id}/respostas`, { texto: 'Em 3 dias úteis.' }, admin)).status, 201);

  assert.equal((await chamar('GET', '/api/mensagens/minhas/novas', undefined, cliente)).dados.novas, 1);
  await chamar('POST', '/api/mensagens/minhas/vistas', undefined, cliente);
  assert.equal((await chamar('GET', '/api/mensagens/minhas/novas', undefined, cliente)).dados.novas, 0);
  assert.equal((await chamar('POST', `/api/mensagens/minhas/${mensagem.id}/respostas`, { texto: 'Obrigada!' }, cliente)).status, 201);
});

test('conta: recuperar senha, trocar senha e excluir a conta', async () => {
  const email = `fabio-${SUFIXO}@teste.local`;
  await novoCliente('Fábio Teste', email);

  const pedido = await chamar('POST', '/api/auth/esqueci-senha', { email });
  assert.equal((await chamar('POST', '/api/auth/redefinir-senha', { token: pedido.dados.tokenDesenvolvimento, novaSenha: 'novasenha1' })).status, 200);
  const login = await chamar('POST', '/api/auth/login', { email, senha: 'novasenha1' });
  assert.equal(login.status, 200);
  const token = login.dados.token;

  assert.equal((await chamar('POST', '/api/auth/alterar-senha', { senhaAtual: 'errada123', novaSenha: 'outrasenha1' }, token)).status, 400);
  assert.equal((await chamar('POST', '/api/auth/alterar-senha', { senhaAtual: 'novasenha1', novaSenha: 'outrasenha1' }, token)).status, 200);

  assert.equal((await chamar('DELETE', '/api/auth/conta', { senha: 'outrasenha1' }, token)).status, 200);
  assert.equal((await chamar('POST', '/api/auth/login', { email, senha: 'outrasenha1' })).status, 401);
  assert.equal((await chamar('GET', '/api/auth/perfil', undefined, token)).status, 401, 'o login antigo deixa de valer');
  assert.equal((await chamar('DELETE', '/api/auth/conta', { senha: ADMIN.senha }, admin)).status, 400, 'admin não se exclui');
});

test('relatórios: números do período e CSV protegido contra fórmulas', async () => {
  const cliente = await novoCliente('+Hacker Teste', `hacker-${SUFIXO}@teste.local`);
  const produto = await novoProduto('Relatório ' + SUFIXO, 10);
  const id = (await chamar('POST', '/api/pedidos', { itens: [{ produtoId: produto, quantidade: 1 }], entrega: ENTREGA }, cliente)).dados.pedido.id;
  await chamar('PATCH', `/api/pedidos/${id}/status`, { status: 'pago' }, admin);

  const relatorio = (await chamar('GET', '/api/relatorios/vendas?dias=30', undefined, admin)).dados.relatorio;
  assert.equal(relatorio.dias, 30);
  assert.ok(relatorio.vendas >= 1 && relatorio.receita >= 10);
  assert.equal(relatorio.serie.length, 30);
  assert.equal((await chamar('GET', '/api/relatorios/vendas?dias=999', undefined, admin)).dados.relatorio.dias, 30, 'período inválido vira 30');

  const csv = await chamar('GET', '/api/relatorios/pedidos.csv?dias=30', undefined, admin);
  assert.match(csv.cabecalhos.get('content-type'), /text\/csv/);
  assert.ok(csv.texto.startsWith('\uFEFF"Pedido";"Data"'), 'BOM + cabeçalho para o Excel');
  assert.ok(csv.texto.includes('"\'+Hacker Teste"'), 'nome que começa com + recebe apóstrofo');
});
