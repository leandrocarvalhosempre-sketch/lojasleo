/**
 * LOJASLEO — Camada de pagamento
 *
 * Nenhum gateway real está integrado ainda. Esta interface existe para que,
 * quando um gateway (Pix/cartão/boleto) for contratado, baste implementar
 * `PaymentProvider` sem tocar no restante do checkout.
 *
 * IMPORTANTE: o provider de desenvolvimento NUNCA deve ser usado em
 * produção — ele não confirma pagamento real nenhum. Ele existe só para
 * que o fluxo de pedido possa ser testado de ponta a ponta antes de
 * contratar um gateway.
 */

export type PaymentMethod = "pix" | "cartao" | "boleto";

export interface PaymentIntentResult {
  status: "pendente" | "aprovado" | "recusado";
  providerReference: string | null;
  /** Instruções para o cliente (ex: copia-e-cola do Pix, linha digitável do boleto) */
  instructions?: string;
}

export interface PaymentProvider {
  readonly name: string;
  createPaymentIntent(input: {
    orderId: string;
    amount: number;
    method: PaymentMethod;
  }): Promise<PaymentIntentResult>;
}

/**
 * Provider de desenvolvimento/teste. Deixa o pedido como "aguardando
 * pagamento" — nunca afirma aprovação sem confirmação real de um gateway.
 * Trocar por uma implementação real (ex: Mercado Pago, Pagar.me, Stripe)
 * quando um gateway for contratado, mantendo a mesma interface.
 */
export class DevPaymentProvider implements PaymentProvider {
  readonly name = "dev-sandbox";

  async createPaymentIntent({
    method,
  }: {
    orderId: string;
    amount: number;
    method: PaymentMethod;
  }): Promise<PaymentIntentResult> {
    const instructions =
      method === "pix"
        ? "Modo de teste: nenhum Pix real foi gerado. Configure um gateway em src/lib/payments para produção."
        : method === "boleto"
          ? "Modo de teste: nenhum boleto real foi gerado."
          : "Modo de teste: nenhuma cobrança de cartão foi processada.";

    return { status: "pendente", providerReference: null, instructions };
  }
}

export function getPaymentProvider(): PaymentProvider {
  // Quando um gateway real for configurado, trocar aqui com base em
  // uma variável de ambiente, ex: process.env.PAYMENT_PROVIDER
  return new DevPaymentProvider();
}
