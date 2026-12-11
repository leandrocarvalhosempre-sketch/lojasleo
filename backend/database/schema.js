// Cria as tabelas do sistema se elas ainda não existirem.
// "IF NOT EXISTS" faz com que seja seguro rodar toda vez que o servidor liga.
const db = require('./database');

// Adiciona uma coluna a uma tabela que já existia (bancos criados em versões antigas).
// Se a coluna já existir, o erro é ignorado.
async function adicionarColuna(tabela, definicaoColuna) {
  try {
    await db.executar(`ALTER TABLE ${tabela} ADD COLUMN ${definicaoColuna}`);
  } catch (erro) {
    if (!/duplicate column|already exists/i.test(erro.message)) throw erro;
  }
}

async function criarTabelas() {
  // Usuários do sistema (a senha NUNCA é guardada pura, só o hash)
  await db.executar(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      senha_hash TEXT NOT NULL,
      perfil TEXT NOT NULL DEFAULT 'usuario',
      email_verificado INTEGER NOT NULL DEFAULT 0,
      criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Bancos antigos: contas que já existiam passam a valer como confirmadas (padrão 1),
  // senão os clientes atuais ficariam sem conseguir entrar.
  await adicionarColuna('usuarios', 'email_verificado INTEGER NOT NULL DEFAULT 1');

  // Agentes de IA (cada um aponta para uma pasta dentro de backend/agents)
  await db.executar(`
    CREATE TABLE IF NOT EXISTS agentes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      descricao TEXT,
      pasta TEXT NOT NULL UNIQUE,
      ativo INTEGER NOT NULL DEFAULT 1,
      criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Empresas / potenciais clientes encontrados
  await db.executar(`
    CREATE TABLE IF NOT EXISTS empresas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      agente_id INTEGER,
      nome TEXT NOT NULL,
      segmento TEXT,
      cidade TEXT,
      telefone TEXT,
      email TEXT,
      site TEXT,
      origem TEXT,
      oportunidade TEXT,
      criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
      FOREIGN KEY (agente_id) REFERENCES agentes(id)
    )
  `);

  // Propostas comerciais geradas para cada empresa
  await db.executar(`
    CREATE TABLE IF NOT EXISTS propostas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      empresa_id INTEGER NOT NULL,
      usuario_id INTEGER NOT NULL,
      titulo TEXT NOT NULL,
      conteudo TEXT NOT NULL,
      criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (empresa_id) REFERENCES empresas(id),
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    )
  `);

  // Pedidos de recuperação de senha (guardamos só o HASH do token, nunca o token)
  await db.executar(`
    CREATE TABLE IF NOT EXISTS recuperacao_senha (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expira_em TEXT NOT NULL,
      usado INTEGER NOT NULL DEFAULT 0,
      criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    )
  `);
  // Produtos à venda (preço guardado em CENTAVOS para evitar erros de decimal)
  await db.executar(`
    CREATE TABLE IF NOT EXISTS produtos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      descricao TEXT,
      preco_centavos INTEGER NOT NULL,
      categoria TEXT,
      estoque INTEGER,
      ativo INTEGER NOT NULL DEFAULT 1,
      criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await adicionarColuna('produtos', 'categoria TEXT');
  await adicionarColuna('produtos', 'estoque INTEGER');
  // Mensagens enviadas pelos clientes no "Fale conosco"
  await db.executar(`
    CREATE TABLE IF NOT EXISTS mensagens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER REFERENCES usuarios(id),
      nome TEXT NOT NULL,
      email TEXT NOT NULL,
      assunto TEXT,
      texto TEXT NOT NULL,
      lida INTEGER NOT NULL DEFAULT 0,
      criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
  // Fotos e vídeo de cada produto. Se o produto for excluído, as linhas somem junto.
  await db.executar(`
    CREATE TABLE IF NOT EXISTS produto_midias (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      produto_id INTEGER NOT NULL,
      tipo TEXT NOT NULL,
      arquivo TEXT NOT NULL,
      criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (produto_id) REFERENCES produtos(id) ON DELETE CASCADE
    )
  `);
  // Bancos antigos: a tabela mensagens não tinha a coluna usuario_id
  await adicionarColuna('mensagens', 'usuario_id INTEGER REFERENCES usuarios(id)');

  // Respostas de cada conversa (do admin ou do cliente)
  await db.executar(`
    CREATE TABLE IF NOT EXISTS respostas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mensagem_id INTEGER NOT NULL,
      autor TEXT NOT NULL,
      texto TEXT NOT NULL,
      vista INTEGER NOT NULL DEFAULT 0,
      criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (mensagem_id) REFERENCES mensagens(id) ON DELETE CASCADE
    )
  `);
  // Pedidos de confirmação de e-mail (guardamos só o HASH do token)
  await db.executar(`
    CREATE TABLE IF NOT EXISTS verificacao_email (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expira_em TEXT NOT NULL,
      usado INTEGER NOT NULL DEFAULT 0,
      criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    )
  `);
  // Pedidos da loja. O pagamento ainda é combinado com a loja: o status começa
  // em "aguardando_pagamento" e o admin atualiza conforme o pedido avança.
  await db.executar(`
    CREATE TABLE IF NOT EXISTS pedidos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'aguardando_pagamento',
      total_centavos INTEGER NOT NULL,
      subtotal_centavos INTEGER NOT NULL DEFAULT 0,
      frete_centavos INTEGER NOT NULL DEFAULT 0,
      tipo_entrega TEXT NOT NULL DEFAULT 'entrega',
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
      atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
    )
  `);
  await adicionarColuna('pedidos', 'subtotal_centavos INTEGER NOT NULL DEFAULT 0');
  await adicionarColuna('pedidos', 'frete_centavos INTEGER NOT NULL DEFAULT 0');
  await adicionarColuna("pedidos", "tipo_entrega TEXT NOT NULL DEFAULT 'entrega'");

  // Itens de cada pedido. Guardam uma CÓPIA do nome e do preço na hora da compra:
  // se o produto mudar de preço ou for excluído, o pedido antigo continua igual.
  await db.executar(`
    CREATE TABLE IF NOT EXISTS pedido_itens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pedido_id INTEGER NOT NULL,
      produto_id INTEGER,
      nome_produto TEXT NOT NULL,
      preco_centavos INTEGER NOT NULL,
      quantidade INTEGER NOT NULL,
      FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE,
      FOREIGN KEY (produto_id) REFERENCES produtos(id) ON DELETE SET NULL
    )
  `);

  await db.executar(`
    CREATE TABLE IF NOT EXISTS loja_configuracoes (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      whatsapp TEXT,
      email_contato TEXT,
      endereco TEXT,
      horario TEXT,
      aviso TEXT,
      razao_social TEXT,
      cnpj TEXT,
      frete_fixo_centavos INTEGER NOT NULL DEFAULT 0,
      frete_gratis_acima_centavos INTEGER,
      aceita_retirada INTEGER NOT NULL DEFAULT 0
    )
  `);
}

module.exports = { criarTabelas };
