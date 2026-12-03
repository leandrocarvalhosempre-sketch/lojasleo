"use client";

import { useTransition } from "react";
import { setReviewStatus, deleteReview } from "@/lib/actions/reviews";

interface Review {
  id: string;
  rating: number;
  comment: string | null;
  status: string;
  created_at: string;
  product_name: string;
  author: string;
}

export function ReviewsModerationList({ reviews }: { reviews: Review[] }) {
  const [pending, startTransition] = useTransition();

  if (reviews.length === 0) {
    return <p className="mt-6 text-muted">Nenhuma avaliação registrada ainda.</p>;
  }

  return (
    <div className="mt-6 space-y-3">
      {reviews.map((r) => (
        <div key={r.id} className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-text">{r.product_name}</p>
              <p className="text-xs text-muted">{r.author} · {new Date(r.created_at).toLocaleDateString("pt-BR")}</p>
            </div>
            <span className="font-mono text-sm text-primary">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
          </div>
          {r.comment && <p className="mt-2 text-sm text-muted">{r.comment}</p>}
          <div className="mt-3 flex items-center gap-3 text-xs">
            <span className={`rounded-full px-2 py-0.5 ${r.status === "publicada" ? "bg-success/20 text-success" : "bg-surface2 text-muted"}`}>
              {r.status}
            </span>
            <button
              disabled={pending}
              onClick={() => startTransition(() => setReviewStatus(r.id, r.status === "publicada" ? "oculta" : "publicada"))}
              className="text-primary hover:underline"
            >
              {r.status === "publicada" ? "Ocultar" : "Publicar"}
            </button>
            <button
              disabled={pending}
              onClick={() => startTransition(() => deleteReview(r.id))}
              className="text-danger hover:underline"
            >
              Excluir
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
