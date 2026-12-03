import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

function formatBRL(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

type ProductRankingRow = {
  product_id: string;
  name: string;
  views: number;
  carts: number;
  sales: number;
  conversion: number;
};

export default async function AdminDashboard() {
  const supabase = await createClient();

  const { data: ranking } = await supabase.rpc("admin_product_ranking");
  const rows: ProductRankingRow[] = Array.isArray(ranking) ? ranking : [];

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const { count: viewsToday } = await supabase
    .from("product_views")
    .select("*", { count: "exact", head: true })
    .gte("viewed_at", today.toISOString());

  // Faturamento real — soma de pedidos não cancelados. Se não houver
  // nenhum, mostramos "Sem vendas ainda", nunca um número inventado.
  const { data: revenueOrders } = await supabase
    .from("orders")
    .select("total, status")
    .neq("status", "cancelado");
  const revenue = (revenueOrders ?? []).reduce((sum, o) => sum + Number(o.total), 0);

  const { count: orderCount } = await supabase
    .from("orders")
    .select("*", { count: "exact", head: true });

  const { count: customerCount } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("role", "customer");

  const { data: recentOrders } = await supabase
    .from("orders")
    .select("id, order_number, total, status, created_at")
    .order("created_at", { ascending: false })
    .limit(5);

  // Funnel totals from analytics_events + product_views (real counts only)
  const { count: totalViews } = await supabase
    .from("product_views")
    .select("*", { count: "exact", head: true });
  const { count: totalCarts } = await supabase
    .from("analytics_events")
    .select("*", { count: "exact", head: true })
    .eq("event_type", "add_to_cart");
  const { count: totalCheckouts } = await supabase
    .from("analytics_events")
    .select("*", { count: "exact", head: true })
    .eq("event_type", "checkout_started");
  const { count: totalPurchases } = await supabase
    .from("analytics_events")
    .select("*", { count: "exact", head: true })
    .eq("event_type", "purchase");

  const topByViews = [...rows].sort((a, b) => b.views - a.views).slice(0, 10);
  const topBySales = [...rows].sort((a, b) => b.sales - a.sales).slice(0, 5).filter((r) => r.sales > 0);
  const withoutViews = rows.filter((r: { views: number }) => r.views === 0).slice(0, 5);
  const needsAttention = rows
    .filter((r: { views: number; conversion: number }) => r.views > 50 && r.conversion < 1)
    .sort((a, b) => b.views - a.views)
    .slice(0, 5);

  const conversionOverall = totalViews && totalViews > 0
    ? ((totalPurchases ?? 0) / totalViews * 100).toFixed(2)
    : null;

  return (
    <div className="px-4 py-8 md:px-6">
      <h1 className="font-display text-2xl font-700">Dashboard</h1>

      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card label="Faturamento" value={revenueOrders && revenueOrders.length > 0 ? formatBRL(revenue) : "Sem vendas ainda"} />
        <Card label="Pedidos" value={String(orderCount ?? 0)} />
        <Card label="Clientes" value={String(customerCount ?? 0)} />
        <Card label="Visualizações hoje" value={(viewsToday ?? 0).toLocaleString("pt-BR")} />
      </div>

      <section className="mt-8">
        <h2 className="mb-3 font-display text-lg font-600">Funil de conversão</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <FunnelStep label="Visualizações" value={totalViews ?? 0} />
          <FunnelStep label="Carrinhos" value={totalCarts ?? 0} />
          <FunnelStep label="Checkouts iniciados" value={totalCheckouts ?? 0} />
          <FunnelStep label="Compras" value={totalPurchases ?? 0} />
        </div>
        <p className="mt-2 font-mono text-xs text-muted">
          Conversão geral: {conversionOverall ? `${conversionOverall}%` : "sem dados suficientes ainda"}
        </p>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 font-display text-lg font-600">Pedidos recentes</h2>
        {(!recentOrders || recentOrders.length === 0) ? (
          <p className="text-muted">Nenhum pedido ainda.</p>
        ) : (
          <div className="space-y-2">
            {recentOrders.map((o) => (
              <Link key={o.id} href={`/admin/pedidos/${o.id}`} className="flex justify-between rounded-lg border border-border bg-surface p-3 text-sm hover:border-primary/60">
                <span className="font-mono text-text">{o.order_number}</span>
                <span className="text-muted">{o.status}</span>
                <span className="font-mono text-primary">{formatBRL(o.total)}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {needsAttention.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-display text-lg font-600">Produtos que precisam de atenção</h2>
          <p className="mb-2 text-xs text-muted">Muitas visualizações, poucas vendas — pode ser preço, descrição ou frete.</p>
          <div className="space-y-2">
            {needsAttention.map((p: { product_id: string; name: string; views: number; carts: number; sales: number; conversion: number }) => (
              <div key={p.product_id} className="rounded-lg border border-border bg-surface p-4 text-sm">
                <p className="text-text">{p.name}</p>
                <p className="mt-1 font-mono text-muted">
                  {p.views.toLocaleString("pt-BR")} visualizações · {p.carts} carrinhos · {p.sales} vendas · conversão {p.conversion}%
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {topBySales.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-display text-lg font-600">Produtos mais vendidos</h2>
          <div className="space-y-2">
            {topBySales.map((p) => (
              <div key={p.product_id} className="flex justify-between rounded-lg border border-border bg-surface p-3 text-sm">
                <span className="text-text">{p.name}</span>
                <span className="font-mono text-primary">{p.sales} vendas</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {withoutViews.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-display text-lg font-600">Produtos sem visualizações</h2>
          <div className="space-y-2">
            {withoutViews.map((p: { product_id: string; name: string }) => (
              <Link key={p.product_id} href={`/admin/produtos/${p.product_id}/editar`} className="block rounded-lg border border-border bg-surface p-3 text-sm text-muted hover:border-primary/60">
                {p.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-8">
        <h2 className="mb-3 font-display text-lg font-600">Ranking de produtos</h2>
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="bg-surface2 text-muted">
              <tr>
                <th className="px-4 py-2 font-normal">Produto</th>
                <th className="px-4 py-2 font-normal">Visualizações</th>
                <th className="px-4 py-2 font-normal">Carrinhos</th>
                <th className="px-4 py-2 font-normal">Vendas</th>
                <th className="px-4 py-2 font-normal">Conversão</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {topByViews.map((p: { product_id: string; name: string; views: number; carts: number; sales: number; conversion: number }) => (
                <tr key={p.product_id} className="border-t border-border">
                  <td className="px-4 py-2 font-body">{p.name}</td>
                  <td className="px-4 py-2">{p.views.toLocaleString("pt-BR")}</td>
                  <td className="px-4 py-2">{p.carts}</td>
                  <td className="px-4 py-2">{p.sales}</td>
                  <td className="px-4 py-2 text-primary">{p.conversion}%</td>
                </tr>
              ))}
              {topByViews.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-muted">Nenhum produto com dados ainda.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Card({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-mono text-xl text-primary">{value}</p>
    </div>
  );
}

function FunnelStep({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4 text-center">
      <p className="font-mono text-2xl text-primary">{value.toLocaleString("pt-BR")}</p>
      <p className="mt-1 text-xs text-muted">{label}</p>
    </div>
  );
}
