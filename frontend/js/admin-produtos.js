// admin-produtos.js - lógica do painel do admin: listar, criar, editar e excluir produtos.
// Depende de api.js, sessao.js e navbar.js.

const form = document.getElementById('form-produto');
const corpoTabela = document.getElementById('tabela-produtos');
const alerta = document.getElementById('alerta');
const tituloForm = document.getElementById('titulo-form');
const botaoCancelar = document.getElementById('btn-cancelar');

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

// Guarda a lista atual para podermos preencher o formulário ao editar
let produtos = [];
// Id do produto em edição (null = estamos criando um novo)
let idEmEdicao = null;

// Mostra mensagem (tipo: 'success' ou 'danger')
function mostrarAlerta(mensagem, tipo) {
  alerta.textContent = mensagem;
  alerta.className = 'alert alert-' + tipo;
}

// Volta o formulário para o modo "novo produto"
function limparFormulario() {
  form.reset();
  idEmEdicao = null;
  document.getElementById('ativo').checked = true;
  tituloForm.textContent = 'Novo produto';
  botaoCancelar.classList.add('d-none');
}

// Preenche o formulário com um produto para editar
function iniciarEdicao(produto) {
  idEmEdicao = produto.id;
  document.getElementById('nome').value = produto.nome;
  document.getElementById('descricao').value = produto.descricao || '';
  document.getElementById('preco').value = produto.preco;
  document.getElementById('imagem').value = produto.imagem_url || '';
  document.getElementById('ativo').checked = produto.ativo;
  tituloForm.textContent = 'Editando produto #' + produto.id;
  botaoCancelar.classList.remove('d-none');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Cria um botão pequeno para a tabela
function criarBotao(texto, classe, aoClicar) {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'btn btn-sm ' + classe;
  botao.textContent = texto;
  botao.addEventListener('click', aoClicar);
  return botao;
}

// Desenha a tabela de produtos
function desenharTabela() {
  corpoTabela.replaceChildren();

  produtos.forEach((produto) => {
    const linha = document.createElement('tr');

    const nome = document.createElement('td');
    nome.textContent = produto.nome;

    const preco = document.createElement('td');
    preco.textContent = moeda.format(produto.preco);

    const status = document.createElement('td');
    status.textContent = produto.ativo ? 'Ativo' : 'Oculto';

    const acoes = document.createElement('td');
    acoes.className = 'text-end';
    acoes.append(
      criarBotao('Editar', 'btn-outline-primary me-1', () => iniciarEdicao(produto)),
      criarBotao('Excluir', 'btn-outline-danger', () => excluirProduto(produto))
    );

    linha.append(nome, preco, status, acoes);
    corpoTabela.appendChild(linha);
  });
}

// Busca a lista no servidor (rota do admin: traz também os ocultos)
async function carregar() {
  const dados = await api('GET', '/produtos/admin');
  produtos = dados.produtos;
  desenharTabela();
}

// Exclui depois de pedir confirmação
async function excluirProduto(produto) {
  if (!window.confirm('Excluir "' + produto.nome + '"?')) return;
  try {
    await api('DELETE', '/produtos/' + produto.id);
    mostrarAlerta('Produto excluído', 'success');
    await carregar();
  } catch (erro) {
    mostrarAlerta(erro.message, 'danger');
  }
}

// Salvar: cria (POST) ou edita (PUT) conforme idEmEdicao
form.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const dados = {
    nome: document.getElementById('nome').value,
    descricao: document.getElementById('descricao').value,
    preco: Number(document.getElementById('preco').value),
    imagem_url: document.getElementById('imagem').value.trim(),
    ativo: document.getElementById('ativo').checked,
  };

  try {
    if (idEmEdicao) {
      await api('PUT', '/produtos/' + idEmEdicao, dados);
      mostrarAlerta('Produto atualizado', 'success');
    } else {
      await api('POST', '/produtos', dados);
      mostrarAlerta('Produto criado', 'success');
    }
    limparFormulario();
    await carregar();
  } catch (erro) {
    mostrarAlerta(erro.message, 'danger');
  }
});

botaoCancelar.addEventListener('click', limparFormulario);

// Ao abrir a página: confirma que é admin e carrega a lista
document.addEventListener('DOMContentLoaded', async () => {
  if (await exigirAdmin()) await carregar();
});
