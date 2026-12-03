"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleProductStatus, duplicateProduct, deleteProduct } from "@/lib/actions/products";

export function ProductRowActions({ productId, status }: { productId: string; status: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  return (
    <div className="flex items-center gap-2 text-xs">
      <button
        disabled={pending}
        onClick={() => startTransition(() => toggleProductStatus(productId, status))}
        className="text-muted hover:text-primary"
      >
        {status === "ativo" ? "Desativar" : "Ativar"}
      </button>
      <button
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const newId = await duplicateProduct(productId);
            router.push(`/admin/produtos/${newId}/editar`);
          })
        }
        className="text-muted hover:text-primary"
      >
        Duplicar
      </button>
      {confirmingDelete ? (
        <span className="flex items-center gap-1">
          <button
            disabled={pending}
            onClick={() => startTransition(() => deleteProduct(productId))}
            className="text-danger"
          >
            Confirmar
          </button>
          <button onClick={() => setConfirmingDelete(false)} className="text-muted">
            Cancelar
          </button>
        </span>
      ) : (
        <button onClick={() => setConfirmingDelete(true)} className="text-danger hover:underline">
          Excluir
        </button>
      )}
    </div>
  );
}
