import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ProductCard } from "@/components/product-card";

export default async function HomePage() {
  const supabase = await createClient();

  const { data: featured } = await supabase
    .from("public_products")
    .select("slug,name,price,compare_at_price,total_views,is_demo,image_url")
    .order("created_at", { ascending: false })
    .limit(8);

  const { data: mostViewed } = await supabase
    .from("public_products")
    .select("slug,name,price,compare_at_price,total_views,is_demo,image_url")
    .order("total_views", { ascending: false })
    .limit(4);

  return (
    <div>
      {/* Hero — the thesis: transparent pricing + real demand signal */}
      <section className="border-b border-border bg-surface">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 md:grid-cols-2 md:px-6 md:py-24">
          <div className="flex flex-col justify-center">
            <span className="mb-4 w-fit rounded-full border border-primary/40 px-3 py-1 font-mono text-xs text-primary">
              preços calculados, não chutados
            </span>
            <h1 className="font-display text-4xl font-700 leading-tight text-text md:text-5xl">
              Descubra produtos que facilitam o seu dia.
            </h1>
            <p className="mt-4 max-w-md text-muted">
              Praticidade, variedade e preço justo — sem intermediários confusos,
              sem números inflados. Só o que você precisa saber antes de comprar.
            </p>
            <div className="mt-8 flex gap-3">
              <Link
                href="/loja"
                className="rounded-full bg-primary px-6 py-3 font-medium text-base hover:bg-primaryDark"
              >
                Ver a loja
              </Link>
              <Link
                href="/sobre"
                className="rounded-full border border-border px-6 py-3 text-text hover:border-primary"
              >
                Conhecer a LOJASLEO
              </Link>
            </div>
          </div>
          <div className="flex items-center justify-center">
            <div className="w-full max-w-sm rounded-2xl border border-border bg-base p-6 font-mono text-sm">
              <p className="mb-3 text-muted">// dados de teste — não são vendas reais</p>
              <Row label="visualizações hoje" value="1.284" />
              <Row label="produtos ativos" value="142" />
              <Row label="conversão média" value="1,8%" />
            </div>
          </div>
        </div>
      </section>

      {featured && featured.length > 0 && (
        <Section title="Produtos em destaque" href="/loja">
          <Grid products={featured} />
        </Section>
      )}

      {mostViewed && mostViewed.length > 0 && (
        <Section title="Mais visualizados" href="/loja?ordenar=mais_visualizados">
          <Grid products={mostViewed} />
        </Section>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-border py-2 text-text last:border-0">
      <span className="text-muted">{label}</span>
      <span className="text-primary">{value}</span>
    </div>
  );
}

function Section({
  title,
  href,
  children,
}: {
  title: string;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 md:px-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-xl font-600 text-text">{title}</h2>
        <Link href={href} className="text-sm text-primary hover:underline">
          Ver tudo
        </Link>
      </div>
      {children}
    </section>
  );
}

function Grid({
  products,
}: {
  products: {
    slug: string;
    name: string;
    price: number;
    compare_at_price: number | null;
    total_views: number;
    is_demo: boolean;
  }[];
}) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.slug} product={p} />
      ))}
    </div>
  );
}
