// Cabeçalhos de segurança enviados em TODAS as respostas.
// Eles pedem ao navegador para bloquear tipos comuns de ataque (scripts de outros
// sites, páginas dentro de iframes de terceiros, adivinhação de tipo de arquivo...).
const config = require('../config');

// Política de conteúdo: o site só carrega scripts, estilos e arquivos dele mesmo,
// além do Bootstrap (cdn.jsdelivr.net). Se algum dia o site usar outro serviço
// externo (ex: Google Fonts), ele precisa ser liberado aqui.
const POLITICA_CONTEUDO = [
  "default-src 'self'",
  "script-src 'self' https://cdn.jsdelivr.net",
  "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net",
  "img-src 'self' data: blob: https://*.public.blob.vercel-storage.com",
  "media-src 'self' blob: https://*.public.blob.vercel-storage.com",
  "font-src 'self' https://cdn.jsdelivr.net data:",
  "connect-src 'self' https://blob.vercel-storage.com https://*.blob.vercel-storage.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

function seguranca(req, res, next) {
  res.setHeader('Content-Security-Policy', POLITICA_CONTEUDO);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  // Em produção, manda o navegador usar sempre HTTPS neste site (por 180 dias)
  if (config.ambiente === 'producao') {
    res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
  }
  next();
}

module.exports = { seguranca, POLITICA_CONTEUDO };
