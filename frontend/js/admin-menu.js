// admin-menu.js - navegação do painel (menu lateral) e proteção da página.
// IMPORTANTE: este arquivo precisa ser o ÚLTIMO script do admin.html,
// porque usa as funções carregar... dos outros arquivos.

// Para cada seção do menu, qual função carrega os dados dela
const SECOES = {
  resumo: carregarResumo,
  produtos: carregarProdutos,
  pedidos: carregarPedidos,
  mensagens: carregarMensagens,
  clientes: carregarClientes,
  relatorios: carregarRelatorios,
  config: carregarConfig,
};

const alertaGeral = document.getElementById('alerta');
const badgeMensagens = document.getElementById('badge-mensagens');
const badgePedidos = document.getElementById('badge-pedidos');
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

// Mostra no menu quantos pedidos pedem uma ação (aguardando pagamento ou a enviar)
function definirBadgePedidos(quantidade) {
  badgePedidos.textContent = quantidade;
  badgePedidos.hidden = quantidade === 0;
}

// Busca os números atualizados dos selos do menu (mensagens não lidas e pedidos pendentes)
async function atualizarBadge() {
  try {
    const { resumo } = await api('GET', '/admin/resumo');
    definirBadge(resumo.mensagens.naoLidas);
    definirBadgePedidos(resumo.pedidos.pendentes);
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

  // Links como admin.html#pedidos (ex: os que vão nos e-mails de aviso) também funcionam
  // com o painel já aberto e com os botões voltar/avançar do navegador
  window.addEventListener('hashchange', () => irPara(window.location.hash.slice(1) || 'resumo'));

  atualizarBadge();
  irPara(window.location.hash.slice(1) || 'resumo');
});
