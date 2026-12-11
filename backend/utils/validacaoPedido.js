// Validação e limpeza dos dados de um pedido: itens do carrinho e endereço de entrega.
// As funções devolvem { erro: 'mensagem' } quando algo está errado, ou os dados limpos.

const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

const MAX_QUANTIDADE = 20; // por produto
const MAX_PRODUTOS_DIFERENTES = 30;

// Deixa só os números de um texto ("(11) 98888-7777" vira "11988887777")
function somenteDigitos(valor) {
  return String(valor === undefined || valor === null ? '' : valor).replace(/\D/g, '');
}

// Texto com limpeza de espaços; devolve null se o tamanho não servir
function textoEntre(valor, minimo, maximo) {
  const texto = typeof valor === 'string' ? valor.trim() : '';
  return texto.length >= minimo && texto.length <= maximo ? texto : null;
}

// Confere o endereço de entrega
function validarEntrega(entrega) {
  if (!entrega || typeof entrega !== 'object') return { erro: 'Informe o endereço de entrega' };

  const nome = textoEntre(entrega.nome, 2, 100);
  if (!nome) return { erro: 'Informe o nome de quem vai receber' };

  const telefone = somenteDigitos(entrega.telefone);
  if (telefone.length < 10 || telefone.length > 11) {
    return { erro: 'Informe um telefone com DDD (10 ou 11 números)' };
  }

  const cep = somenteDigitos(entrega.cep);
  if (cep.length !== 8) return { erro: 'Informe um CEP com 8 números' };

  const logradouro = textoEntre(entrega.logradouro, 2, 120);
  if (!logradouro) return { erro: 'Informe a rua ou avenida' };

  const numero = textoEntre(entrega.numero, 1, 10);
  if (!numero) return { erro: 'Informe o número (ou "s/n")' };

  // Complemento é opcional
  let complemento = '';
  if (entrega.complemento) {
    complemento = textoEntre(entrega.complemento, 1, 60);
    if (complemento === null) return { erro: 'O complemento pode ter no máximo 60 caracteres' };
  }

  const bairro = textoEntre(entrega.bairro, 2, 60);
  if (!bairro) return { erro: 'Informe o bairro' };

  const cidade = textoEntre(entrega.cidade, 2, 60);
  if (!cidade) return { erro: 'Informe a cidade' };

  const uf = String(entrega.uf || '').trim().toUpperCase();
  if (!UFS.includes(uf)) return { erro: 'Informe a sigla do estado (ex: SP)' };

  return { dados: { nome, telefone, cep, logradouro, numero, complemento, bairro, cidade, uf } };
}

function validarContatoRetirada(entrega) {
  if (!entrega || typeof entrega !== 'object') return { erro: 'Informe os dados para contato' };
  const nome = textoEntre(entrega.nome, 2, 100);
  if (!nome) return { erro: 'Informe o nome de quem vai retirar' };
  const telefone = somenteDigitos(entrega.telefone);
  if (telefone.length < 10 || telefone.length > 11) {
    return { erro: 'Informe um telefone com DDD (10 ou 11 números)' };
  }
  return {
    dados: {
      nome,
      telefone,
      cep: '',
      logradouro: '',
      numero: '',
      complemento: '',
      bairro: '',
      cidade: '',
      uf: '',
    },
  };
}

// Confere as observações (opcionais). Devolve texto limpo ou null.
function validarObservacoes(observacoes) {
  if (observacoes === undefined || observacoes === null || observacoes === '') return { dados: null };
  const texto = textoEntre(observacoes, 1, 500);
  return texto ? { dados: texto } : { erro: 'As observações podem ter no máximo 500 caracteres' };
}

// Confere os itens do carrinho e junta produtos repetidos.
// Devolve { itens: [{ produtoId, quantidade }] }
function normalizarItens(itens) {
  if (!Array.isArray(itens) || itens.length === 0) return { erro: 'Seu carrinho está vazio' };

  const juntos = new Map(); // produtoId -> quantidade total
  for (const item of itens) {
    const produtoId = Number(item && item.produtoId);
    const quantidade = Number(item && item.quantidade);

    if (!Number.isInteger(produtoId) || produtoId <= 0) return { erro: 'Item inválido no carrinho' };
    if (!Number.isInteger(quantidade) || quantidade < 1) {
      return { erro: `Quantidade inválida (de 1 a ${MAX_QUANTIDADE} por produto)` };
    }
    juntos.set(produtoId, (juntos.get(produtoId) || 0) + quantidade);
  }

  if (juntos.size > MAX_PRODUTOS_DIFERENTES) {
    return { erro: `O pedido pode ter no máximo ${MAX_PRODUTOS_DIFERENTES} produtos diferentes` };
  }
  for (const quantidade of juntos.values()) {
    if (quantidade > MAX_QUANTIDADE) {
      return { erro: `Quantidade inválida (de 1 a ${MAX_QUANTIDADE} por produto)` };
    }
  }

  return {
    itens: [...juntos].map(([produtoId, quantidade]) => ({ produtoId, quantidade })),
  };
}

module.exports = {
  validarEntrega,
  validarContatoRetirada,
  validarObservacoes,
  normalizarItens,
};
