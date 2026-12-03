import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

const STATUS_LABEL: Record<string, string> = {
  aguardando_pagamento: "Aguardando pagamento",
  pagamento_aprovado: "Pagamento aprovado",
  preparando: "Preparando",
  enviado: "Enviado",
  entregue: "Entregue",
  cancelado: "Cancelado",
};
const PAGE_SIZE = 20;

function formatBRL(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default async function AdminPedidosPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const page = Math.max(1, Number(sp.page) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabase
    .from("orders")
    .select("id, order_number, status, total, created_at, user_id", { count: "exact" });

  if (sp.status) query = query.eq("status", sp.status);
  if (sp.q) query = query.ilike("order_number", `%${sp.q}%`);

  const { data: orders, count } = await query.order("created_at", { ascending: false }).range(from, to);
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <div className="px-4 py-8 md:px-6">
      <h1 className="font-display text-2xl font-700">Pedidos</h1>

      <form className="mt-4 flex flex-wrap gap-2 text-sm" action="/admin/pedidos">
        <input name="q" defaultValue={sp.q} placeholder="Número do pedido" className="rounded-lg border border-border bg-surface px-3 py-2" />
        <select name="status" defaultValue={sp.status ?? ""} className="rounded-lg border border-border bg-surface px-3 py-2">
          <option value="">Todos os status</option>
          {Object.entries(STATUS_LABEL).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <button className="rounded-lg bg-primary px-4 py-2 font-medium text-base">Filtrar</button>
      </form>

      <div className="mt-6 overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-surface2 text-muted">
            <tr>
              <th className="px-4 py-2 font-normal">Número</th>
              <th className="px-4 py-2 font-normal">Data</th>
              <th className="px-4 py-2 font-normal">Total</th>
              <th className="px-4 py-2 font-normal">Status</th>
            </tr>
          </thead>
          <tbody>
            {(orders ?? []).map((o) => (
              <tr key={o.id} className="border-t border-border">
                <td className="px-4 py-2">
                  <Link href={`/admin/pedidos/${o.id}`} className="font-mono text-text hover:text-primary">
                    {o.order_number}
                  </Link>
                </td>
                <td className="px-4 py-2 text-muted">{new Date(o.created_at).toLocaleDateString("pt-BR")}</td>
                <td className="px-4 py-2 font-mono text-primary">{formatBRL(o.total)}</td>
                <td className="px-4 py-2">
                  <span className="rounded-full bg-surface2 px-2 py-0.5 text-xs text-text">
                    {STATUS_LABEL[o.status] ?? o.status}
                  </span>
                </td>
              </tr>
            ))}
            {(!orders || orders.length === 0) && (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-muted">Nenhum pedido encontrado.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex justify-center gap-2 text-sm">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Link key={p} href={`/admin/pedidos?page=${p}`} className={`rounded-lg px-3 py-1.5 ${p === page ? "bg-primary text-base" : "border border-border text-muted"}`}>
              {p}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
