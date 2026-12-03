export const metadata = { title: "Política de Privacidade" };

export default function PoliticaPrivacidadePage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 md:px-6 text-muted">
      <h1 className="font-display text-2xl font-700 text-text">Política de Privacidade</h1>

      <div className="mt-4 space-y-4 text-sm">
        <p>
          A LOJASLEO coleta apenas os dados necessários para operar a loja:
          informações de conta (nome, e-mail, telefone), endereços de entrega
          e histórico de pedidos.
        </p>
        <p>
          <strong className="text-text">Contador de visualizações:</strong> ao
          visitar a página de um produto, associamos a visualização a um
          identificador anônimo (cookie), sem relação com dados pessoais até
          você fazer login. Não armazenamos seu IP em texto puro — quando
          usado, ele é transformado em um hash irreversível, apenas para fins
          de segurança e prevenção de abuso.
        </p>
        <p>
          Não vendemos ou compartilhamos seus dados com terceiros para fins
          de publicidade.
        </p>
        <p>
          Você pode solicitar a exclusão da sua conta e dados associados
          entrando em contato pelo e-mail informado na página de Contato.
        </p>
      </div>
    </div>
  );
}
