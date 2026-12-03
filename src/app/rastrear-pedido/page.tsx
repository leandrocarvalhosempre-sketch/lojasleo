"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const STATUS_LABEL: Record<string, string> = {
  aguardando_pagamento: "Aguardando pagamento",
  pagamento_aprovado: "Pagamento aprovado",
  preparando: "Preparando",
  enviado: "Enviado",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

export default function RastrearPedidoPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [result, setResult] = useState<{ status: string; tracking_code: string | null } | null | "not_found">(null);
  const [loading, setLoading] = useState(false);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const supabase = createClient();
    // RLS still applies: this only returns a row if the caller is the
    // order's owner or an admin — it cannot be used to look up someone else's order.
    const { data } = await supabase
      .from("orders")
      .select("status, tracking_code")
      .eq("order_number", orderNumber.trim())
      .maybeSingle();
    setResult(data ?? "not_found");
    setLoading(false);
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="font-display text-2xl font-700">Rastrear pedido</h1>
      <p className="mt-1 text-sm text-muted">
        Entre com sua conta e informe o número do pedido para ver o status.
      </p>

      <form onSubmit={handleSearch} className="mt-6 flex gap-2">
        <input
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="NVX-000000-00000"
          className="flex-1 rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm"
        />
        <button className="rounded-lg bg-primary px-4 py-2 font-medium text-base">
          {loading ? "..." : "Buscar"}
        </button>
      </form>

      {result === "not_found" && (
        <p className="mt-4 text-sm text-danger">Pedido não encontrado.</p>
      )}
      {result && result !== "not_found" && (
        <div className="mt-4 rounded-lg border border-border bg-surface p-4 text-sm">
          <p className="text-text">{STATUS_LABEL[result.status] ?? result.status}</p>
          {result.tracking_code && (
            <p className="mt-1 font-mono text-muted">Rastreamento: {result.tracking_code}</p>
          )}
        </div>
      )}
    </div>
  );
}
