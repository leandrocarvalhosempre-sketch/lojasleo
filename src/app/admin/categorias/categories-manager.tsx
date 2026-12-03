"use client";

import { useState, useTransition } from "react";
import { createCategory, updateCategory, deleteCategory } from "@/lib/actions/categories";

interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
}

export function CategoriesManager({ initialCategories }: { initialCategories: Category[] }) {
  const [categories, setCategories] = useState(initialCategories);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function handleCreate(formData: FormData) {
    setError(null);
    const result = await createCategory(formData);
    if (result?.error) {
      setError(result.error);
      return;
    }
    setCreating(false);
    window.location.reload();
  }

  async function handleUpdate(id: string, formData: FormData) {
    setError(null);
    const result = await updateCategory(id, formData);
    if (result?.error) {
      setError(result.error);
      return;
    }
    setEditingId(null);
    window.location.reload();
  }

  function handleDelete(id: string) {
    setError(null);
    startTransition(async () => {
      try {
        await deleteCategory(id);
        setCategories((prev) => prev.filter((c) => c.id !== id));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Erro ao excluir categoria.");
      }
    });
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-700">Categorias</h1>
        <button
          onClick={() => setCreating((c) => !c)}
          className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-base"
        >
          {creating ? "Cancelar" : "+ Nova categoria"}
        </button>
      </div>

      {error && <p className="mt-3 text-sm text-danger">{error}</p>}

      {creating && (
        <form action={handleCreate} className="mt-4 space-y-2 rounded-xl border border-border bg-surface p-4">
          <CategoryFields />
          <button className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-base">Criar</button>
        </form>
      )}

      <div className="mt-6 space-y-2">
        {categories.map((c) =>
          editingId === c.id ? (
            <form
              key={c.id}
              action={(fd) => handleUpdate(c.id, fd)}
              className="space-y-2 rounded-xl border border-primary/40 bg-surface p-4"
            >
              <CategoryFields defaults={c} />
              <div className="flex gap-2">
                <button className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-base">Salvar</button>
                <button type="button" onClick={() => setEditingId(null)} className="text-sm text-muted">
                  Cancelar
                </button>
              </div>
            </form>
          ) : (
            <div key={c.id} className="flex items-center justify-between rounded-xl border border-border bg-surface p-4">
              <div>
                <p className="text-text">{c.name}</p>
                <p className="text-xs text-muted">/{c.slug}</p>
              </div>
              <div className="flex gap-3 text-sm">
                <button onClick={() => setEditingId(c.id)} className="text-primary hover:underline">
                  Editar
                </button>
                <button disabled={pending} onClick={() => handleDelete(c.id)} className="text-danger hover:underline">
                  Excluir
                </button>
              </div>
            </div>
          )
        )}
        {categories.length === 0 && <p className="text-muted">Nenhuma categoria cadastrada.</p>}
      </div>
    </div>
  );
}

function CategoryFields({ defaults }: { defaults?: Partial<Category> }) {
  return (
    <>
      <label className="block text-sm">
        <span className="text-muted">Nome</span>
        <input name="name" required defaultValue={defaults?.name} className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2" />
      </label>
      <label className="block text-sm">
        <span className="text-muted">Slug (opcional, gerado do nome se vazio)</span>
        <input name="slug" defaultValue={defaults?.slug} className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2" />
      </label>
      <label className="block text-sm">
        <span className="text-muted">Descrição</span>
        <input name="description" defaultValue={defaults?.description ?? ""} className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2" />
      </label>
    </>
  );
}
