"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

const VISITOR_COOKIE = "lojasleo_visitor_id";

function getOrCreateVisitorId(): string {
  const existing = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${VISITOR_COOKIE}=`))
    ?.split("=")[1];

  if (existing) return existing;

  const id = crypto.randomUUID();
  // 1 year, anonymous identifier only — no personal data. Documented in
  // /politica-de-privacidade for LGPD compliance.
  document.cookie = `${VISITOR_COOKIE}=${id}; max-age=${60 * 60 * 24 * 365}; path=/; samesite=lax`;
  return id;
}

/**
 * Registers a view through the register_product_view() RPC. The database
 * function is the only writer to product_views / products.total_views —
 * this component never increments anything client-side. De-duplication
 * (same visitor + product within N minutes) happens server-side too, so
 * refreshing the page repeatedly does not inflate the count.
 */
export function ViewTracker({ productId }: { productId: string }) {
  useEffect(() => {
    const visitorId = getOrCreateVisitorId();
    const supabase = createClient();

    supabase
      .rpc("register_product_view", {
        p_product_id: productId,
        p_visitor_id: visitorId,
      })
      .then(({ error }) => {
        if (error) console.error("Falha ao registrar visualização:", error.message);
      });
  }, [productId]);

  return null;
}
