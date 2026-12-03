"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function setReviewStatus(reviewId: string, status: "publicada" | "oculta") {
  const supabase = await createClient();
  const { error } = await supabase.from("reviews").update({ status }).eq("id", reviewId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/avaliacoes");
}

export async function deleteReview(reviewId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("reviews").delete().eq("id", reviewId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/avaliacoes");
}
