"use client";

import { useState, useTransition } from "react";
import { calcularPreco, simularMargens, PricingInput } from "@/lib/pricing";
import { applyPriceToProduct } from "@/lib/actions/pricing";

const initial: PricingInput = {
  custoProduto: 20,
  frete: 8,
  embalagem: 2,
  outrasDespesas: 0,
  taxaGateway: 4.99,
  percentualImposto: 6,
  comissao: 0,
  custoPublicidade: 0,
  margemDesejada: 30,
};

function formatBRL(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function CalculatorClient({
  products,
}: {
  products?: { id: string; name: string }[];
}) {
  const [input, setInput] = useState<PricingInput>(initial);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [applyMsg, setApplyMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const resultado = calcularPreco(input);
  const simulacoes = simularMargens(input, [10, 20, 30, 40, 50]);

  function update(field: keyof PricingInput, value: string) {
    setInput((prev) => ({ ...prev, [field]: Number(value) || 0 }));
  }

  function handleApply() {
    if (!resultado.valido) return;
    setApplyMsg(null);
    startTransition(async () => {
      try {
        await applyPriceToProduct(selectedProductId, resultado.precoRecomendado, input.custoProduto);
        setApplyMsg("Preço aplicado ao produto com sucesso.");
      } catch (e) {
        setApplyMsg(e instanceof Error ? e.message : "Erro ao aplicar preço.");
      }
    });
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">
      <h1 className="font-display text-2xl font-700">Calculadora de preço</h1>
      <p className="mt-1 text-sm text-muted">
        A mesma fórmula é usada aqui e no backend ao salvar um produto —
        nunca há divergência entre o que você vê e o que é cobrado.
      </p>

      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <div className="space-y-4 rounded-xl border border-border bg-surface p-6">
          <Field label="Custo do produto (R$)" value={input.custoProduto} onChange={(v) => update("custoProduto", v)} />
          <Field label="Frete (R$)" value={input.frete} onChange={(v) => update("frete", v)} />
          <Field label="Embalagem (R$)" value={input.embalagem} onChange={(v) => update("embalagem", v)} />
          <Field label="Outras despesas (R$)" value={input.outrasDespesas} onChange={(v) => update("outrasDespesas", v)} />
          <Field label="Taxa do gateway (%)" value={input.taxaGateway} onChange={(v) => update("taxaGateway", v)} />
          <Field label="Imposto (%)" value={input.percentualImposto} onChange={(v) => update("percentualImposto", v)} />
          <Field label="Comissão (%)" value={input.comissao} onChange={(v) => update("comissao", v)} />
          <Field label="Publicidade (%)" value={input.custoPublicidade} onChange={(v) => update("custoPublicidade", v)} />
          <Field label="Margem de lucro desejada (%)" value={input.margemDesejada} onChange={(v) => update("margemDesejada", v)} highlight />
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-border bg-surface p-6">
            {resultado.valido ? (
              <div className="space-y-2 font-mono text-sm">
                <ResultRow label="Custos fixos" value={formatBRL(resultado.custosFixos)} />
                <ResultRow label="Custos percentuais" value={`${(resultado.custosPercentuaisTotal * 100).toFixed(2)}%`} />
                <ResultRow label="Preço mínimo (margem 0%)" value={formatBRL(resultado.precoMinimo)} />
                <ResultRow label="Preço recomendado" value={formatBRL(resultado.precoRecomendado)} big />
                <ResultRow label="Lucro bruto" value={formatBRL(resultado.lucroBruto)} />
                <ResultRow label="Lucro líquido estimado" value={formatBRL(resultado.lucroLiquido)} />
                <ResultRow label="Margem real" value={`${resultado.margemPercentualReal.toFixed(2)}%`} />
                <ResultRow label="Markup" value={`${resultado.markup.toFixed(2)}x`} />
              </div>
            ) : (
              <p className="text-sm text-danger">{resultado.erro}</p>
            )}
          </div>

          {products && products.length > 0 && (
            <div className="rounded-xl border border-border bg-surface p-6">
              <p className="mb-2 text-sm text-muted">Aplicar preço a um produto existente</p>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full rounded-lg border border-border bg-base px-3 py-2 text-sm"
              >
                <option value="">Selecione um produto</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <button
                disabled={!selectedProductId || !resultado.valido || pending}
                onClick={handleApply}
                className="mt-3 w-full rounded-full bg-primary px-4 py-2 text-sm font-medium text-base disabled:opacity-50"
              >
                {pending ? "Aplicando..." : "Aplicar preço ao produto"}
              </button>
              {applyMsg && (
                <p className={`mt-2 text-sm ${applyMsg.includes("sucesso") ? "text-success" : "text-danger"}`}>
                  {applyMsg}
                </p>
              )}
            </div>
          )}

          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface2 text-muted">
                <tr>
                  <th className="px-4 py-2 font-normal">Margem</th>
                  <th className="px-4 py-2 font-normal">Preço</th>
                  <th className="px-4 py-2 font-normal">Lucro estimado</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {simulacoes.map((s) => (
                  <tr key={s.margem} className="border-t border-border">
                    <td className="px-4 py-2">{s.margem}%</td>
                    <td className="px-4 py-2 text-primary">
                      {s.valido ? formatBRL(s.precoRecomendado) : "—"}
                    </td>
                    <td className="px-4 py-2">{s.valido ? formatBRL(s.lucroLiquido) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  highlight,
}: {
  label: string;
  value: number;
  onChange: (v: string) => void;
  highlight?: boolean;
}) {
  return (
    <label className="block text-sm">
      <span className={highlight ? "text-primary" : "text-muted"}>{label}</span>
      <input
        type="number"
        step="0.01"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border border-border bg-base px-3 py-2 font-mono text-text"
      />
    </label>
  );
}

function ResultRow({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <div className="flex items-baseline justify-between border-b border-border pb-2 last:border-0">
      <span className="text-muted">{label}</span>
      <span className={big ? "text-xl text-primary" : "text-text"}>{value}</span>
    </div>
  );
}
