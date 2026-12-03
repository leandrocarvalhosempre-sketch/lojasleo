import { createClient } from "@/lib/supabase/server";
import { ProductForm } from "../product-form";
import { createProduct } from "@/lib/actions/products";

export default async function NovoProdutoPage() {
  const supabase = await createClient();
  const { data: categories } = await supabase.from("categories").select("id, name").order("name");
  const { data: suppliers } = await supabase.from("suppliers").select("id, name").order("name");

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 md:px-6">
      <h1 className="font-display text-2xl font-700">Novo produto</h1>
      <div className="mt-6">
        <ProductForm
          initial={{
            name: "", slug: "", sku: "", short_description: "", description: "",
            category_id: "", brand: "", supplier_id: "", cost: 0, price: 0,
            compare_at_price: null, stock: 0, status: "rascunho", weight_kg: null, shipping_days: null,
          }}
          categories={categories ?? []}
          suppliers={suppliers ?? []}
          action={createProduct}
        />
      </div>
    </div>
  );
}
