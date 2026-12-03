"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const STATUSES = [
  "aguardando_pagamento",
  "pagamento_aprovado",
  "preparando",
  "enviado",
  "entregue",
  "cancelado",
] as const;

const STATUS_LABEL: Record<string, string> = {
  aguardando_pagamento: "Aguardando pagamento",
  pagamento_aprovado: "Pagamento aprovado",
  preparando: "Preparando",
  enviado: "Enviado",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

export function OrderStatusForm({
  orderId,
  currentStatus,
  currentTracking,
}: {
  orderId: string;
  currentStatus: string;
  currentTracking: string | null;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [tracking, setTracking] = useState(currentTracking ?? "");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function handleSave() {
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const supabase = createClient();
      // This is the ONLY write path — the RPC checks is_admin() itself and
      // logs the change to admin_logs. A customer calling this directly
      // would be rejected by the function.
      const { error: rpcError } = await supabase.rpc("admin_update_order_status", {
        p_order_id: orderId,
        p_status: status,
        p_tracking_code: tracking || null,
      });
      if (rpcError) {
        setError(rpcError.message);
        return;
      }
      setSaved(true);
      router.refresh();
    });
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <p className="mb-3 text-sm text-muted">Status do pedido</p>
      <select
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        className="w-full rounded-lg border border-border bg-base px-3 py-2 text-sm"
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>{STATUS_LABEL[s]}</option>
        ))}
      </select>

      <label className="mt-3 block text-sm">
        <span className="text-muted">Código de rastreamento</span>
        <input
          value={tracking}
          onChange={(e) => setTracking(e.target.value)}
          className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2"
        />
      </label>

      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      {saved && <p className="mt-2 text-sm text-success">Atualizado.</p>}

      <button
        disabled={pending}
        onClick={handleSave}
        className="mt-3 w-full rounded-full bg-primary px-4 py-2 text-sm font-medium text-base disabled:opacity-60"
      >
        {pending ? "Salvando..." : "Salvar alteração"}
      </button>
    </div>
  );
}
