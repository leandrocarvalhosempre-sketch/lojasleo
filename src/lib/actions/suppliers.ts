"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createSupplier(formData: FormData) {
  const supabase = await createClient();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Nome é obrigatório." };

  const { error } = await supabase.from("suppliers").insert({
    name,
    contact: String(formData.get("contact") ?? "") || null,
    website: String(formData.get("website") ?? "") || null,
    notes: String(formData.get("notes") ?? "") || null,
    avg_lead_time_days: formData.get("avg_lead_time_days") ? Number(formData.get("avg_lead_time_days")) : null,
    avg_shipping_cost: formData.get("avg_shipping_cost") ? Number(formData.get("avg_shipping_cost")) : null,
    status: String(formData.get("status") ?? "ativo"),
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/fornecedores");
  return { success: true };
}

export async function updateSupplier(id: string, formData: FormData) {
  const supabase = await createClient();
  const name = String(formData.get("name") ?? "").trim();
  const { error } = await supabase.from("suppliers").update({
    name,
    contact: String(formData.get("contact") ?? "") || null,
    website: String(formData.get("website") ?? "") || null,
    notes: String(formData.get("notes") ?? "") || null,
    avg_lead_time_days: formData.get("avg_lead_time_days") ? Number(formData.get("avg_lead_time_days")) : null,
    avg_shipping_cost: formData.get("avg_shipping_cost") ? Number(formData.get("avg_shipping_cost")) : null,
    status: String(formData.get("status") ?? "ativo"),
  }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/fornecedores");
  return { success: true };
}

export async function deleteSupplier(id: string) {
  const supabase = await createClient();

  const { count } = await supabase
    .from("products")
    .select("*", { count: "exact", head: true })
    .eq("supplier_id", id);

  if (count && count > 0) {
    throw new Error(`Não é possível excluir: ${count} produto(s) usam este fornecedor.`);
  }

  const { error } = await supabase.from("suppliers").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/fornecedores");
}
