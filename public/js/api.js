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
  const saude = await api('GET', '/saude');
  if (saude.uploadsDiretos) {
    const correspondencia = caminho.match(/^\/produtos\/(\d+)\/midias$/);
    if (!correspondencia) throw new Error('Rota de envio de mídia inválida');
    if (typeof window.uploadProductMedia !== 'function') {
      throw new Error('O envio direto de mídia não foi carregado');
    }

    const token = localStorage.getItem(CHAVE_TOKEN);
    if (!token) throw new Error('Faça login novamente para enviar arquivos');
    const blob = await window.uploadProductMedia(correspondencia[1], arquivo, token);
    return api('POST', caminho + '/blob', blob);
  }

  const resposta = await fetch('/api' + caminho, {
    method: 'POST',
    headers: montarCabecalhos(arquivo.type || 'application/octet-stream'),
    body: arquivo,
  });
  return lerResposta(resposta);
}
