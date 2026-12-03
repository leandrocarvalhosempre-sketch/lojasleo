import { createClient } from "@/lib/supabase/server";
import { ProductCard } from "@/components/product-card";

const SORT_MAP: Record<string, { column: string; ascending: boolean }> = {
  relevancia: { column: "created_at", ascending: false },
  menor_preco: { column: "price", ascending: true },
  maior_preco: { column: "price", ascending: false },
  mais_recentes: { column: "created_at", ascending: false },
  mais_visualizados: { column: "total_views", ascending: false },
};

export default async function LojaPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  const sortKey = params.ordenar ?? "relevancia";
  const sort = SORT_MAP[sortKey] ?? SORT_MAP.relevancia;

  let query = supabase
    .from("public_products")
    .select("slug,name,price,compare_at_price,total_views,is_demo,category_id,image_url");

  if (params.categoria) query = query.eq("category_id", params.categoria);
  if (params.precoMin) query = query.gte("price", Number(params.precoMin));
  if (params.precoMax) query = query.lte("price", Number(params.precoMax));

  query = query.order(sort.column, { ascending: sort.ascending });

  const { data: products } = await query.limit(48);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-700">Loja</h1>

        <form className="flex flex-wrap items-center gap-2 text-sm" action="/loja">
          <input
            name="precoMin"
            placeholder="Preço mín."
            defaultValue={params.precoMin}
            className="w-24 rounded-lg border border-border bg-surface px-2 py-1.5"
          />
          <input
            name="precoMax"
            placeholder="Preço máx."
            defaultValue={params.precoMax}
            className="w-24 rounded-lg border border-border bg-surface px-2 py-1.5"
          />
          <select
            name="ordenar"
            defaultValue={sortKey}
            className="rounded-lg border border-border bg-surface px-2 py-1.5"
          >
            <option value="relevancia">Relevância</option>
            <option value="menor_preco">Menor preço</option>
            <option value="maior_preco">Maior preço</option>
            <option value="mais_recentes">Mais recentes</option>
            <option value="mais_visualizados">Mais visualizados</option>
          </select>
          <button className="rounded-lg bg-primary px-3 py-1.5 font-medium text-base">
            Filtrar
          </button>
        </form>
      </div>

      {products && products.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      ) : (
        <p className="py-16 text-center text-muted">
          Nenhum produto encontrado com esses filtros.
        </p>
      )}
    </div>
  );
}
