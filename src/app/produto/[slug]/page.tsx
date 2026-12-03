import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { ViewTracker } from "@/components/view-tracker";
import { AddToCartButton } from "@/components/add-to-cart-button";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { ProductCard } from "@/components/product-card";
import { ProductReviews } from "@/components/product-reviews";

function formatBRL(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: product } = await supabase
    .from("public_products")
    .select("name, short_description, description")
    .eq("slug", slug)
    .single();

  if (!product) return { title: "Produto não encontrado" };

  const description = product.short_description || product.description?.slice(0, 155) || "";
  return {
    title: product.name,
    description,
    alternates: { canonical: `/produto/${slug}` },
    openGraph: { title: product.name, description, type: "website" },
  };
}

export default async function ProdutoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: product } = await supabase
    .from("public_products")
    .select("*, product_images(url, alt, position)")
    .eq("slug", slug)
    .single();

  if (!product) notFound();

  const { data: related } = await supabase
    .from("public_products")
    .select("slug,name,price,compare_at_price,total_views,is_demo,image_url")
    .eq("category_id", product.category_id)
    .neq("slug", slug)
    .limit(4);

  const { data: whatsappSetting } = await supabase
    .from("settings")
    .select("value")
    .eq("key", "whatsapp_number")
    .maybeSingle();
  const whatsappNumber = (whatsappSetting?.value as string) ?? "";

  const images = (product.product_images ?? []).sort(
    (a: { position: number }, b: { position: number }) => a.position - b.position
  );

  const { data: reviews } = await supabase
    .from("reviews")
    .select("id, rating, comment, created_at, profiles(full_name)")
    .eq("product_id", product.id)
    .eq("status", "publicada")
    .order("created_at", { ascending: false });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.short_description ?? product.description ?? "",
    image: images.map((i: { url: string }) => i.url),
    offers: {
      "@type": "Offer",
      priceCurrency: "BRL",
      price: product.price,
      availability:
        product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
      {/* eslint-disable-next-line react/no-danger */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ViewTracker productId={product.id} />

      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <div className="aspect-square overflow-hidden rounded-xl border border-border bg-surface">
            {images[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={images[0].url} alt={images[0].alt ?? product.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-muted">Sem imagem</div>
            )}
          </div>
        </div>

        <div>
          {product.is_demo && (
            <span className="mb-3 inline-block rounded-full bg-surface2 px-3 py-1 text-xs text-muted">
              Produto de demonstração
            </span>
          )}
          <h1 className="font-display text-2xl font-700 md:text-3xl">{product.name}</h1>

          <div className="mt-3 flex items-baseline gap-3">
            <span className="price-tag text-3xl font-medium text-primary">
              {formatBRL(product.price)}
            </span>
            {product.compare_at_price && (
              <span className="price-tag text-muted line-through">
                {formatBRL(product.compare_at_price)}
              </span>
            )}
          </div>

          <p className="mt-1 flex items-center gap-1 font-mono text-xs text-muted">
            {product.total_views.toLocaleString("pt-BR")} visualizações
          </p>

          <p className="mt-4 text-sm text-muted">
            {product.stock > 0 ? `${product.stock} em estoque` : "Fora de estoque"}
            {product.shipping_days ? ` · Envio em até ${product.shipping_days} dias úteis` : ""}
          </p>

          <div className="mt-6 space-y-3">
            <AddToCartButton
              productId={product.id}
              productName={product.name}
              slug={product.slug}
              price={product.price}
              imageUrl={images[0]?.url ?? null}
            />
            {whatsappNumber && (
              <WhatsAppButton number={whatsappNumber} productName={product.name} />
            )}
          </div>

          {product.description && (
            <div className="mt-8 border-t border-border pt-6 text-sm text-muted">
              <h2 className="mb-2 font-medium text-text">Descrição</h2>
              <p>{product.description}</p>
            </div>
          )}
        </div>
      </div>

      <ProductReviews
        reviews={
          (reviews ?? []).map((r) => ({
            id: r.id,
            rating: r.rating,
            comment: r.comment,
            created_at: r.created_at,
            author: (r.profiles as unknown as { full_name: string } | null)?.full_name ?? "Cliente LOJASLEO",
          }))
        }
      />

      {related && related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-4 font-display text-xl font-600">Você também pode gostar</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
