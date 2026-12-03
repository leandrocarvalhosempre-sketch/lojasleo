export const metadata = { title: "Sobre a LOJASLEO" };

export default function SobrePage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 md:px-6">
      <h1 className="font-display text-2xl font-700">Sobre a LOJASLEO</h1>
      <div className="mt-4 space-y-4 text-muted">
        <p>
          A LOJASLEO nasceu com um objetivo simples: facilitar o dia a dia das
          pessoas com produtos práticos, preço justo e informação clara.
        </p>
        <p>
          Trabalhamos com curadoria de produtos e transparência — os preços
          que você vê são calculados considerando todos os custos reais
          envolvidos, sem surpresas.
        </p>
        <p>
          Estamos começando agora e crescendo aos poucos, sempre priorizando
          a experiência de quem compra com a gente.
        </p>
      </div>
    </div>
  );
}
