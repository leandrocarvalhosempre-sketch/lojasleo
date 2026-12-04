import Link from "next/link";

const columns = [
  {
    title: "LOJASLEO",
    links: [
      { href: "/sobre", label: "Sobre a LOJASLEO" },
      { href: "/contato", label: "Contato" },
      { href: "/faq", label: "Perguntas frequentes" },
    ],
  },
  {
    title: "Ajuda",
    links: [
      { href: "/rastrear-pedido", label: "Rastrear pedido" },
      { href: "/trocas-e-devolucoes", label: "Trocas e devoluções" },
      { href: "/meus-pedidos", label: "Meus pedidos" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/politica-de-privacidade", label: "Política de Privacidade" },
      { href: "/termos", label: "Termos de Uso" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 md:grid-cols-4 md:px-6">
        <div>
          <p className="font-display text-lg font-700">
            LOJAS<span className="text-primary">LEO</span>
          </p>
          <p className="mt-2 text-sm text-muted">
            Produtos que facilitam o seu dia. Praticidade, variedade e preço justo.
          </p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <p className="mb-3 font-medium text-text">{col.title}</p>
            <ul className="space-y-2 text-sm text-muted">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-primary">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border px-4 py-4 text-center text-xs text-muted md:px-6">
        © {new Date().getFullYear()} LOJASLEO. Todos os direitos reservados.
      </div>
    </footer>
  );
}
