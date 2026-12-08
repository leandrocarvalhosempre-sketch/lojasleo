// admin-clientes.js - seção "Clientes": lista as contas criadas na loja.
// Depende de api.js e utilidades.js.

async function carregarClientes() {
  const { usuarios } = await api('GET', '/usuarios');

  // Mostra só os clientes (o administrador não entra na lista)
  const clientes = usuarios.filter((u) => u.perfil === 'usuario');
  const tabela = document.getElementById('tabela-clientes');
  tabela.replaceChildren();
  document.getElementById('clientes-contagem').textContent = '(' + clientes.length + ')';

  if (clientes.length === 0) {
    const linha = criarElemento('tr');
    const celula = criarElemento('td', 'text-muted text-center py-4', 'Nenhum cliente cadastrado ainda.');
    celula.colSpan = 3;
    linha.appendChild(celula);
    tabela.appendChild(linha);
    return;
  }

  clientes.forEach((cliente) => {
    const linha = criarElemento('tr');
    linha.append(
      criarElemento('td', '', cliente.nome),
      criarElemento('td', '', cliente.email),
      criarElemento('td', '', formatarData(cliente.criado_em))
    );
    tabela.appendChild(linha);
  });
}
