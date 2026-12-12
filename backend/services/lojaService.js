// Configurações da loja (WhatsApp, endereço, frete...) que o admin edita no painel.
// Tudo é guardado como texto na tabela "configuracoes" e devolvido já com o tipo certo.
const ErroHttp = require('../utils/erroHttp');
const { emailValido } = require('../utils/validacao');
const configuracaoModel = require('../models/configuracaoModel');

// Lê as configurações, com valores padrão para o que ainda não foi preenchido
async function obter() {
  const c = await configuracaoModel.listar();
  return {
    whatsapp: c.whatsapp || '',
    endereco: c.endereco || '',
    horario: c.horario || '',
    aviso: c.aviso || '',
    razao_social: c.razao_social || '',
    cnpj: c.cnpj || '',
    email_contato: c.email_contato || '',
    frete_fixo: Number(c.frete_fixo) || 0,
    frete_gratis_acima: c.frete_gratis_acima ? Number(c.frete_gratis_acima) : null,
    aceita_retirada: c.aceita_retirada === '1',
  };
}

// Texto opcional com tamanho máximo; devolve o texto limpo (ou lança erro)
function texto(valor, maximo, nomeCampo) {
  const limpo = typeof valor === 'string' ? valor.trim() : '';
  if (limpo.length > maximo) throw new ErroHttp(400, `${nomeCampo}: no máximo ${maximo} caracteres`);
  return limpo;
}

// Número opcional (ex: valor em reais). Vazio = nulo.
function numeroOpcional(valor, maximo, nomeCampo) {
  if (valor === null || valor === undefined || valor === '') return null;
  const numero = Number(valor);
  if (!Number.isFinite(numero) || numero < 0 || numero > maximo) {
    throw new ErroHttp(400, `${nomeCampo}: informe um valor entre 0 e ${maximo}`);
  }
  return numero;
}

// Valida e salva as configurações enviadas pelo admin
async function atualizar(dados) {
  const whatsapp = String(dados.whatsapp || '').replace(/\D/g, '');
  if (whatsapp && (whatsapp.length < 10 || whatsapp.length > 13)) {
    throw new ErroHttp(400, 'WhatsApp: informe o número com DDD (10 a 13 números)');
  }

  const cnpj = String(dados.cnpj || '').replace(/\D/g, '');
  if (cnpj && cnpj.length !== 14) throw new ErroHttp(400, 'CNPJ: informe 14 números');

  const emailContato = texto(dados.email_contato, 120, 'E-mail de contato');
  if (emailContato && !emailValido(emailContato)) {
    throw new ErroHttp(400, 'E-mail de contato inválido');
  }

  const freteFixo = numeroOpcional(dados.frete_fixo, 10000, 'Frete') || 0;
  const freteGratis = numeroOpcional(dados.frete_gratis_acima, 1000000, 'Frete grátis acima de');

  await configuracaoModel.salvar({
    whatsapp,
    endereco: texto(dados.endereco, 200, 'Endereço'),
    horario: texto(dados.horario, 120, 'Horário'),
    aviso: texto(dados.aviso, 200, 'Aviso no topo da loja'),
    razao_social: texto(dados.razao_social, 120, 'Nome da empresa'),
    cnpj,
    email_contato: emailContato,
    frete_fixo: freteFixo,
    frete_gratis_acima: freteGratis === null || freteGratis === 0 ? '' : freteGratis,
    aceita_retirada: dados.aceita_retirada === true ? '1' : '0',
  });
  return obter();
}

// Frete de um pedido (em centavos): grátis acima de certo valor; senão o valor fixo
function calcularFrete(subtotalCentavos, loja) {
  if (loja.frete_gratis_acima !== null && subtotalCentavos >= Math.round(loja.frete_gratis_acima * 100)) {
    return 0;
  }
  return Math.round(loja.frete_fixo * 100);
}

module.exports = { obter, atualizar, calcularFrete };
