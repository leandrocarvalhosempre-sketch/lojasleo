import Link from "next/link";
import Image from "next/image";

export interface ProductCardData {
  slug: string;
  name: string;
  price: number;
  compare_at_price: number | null;
  total_views: number;
  is_demo: boolean;
  image_url?: string | null;
}

function formatBRL(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const discount =
    product.compare_at_price && product.compare_at_price > product.price
      ? Math.round(
          ((product.compare_at_price - product.price) / product.compare_at_price) * 100
        )
      : null;

  return (
    <Link
      href={`/produto/${product.slug}`}
      className="group block overflow-hidden rounded-xl border border-border bg-surface transition hover:border-primary/60"
    >
      <div className="relative aspect-square bg-surface2">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted">Sem imagem</div>
        )}

        {discount !== null && (
          <span className="absolute left-2 top-2 rounded-full bg-accent px-2 py-0.5 font-mono text-xs font-medium text-white">
            -{discount}%
          </span>
        )}

        {/* Signature element: transparent, real view count — never faked */}
        <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-base/80 px-2 py-0.5 font-mono text-[11px] text-muted backdrop-blur">
          <EyeIcon /> {product.total_views.toLocaleString("pt-BR")}
        </span>

        {product.is_demo && (
          <span className="absolute left-2 bottom-2 rounded-full bg-surface2 px-2 py-0.5 text-[10px] text-muted">
            Demonstração
          </span>
        )}
      </div>

      <div className="p-3">
        <p className="line-clamp-2 text-sm text-text">{product.name}</p>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="price-tag text-lg font-medium text-primary">
            {formatBRL(product.price)}
          </span>
          {product.compare_at_price && (
            <span className="price-tag text-xs text-muted line-through">
              {formatBRL(product.compare_at_price)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

function EyeIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
