interface Review {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  author: string;
}

export function ProductReviews({ reviews }: { reviews: Review[] }) {
  return (
    <section className="mt-16 border-t border-border pt-8">
      <h2 className="mb-4 font-display text-xl font-600">Avaliações</h2>

      {reviews.length === 0 ? (
        <p className="text-sm text-muted">
          Este produto ainda não tem avaliações. Avaliações só podem ser feitas por
          quem realmente comprou.
        </p>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <div key={r.id} className="rounded-lg border border-border bg-surface p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-text">{r.author}</span>
                <span className="font-mono text-sm text-primary">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
              </div>
              {r.comment && <p className="mt-2 text-sm text-muted">{r.comment}</p>}
              <p className="mt-1 text-xs text-muted">
                {new Date(r.created_at).toLocaleDateString("pt-BR")}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
