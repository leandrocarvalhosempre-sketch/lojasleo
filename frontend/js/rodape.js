// rodape.js - monta o rodapé do site (links legais, WhatsApp, endereço, horário) e o aviso
// do topo, usando as configurações que o admin preenche no painel.
// Também oferece "obterInfoLoja()" para outras páginas lerem essas configurações.
// Depende de api.js e utilidades.js.

let promessaLoja = null;

// Busca as configurações da loja (uma vez só por página). Devolve null se falhar.
function obterInfoLoja() {
  if (!promessaLoja) {
    promessaLoja = api('GET', '/loja').then((r) => r.loja).catch(() => null);
  }
  return promessaLoja;
}

// 12345678000190 -> 12.345.678/0001-90
function formatarCnpj(cnpj) {
  return cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
}

// Número do WhatsApp para o link (acrescenta o 55 do Brasil quando falta)
function numeroWhatsapp(numero) {
  return numero.length <= 11 ? '55' + numero : numero;
}

// Cria o rodapé e coloca no fim da página
function criarRodape(loja) {
  const rodape = criarElemento('footer', 'container py-4 mt-4 border-top small text-muted');

  const links = criarElemento('div', 'd-flex flex-wrap gap-3 mb-2');
  [['Termos de Uso', 'termos'], ['Política de Privacidade', 'privacidade'], ['Trocas e devoluções', 'trocas']].forEach(([texto, pagina]) => {
    const link = criarElemento('a', '', texto);
    link.href = '/html/' + pagina + '.html';
    links.appendChild(link);
  });
  rodape.appendChild(links);

  if (loja) {
    if (loja.razao_social) {
      const empresa = loja.razao_social + (loja.cnpj ? ' \u00b7 CNPJ ' + formatarCnpj(loja.cnpj) : '');
      rodape.appendChild(criarElemento('div', '', empresa));
    }
    if (loja.endereco) rodape.appendChild(criarElemento('div', '', loja.endereco));
    if (loja.horario) rodape.appendChild(criarElemento('div', '', 'Atendimento: ' + loja.horario));
    if (loja.whatsapp) {
      const linha = criarElemento('div', '', 'WhatsApp: ');
      const link = criarElemento('a', '', loja.whatsapp);
      link.href = 'https://wa.me/' + numeroWhatsapp(loja.whatsapp);
      link.target = '_blank';
      link.rel = 'noopener';
      linha.appendChild(link);
      rodape.appendChild(linha);
    }
    if (loja.email_contato) rodape.appendChild(criarElemento('div', '', 'E-mail: ' + loja.email_contato));
  }
  return rodape;
}

async function montarRodape() {
  const loja = await obterInfoLoja();
  document.body.appendChild(criarRodape(loja));

  // Aviso no topo (se a página tem o espaço e o admin escreveu algo)
  const aviso = document.getElementById('aviso-loja');
  if (aviso && loja && loja.aviso) {
    aviso.textContent = loja.aviso;
    aviso.hidden = false;
  }
}

document.addEventListener('DOMContentLoaded', montarRodape);
