export const metadata = { title: "Trocas e devoluções" };

export default function TrocasPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 md:px-6 text-muted">
      <h1 className="font-display text-2xl font-700 text-text">Trocas e devoluções</h1>
      <div className="mt-4 space-y-4 text-sm">
        <p>
          Você pode solicitar a troca ou devolução de um produto em até 7 dias
          corridos após o recebimento, conforme o Código de Defesa do
          Consumidor (arrependimento em compras online).
        </p>
        <p>
          Para solicitar, acesse &quot;Meus pedidos&quot;, selecione o pedido
          e entre em contato pelo WhatsApp ou e-mail informando o motivo.
        </p>
        <p>
          O produto deve ser devolvido em sua embalagem original, sem sinais
          de uso, para reembolso integral.
        </p>
      </div>
    </div>
  );
}
