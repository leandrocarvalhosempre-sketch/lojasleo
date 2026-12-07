// admin-resumo.js - seção "Resumo" do painel: cartões com os números da loja.
// Depende de api.js, utilidades.js e admin-menu.js (funções irPara e definirBadge).

// Cria um cartão com título, número grande e uma linha de detalhe
function criarCartaoResumo(titulo, valor, detalhe) {
  const coluna = criarElemento('div', 'col-12 col-sm-4');
  const cartao = criarElemento('div', 'card cartao-resumo h-100 shadow');
  const corpo = criarElemento('div', 'card-body');

  corpo.append(
    criarElemento('div', 'text-muted small', titulo),
    criarElemento('div', 'valor', String(valor)),
    criarElemento('div', 'text-muted small', detalhe)
  );
  cartao.appendChild(corpo);
  coluna.appendChild(cartao);
  return coluna;
}

// Busca os números no servidor e desenha os cartões
async function carregarResumo() {
  const { resumo } = await api('GET', '/admin/resumo');
  definirBadge(resumo.mensagens.naoLidas);

  document.getElementById('cartoes-resumo').replaceChildren(
    criarCartaoResumo(
      'Produtos ativos',
      resumo.produtos.ativos,
      'de ' + resumo.produtos.total + ' cadastrados'
    ),
    criarCartaoResumo('Clientes', resumo.clientes, 'contas criadas'),
    criarCartaoResumo(
      'Mensagens novas',
      resumo.mensagens.naoLidas,
      resumo.mensagens.total + ' no total'
    )
  );
}

// Atalhos da tela Resumo
document.getElementById('btn-resumo-novo-produto').addEventListener('click', async () => {
  await irPara('produtos');
  novoProduto();
});
document.getElementById('btn-resumo-mensagens').addEventListener('click', () => {
  irPara('mensagens');
});
