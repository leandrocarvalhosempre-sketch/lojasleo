export const metadata = { title: "Termos de Uso" };

export default function TermosPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 md:px-6 text-muted">
      <h1 className="font-display text-2xl font-700 text-text">Termos de Uso</h1>
      <div className="mt-4 space-y-4 text-sm">
        <p>
          Ao usar o site da LOJASLEO, você concorda com estes termos. Os preços e
          a disponibilidade de estoque podem mudar sem aviso prévio até a
          confirmação do pedido.
        </p>
        <p>
          Todo pedido passa por validação de preço e estoque no momento da
          confirmação, garantindo que o valor cobrado corresponda ao praticado
          no site.
        </p>
        <p>
          É proibido o uso do site para fins fraudulentos ou que violem a
          legislação brasileira.
        </p>
      </div>
    </div>
  );
}
