import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { OrderStatusForm } from "../order-status-form";

function formatBRL(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default async function AdminPedidoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: order } = await supabase
    .from("orders")
    .select("*, order_items(*), addresses(*), profiles(full_name)")
    .eq("id", id)
    .single();

  if (!order) notFound();

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 md:px-6">
      <h1 className="font-display text-2xl font-700">Pedido {order.order_number}</h1>
      <p className="mt-1 text-sm text-muted">
        Cliente: {(order.profiles as unknown as { full_name: string } | null)?.full_name ?? "—"}
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-border bg-surface p-4">
          <p className="mb-2 text-sm text-muted">Itens</p>
          {order.order_items.map((item: { id: string; product_name: string; quantity: number; unit_price: number }) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span className="text-muted">{item.quantity}x {item.product_name}</span>
              <span className="price-tag text-text">{formatBRL(item.unit_price * item.quantity)}</span>
            </div>
          ))}
          <div className="mt-2 space-y-1 border-t border-border pt-2 font-mono text-sm">
            <div className="flex justify-between text-muted"><span>Subtotal</span><span>{formatBRL(order.subtotal)}</span></div>
            <div className="flex justify-between text-muted"><span>Frete</span><span>{formatBRL(order.shipping_cost)}</span></div>
            {order.discount > 0 && <div className="flex justify-between text-success"><span>Desconto</span><span>-{formatBRL(order.discount)}</span></div>}
            <div className="flex justify-between text-lg text-primary"><span>Total</span><span>{formatBRL(order.total)}</span></div>
          </div>

          {order.addresses && (
            <div className="mt-4 border-t border-border pt-3 text-xs text-muted">
              <p className="text-text">{order.addresses.recipient_name}</p>
              <p>{order.addresses.street}, {order.addresses.number} {order.addresses.complement}</p>
              <p>{order.addresses.neighborhood} — {order.addresses.city}/{order.addresses.state}</p>
              <p>CEP {order.addresses.zip_code}</p>
            </div>
          )}
        </div>

        <OrderStatusForm orderId={order.id} currentStatus={order.status} currentTracking={order.tracking_code} />
      </div>
    </div>
  );
}
