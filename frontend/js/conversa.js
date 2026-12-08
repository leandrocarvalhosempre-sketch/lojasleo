// conversa.js - peças da conversa (balões de mensagem e caixa de resposta),
// usadas tanto no painel do admin quanto na página "Minhas mensagens".
// Depende de utilidades.js.

// Cria um balão de mensagem.
//  rotulo: quem escreveu | data: quando | ehMeu: balão de quem está olhando a tela | nova: mostra a etiqueta "Nova"
function criarBalao({ texto, rotulo, data, ehMeu, nova }) {
  const balao = criarElemento('div', 'balao' + (ehMeu ? ' balao-meu' : ''));

  const cabecalho = criarElemento('small', '', rotulo + ' \u00b7 ' + formatarData(data));
  if (nova) cabecalho.appendChild(criarElemento('span', 'badge text-bg-warning ms-2', 'Nova'));

  balao.append(cabecalho, criarElemento('div', 'texto-mensagem', texto));
  return balao;
}

// Cria a caixa para escrever uma resposta.
// "aoEnviar" é uma função async que recebe o texto e faz o envio (e trata os erros).
function criarFormularioResposta(aoEnviar, textoBotao) {
  const formulario = criarElemento('form', 'd-flex gap-2 mt-3');

  const campo = criarElemento('textarea', 'form-control');
  campo.rows = 2;
  campo.maxLength = 2000;
  campo.required = true;
  campo.placeholder = 'Escreva sua resposta...';

  const botao = criarElemento('button', 'btn btn-primary text-nowrap', textoBotao || 'Enviar');
  botao.type = 'submit';

  formulario.append(campo, botao);
  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const texto = campo.value.trim();
    if (!texto) return;

    botao.disabled = true; // evita enviar duas vezes
    try {
      await aoEnviar(texto);
    } finally {
      botao.disabled = false;
    }
  });
  return formulario;
}
