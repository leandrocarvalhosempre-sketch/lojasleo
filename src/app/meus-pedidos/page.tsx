import { redirect } from "next/navigation";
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

function formatBRL(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default async function MeusPedidosPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirect=/meus-pedidos");

  const { data: orders } = await supabase
    .from("orders")
    .select("id, order_number, status, total, created_at")
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 md:px-6">
      <h1 className="font-display text-2xl font-700">Meus pedidos</h1>

      {!orders || orders.length === 0 ? (
        <p className="mt-6 text-muted">Você ainda não possui pedidos.</p>
      ) : (
        <div className="mt-6 space-y-3">
          {orders.map((o) => (
            <Link
              key={o.id}
              href={`/pedido/${o.id}`}
              className="block rounded-xl border border-border bg-surface p-4 hover:border-primary/60"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm text-text">{o.order_number}</span>
                <span className="price-tag text-primary">{formatBRL(o.total)}</span>
              </div>
              <div className="mt-1 flex items-center justify-between text-xs text-muted">
                <span>{new Date(o.created_at).toLocaleDateString("pt-BR")}</span>
                <span>{STATUS_LABEL[o.status] ?? o.status}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
