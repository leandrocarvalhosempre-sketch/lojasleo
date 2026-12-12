const db = require('./database');

const comandos = [
  `CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    nome TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    senha_hash TEXT NOT NULL,
    perfil TEXT NOT NULL DEFAULT 'usuario',
    email_verificado INTEGER NOT NULL DEFAULT 0,
    termos_aceitos_em TEXT,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS termos_aceitos_em TEXT`,
  `CREATE TABLE IF NOT EXISTS agentes (
    id SERIAL PRIMARY KEY,
    nome TEXT NOT NULL,
    descricao TEXT,
    pasta TEXT NOT NULL UNIQUE,
    ativo INTEGER NOT NULL DEFAULT 1,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS empresas (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
    agente_id INTEGER REFERENCES agentes(id),
    nome TEXT NOT NULL,
    segmento TEXT,
    cidade TEXT,
    telefone TEXT,
    email TEXT,
    site TEXT,
    origem TEXT,
    oportunidade TEXT,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS propostas (
    id SERIAL PRIMARY KEY,
    empresa_id INTEGER NOT NULL REFERENCES empresas(id),
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
    titulo TEXT NOT NULL,
    conteudo TEXT NOT NULL,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS recuperacao_senha (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
    token_hash TEXT NOT NULL UNIQUE,
    expira_em TEXT NOT NULL,
    usado INTEGER NOT NULL DEFAULT 0,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS produtos (
    id SERIAL PRIMARY KEY,
    nome TEXT NOT NULL,
    descricao TEXT,
    preco_centavos INTEGER NOT NULL,
    categoria TEXT,
    estoque INTEGER,
    ativo INTEGER NOT NULL DEFAULT 1,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `ALTER TABLE produtos ADD COLUMN IF NOT EXISTS categoria TEXT`,
  `ALTER TABLE produtos ADD COLUMN IF NOT EXISTS estoque INTEGER`,
  `CREATE TABLE IF NOT EXISTS mensagens (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER REFERENCES usuarios(id),
    nome TEXT NOT NULL,
    email TEXT NOT NULL,
    assunto TEXT,
    texto TEXT NOT NULL,
    lida INTEGER NOT NULL DEFAULT 0,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS produto_midias (
    id SERIAL PRIMARY KEY,
    produto_id INTEGER NOT NULL REFERENCES produtos(id) ON DELETE CASCADE,
    tipo TEXT NOT NULL,
    arquivo TEXT NOT NULL,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS respostas (
    id SERIAL PRIMARY KEY,
    mensagem_id INTEGER NOT NULL REFERENCES mensagens(id) ON DELETE CASCADE,
    autor TEXT NOT NULL,
    texto TEXT NOT NULL,
    vista INTEGER NOT NULL DEFAULT 0,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS verificacao_email (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
    token_hash TEXT NOT NULL UNIQUE,
    expira_em TEXT NOT NULL,
    usado INTEGER NOT NULL DEFAULT 0,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS pedidos (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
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
    pago_em TIMESTAMPTZ,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS subtotal_centavos INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS frete_centavos INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS tipo_entrega TEXT NOT NULL DEFAULT 'entrega'`,
  `CREATE TABLE IF NOT EXISTS pedido_itens (
    id SERIAL PRIMARY KEY,
    pedido_id INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
    produto_id INTEGER REFERENCES produtos(id) ON DELETE SET NULL,
    nome_produto TEXT NOT NULL,
    preco_centavos INTEGER NOT NULL,
    quantidade INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS loja_configuracoes (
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
  )`,
  `CREATE TABLE IF NOT EXISTS configuracoes (
    id SERIAL PRIMARY KEY,
    chave TEXT NOT NULL UNIQUE,
    valor TEXT NOT NULL
  )`,
];

async function criarTabelas() {
  for (const comando of comandos) await db.executar(comando);
}

module.exports = { criarTabelas };
