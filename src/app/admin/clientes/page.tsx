import { createClient } from "@/lib/supabase/server";

function formatBRL(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default async function AdminClientesPage() {
  const supabase = await createClient();
  const { data: customers, error } = await supabase.rpc("admin_customer_summary");

  return (
    <div className="px-4 py-8 md:px-6">
      <h1 className="font-display text-2xl font-700">Clientes</h1>

      {error && <p className="mt-4 text-sm text-danger">Erro ao carregar clientes: {error.message}</p>}

      <div className="mt-6 overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-surface2 text-muted">
            <tr>
              <th className="px-4 py-2 font-normal">Nome</th>
              <th className="px-4 py-2 font-normal">E-mail</th>
              <th className="px-4 py-2 font-normal">Telefone</th>
              <th className="px-4 py-2 font-normal">Cadastro</th>
              <th className="px-4 py-2 font-normal">Pedidos</th>
              <th className="px-4 py-2 font-normal">Total gasto</th>
            </tr>
          </thead>
          <tbody>
            {(customers ?? []).map((c: { user_id: string; full_name: string | null; email: string; phone: string | null; created_at: string; order_count: number; total_spent: number }) => (
              <tr key={c.user_id} className="border-t border-border">
                <td className="px-4 py-2 text-text">{c.full_name ?? "—"}</td>
                <td className="px-4 py-2 text-muted">{c.email}</td>
                <td className="px-4 py-2 text-muted">{c.phone ?? "—"}</td>
                <td className="px-4 py-2 text-muted">{new Date(c.created_at).toLocaleDateString("pt-BR")}</td>
                <td className="px-4 py-2 font-mono text-text">{c.order_count}</td>
                <td className="px-4 py-2 font-mono text-primary">{formatBRL(c.total_spent)}</td>
              </tr>
            ))}
            {(!customers || customers.length === 0) && !error && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-muted">Nenhum cliente cadastrado ainda.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
