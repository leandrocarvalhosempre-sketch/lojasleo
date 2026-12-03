"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function applyPriceToProduct(productId: string, price: number, cost: number) {
  const supabase = await createClient();
  if (!productId) throw new Error("Selecione um produto.");
  if (price <= 0) throw new Error("Preço inválido.");

  // RLS (products_admin_write) still gates this — a non-admin session
  // calling this action directly would be rejected by Postgres.
  const { error } = await supabase.from("products").update({ price, cost }).eq("id", productId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/produtos");
  revalidatePath(`/admin/produtos/${productId}/editar`);
}
