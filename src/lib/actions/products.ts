"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface ProductFormState {
  error?: string;
}

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// Every mutation below runs through the server-side Supabase client, which
// still enforces RLS (products_admin_write policy = is_admin()). A
// non-admin calling these directly would be rejected by Postgres itself,
// not just by a UI check.

export async function createProduct(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const name = String(formData.get("name") ?? "").trim();
  const slugInput = String(formData.get("slug") ?? "").trim();
  const slug = slugInput ? slugify(slugInput) : slugify(name);

  const payload = {
    name,
    slug,
    sku: String(formData.get("sku") ?? "") || null,
    short_description: String(formData.get("short_description") ?? "") || null,
    description: String(formData.get("description") ?? "") || null,
    category_id: String(formData.get("category_id") ?? "") || null,
    brand: String(formData.get("brand") ?? "") || null,
    supplier_id: String(formData.get("supplier_id") ?? "") || null,
    cost: Number(formData.get("cost") ?? 0),
    price: Number(formData.get("price") ?? 0),
    compare_at_price: formData.get("compare_at_price")
      ? Number(formData.get("compare_at_price"))
      : null,
    stock: Number(formData.get("stock") ?? 0),
    status: String(formData.get("status") ?? "rascunho"),
    weight_kg: formData.get("weight_kg") ? Number(formData.get("weight_kg")) : null,
    shipping_days: formData.get("shipping_days") ? Number(formData.get("shipping_days")) : null,
  };

  if (!payload.name || payload.price < 0 || payload.cost < 0) {
    return { error: "Nome, preço e custo são obrigatórios e não podem ser negativos." };
  }

  const { data, error } = await supabase.from("products").insert(payload).select("id").single();

  if (error) return { error: error.message };

  revalidatePath("/admin/produtos");
  redirect(`/admin/produtos/${data.id}/editar`);
}

export async function updateProduct(productId: string, formData: FormData) {
  const supabase = await createClient();

  const name = String(formData.get("name") ?? "").trim();
  const slugInput = String(formData.get("slug") ?? "").trim();

  const payload = {
    name,
    slug: slugInput ? slugify(slugInput) : slugify(name),
    sku: String(formData.get("sku") ?? "") || null,
    short_description: String(formData.get("short_description") ?? "") || null,
    description: String(formData.get("description") ?? "") || null,
    category_id: String(formData.get("category_id") ?? "") || null,
    brand: String(formData.get("brand") ?? "") || null,
    supplier_id: String(formData.get("supplier_id") ?? "") || null,
    cost: Number(formData.get("cost") ?? 0),
    price: Number(formData.get("price") ?? 0),
    compare_at_price: formData.get("compare_at_price")
      ? Number(formData.get("compare_at_price"))
      : null,
    stock: Number(formData.get("stock") ?? 0),
    status: String(formData.get("status") ?? "rascunho"),
    weight_kg: formData.get("weight_kg") ? Number(formData.get("weight_kg")) : null,
    shipping_days: formData.get("shipping_days") ? Number(formData.get("shipping_days")) : null,
  };

  if (!payload.name || payload.price < 0 || payload.cost < 0) {
    return { error: "Nome, preço e custo são obrigatórios e não podem ser negativos." };
  }

  const { error } = await supabase.from("products").update(payload).eq("id", productId);
  if (error) return { error: error.message };

  revalidatePath("/admin/produtos");
  revalidatePath(`/admin/produtos/${productId}/editar`);
  return { success: true };
}

export async function deleteProduct(productId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("products").delete().eq("id", productId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/produtos");
}

export async function toggleProductStatus(productId: string, currentStatus: string) {
  const supabase = await createClient();
  const nextStatus = currentStatus === "ativo" ? "inativo" : "ativo";
  const { error } = await supabase
    .from("products")
    .update({ status: nextStatus })
    .eq("id", productId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/produtos");
}

export async function duplicateProduct(productId: string) {
  const supabase = await createClient();
  const { data: original, error: fetchError } = await supabase
    .from("products")
    .select("*")
    .eq("id", productId)
    .single();

  if (fetchError || !original) throw new Error(fetchError?.message ?? "Produto não encontrado");

  const { id: _id, created_at: _c, updated_at: _u, total_views: _v, slug, sku, ...rest } = original;
  void _id; void _c; void _u; void _v;

  const { data: copy, error } = await supabase
    .from("products")
    .insert({
      ...rest,
      slug: `${slug}-copia-${Date.now().toString(36)}`,
      sku: sku ? `${sku}-COPY` : null,
      status: "rascunho",
      total_views: 0,
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  revalidatePath("/admin/produtos");
  return copy.id;
}

export async function deleteProductImage(imageId: string, productId: string) {
  const supabase = await createClient();

  const { data: image } = await supabase
    .from("product_images")
    .select("url")
    .eq("id", imageId)
    .single();

  const { error } = await supabase.from("product_images").delete().eq("id", imageId);
  if (error) throw new Error(error.message);

  if (image?.url) {
    const path = image.url.split("/product-images/")[1];
    if (path) await supabase.storage.from("product-images").remove([path]);
  }

  revalidatePath(`/admin/produtos/${productId}/editar`);
}

export async function reorderProductImage(imageId: string, productId: string, position: number) {
  const supabase = await createClient();
  const { error } = await supabase.from("product_images").update({ position }).eq("id", imageId);
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/produtos/${productId}/editar`);
}
