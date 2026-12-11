const ErroHttp = require('../utils/erroHttp');
const lojaModel = require('../models/lojaModel');
const { emailValido } = require('../utils/validacao');

const PADRAO = {
  whatsapp: '',
  email_contato: '',
  endereco: '',
  horario: '',
  aviso: '',
  razao_social: '',
  cnpj: '',
  frete_fixo_centavos: 0,
  frete_gratis_acima_centavos: null,
  aceita_retirada: 0,
};

function formatar(linha = PADRAO) {
  return {
    whatsapp: linha.whatsapp || '',
    email_contato: linha.email_contato || '',
    endereco: linha.endereco || '',
    horario: linha.horario || '',
    aviso: linha.aviso || '',
    razao_social: linha.razao_social || '',
    cnpj: linha.cnpj || '',
    frete_fixo: Number(linha.frete_fixo_centavos || 0) / 100,
    frete_gratis_acima:
      linha.frete_gratis_acima_centavos === null || linha.frete_gratis_acima_centavos === undefined
        ? null
        : Number(linha.frete_gratis_acima_centavos) / 100,
    aceita_retirada: Number(linha.aceita_retirada) === 1,
  };
}

async function obter() {
  return formatar((await lojaModel.obter()) || PADRAO);
}

function texto(dados, campo, maximo) {
  const valor = dados[campo] === undefined || dados[campo] === null ? '' : dados[campo];
  if (typeof valor !== 'string' || valor.length > maximo) {
    throw new ErroHttp(400, `O campo ${campo} deve ter no máximo ${maximo} caracteres`);
  }
  return valor.trim();
}

function paraCentavos(valor, campo, opcional = false) {
  if (opcional && (valor === '' || valor === null || valor === undefined)) return null;
  const numero = typeof valor === 'number' ? valor : Number(valor);
  if (!Number.isFinite(numero) || numero < 0 || numero > 10000000) {
    throw new ErroHttp(400, `Informe um valor válido para ${campo}`);
  }
  return Math.round(numero * 100);
}

async function salvar(dados) {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    throw new ErroHttp(400, 'Configurações inválidas');
  }
  const email = texto(dados, 'email_contato', 254).toLowerCase();
  if (email && !emailValido(email)) throw new ErroHttp(400, 'Informe um e-mail de contato válido');
  if (typeof dados.aceita_retirada !== 'boolean') {
    throw new ErroHttp(400, 'A opção de retirada é inválida');
  }

  const salvo = await lojaModel.salvar({
    whatsapp: texto(dados, 'whatsapp', 30).replace(/\D/g, ''),
    email_contato: email,
    endereco: texto(dados, 'endereco', 250),
    horario: texto(dados, 'horario', 250),
    aviso: texto(dados, 'aviso', 500),
    razao_social: texto(dados, 'razao_social', 150),
    cnpj: texto(dados, 'cnpj', 30),
    frete_fixo_centavos: paraCentavos(dados.frete_fixo, 'frete fixo'),
    frete_gratis_acima_centavos: paraCentavos(
      dados.frete_gratis_acima,
      'frete grátis',
      true
    ),
    aceita_retirada: dados.aceita_retirada,
  });
  return formatar(salvo);
}

module.exports = { obter, salvar };
