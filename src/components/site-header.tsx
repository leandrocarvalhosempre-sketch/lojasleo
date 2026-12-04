"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart-context";

export function SiteHeader() {
  const { count } = useCart();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-base/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 md:px-6">
        <Link href="/" className="font-display text-xl font-700 tracking-tight text-text">
          LOJAS<span className="text-primary">LEO</span>
        </Link>

        <nav className="hidden flex-1 items-center gap-6 font-body text-sm text-muted md:flex">
          <Link href="/loja" className="hover:text-text">Loja</Link>
          <Link href="/busca" className="hover:text-text">Buscar</Link>
          <Link href="/sobre" className="hover:text-text">Sobre</Link>
          <Link href="/contato" className="hover:text-text">Contato</Link>
        </nav>

        <div className="ml-auto flex items-center gap-3 text-sm">
          <Link
            href="/minha-conta"
            className="hidden rounded-full border border-border px-3 py-1.5 text-text hover:border-primary hover:text-primary md:inline-block"
          >
            Minha conta
          </Link>
          <Link
            href="/carrinho"
            className="relative rounded-full bg-primary px-4 py-1.5 font-medium text-base hover:bg-primaryDark"
          >
            Carrinho
            {count > 0 && (
              <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-accent font-mono text-[11px] text-white">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
