import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ProductCard } from "@/components/product-card";

const PAGE_SIZE = 20;

export default async function BuscaPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const page = Math.max(1, Number(sp.page) || 1);
  const supabase = await createClient();

  let products: { slug: string; name: string; price: number; compare_at_price: number | null; total_views: number; is_demo: boolean }[] = [];
  let count = 0;

  if (q.length > 0) {
    // Real server-side search across name, description, sku, brand —
    // never a client-side filter over the whole catalog.
    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    const { data, count: total } = await supabase
      .from("public_products")
      .select("slug,name,price,compare_at_price,total_views,is_demo,image_url", { count: "exact" })
      .or(`name.ilike.%${q}%,description.ilike.%${q}%,sku.ilike.%${q}%,brand.ilike.%${q}%`)
      .range(from, to);

    products = data ?? [];
    count = total ?? 0;
  }

  const totalPages = Math.ceil(count / PAGE_SIZE);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
      <h1 className="font-display text-2xl font-700">Buscar produtos</h1>

      <form className="mt-4" action="/busca">
        <input
          name="q"
          defaultValue={q}
          placeholder="O que você está procurando?"
          className="w-full rounded-lg border border-border bg-surface px-4 py-3"
          autoFocus
        />
      </form>

      <div className="mt-6">
        {q.length === 0 ? (
          <p className="text-muted">Digite algo para buscar no catálogo LOJASLEO.</p>
        ) : products.length === 0 ? (
          <p className="text-muted">Nenhum produto encontrado para &quot;{q}&quot;.</p>
        ) : (
          <>
            <p className="mb-4 text-sm text-muted">{count} resultado(s) para &quot;{q}&quot;</p>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p.slug} product={p} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-8 flex justify-center gap-2 text-sm">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <Link
                    key={p}
                    href={`/busca?q=${encodeURIComponent(q)}&page=${p}`}
                    className={`rounded-lg px-3 py-1.5 ${
                      p === page ? "bg-primary text-base" : "border border-border text-muted"
                    }`}
                  >
                    {p}
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
