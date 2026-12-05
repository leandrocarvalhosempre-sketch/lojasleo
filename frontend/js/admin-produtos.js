// admin-produtos.js - seção "Produtos": lista, busca, novo, editar, ocultar e excluir.
// Depende de api.js, utilidades.js e admin-menu.js (função mostrarAviso).

const areaLista = document.getElementById('produtos-lista-area');
const areaForm = document.getElementById('produtos-form-area');
const formProduto = document.getElementById('form-produto');
const tabelaProdutos = document.getElementById('tabela-produtos');
const campoBusca = document.getElementById('busca-produto');
const tituloForm = document.getElementById('titulo-form');

// Produtos carregados do servidor
let listaProdutos = [];
// Id do produto em edição (null = estamos criando um novo)
let idEmEdicao = null;

// Alterna entre a lista e o formulário
function mostrarLista() {
  areaLista.hidden = false;
  areaForm.hidden = true;
}
function mostrarFormulario() {
  areaLista.hidden = true;
  areaForm.hidden = false;
}

// Abre o formulário vazio para cadastrar um produto novo
function novoProduto() {
  formProduto.reset();
  idEmEdicao = null;
  document.getElementById('prod-ativo').checked = true;
  tituloForm.textContent = 'Novo produto';
  mostrarFormulario();
  document.getElementById('prod-nome').focus();
}

// Abre o formulário preenchido com um produto existente
function iniciarEdicao(produto) {
  idEmEdicao = produto.id;
  document.getElementById('prod-nome').value = produto.nome;
  document.getElementById('prod-preco').value = produto.preco;
  document.getElementById('prod-descricao').value = produto.descricao || '';
  document.getElementById('prod-imagem').value = produto.imagem_url || '';
  document.getElementById('prod-ativo').checked = produto.ativo;
  tituloForm.textContent = 'Editando: ' + produto.nome;
  mostrarFormulario();
}

// Desenha a tabela (respeitando o texto digitado na busca)
function desenharTabela() {
  const termo = campoBusca.value.trim().toLowerCase();
  const filtrados = listaProdutos.filter((p) => p.nome.toLowerCase().includes(termo));

  document.getElementById('produtos-contagem').textContent = '(' + filtrados.length + ')';
  tabelaProdutos.replaceChildren();

  if (filtrados.length === 0) {
    const linhaVazia = criarElemento('tr');
    const celula = criarElemento('td', 'text-muted text-center py-4', 'Nenhum produto encontrado.');
    celula.colSpan = 4;
    linhaVazia.appendChild(celula);
    tabelaProdutos.appendChild(linhaVazia);
    return;
  }

  filtrados.forEach((produto) => {
    const linha = criarElemento('tr');

    const celulaNome = criarElemento('td', '', produto.nome);
    if (produto.descricao) {
      celulaNome.appendChild(criarElemento('div', 'small text-muted', produto.descricao));
    }

    const celulaStatus = criarElemento('td');
    celulaStatus.appendChild(
      criarElemento(
        'span',
        'badge ' + (produto.ativo ? 'text-bg-success' : 'text-bg-secondary'),
        produto.ativo ? 'Ativo' : 'Oculto'
      )
    );

    const celulaAcoes = criarElemento('td', 'text-end text-nowrap');
    celulaAcoes.append(
      criarBotao('Editar', 'btn-outline-primary me-1', () => iniciarEdicao(produto)),
      criarBotao(produto.ativo ? 'Ocultar' : 'Mostrar', 'btn-outline-secondary me-1', () =>
        alternarVisibilidade(produto)
      ),
      criarBotao('Excluir', 'btn-outline-danger', () => excluirProduto(produto))
    );

    linha.append(celulaNome, criarElemento('td', '', moeda.format(produto.preco)), celulaStatus, celulaAcoes);
    tabelaProdutos.appendChild(linha);
  });
}

// Busca os produtos no servidor (rota do admin: traz também os ocultos)
async function carregarProdutos() {
  const dados = await api('GET', '/produtos/admin');
  listaProdutos = dados.produtos;
  mostrarLista();
  desenharTabela();
}

// Mostra ou esconde o produto na loja, sem abrir o formulário
async function alternarVisibilidade(produto) {
  try {
    await api('PUT', '/produtos/' + produto.id, {
      nome: produto.nome,
      descricao: produto.descricao,
      preco: produto.preco,
      imagem_url: produto.imagem_url,
      ativo: !produto.ativo,
    });
    mostrarAviso(produto.ativo ? 'Produto ocultado da loja' : 'Produto visível na loja', 'success');
    await carregarProdutos();
  } catch (erro) {
    mostrarAviso(erro.message, 'danger');
  }
}

// Exclui depois de pedir confirmação
async function excluirProduto(produto) {
  if (!window.confirm('Excluir "' + produto.nome + '"?')) return;
  try {
    await api('DELETE', '/produtos/' + produto.id);
    mostrarAviso('Produto excluído', 'success');
    await carregarProdutos();
  } catch (erro) {
    mostrarAviso(erro.message, 'danger');
  }
}

// Salvar: cria (POST) ou edita (PUT) conforme idEmEdicao
formProduto.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const dados = {
    nome: document.getElementById('prod-nome').value,
    descricao: document.getElementById('prod-descricao').value,
    preco: Number(document.getElementById('prod-preco').value),
    imagem_url: document.getElementById('prod-imagem').value.trim(),
    ativo: document.getElementById('prod-ativo').checked,
  };

  try {
    if (idEmEdicao) {
      await api('PUT', '/produtos/' + idEmEdicao, dados);
      mostrarAviso('Produto atualizado', 'success');
    } else {
      await api('POST', '/produtos', dados);
      mostrarAviso('Produto criado', 'success');
    }
    await carregarProdutos(); // volta para a lista já atualizada
  } catch (erro) {
    mostrarAviso(erro.message, 'danger');
  }
});

document.getElementById('btn-novo-produto').addEventListener('click', novoProduto);
document.getElementById('btn-cancelar').addEventListener('click', mostrarLista);
campoBusca.addEventListener('input', desenharTabela);
