import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function MinhaContaPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirect=/minha-conta");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone, created_at")
    .eq("id", user.id)
    .single();

  return (
    <div className="mx-auto max-w-xl px-4 py-8 md:px-6">
      <h1 className="font-display text-2xl font-700">Minha conta</h1>

      <div className="mt-6 space-y-2 rounded-xl border border-border bg-surface p-4 text-sm">
        <Row label="Nome" value={profile?.full_name ?? "—"} />
        <Row label="E-mail" value={user.email ?? "—"} />
        <Row label="Telefone" value={profile?.phone ?? "—"} />
        <Row
          label="Cliente desde"
          value={
            profile?.created_at
              ? new Date(profile.created_at).toLocaleDateString("pt-BR")
              : "—"
          }
        />
      </div>

      <div className="mt-6 flex flex-col gap-2">
        <Link href="/meus-pedidos" className="text-primary hover:underline">
          Ver meus pedidos →
        </Link>
        <form action="/api/auth/signout" method="post">
          <button className="mt-2 text-sm text-danger hover:underline">Sair da conta</button>
        </form>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-border pb-2 last:border-0">
      <span className="text-muted">{label}</span>
      <span className="text-text">{value}</span>
    </div>
  );
}
