import { createClient } from "@/lib/supabase/server";
import { ReviewsModerationList } from "./reviews-moderation-list";

export default async function AdminAvaliacoesPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("reviews")
    .select("id, rating, comment, status, created_at, products(name), profiles(full_name)")
    .order("created_at", { ascending: false });

  const reviews = (data ?? []).map((r) => ({
    id: r.id,
    rating: r.rating,
    comment: r.comment,
    status: r.status,
    created_at: r.created_at,
    product_name: (r.products as unknown as { name: string } | null)?.name ?? "—",
    author: (r.profiles as unknown as { full_name: string } | null)?.full_name ?? "Cliente",
  }));

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 md:px-6">
      <h1 className="font-display text-2xl font-700">Avaliações</h1>
      <p className="mt-1 text-xs text-muted">
        Só é possível avaliar um produto após uma compra confirmada — protegido pela RLS.
      </p>
      <ReviewsModerationList reviews={reviews} />
    </div>
  );
}
