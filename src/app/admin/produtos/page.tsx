import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ProductRowActions } from "./product-row-actions";

const PAGE_SIZE = 20;

function formatBRL(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default async function AdminProdutosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const page = Math.max(1, Number(sp.page) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabase
    .from("products")
    .select("id, name, slug, sku, price, cost, stock, status, total_views, is_demo", { count: "exact" });

  if (sp.q) query = query.or(`name.ilike.%${sp.q}%,sku.ilike.%${sp.q}%`);
  if (sp.status) query = query.eq("status", sp.status);

  const { data: products, count } = await query.order("created_at", { ascending: false }).range(from, to);
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <div className="px-4 py-8 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-700">Produtos</h1>
        <Link href="/admin/produtos/novo" className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-base">
          + Novo produto
        </Link>
      </div>

      <form className="mt-4 flex flex-wrap gap-2 text-sm" action="/admin/produtos">
        <input
          name="q"
          defaultValue={sp.q}
          placeholder="Buscar por nome ou SKU"
          className="flex-1 min-w-[200px] rounded-lg border border-border bg-surface px-3 py-2"
        />
        <select name="status" defaultValue={sp.status ?? ""} className="rounded-lg border border-border bg-surface px-3 py-2">
          <option value="">Todos os status</option>
          <option value="ativo">Ativo</option>
          <option value="inativo">Inativo</option>
          <option value="rascunho">Rascunho</option>
        </select>
        <button className="rounded-lg bg-primary px-4 py-2 font-medium text-base">Filtrar</button>
      </form>

      <div className="mt-6 overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-surface2 text-muted">
            <tr>
              <th className="px-4 py-2 font-normal">Produto</th>
              <th className="px-4 py-2 font-normal">Preço</th>
              <th className="px-4 py-2 font-normal">Custo</th>
              <th className="px-4 py-2 font-normal">Estoque</th>
              <th className="px-4 py-2 font-normal">Status</th>
              <th className="px-4 py-2 font-normal">Views</th>
              <th className="px-4 py-2 font-normal">Ações</th>
            </tr>
          </thead>
          <tbody>
            {(products ?? []).map((p) => (
              <tr key={p.id} className="border-t border-border">
                <td className="px-4 py-2">
                  <Link href={`/admin/produtos/${p.id}/editar`} className="text-text hover:text-primary">
                    {p.name}
                  </Link>
                  {p.is_demo && <span className="ml-2 rounded-full bg-surface2 px-2 py-0.5 text-[10px] text-muted">demo</span>}
                </td>
                <td className="px-4 py-2 font-mono text-primary">{formatBRL(p.price)}</td>
                <td className="px-4 py-2 font-mono text-muted">{formatBRL(p.cost)}</td>
                <td className={`px-4 py-2 font-mono ${p.stock === 0 ? "text-danger" : "text-text"}`}>{p.stock}</td>
                <td className="px-4 py-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${
                    p.status === "ativo" ? "bg-success/20 text-success" : "bg-surface2 text-muted"
                  }`}>
                    {p.status}
                  </span>
                </td>
                <td className="px-4 py-2 font-mono text-muted">{p.total_views.toLocaleString("pt-BR")}</td>
                <td className="px-4 py-2">
                  <ProductRowActions productId={p.id} status={p.status} />
                </td>
              </tr>
            ))}
            {(!products || products.length === 0) && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted">
                  Nenhum produto encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex justify-center gap-2 text-sm">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={`/admin/produtos?page=${p}${sp.q ? `&q=${sp.q}` : ""}`}
              className={`rounded-lg px-3 py-1.5 ${p === page ? "bg-primary text-base" : "border border-border text-muted"}`}
            >
              {p}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
