// legal.js - nas páginas legais, troca os campos [data-loja="..."] pelos dados da loja
// (nome da empresa, CNPJ, e-mail de contato...) que o admin preenche em Configurações.
// Se o campo estiver vazio, mostra o texto padrão escrito no próprio HTML (data-padrao).
// Depende de api.js, utilidades.js e rodape.js.

async function preencherDadosDaLoja() {
  const loja = await obterInfoLoja();

  document.querySelectorAll('[data-loja]').forEach((campo) => {
    let valor = loja ? loja[campo.dataset.loja] : '';
    if (valor && campo.dataset.loja === 'cnpj') valor = 'CNPJ ' + formatarCnpj(valor);
    campo.textContent = valor || campo.dataset.padrao || '';
  });
}

document.addEventListener('DOMContentLoaded', preencherDadosDaLoja);
