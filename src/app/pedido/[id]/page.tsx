import { notFound } from "next/navigation";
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

export default async function PedidoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  // RLS already guarantees only the owner (or an admin) can read this row.
  const { data: order } = await supabase
    .from("orders")
    .select("*, order_items(*), addresses(*)")
    .eq("id", id)
    .single();

  if (!order) notFound();

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 md:px-6">
      <h1 className="font-display text-2xl font-700">Pedido {order.order_number}</h1>
      <p className="mt-1 text-sm text-muted">
        {new Date(order.created_at).toLocaleDateString("pt-BR", {
          day: "2-digit",
          month: "long",
          year: "numeric",
        })}
      </p>

      <span className="mt-3 inline-block rounded-full bg-surface2 px-3 py-1 text-sm text-primary">
        {STATUS_LABEL[order.status] ?? order.status}
      </span>

      {order.tracking_code && (
        <p className="mt-2 font-mono text-sm text-muted">
          Rastreamento: {order.tracking_code}
        </p>
      )}

      <div className="mt-6 space-y-2 rounded-xl border border-border bg-surface p-4">
        {order.order_items.map((item: { id: string; product_name: string; quantity: number; unit_price: number }) => (
          <div key={item.id} className="flex justify-between text-sm">
            <span className="text-muted">{item.quantity}x {item.product_name}</span>
            <span className="price-tag text-text">{formatBRL(item.unit_price * item.quantity)}</span>
          </div>
        ))}
        <div className="mt-2 space-y-1 border-t border-border pt-2 font-mono text-sm">
          <div className="flex justify-between text-muted"><span>Subtotal</span><span>{formatBRL(order.subtotal)}</span></div>
          <div className="flex justify-between text-muted"><span>Frete</span><span>{formatBRL(order.shipping_cost)}</span></div>
          {order.discount > 0 && (
            <div className="flex justify-between text-success"><span>Desconto</span><span>-{formatBRL(order.discount)}</span></div>
          )}
          <div className="flex justify-between text-lg text-primary"><span>Total</span><span>{formatBRL(order.total)}</span></div>
        </div>
      </div>

      {order.addresses && (
        <div className="mt-6 rounded-xl border border-border bg-surface p-4 text-sm text-muted">
          <p className="mb-1 text-text">Endereço de entrega</p>
          <p>{order.addresses.recipient_name}</p>
          <p>{order.addresses.street}, {order.addresses.number} {order.addresses.complement}</p>
          <p>{order.addresses.neighborhood} — {order.addresses.city}/{order.addresses.state}</p>
          <p>CEP {order.addresses.zip_code}</p>
        </div>
      )}
    </div>
  );
}
