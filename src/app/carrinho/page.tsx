"use client";

import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/lib/cart-context";

function formatBRL(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default function CarrinhoPage() {
  const { items, updateQuantity, removeItem, subtotal } = useCart();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-700">Seu carrinho</h1>
        <p className="mt-2 text-muted">Seu carrinho está vazio.</p>
        <Link
          href="/loja"
          className="mt-6 inline-block rounded-full bg-primary px-6 py-2.5 font-medium text-base"
        >
          Ver produtos
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:px-6">
      <h1 className="font-display text-2xl font-700">Seu carrinho</h1>

      <div className="mt-6 space-y-3">
        {items.map((item) => (
          <div
            key={`${item.productId}-${item.variantId ?? "base"}`}
            className="flex items-center gap-4 rounded-xl border border-border bg-surface p-3"
          >
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-surface2">
              {item.imageUrl && (
                <Image src={item.imageUrl} alt={item.name} fill className="object-cover" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <Link href={`/produto/${item.slug}`} className="line-clamp-1 text-sm text-text hover:text-primary">
                {item.name}
              </Link>
              <p className="price-tag text-sm text-primary">{formatBRL(item.price)}</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => updateQuantity(item.productId, item.variantId, item.quantity - 1)}
                className="h-8 w-8 rounded-full border border-border text-text hover:border-primary"
                aria-label="Diminuir quantidade"
              >
                −
              </button>
              <span className="w-6 text-center font-mono text-sm">{item.quantity}</span>
              <button
                onClick={() => updateQuantity(item.productId, item.variantId, item.quantity + 1)}
                className="h-8 w-8 rounded-full border border-border text-text hover:border-primary"
                aria-label="Aumentar quantidade"
              >
                +
              </button>
            </div>

            <button
              onClick={() => removeItem(item.productId, item.variantId)}
              className="text-xs text-danger hover:underline"
            >
              Remover
            </button>
          </div>
        ))}
      </div>

      <div className="mt-8 flex items-center justify-between rounded-xl border border-border bg-surface p-4">
        <span className="text-muted">Subtotal</span>
        <span className="price-tag text-xl text-primary">{formatBRL(subtotal)}</span>
      </div>
      <p className="mt-2 text-xs text-muted">
        Frete e cupom são calculados no checkout. Preço e estoque são conferidos
        novamente antes da confirmação do pedido.
      </p>

      <Link
        href="/checkout"
        className="mt-6 block rounded-full bg-primary px-6 py-3 text-center font-medium text-base hover:bg-primaryDark"
      >
        Ir para o checkout
      </Link>
    </div>
  );
}
