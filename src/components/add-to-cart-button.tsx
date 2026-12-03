"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useCart } from "@/lib/cart-context";

export function AddToCartButton({
  productId,
  productName,
  slug,
  price,
  imageUrl,
}: {
  productId: string;
  productName: string;
  slug: string;
  price: number;
  imageUrl: string | null;
}) {
  const router = useRouter();
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  async function logAddToCart() {
    const supabase = createClient();
    const visitorId =
      document.cookie
        .split("; ")
        .find((row) => row.startsWith("lojasleo_visitor_id="))
        ?.split("=")[1] ?? crypto.randomUUID();

    await supabase.rpc("register_analytics_event", {
      p_event_type: "add_to_cart",
      p_product_id: productId,
      p_visitor_id: visitorId,
      p_metadata: { product_name: productName },
    });
  }

  async function handleAddToCart() {
    addItem({ productId, variantId: null, slug, name: productName, price, imageUrl });
    await logAddToCart();
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  async function handleBuyNow() {
    addItem({ productId, variantId: null, slug, name: productName, price, imageUrl });
    await logAddToCart();
    router.push("/checkout");
  }

  return (
    <div className="space-y-2">
      <button
        onClick={handleBuyNow}
        className="w-full rounded-full bg-primary px-6 py-3 font-medium text-base hover:bg-primaryDark"
      >
        Comprar agora
      </button>
      <button
        onClick={handleAddToCart}
        className="w-full rounded-full border border-primary px-6 py-3 font-medium text-primary hover:bg-primary hover:text-base"
      >
        {added ? "Adicionado âœ“" : "Adicionar ao carrinho"}
      </button>
    </div>
  );
}
