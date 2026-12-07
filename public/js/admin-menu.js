// admin-menu.js - navegação do painel (menu lateral) e proteção da página.
// IMPORTANTE: este arquivo precisa ser o ÚLTIMO script do admin.html,
// porque usa as funções carregar... dos outros arquivos.

// Para cada seção do menu, qual função carrega os dados dela
const SECOES = {
  resumo: carregarResumo,
  produtos: carregarProdutos,
  mensagens: carregarMensagens,
  clientes: carregarClientes,
};

const alertaGeral = document.getElementById('alerta');
const badgeMensagens = document.getElementById('badge-mensagens');
let temporizadorAviso = null;

// Mostra um aviso no topo do conteúdo (tipo: 'success' ou 'danger').
// É usada pelas outras seções.
function mostrarAviso(mensagem, tipo) {
  alertaGeral.textContent = mensagem;
  alertaGeral.className = 'alert alert-' + tipo;
  alertaGeral.scrollIntoView({ block: 'nearest' }); // garante que o aviso apareça
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => alertaGeral.classList.add('d-none'), 5000);
}

// Mostra no menu quantas mensagens ainda não foram lidas
function definirBadge(quantidade) {
  badgeMensagens.textContent = quantidade;
  badgeMensagens.hidden = quantidade === 0;
}

// Busca o número atualizado de mensagens não lidas
async function atualizarBadge() {
  try {
    const { resumo } = await api('GET', '/admin/resumo');
    definirBadge(resumo.mensagens.naoLidas);
  } catch (erro) {
    // O contador é só um detalhe: se falhar, ignoramos
  }
}

// Mostra uma seção e esconde as outras
async function irPara(nome) {
  if (!SECOES[nome]) nome = 'resumo';

  document.querySelectorAll('[data-conteudo]').forEach((secao) => {
    secao.hidden = secao.id !== 'secao-' + nome;
  });
  document.querySelectorAll('[data-secao]').forEach((botao) => {
    botao.classList.toggle('active', botao.dataset.secao === nome);
  });
  history.replaceState(null, '', '#' + nome);

  try {
    await SECOES[nome]();
  } catch (erro) {
    mostrarAviso(erro.message, 'danger');
  }
}

// Ao abrir a página: confirma no servidor que é admin e abre a seção
document.addEventListener('DOMContentLoaded', async () => {
  if (!(await exigirAdmin())) return;

  document.querySelectorAll('[data-secao]').forEach((botao) => {
    botao.addEventListener('click', () => irPara(botao.dataset.secao));
  });

  atualizarBadge();
  irPara(window.location.hash.slice(1) || 'resumo');
});
