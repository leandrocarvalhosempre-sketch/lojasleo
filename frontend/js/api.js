// api.js - única responsabilidade: conversar com o backend (fetch).
// As outras páginas nunca usam fetch direto: chamam a função "api".

// Chave onde o token fica guardado no navegador (localStorage)
const CHAVE_TOKEN = 'leoagents_token';

// Faz uma requisição para a API. Exemplo: api('GET', '/produtos')
// Devolve o JSON da resposta ou lança um Error com a mensagem do servidor.
async function api(metodo, caminho, corpo) {
  const cabecalhos = { 'Content-Type': 'application/json' };

  // Se existe token guardado, envia junto (é o "crachá" de login)
  const token = localStorage.getItem(CHAVE_TOKEN);
  if (token) cabecalhos.Authorization = 'Bearer ' + token;

  const resposta = await fetch('/api' + caminho, {
    method: metodo,
    headers: cabecalhos,
    body: corpo ? JSON.stringify(corpo) : undefined,
  });

  const dados = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    throw new Error(dados.mensagem || 'Erro ao falar com o servidor');
  }
  return dados;
}
