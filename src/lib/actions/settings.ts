"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const KEYS = [
  "store_name",
  "store_email",
  "whatsapp_number",
  "store_social_instagram",
  "store_social_facebook",
  "store_social_tiktok",
  "shipping_flat_rate",
  "free_shipping_threshold",
  "store_address",
  "store_service_message",
] as const;

export async function updateSettings(formData: FormData) {
  const supabase = await createClient();

  const rows = KEYS.map((key) => ({
    key,
    // jsonb: supabase-js já serializa, então enviamos a string pura
    value: String(formData.get(key) ?? ""),
  }));

  // Upsert one by one — settings table has `key` as primary key, RLS
  // (settings_admin_write = is_admin()) is what actually protects this.
  for (const row of rows) {
    const { error } = await supabase.from("settings").upsert(row);
    if (error) return { error: error.message };
  }

  revalidatePath("/admin/configuracoes");
  revalidatePath("/contato");
  revalidatePath("/produto", "layout");
  return { success: true };
}
