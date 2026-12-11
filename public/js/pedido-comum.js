// pedido-comum.js - peças de pedido usadas na página do cliente e no painel do admin:
// etiqueta de status, lista de itens (com frete), endereço e formatação de telefone/CEP.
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

// Uma linha "texto ......... valor"
function criarLinhaValor(texto, valor, classe) {
  const linha = criarElemento('div', 'd-flex justify-content-between gap-3 ' + (classe || ''));
  linha.append(criarElemento('span', '', texto), criarElemento('span', 'text-nowrap', valor));
  return linha;
}

// Lista de itens: "2 x Camiseta ........ R$ 159,80". Mostra subtotal e frete quando há frete
// ou retirada, e o total no fim.
function criarListaItens(pedido) {
  const lista = criarElemento('div', 'small');
  pedido.itens.forEach((item) => {
    lista.appendChild(criarLinhaValor(item.quantidade + ' \u00d7 ' + item.nome, moeda.format(item.subtotal)));
  });

  const retirada = pedido.tipo_entrega === 'retirada';
  if (pedido.frete > 0 || retirada) {
    lista.appendChild(criarLinhaValor('Subtotal', moeda.format(pedido.subtotal), 'border-top mt-1 pt-1'));
    lista.appendChild(criarLinhaValor(retirada ? 'Retirada na loja' : 'Frete', retirada ? 'Grátis' : moeda.format(pedido.frete)));
  }
  lista.appendChild(criarLinhaValor('Total', moeda.format(pedido.total), 'fw-bold mt-1 pt-1 border-top'));
  return lista;
}

// Endereço de entrega (ou aviso de retirada na loja)
function criarEndereco(entrega) {
  const bloco = criarElemento('div', 'small text-muted');
  const contato = entrega.nome + ' \u00b7 ' + formatarTelefone(entrega.telefone);

  // Retirada na loja não tem endereço
  if (!entrega.logradouro) {
    bloco.append(criarElemento('div', '', 'Retirada na loja'), criarElemento('div', '', contato));
    return bloco;
  }

  const complemento = entrega.complemento ? ' - ' + entrega.complemento : '';
  bloco.append(
    criarElemento('div', '', contato),
    criarElemento('div', '', entrega.logradouro + ', ' + entrega.numero + complemento),
    criarElemento('div', '', entrega.bairro + ' - ' + entrega.cidade + '/' + entrega.uf + ' \u00b7 CEP ' + formatarCep(entrega.cep))
  );
  return bloco;
}
