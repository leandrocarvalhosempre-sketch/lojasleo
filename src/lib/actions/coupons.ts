"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createCoupon(formData: FormData) {
  const supabase = await createClient();
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  if (!code) return { error: "Código é obrigatório." };

  const { error } = await supabase.from("coupons").insert({
    code,
    discount_type: String(formData.get("discount_type") ?? "percent"),
    discount_value: Number(formData.get("discount_value") ?? 0),
    min_order_value: Number(formData.get("min_order_value") ?? 0),
    max_uses: formData.get("max_uses") ? Number(formData.get("max_uses")) : null,
    valid_until: formData.get("valid_until") ? String(formData.get("valid_until")) : null,
    active: formData.get("active") === "on",
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/cupons");
  return { success: true };
}

export async function toggleCouponActive(id: string, active: boolean) {
  const supabase = await createClient();
  const { error } = await supabase.from("coupons").update({ active: !active }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/cupons");
}

export async function deleteCoupon(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("coupons").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/cupons");
}
