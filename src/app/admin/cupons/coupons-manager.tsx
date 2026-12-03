"use client";

import { useState, useTransition } from "react";
import { createCoupon, toggleCouponActive, deleteCoupon } from "@/lib/actions/coupons";

interface Coupon {
  id: string;
  code: string;
  discount_type: string;
  discount_value: number;
  min_order_value: number;
  max_uses: number | null;
  used_count: number;
  valid_until: string | null;
  active: boolean;
}

export function CouponsManager({ initialCoupons }: { initialCoupons: Coupon[] }) {
  const [coupons, setCoupons] = useState(initialCoupons);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function handleCreate(formData: FormData) {
    setError(null);
    const result = await createCoupon(formData);
    if (result?.error) return setError(result.error);
    setCreating(false);
    window.location.reload();
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-700">Cupons</h1>
        <button onClick={() => setCreating((c) => !c)} className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-base">
          {creating ? "Cancelar" : "+ Novo cupom"}
        </button>
      </div>

      {error && <p className="mt-3 text-sm text-danger">{error}</p>}

      {creating && (
        <form action={handleCreate} className="mt-4 space-y-2 rounded-xl border border-border bg-surface p-4">
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-sm">
              <span className="text-muted">Código</span>
              <input name="code" required className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2 uppercase" />
            </label>
            <label className="block text-sm">
              <span className="text-muted">Tipo</span>
              <select name="discount_type" className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2">
                <option value="percent">Percentual</option>
                <option value="fixed">Valor fixo</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-sm">
              <span className="text-muted">Valor do desconto</span>
              <input name="discount_value" type="number" step="0.01" required className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2" />
            </label>
            <label className="block text-sm">
              <span className="text-muted">Pedido mínimo (R$)</span>
              <input name="min_order_value" type="number" step="0.01" defaultValue={0} className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2" />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-sm">
              <span className="text-muted">Limite de uso (opcional)</span>
              <input name="max_uses" type="number" className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2" />
            </label>
            <label className="block text-sm">
              <span className="text-muted">Válido até (opcional)</span>
              <input name="valid_until" type="date" className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2" />
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" name="active" defaultChecked /> Ativo
          </label>
          <button className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-base">Criar cupom</button>
        </form>
      )}

      <div className="mt-6 overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="bg-surface2 text-muted">
            <tr>
              <th className="px-4 py-2 font-normal">Código</th>
              <th className="px-4 py-2 font-normal">Desconto</th>
              <th className="px-4 py-2 font-normal">Usos</th>
              <th className="px-4 py-2 font-normal">Status</th>
              <th className="px-4 py-2 font-normal">Ações</th>
            </tr>
          </thead>
          <tbody>
            {coupons.map((c) => (
              <tr key={c.id} className="border-t border-border">
                <td className="px-4 py-2 font-mono text-text">{c.code}</td>
                <td className="px-4 py-2 font-mono text-primary">
                  {c.discount_type === "percent" ? `${c.discount_value}%` : `R$ ${c.discount_value.toFixed(2)}`}
                </td>
                <td className="px-4 py-2 font-mono text-muted">{c.used_count}{c.max_uses ? `/${c.max_uses}` : ""}</td>
                <td className="px-4 py-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${c.active ? "bg-success/20 text-success" : "bg-surface2 text-muted"}`}>
                    {c.active ? "ativo" : "inativo"}
                  </span>
                </td>
                <td className="px-4 py-2 text-xs">
                  <button
                    disabled={pending}
                    onClick={() => startTransition(() => toggleCouponActive(c.id, c.active))}
                    className="mr-3 text-primary hover:underline"
                  >
                    {c.active ? "Desativar" : "Ativar"}
                  </button>
                  <button
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        await deleteCoupon(c.id);
                        setCoupons((prev) => prev.filter((x) => x.id !== c.id));
                      })
                    }
                    className="text-danger hover:underline"
                  >
                    Excluir
                  </button>
                </td>
              </tr>
            ))}
            {coupons.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-muted">Nenhum cupom cadastrado.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
