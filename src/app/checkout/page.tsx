"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useCart } from "@/lib/cart-context";
import type { PaymentMethod } from "@/lib/payments/provider";

function formatBRL(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

type Step = "endereco" | "resumo" | "pagamento" | "confirmacao";

interface AddressForm {
  recipient_name: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  zip_code: string;
}

const emptyAddress: AddressForm = {
  recipient_name: "",
  street: "",
  number: "",
  complement: "",
  neighborhood: "",
  city: "",
  state: "",
  zip_code: "",
};

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, clear } = useCart();
  const supabase = createClient();

  const [step, setStep] = useState<Step>("endereco");
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [address, setAddress] = useState<AddressForm>(emptyAddress);
  const [couponCode, setCouponCode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("pix");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderResult, setOrderResult] = useState<{ id: string; number: string; total: number } | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        router.push("/login?redirect=/checkout");
        return;
      }
      setCheckingAuth(false);

      // Log checkout_started once, per the funnel (view -> cart -> checkout -> purchase)
      const visitorId =
        document.cookie
          .split("; ")
          .find((row) => row.startsWith("lojasleo_visitor_id="))
          ?.split("=")[1] ?? crypto.randomUUID();
      items.forEach((item) => {
        supabase.rpc("register_analytics_event", {
          p_event_type: "checkout_started",
          p_product_id: item.productId,
          p_visitor_id: visitorId,
        });
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (checkingAuth) {
    return <div className="mx-auto max-w-2xl px-4 py-16 text-center text-muted">Carregando...</div>;
  }

  if (items.length === 0 && !orderResult) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="text-muted">Seu carrinho está vazio.</p>
        <Link href="/loja" className="mt-4 inline-block text-primary hover:underline">
          Voltar para a loja
        </Link>
      </div>
    );
  }

  function isAddressValid() {
    return (
      address.recipient_name.trim() &&
      address.street.trim() &&
      address.number.trim() &&
      address.city.trim() &&
      address.state.trim() &&
      address.zip_code.trim()
    );
  }

  async function handleConfirm() {
    setSubmitting(true);
    setError(null);

    // The server (create_order RPC) is the source of truth for price and
    // stock — this payload is just what the customer intends to buy.
    const { data, error: rpcError } = await supabase.rpc("create_order", {
      p_items: items.map((i) => ({
        product_id: i.productId,
        variant_id: i.variantId,
        quantity: i.quantity,
      })),
      p_address: address,
      p_coupon_code: couponCode || null,
      p_payment_method: paymentMethod,
    });

    setSubmitting(false);

    if (rpcError) {
      setError(rpcError.message);
      return;
    }

    const row = data?.[0];
    if (!row) {
      setError("Não foi possível criar o pedido. Tente novamente.");
      return;
    }

    setOrderResult({ id: row.order_id, number: row.order_number, total: row.total });
    clear();
    setStep("confirmacao");
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 md:px-6">
      <h1 className="font-display text-2xl font-700">Checkout</h1>

      <Steps current={step} />

      {step === "endereco" && (
        <div className="mt-6 space-y-3">
          <Input label="Nome do destinatário" value={address.recipient_name} onChange={(v) => setAddress({ ...address, recipient_name: v })} />
          <div className="grid grid-cols-3 gap-3">
            <Input label="CEP" value={address.zip_code} onChange={(v) => setAddress({ ...address, zip_code: v })} />
            <Input label="Estado" value={address.state} onChange={(v) => setAddress({ ...address, state: v })} />
            <Input label="Cidade" value={address.city} onChange={(v) => setAddress({ ...address, city: v })} />
          </div>
          <Input label="Bairro" value={address.neighborhood} onChange={(v) => setAddress({ ...address, neighborhood: v })} />
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <Input label="Rua" value={address.street} onChange={(v) => setAddress({ ...address, street: v })} />
            </div>
            <Input label="Número" value={address.number} onChange={(v) => setAddress({ ...address, number: v })} />
          </div>
          <Input label="Complemento (opcional)" value={address.complement} onChange={(v) => setAddress({ ...address, complement: v })} />

          <button
            disabled={!isAddressValid()}
            onClick={() => setStep("resumo")}
            className="mt-4 w-full rounded-full bg-primary px-6 py-3 font-medium text-base disabled:opacity-50"
          >
            Continuar
          </button>
        </div>
      )}

      {step === "resumo" && (
        <div className="mt-6 space-y-4">
          <div className="space-y-2 rounded-xl border border-border bg-surface p-4">
            {items.map((item) => (
              <div key={`${item.productId}-${item.variantId ?? "base"}`} className="flex justify-between text-sm">
                <span className="text-muted">{item.quantity}x {item.name}</span>
                <span className="price-tag text-text">{formatBRL(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              placeholder="Cupom de desconto"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              className="flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-between border-t border-border pt-3 font-mono">
            <span className="text-muted">Subtotal</span>
            <span className="text-primary">{formatBRL(subtotal)}</span>
          </div>
          <p className="text-xs text-muted">
            Frete e desconto do cupom (se válido) são calculados na confirmação.
          </p>

          <button
            onClick={() => setStep("pagamento")}
            className="w-full rounded-full bg-primary px-6 py-3 font-medium text-base"
          >
            Continuar para pagamento
          </button>
        </div>
      )}

      {step === "pagamento" && (
        <div className="mt-6 space-y-4">
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="mb-3 text-sm text-muted">Forma de pagamento</p>
            <div className="grid grid-cols-3 gap-2">
              {(["pix", "cartao", "boleto"] as PaymentMethod[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setPaymentMethod(m)}
                  className={`rounded-lg border px-3 py-2 text-sm capitalize ${
                    paymentMethod === m ? "border-primary text-primary" : "border-border text-muted"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <p className="rounded-lg border border-accent/40 bg-accent/10 p-3 text-xs text-muted">
            Modo de teste: nenhum gateway de pagamento está conectado ainda. O
            pedido será criado como &quot;aguardando pagamento&quot; — nenhuma cobrança real é feita.
          </p>

          {error && <p className="text-sm text-danger">{error}</p>}

          <button
            onClick={handleConfirm}
            disabled={submitting}
            className="w-full rounded-full bg-primary px-6 py-3 font-medium text-base disabled:opacity-60"
          >
            {submitting ? "Confirmando..." : "Confirmar pedido"}
          </button>
        </div>
      )}

      {step === "confirmacao" && orderResult && (
        <div className="mt-6 rounded-xl border border-primary/40 bg-surface p-6 text-center">
          <p className="text-success">Pedido confirmado!</p>
          <p className="mt-2 font-mono text-lg text-text">{orderResult.number}</p>
          <p className="mt-1 price-tag text-primary">{formatBRL(orderResult.total)}</p>
          <Link
            href={`/pedido/${orderResult.id}`}
            className="mt-6 inline-block rounded-full bg-primary px-6 py-2.5 font-medium text-base"
          >
            Ver detalhes do pedido
          </Link>
        </div>
      )}
    </div>
  );
}

function Steps({ current }: { current: Step }) {
  const steps: { key: Step; label: string }[] = [
    { key: "endereco", label: "Endereço" },
    { key: "resumo", label: "Resumo" },
    { key: "pagamento", label: "Pagamento" },
    { key: "confirmacao", label: "Confirmação" },
  ];
  return (
    <div className="mt-4 flex gap-2 text-xs">
      {steps.map((s, i) => (
        <span
          key={s.key}
          className={`rounded-full px-3 py-1 ${
            s.key === current ? "bg-primary text-base" : "bg-surface2 text-muted"
          }`}
        >
          {i + 1}. {s.label}
        </span>
      ))}
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block text-sm">
      <span className="text-muted">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2"
      />
    </label>
  );
}
