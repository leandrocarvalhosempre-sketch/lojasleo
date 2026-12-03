import { createClient } from "@/lib/supabase/server";
import { WhatsAppButton } from "@/components/whatsapp-button";

export const metadata = { title: "Contato" };

export default async function ContatoPage() {
  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("settings")
    .select("key, value")
    .in("key", ["whatsapp_number", "store_email"]);

  const map = Object.fromEntries((settings ?? []).map((s) => [s.key, s.value]));
  const whatsapp = map.whatsapp_number as string | undefined;
  const email = (map.store_email as string) ?? "contato@lojasleo.com.br";

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 md:px-6">
      <h1 className="font-display text-2xl font-700">Contato</h1>
      <p className="mt-2 text-muted">
        Prefere falar por e-mail? Escreva para{" "}
        <a href={`mailto:${email}`} className="text-primary hover:underline">{email}</a>.
      </p>
      {whatsapp && (
        <div className="mt-6">
          <WhatsAppButton number={whatsapp} />
        </div>
      )}
    </div>
  );
}
