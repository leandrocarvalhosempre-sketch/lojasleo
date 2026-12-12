// Carrega as variáveis do arquivo .env para process.env
require('dotenv').config();

const ambiente = process.env.AMBIENTE || 'desenvolvimento';

// Em produção é proibido usar o segredo padrão: seria uma falha de segurança
if (ambiente === 'producao' && !process.env.JWT_SEGREDO) {
  throw new Error('Defina JWT_SEGREDO no .env antes de rodar em produção.');
}

// Objeto com todas as configurações do sistema.
// Se a variável não existir no .env, usamos o valor padrão (depois do ||).
const config = {
  porta: process.env.PORTA || 3000,
  ambiente,

  // Qual banco usar: 'sqlite' (desenvolvimento), futuramente 'postgres' ou 'mysql'
  dbClient: process.env.DB_CLIENT || 'sqlite',
  databaseUrl: process.env.DATABASE_URL || process.env.DATABASE_URL_UNPOOLED || '',

  // Onde fica o arquivo do SQLite (relativo à pasta backend)
  dbArquivo: process.env.DB_ARQUIVO || 'database/leoagents.sqlite',

  // Autenticação (JWT)
  jwtSegredo: process.env.JWT_SEGREDO || 'segredo-apenas-para-desenvolvimento',
  jwtExpiracao: process.env.JWT_EXPIRACAO || '1d',

  // Quantos minutos o link de recuperação de senha vale
  recuperacaoMinutos: 30,

  // Quantas horas o link de confirmação de e-mail vale
  verificacaoHoras: 24,

  // Endereço público do site (usado nos links enviados por e-mail)
  urlSite: (process.env.URL_SITE || `http://localhost:${process.env.PORTA || 3000}`).replace(/\/$/, ''),

  // Use CONFIAR_PROXY=1 quando o site roda atrás de um proxy/hospedagem (Render, Nginx...):
  // assim o servidor enxerga o IP verdadeiro do visitante (necessário para os limites de tentativas).
  confiarProxy: process.env.CONFIAR_PROXY === '1',

  // Conta do administrador (criada automaticamente ao ligar o servidor)
  adminNome: process.env.ADMIN_NOME || 'Administrador',
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  adminSenha: process.env.ADMIN_SENHA || '',
};

// Exporta para que outros arquivos possam usar com require()
module.exports = config;
