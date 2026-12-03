import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProductForm } from "../../product-form";
import { updateProduct } from "@/lib/actions/products";
import { ProductImageManager } from "../../product-image-manager";

export default async function EditarProdutoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: product } = await supabase.from("products").select("*").eq("id", id).single();
  if (!product) notFound();

  const { data: categories } = await supabase.from("categories").select("id, name").order("name");
  const { data: suppliers } = await supabase.from("suppliers").select("id, name").order("name");
  const { data: images } = await supabase
    .from("product_images")
    .select("id, url, alt, position")
    .eq("product_id", id)
    .order("position");

  const boundUpdate = updateProduct.bind(null, id);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 md:px-6">
      <h1 className="font-display text-2xl font-700">Editar produto</h1>
      <p className="mt-1 font-mono text-xs text-muted">{product.total_views.toLocaleString("pt-BR")} visualizações totais</p>

      <div className="mt-6">
        <ProductImageManager productId={id} images={images ?? []} />
      </div>

      <div className="mt-6">
        <ProductForm
          initial={{
            id: product.id,
            name: product.name,
            slug: product.slug,
            sku: product.sku ?? "",
            short_description: product.short_description ?? "",
            description: product.description ?? "",
            category_id: product.category_id ?? "",
            brand: product.brand ?? "",
            supplier_id: product.supplier_id ?? "",
            cost: product.cost,
            price: product.price,
            compare_at_price: product.compare_at_price,
            stock: product.stock,
            status: product.status,
            weight_kg: product.weight_kg,
            shipping_days: product.shipping_days,
          }}
          categories={categories ?? []}
          suppliers={suppliers ?? []}
          action={boundUpdate}
        />
      </div>
    </div>
  );
}
