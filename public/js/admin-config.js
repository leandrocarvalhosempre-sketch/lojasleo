// admin-config.js - seção "Configurações": WhatsApp, endereço, frete, retirada e dados da empresa.
// Depende de api.js e admin-menu.js (mostrarAviso).

const formConfig = document.getElementById('form-config');
const CAMPOS_TEXTO = ['whatsapp', 'email_contato', 'endereco', 'horario', 'aviso', 'razao_social', 'cnpj'];

// Cada campo da tela tem o id "cfg-" + nome (ex: cfg-whatsapp)
function campoConfig(nome) {
  return document.getElementById('cfg-' + nome);
}

// Busca as configurações atuais e preenche a tela
async function carregarConfig() {
  const { loja } = await api('GET', '/loja');
  CAMPOS_TEXTO.forEach((nome) => {
    campoConfig(nome).value = loja[nome] || '';
  });
  campoConfig('frete_fixo').value = loja.frete_fixo;
  campoConfig('frete_gratis_acima').value = loja.frete_gratis_acima === null ? '' : loja.frete_gratis_acima;
  campoConfig('aceita_retirada').checked = loja.aceita_retirada;
}

// Salva as configurações
formConfig.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const dados = {};
  CAMPOS_TEXTO.forEach((nome) => {
    dados[nome] = campoConfig(nome).value;
  });
  dados.frete_fixo = campoConfig('frete_fixo').value === '' ? 0 : Number(campoConfig('frete_fixo').value);
  dados.frete_gratis_acima =
    campoConfig('frete_gratis_acima').value === '' ? null : Number(campoConfig('frete_gratis_acima').value);
  dados.aceita_retirada = campoConfig('aceita_retirada').checked;

  try {
    await api('PUT', '/loja', dados);
    mostrarAviso('Configurações salvas', 'success');
    await carregarConfig(); // mostra os valores já normalizados (ex: WhatsApp só com números)
  } catch (erro) {
    mostrarAviso(erro.message, 'danger');
  }
});
