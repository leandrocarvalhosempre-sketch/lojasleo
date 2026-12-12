// api.js - única responsabilidade: conversar com o backend (fetch).
// As outras páginas nunca usam fetch direto: chamam "api" ou "apiEnviarArquivo".

// Chave onde o token fica guardado no navegador (localStorage)
const CHAVE_TOKEN = 'leoagents_token';

// Monta os cabeçalhos da requisição. Se existe token guardado, envia junto
// (é o "crachá" de login).
function montarCabecalhos(tipoConteudo) {
  const cabecalhos = { 'Content-Type': tipoConteudo };
  const token = localStorage.getItem(CHAVE_TOKEN);
  if (token) cabecalhos.Authorization = 'Bearer ' + token;
  return cabecalhos;
}

// Lê a resposta do servidor: devolve o JSON ou lança Error com a mensagem dele
async function lerResposta(resposta) {
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    const erro = new Error(dados.mensagem || 'Erro ao falar com o servidor');
    erro.codigo = dados.codigo; // nome curto do erro (ex: EMAIL_NAO_VERIFICADO), se houver
    throw erro;
  }
  return dados;
}

// Faz uma requisição JSON para a API. Exemplo: api('GET', '/produtos')
async function api(metodo, caminho, corpo) {
  const resposta = await fetch('/api' + caminho, {
    method: metodo,
    headers: montarCabecalhos('application/json'),
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  return lerResposta(resposta);
}

// Envia UM arquivo (foto ou vídeo) como corpo da requisição.
// Exemplo: apiEnviarArquivo('/produtos/3/midias', arquivoDoInput)
async function apiEnviarArquivo(caminho, arquivo) {
  const resposta = await fetch('/api' + caminho, {
    method: 'POST',
    headers: montarCabecalhos(arquivo.type || 'application/octet-stream'),
    body: arquivo,
  });
  return lerResposta(resposta);
}

// Baixa um arquivo gerado pelo servidor (ex: relatório em CSV) mandando o login junto.
// Exemplo: apiBaixar('/relatorios/pedidos.csv?dias=30', 'pedidos.csv')
async function apiBaixar(caminho, nomeArquivo) {
  const resposta = await fetch('/api' + caminho, { headers: montarCabecalhos('application/json') });
  if (!resposta.ok) await lerResposta(resposta); // lança o erro com a mensagem do servidor

  const endereco = URL.createObjectURL(await resposta.blob());
  const link = document.createElement('a');
  link.href = endereco;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(endereco), 1000);
}
