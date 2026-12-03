import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const supabase = await createClient();

  const staticRoutes: MetadataRoute.Sitemap = [
    "", "/loja", "/busca", "/sobre", "/contato", "/faq",
    "/politica-de-privacidade", "/termos", "/trocas-e-devolucoes",
  ].map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
  }));

  const { data: products } = await supabase
    .from("public_products")
    .select("slug, updated_at");

  const { data: categories } = await supabase.from("categories").select("slug");

  const productRoutes: MetadataRoute.Sitemap = (products ?? []).map((p) => ({
    url: `${siteUrl}/produto/${p.slug}`,
    lastModified: new Date(p.updated_at),
    changeFrequency: "weekly",
  }));

  const categoryRoutes: MetadataRoute.Sitemap = (categories ?? []).map((c) => ({
    url: `${siteUrl}/categoria/${c.slug}`,
    changeFrequency: "weekly",
  }));

  return [...staticRoutes, ...productRoutes, ...categoryRoutes];
}
