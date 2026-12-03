import { createClient } from "@/lib/supabase/server";

export default async function AdminLogsPage() {
  const supabase = await createClient();
  const { data: logs } = await supabase
    .from("admin_logs")
    .select("id, action, details, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div className="px-4 py-8 md:px-6">
      <h1 className="font-display text-2xl font-700">Logs administrativos</h1>

      <div className="mt-6 space-y-2">
        {(logs ?? []).map((log) => (
          <div key={log.id} className="rounded-lg border border-border bg-surface p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-text">{log.action}</span>
              <span className="text-xs text-muted">{new Date(log.created_at).toLocaleString("pt-BR")}</span>
            </div>
            {log.details && (
              <pre className="mt-1 overflow-x-auto font-mono text-xs text-muted">
                {JSON.stringify(log.details, null, 2)}
              </pre>
            )}
          </div>
        ))}
        {(!logs || logs.length === 0) && <p className="text-muted">Nenhum log registrado ainda.</p>}
      </div>
    </div>
  );
}
