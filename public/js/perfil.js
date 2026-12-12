// perfil.js - o cliente (ou o admin) edita o nome, troca a senha e pode excluir a conta.
// Depende de api.js e sessao.js.

const alertaPerfil = document.getElementById('alerta');

function mostrarAvisoPerfil(mensagem, tipo) {
  alertaPerfil.textContent = mensagem;
  alertaPerfil.className = 'alert alert-' + tipo;
  alertaPerfil.scrollIntoView({ block: 'nearest' });
}

// Salvar nome: atualiza também o nome guardado no navegador (usado no menu)
document.getElementById('form-nome').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  try {
    const { usuario } = await api('PATCH', '/auth/perfil', { nome: document.getElementById('p-nome').value });
    salvarSessao(localStorage.getItem(CHAVE_TOKEN), usuario);
    mostrarAvisoPerfil('Nome atualizado', 'success');
  } catch (erro) {
    mostrarAvisoPerfil(erro.message, 'danger');
  }
});

// Alterar senha
document.getElementById('form-senha').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const nova = document.getElementById('p-senha-nova').value;
  if (nova !== document.getElementById('p-senha-nova2').value) {
    mostrarAvisoPerfil('As senhas novas não são iguais', 'danger');
    return;
  }
  try {
    await api('POST', '/auth/alterar-senha', {
      senhaAtual: document.getElementById('p-senha-atual').value,
      novaSenha: nova,
    });
    evento.target.reset();
    mostrarAvisoPerfil('Senha alterada com sucesso', 'success');
  } catch (erro) {
    mostrarAvisoPerfil(erro.message, 'danger');
  }
});

// Excluir conta (pede confirmação e a senha)
document.getElementById('form-excluir').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  if (!window.confirm('Tem certeza? A conta será excluída e não poderá ser recuperada.')) return;
  try {
    await api('DELETE', '/auth/conta', { senha: document.getElementById('p-senha-excluir').value });
    limparSessao();
    window.location.href = '/html/loja.html';
  } catch (erro) {
    mostrarAvisoPerfil(erro.message, 'danger');
  }
});

// Ao abrir: confere no servidor quem está logado e preenche a tela
document.addEventListener('DOMContentLoaded', async () => {
  document.querySelectorAll('[data-acao="sair"]').forEach((b) => b.addEventListener('click', sair));
  if (!usuarioLogado()) {
    window.location.href = '/html/login.html';
    return;
  }
  try {
    const { usuario } = await api('GET', '/auth/perfil');
    document.getElementById('p-email').value = usuario.email;
    document.getElementById('p-nome').value = usuario.nome;
    if (usuario.perfil === 'admin') document.getElementById('link-painel').hidden = false;
    else document.getElementById('bloco-excluir').hidden = false;
  } catch (erro) {
    limparSessao(); // login vencido: volta para entrar de novo
    window.location.href = '/html/login.html';
  }
});
