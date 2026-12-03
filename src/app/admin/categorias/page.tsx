import { createClient } from "@/lib/supabase/server";
import { CategoriesManager } from "./categories-manager";

export default async function AdminCategoriasPage() {
  const supabase = await createClient();
  const { data: categories } = await supabase
    .from("categories")
    .select("id, name, slug, description")
    .order("name");

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 md:px-6">
      <CategoriesManager initialCategories={categories ?? []} />
    </div>
  );
}
