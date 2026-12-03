import { createClient } from "@/lib/supabase/server";
import { SettingsForm } from "./settings-form";

export default async function AdminConfiguracoesPage() {
  const supabase = await createClient();
  const { data: settings } = await supabase.from("settings").select("key, value");

  const values: Record<string, string> = {};
  (settings ?? []).forEach((s) => {
    // jsonb columns come back already deserialized from supabase-js —
    // no need to JSON.parse again. Just coerce to string for the form.
    values[s.key] = s.value === null || s.value === undefined ? "" : String(s.value);
  });

  return (
    <div className="mx-auto max-w-xl px-4 py-8 md:px-6">
      <h1 className="font-display text-2xl font-700">Configurações</h1>
      <p className="mt-1 text-xs text-muted">
        Estes valores nunca ficam fixos no código — tudo é lido da tabela `settings`.
      </p>
      <div className="mt-6">
        <SettingsForm values={values} />
      </div>
    </div>
  );
}
