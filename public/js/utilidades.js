// utilidades.js - funções pequenas usadas por várias páginas (sem repetir código).

// Formata número como moeda brasileira: 49.9 -> R$ 49,90
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
let infoLojaCarregada;

async function obterInfoLoja() {
  if (!infoLojaCarregada) {
    infoLojaCarregada = api('GET', '/loja').then(({ loja }) => loja).catch((erro) => {
      infoLojaCarregada = null;
      throw erro;
    });
  }
  return infoLojaCarregada;
}

function numeroWhatsapp(valor) {
  const numero = String(valor || '').replace(/\D/g, '');
  return numero.length === 10 || numero.length === 11 ? '55' + numero : numero;
}

// Formata a data que vem do banco (ex: "2026-12-05 14:30:00", horário UTC)
function formatarData(texto) {
  const data = new Date(String(texto).replace(' ', 'T') + 'Z');
  if (Number.isNaN(data.getTime())) return texto;
  return data.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

// Cria um elemento HTML com classe e texto.
// Usa textContent (e não innerHTML): o texto nunca é interpretado como código (evita XSS).
function criarElemento(tag, classe, texto) {
  const elemento = document.createElement(tag);
  if (classe) elemento.className = classe;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

// Cria um botão com texto, classes do Bootstrap e a função do clique
function criarBotao(texto, classe, aoClicar) {
  const botao = criarElemento('button', 'btn btn-sm ' + classe, texto);
  botao.type = 'button';
  botao.addEventListener('click', aoClicar);
  return botao;
}
