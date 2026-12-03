import { createClient } from "@/lib/supabase/server";
import { ViewsChart } from "@/components/admin/views-chart";

export default async function AdminVisualizacoesPage({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string }>;
}) {
  const sp = await searchParams;
  const days = Number(sp.periodo) || 30;
  const supabase = await createClient();

  const { data: series } = await supabase.rpc("admin_views_summary", { p_days: days });

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const { count: today } = await supabase
    .from("product_views")
    .select("*", { count: "exact", head: true })
    .gte("viewed_at", startOfToday.toISOString());

  const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString();
  const { count: last7 } = await supabase
    .from("product_views")
    .select("*", { count: "exact", head: true })
    .gte("viewed_at", sevenDaysAgo);

  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString();
  const { count: last30 } = await supabase
    .from("product_views")
    .select("*", { count: "exact", head: true })
    .gte("viewed_at", thirtyDaysAgo);

  const ninetyDaysAgo = new Date(Date.now() - 90 * 86400000).toISOString();
  const { count: last90 } = await supabase
    .from("product_views")
    .select("*", { count: "exact", head: true })
    .gte("viewed_at", ninetyDaysAgo);

  const { data: uniqueVisitors } = await supabase
    .from("product_views")
    .select("visitor_id")
    .gte("viewed_at", thirtyDaysAgo);
  const uniqueCount = new Set((uniqueVisitors ?? []).map((v) => v.visitor_id)).size;

  const { data: topProducts } = await supabase
    .from("products")
    .select("id, name, total_views")
    .order("total_views", { ascending: false })
    .limit(10);

  return (
    <div className="px-4 py-8 md:px-6">
      <h1 className="font-display text-2xl font-700">Visualizações</h1>

      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card label="Hoje" value={today ?? 0} />
        <Card label="Últimos 7 dias" value={last7 ?? 0} />
        <Card label="Últimos 30 dias" value={last30 ?? 0} />
        <Card label="Últimos 90 dias" value={last90 ?? 0} />
      </div>
      <p className="mt-2 font-mono text-xs text-muted">
        {uniqueCount.toLocaleString("pt-BR")} visitantes únicos nos últimos 30 dias
      </p>

      <div className="mt-8 rounded-xl border border-border bg-surface p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm text-muted">Visualizações por dia</p>
          <div className="flex gap-1 text-xs">
            {[7, 30, 90].map((d) => (
              <a
                key={d}
                href={`/admin/visualizacoes?periodo=${d}`}
                className={`rounded-full px-2 py-1 ${days === d ? "bg-primary text-base" : "border border-border text-muted"}`}
              >
                {d}d
              </a>
            ))}
          </div>
        </div>
        <ViewsChart data={(series ?? []).map((s: { day: string; views: number }) => ({ day: s.day, views: s.views }))} />
      </div>

      <div className="mt-8">
        <h2 className="mb-3 font-display text-lg font-600">Produto mais visualizado</h2>
        <div className="space-y-2">
          {(topProducts ?? []).map((p) => (
            <div key={p.id} className="flex justify-between rounded-lg border border-border bg-surface p-3 text-sm">
              <span className="text-text">{p.name}</span>
              <span className="font-mono text-primary">{p.total_views.toLocaleString("pt-BR")}</span>
            </div>
          ))}
          {(!topProducts || topProducts.length === 0) && (
            <p className="text-muted">Nenhum produto com visualizações ainda.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function Card({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-mono text-2xl text-primary">{value.toLocaleString("pt-BR")}</p>
    </div>
  );
}
