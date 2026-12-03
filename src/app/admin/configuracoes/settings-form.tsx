"use client";

import { useState } from "react";
import { updateSettings } from "@/lib/actions/settings";

export function SettingsForm({ values }: { values: Record<string, string> }) {
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(formData: FormData) {
    setSaving(true);
    setError(null);
    setSaved(false);
    const result = await updateSettings(formData);
    setSaving(false);
    if (result?.error) return setError(result.error);
    setSaved(true);
  }

  return (
    <form action={handleSubmit} className="space-y-4 rounded-xl border border-border bg-surface p-4">
      <Field label="Nome da loja" name="store_name" defaultValue={values.store_name} />
      <Field label="E-mail de contato" name="store_email" defaultValue={values.store_email} />
      <Field label="WhatsApp (somente números, com DDI)" name="whatsapp_number" defaultValue={values.whatsapp_number} placeholder="5511999999999" />
      <Field label="Instagram" name="store_social_instagram" defaultValue={values.store_social_instagram} />
      <Field label="Facebook" name="store_social_facebook" defaultValue={values.store_social_facebook} />
      <Field label="TikTok" name="store_social_tiktok" defaultValue={values.store_social_tiktok} />
      <Field label="Frete fixo (R$)" name="shipping_flat_rate" defaultValue={values.shipping_flat_rate} placeholder="0" />
      <Field label="Frete grátis a partir de (R$, 0 = desativado)" name="free_shipping_threshold" defaultValue={values.free_shipping_threshold} placeholder="0" />
      <Field label="Endereço comercial (opcional)" name="store_address" defaultValue={values.store_address} />
      <Field label="Mensagem de atendimento" name="store_service_message" defaultValue={values.store_service_message} />

      {error && <p className="text-sm text-danger">{error}</p>}
      {saved && <p className="text-sm text-success">Configurações salvas.</p>}

      <button disabled={saving} className="rounded-full bg-primary px-6 py-2.5 font-medium text-base disabled:opacity-60">
        {saving ? "Salvando..." : "Salvar configurações"}
      </button>
    </form>
  );
}

function Field({ label, name, defaultValue, placeholder }: { label: string; name: string; defaultValue: string; placeholder?: string }) {
  return (
    <label className="block text-sm">
      <span className="text-muted">{label}</span>
      <input name={name} defaultValue={defaultValue} placeholder={placeholder} className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2" />
    </label>
  );
}
