import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function AdminEstoquePage() {
  const supabase = await createClient();
  const { data: lowStock } = await supabase
    .from("products")
    .select("id, name, stock, status")
    .lte("stock", 5)
    .eq("status", "ativo")
    .order("stock", { ascending: true });

  const { data: outOfStock } = await supabase
    .from("products")
    .select("id, name, status")
    .eq("stock", 0)
    .eq("status", "ativo");

  return (
    <div className="px-4 py-8 md:px-6">
      <h1 className="font-display text-2xl font-700">Estoque</h1>

      <section className="mt-6">
        <h2 className="mb-3 font-display text-lg font-600 text-danger">Estoque baixo (≤ 5 unidades)</h2>
        {(!lowStock || lowStock.length === 0) ? (
          <p className="text-muted">Nenhum produto com estoque baixo.</p>
        ) : (
          <div className="space-y-2">
            {lowStock.map((p) => (
              <Link key={p.id} href={`/admin/produtos/${p.id}/editar`} className="flex justify-between rounded-lg border border-border bg-surface p-3 text-sm hover:border-danger/60">
                <span className="text-text">{p.name}</span>
                <span className="font-mono text-danger">{p.stock} un.</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mt-8">
        <h2 className="mb-3 font-display text-lg font-600">Fora de estoque</h2>
        {(!outOfStock || outOfStock.length === 0) ? (
          <p className="text-muted">Nenhum produto ativo fora de estoque.</p>
        ) : (
          <div className="space-y-2">
            {outOfStock.map((p) => (
              <Link key={p.id} href={`/admin/produtos/${p.id}/editar`} className="block rounded-lg border border-border bg-surface p-3 text-sm text-text hover:border-primary/60">
                {p.name}
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
