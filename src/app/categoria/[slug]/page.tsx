import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProductCard } from "@/components/product-card";

const SORT_MAP: Record<string, { column: string; ascending: boolean }> = {
  relevancia: { column: "created_at", ascending: false },
  menor_preco: { column: "price", ascending: true },
  maior_preco: { column: "price", ascending: false },
  mais_visualizados: { column: "total_views", ascending: false },
};

export default async function CategoriaPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const supabase = await createClient();

  const { data: category } = await supabase
    .from("categories")
    .select("id, name, description, image_url")
    .eq("slug", slug)
    .single();

  if (!category) notFound();

  const sortKey = sp.ordenar ?? "relevancia";
  const sort = SORT_MAP[sortKey] ?? SORT_MAP.relevancia;

  const { data: products } = await supabase
    .from("public_products")
    .select("slug,name,price,compare_at_price,total_views,is_demo,image_url")
    .eq("category_id", category.id)
    .order(sort.column, { ascending: sort.ascending })
    .limit(48);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
      <h1 className="font-display text-2xl font-700">{category.name}</h1>
      {category.description && <p className="mt-1 text-muted">{category.description}</p>}

      <form className="mt-4 flex items-center gap-2 text-sm" action={`/categoria/${slug}`}>
        <select
          name="ordenar"
          defaultValue={sortKey}
          className="rounded-lg border border-border bg-surface px-2 py-1.5"
        >
          <option value="relevancia">Relevância</option>
          <option value="menor_preco">Menor preço</option>
          <option value="maior_preco">Maior preço</option>
          <option value="mais_visualizados">Mais visualizados</option>
        </select>
        <button className="rounded-lg bg-primary px-3 py-1.5 font-medium text-base">Ordenar</button>
      </form>

      <div className="mt-6">
        {products && products.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        ) : (
          <p className="py-16 text-center text-muted">Nenhum produto nesta categoria ainda.</p>
        )}
      </div>
    </div>
  );
}
