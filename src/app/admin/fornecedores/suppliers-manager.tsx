"use client";

import { useState, useTransition } from "react";
import { createSupplier, updateSupplier, deleteSupplier } from "@/lib/actions/suppliers";

interface Supplier {
  id: string;
  name: string;
  contact: string | null;
  website: string | null;
  notes: string | null;
  avg_lead_time_days: number | null;
  avg_shipping_cost: number | null;
  status: string;
}

export function SuppliersManager({ initialSuppliers }: { initialSuppliers: Supplier[] }) {
  const [suppliers, setSuppliers] = useState(initialSuppliers);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function handleCreate(formData: FormData) {
    setError(null);
    const result = await createSupplier(formData);
    if (result?.error) return setError(result.error);
    setCreating(false);
    window.location.reload();
  }

  async function handleUpdate(id: string, formData: FormData) {
    setError(null);
    const result = await updateSupplier(id, formData);
    if (result?.error) return setError(result.error);
    setEditingId(null);
    window.location.reload();
  }

  function handleDelete(id: string) {
    setError(null);
    startTransition(async () => {
      try {
        await deleteSupplier(id);
        setSuppliers((prev) => prev.filter((s) => s.id !== id));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Erro ao excluir.");
      }
    });
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-700">Fornecedores</h1>
          <p className="text-xs text-muted">Dado exclusivamente administrativo — nunca visível ao cliente.</p>
        </div>
        <button onClick={() => setCreating((c) => !c)} className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-base">
          {creating ? "Cancelar" : "+ Novo fornecedor"}
        </button>
      </div>

      {error && <p className="mt-3 text-sm text-danger">{error}</p>}

      {creating && (
        <form action={handleCreate} className="mt-4 space-y-2 rounded-xl border border-border bg-surface p-4">
          <SupplierFields />
          <button className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-base">Criar</button>
        </form>
      )}

      <div className="mt-6 space-y-2">
        {suppliers.map((s) =>
          editingId === s.id ? (
            <form key={s.id} action={(fd) => handleUpdate(s.id, fd)} className="space-y-2 rounded-xl border border-primary/40 bg-surface p-4">
              <SupplierFields defaults={s} />
              <div className="flex gap-2">
                <button className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-base">Salvar</button>
                <button type="button" onClick={() => setEditingId(null)} className="text-sm text-muted">Cancelar</button>
              </div>
            </form>
          ) : (
            <div key={s.id} className="flex items-center justify-between rounded-xl border border-border bg-surface p-4">
              <div>
                <p className="text-text">{s.name}</p>
                <p className="text-xs text-muted">{s.contact ?? "sem contato"} · prazo médio {s.avg_lead_time_days ?? "—"} dias</p>
              </div>
              <div className="flex gap-3 text-sm">
                <button onClick={() => setEditingId(s.id)} className="text-primary hover:underline">Editar</button>
                <button disabled={pending} onClick={() => handleDelete(s.id)} className="text-danger hover:underline">Excluir</button>
              </div>
            </div>
          )
        )}
        {suppliers.length === 0 && <p className="text-muted">Nenhum fornecedor cadastrado.</p>}
      </div>
    </div>
  );
}

function SupplierFields({ defaults }: { defaults?: Partial<Supplier> }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <label className="block text-sm">
          <span className="text-muted">Nome</span>
          <input name="name" required defaultValue={defaults?.name} className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2" />
        </label>
        <label className="block text-sm">
          <span className="text-muted">Contato</span>
          <input name="contact" defaultValue={defaults?.contact ?? ""} className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2" />
        </label>
      </div>
      <label className="block text-sm">
        <span className="text-muted">Site</span>
        <input name="website" defaultValue={defaults?.website ?? ""} className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2" />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block text-sm">
          <span className="text-muted">Prazo médio (dias)</span>
          <input name="avg_lead_time_days" type="number" defaultValue={defaults?.avg_lead_time_days ?? ""} className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2" />
        </label>
        <label className="block text-sm">
          <span className="text-muted">Custo médio de envio (R$)</span>
          <input name="avg_shipping_cost" type="number" step="0.01" defaultValue={defaults?.avg_shipping_cost ?? ""} className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2" />
        </label>
      </div>
      <label className="block text-sm">
        <span className="text-muted">Observações</span>
        <input name="notes" defaultValue={defaults?.notes ?? ""} className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2" />
      </label>
      <label className="block text-sm">
        <span className="text-muted">Status</span>
        <select name="status" defaultValue={defaults?.status ?? "ativo"} className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2">
          <option value="ativo">Ativo</option>
          <option value="inativo">Inativo</option>
        </select>
      </label>
    </>
  );
}
