export const metadata = { title: "Perguntas frequentes" };

const faqs = [
  { q: "Quanto tempo leva para meu pedido chegar?", a: "O prazo de envio varia por produto e é exibido na página de cada item antes da compra." },
  { q: "Quais formas de pagamento vocês aceitam?", a: "Pix, cartão e boleto — a disponibilidade exata é confirmada no checkout." },
  { q: "Como acompanho meu pedido?", a: "Acesse \"Meus pedidos\" com sua conta ou use a página \"Rastrear pedido\" com o número do pedido." },
  { q: "Posso trocar ou devolver um produto?", a: "Sim — veja os detalhes na página \"Trocas e devoluções\"." },
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 md:px-6">
      <h1 className="font-display text-2xl font-700">Perguntas frequentes</h1>
      <div className="mt-6 space-y-4">
        {faqs.map((f) => (
          <div key={f.q} className="rounded-lg border border-border bg-surface p-4">
            <p className="text-text">{f.q}</p>
            <p className="mt-1 text-sm text-muted">{f.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
