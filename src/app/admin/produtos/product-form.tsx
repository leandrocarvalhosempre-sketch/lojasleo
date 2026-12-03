"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export interface ProductFormValues {
  id?: string;
  name: string;
  slug: string;
  sku: string;
  short_description: string;
  description: string;
  category_id: string;
  brand: string;
  supplier_id: string;
  cost: number;
  price: number;
  compare_at_price: number | null;
  stock: number;
  status: string;
  weight_kg: number | null;
  shipping_days: number | null;
}

export function ProductForm({
  initial,
  categories,
  suppliers,
  action,
}: {
  initial: ProductFormValues;
  categories: { id: string; name: string }[];
  suppliers: { id: string; name: string }[];
  action: (formData: FormData) => Promise<{ error?: string; success?: boolean } | void>;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  async function handleSubmit(formData: FormData) {
    setSaving(true);
    setError(null);
    const result = await action(formData);
    setSaving(false);
    if (result?.error) {
      setError(result.error);
      return;
    }
    if (result?.success) {
      setSavedAt(Date.now());
      router.refresh();
    }
  }

  return (
    <form action={handleSubmit} className="space-y-6">
      <fieldset className="space-y-3 rounded-xl border border-border bg-surface p-4">
        <legend className="px-1 text-sm text-muted">Informações básicas</legend>
        <Field label="Nome" name="name" defaultValue={initial.name} required />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Slug" name="slug" defaultValue={initial.slug} placeholder="gerado automaticamente se vazio" />
          <Field label="SKU" name="sku" defaultValue={initial.sku} />
        </div>
        <Field label="Descrição curta" name="short_description" defaultValue={initial.short_description} />
        <TextArea label="Descrição completa" name="description" defaultValue={initial.description} />
      </fieldset>

      <fieldset className="space-y-3 rounded-xl border border-border bg-surface p-4">
        <legend className="px-1 text-sm text-muted">Categoria, marca e fornecedor</legend>
        <div className="grid grid-cols-2 gap-3">
          <Select label="Categoria" name="category_id" defaultValue={initial.category_id}>
            <option value="">Sem categoria</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
          <Field label="Marca" name="brand" defaultValue={initial.brand} />
        </div>
        <Select label="Fornecedor (dado interno, nunca exibido ao cliente)" name="supplier_id" defaultValue={initial.supplier_id}>
          <option value="">Sem fornecedor</option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </Select>
      </fieldset>

      <fieldset className="space-y-3 rounded-xl border border-border bg-surface p-4">
        <legend className="px-1 text-sm text-muted">Preço e estoque</legend>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Custo (interno, nunca exibido)" name="cost" type="number" step="0.01" defaultValue={initial.cost} />
          <Field label="Preço de venda" name="price" type="number" step="0.01" defaultValue={initial.price} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Preço anterior (opcional)" name="compare_at_price" type="number" step="0.01" defaultValue={initial.compare_at_price ?? ""} />
          <Field label="Estoque" name="stock" type="number" defaultValue={initial.stock} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Peso (kg)" name="weight_kg" type="number" step="0.01" defaultValue={initial.weight_kg ?? ""} />
          <Field label="Prazo de envio (dias)" name="shipping_days" type="number" defaultValue={initial.shipping_days ?? ""} />
        </div>
        <Select label="Status" name="status" defaultValue={initial.status}>
          <option value="rascunho">Rascunho</option>
          <option value="ativo">Ativo</option>
          <option value="inativo">Inativo</option>
        </Select>
      </fieldset>

      {error && <p className="text-sm text-danger">{error}</p>}
      {savedAt && <p className="text-sm text-success">Salvo com sucesso.</p>}

      <button
        disabled={saving}
        className="rounded-full bg-primary px-6 py-2.5 font-medium text-base disabled:opacity-60"
      >
        {saving ? "Salvando..." : "Salvar produto"}
      </button>
    </form>
  );
}

function Field({
  label,
  name,
  defaultValue,
  type = "text",
  step,
  required,
  placeholder,
}: {
  label: string;
  name: string;
  defaultValue: string | number;
  type?: string;
  step?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="text-muted">{label}</span>
      <input
        name={name}
        type={type}
        step={step}
        required={required}
        placeholder={placeholder}
        defaultValue={defaultValue}
        className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2"
      />
    </label>
  );
}

function TextArea({ label, name, defaultValue }: { label: string; name: string; defaultValue: string }) {
  return (
    <label className="block text-sm">
      <span className="text-muted">{label}</span>
      <textarea
        name={name}
        defaultValue={defaultValue}
        rows={4}
        className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2"
      />
    </label>
  );
}

function Select({
  label,
  name,
  defaultValue,
  children,
}: {
  label: string;
  name: string;
  defaultValue: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm">
      <span className="text-muted">{label}</span>
      <select name={name} defaultValue={defaultValue} className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2">
        {children}
      </select>
    </label>
  );
}
