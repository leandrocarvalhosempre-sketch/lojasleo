// pedido-comum.js - peças de pedido usadas na página do cliente e no painel do admin:
// etiqueta de status, lista de itens, endereço e formatação de telefone/CEP.
// Depende de utilidades.js.

// Nome e cor de cada status de pedido
const STATUS_PEDIDO = {
  aguardando_pagamento: { texto: 'Aguardando pagamento', classe: 'text-bg-warning' },
  pago: { texto: 'Pago', classe: 'text-bg-info' },
  enviado: { texto: 'Enviado', classe: 'text-bg-primary' },
  entregue: { texto: 'Entregue', classe: 'text-bg-success' },
  cancelado: { texto: 'Cancelado', classe: 'text-bg-secondary' },
};

// Etiqueta colorida com o status
function criarEtiquetaStatus(status) {
  const info = STATUS_PEDIDO[status] || { texto: status, classe: 'text-bg-secondary' };
  return criarElemento('span', 'badge ' + info.classe, info.texto);
}

// 01310100 -> 01310-100
function formatarCep(cep) {
  return String(cep).replace(/^(\d{5})(\d{3})$/, '$1-$2');
}

// 11988887777 -> (11) 98888-7777
function formatarTelefone(telefone) {
  const t = String(telefone);
  if (t.length === 11) return t.replace(/^(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3');
  return t.replace(/^(\d{2})(\d{4})(\d{4})$/, '($1) $2-$3');
}

// Lista de itens: "2 x Camiseta ........ R$ 159,80", com o total no fim
function criarListaItens(pedido) {
  const lista = criarElemento('div', 'small');

  pedido.itens.forEach((item) => {
    const linha = criarElemento('div', 'd-flex justify-content-between gap-3');
    linha.append(
      criarElemento('span', '', item.quantidade + ' \u00d7 ' + item.nome),
      criarElemento('span', 'text-nowrap', moeda.format(item.subtotal))
    );
    lista.appendChild(linha);
  });

  const total = criarElemento('div', 'd-flex justify-content-between gap-3 fw-bold mt-1 pt-1 border-top');
  total.append(criarElemento('span', '', 'Total'), criarElemento('span', 'text-nowrap', moeda.format(pedido.total)));
  lista.appendChild(total);
  return lista;
}

// Endereço de entrega em 3 linhas
function criarEndereco(entrega) {
  const bloco = criarElemento('div', 'small text-muted');
  const complemento = entrega.complemento ? ' - ' + entrega.complemento : '';

  bloco.append(
    criarElemento('div', '', entrega.nome + ' \u00b7 ' + formatarTelefone(entrega.telefone)),
    criarElemento('div', '', entrega.logradouro + ', ' + entrega.numero + complemento),
    criarElemento('div', '', entrega.bairro + ' - ' + entrega.cidade + '/' + entrega.uf + ' \u00b7 CEP ' + formatarCep(entrega.cep))
  );
  return bloco;
}
