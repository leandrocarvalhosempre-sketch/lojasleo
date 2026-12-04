// Cria as tabelas do sistema se elas ainda não existirem.
// "IF NOT EXISTS" faz com que seja seguro rodar toda vez que o servidor liga.
const db = require('./database');

async function criarTabelas() {
  // Usuários do sistema (a senha NUNCA é guardada pura, só o hash)
  await db.executar(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      senha_hash TEXT NOT NULL,
      perfil TEXT NOT NULL DEFAULT 'usuario',
      criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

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
}

module.exports = { criarTabelas };
