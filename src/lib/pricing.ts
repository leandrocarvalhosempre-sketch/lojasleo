/**
 * LOJASLEO — Motor de precificação
 *
 * Fonte única da fórmula de preço, usada tanto no frontend (calculadora
 * interativa) quanto no backend (validação/recálculo). Nunca duplicar
 * esta lógica em outro lugar — importar sempre deste arquivo.
 *
 * Modelo:
 *   Custos fixos (R$) = produto + frete + embalagem + outras despesas
 *   Custos percentuais (%) = gateway + impostos + comissão + publicidade
 *
 *   Preço de venda P deve satisfazer:
 *     P - custosFixos - (P * custosPercentuais) = lucroDesejado
 *     P * (1 - custosPercentuais) = custosFixos + lucroDesejado
 *     P = (custosFixos + lucroDesejado) / (1 - custosPercentuais)
 *
 *   Onde lucroDesejado = margem * P  (margem sobre o preço de venda, não sobre o custo)
 *   Substituindo:
 *     P = custosFixos / (1 - custosPercentuais - margem)
 */

export interface PricingInput {
  custoProduto: number;
  frete: number;
  embalagem: number;
  outrasDespesas: number;
  taxaGateway: number; // % ex: 4.99
  percentualImposto: number; // % ex: 6
  comissao: number; // % ex: 12
  custoPublicidade: number; // % ex: 5
  margemDesejada: number; // % ex: 30 (sobre o preço de venda)
}

export interface PricingResult {
  custosFixos: number;
  custosPercentuaisTotal: number; // fração, ex: 0.28
  precoMinimo: number; // margem = 0%, apenas cobre custos
  precoRecomendado: number; // com a margem desejada
  lucroBruto: number; // preço - custos fixos
  lucroLiquido: number; // preço - custos fixos - custos percentuais em R$
  margemPercentualReal: number; // lucro líquido / preço, em %
  markup: number; // preço / custosFixos
  valido: boolean; // false se os percentuais somados >= 100% (preço infinito/negativo)
  erro?: string;
}

function toFraction(percent: number): number {
  return percent / 100;
}

export function calcularPreco(input: PricingInput): PricingResult {
  const custosFixos =
    input.custoProduto + input.frete + input.embalagem + input.outrasDespesas;

  const custosPercentuaisTotal =
    toFraction(input.taxaGateway) +
    toFraction(input.percentualImposto) +
    toFraction(input.comissao) +
    toFraction(input.custoPublicidade);

  const margem = toFraction(input.margemDesejada);
  const denominadorRecomendado = 1 - custosPercentuaisTotal - margem;
  const denominadorMinimo = 1 - custosPercentuaisTotal;

  if (denominadorRecomendado <= 0 || denominadorMinimo <= 0) {
    return {
      custosFixos,
      custosPercentuaisTotal,
      precoMinimo: 0,
      precoRecomendado: 0,
      lucroBruto: 0,
      lucroLiquido: 0,
      margemPercentualReal: 0,
      markup: 0,
      valido: false,
      erro:
        "A soma dos custos percentuais + margem desejada é maior ou igual a 100%. Reduza a margem ou os custos percentuais.",
    };
  }

  const precoMinimo = custosFixos / denominadorMinimo;
  const precoRecomendado = custosFixos / denominadorRecomendado;

  const lucroBruto = precoRecomendado - custosFixos;
  const custosPercentuaisReais = precoRecomendado * custosPercentuaisTotal;
  const lucroLiquido = precoRecomendado - custosFixos - custosPercentuaisReais;
  const margemPercentualReal = (lucroLiquido / precoRecomendado) * 100;
  const markup = custosFixos > 0 ? precoRecomendado / custosFixos : 0;

  return {
    custosFixos,
    custosPercentuaisTotal,
    precoMinimo: round2(precoMinimo),
    precoRecomendado: round2(precoRecomendado),
    lucroBruto: round2(lucroBruto),
    lucroLiquido: round2(lucroLiquido),
    margemPercentualReal: round2(margemPercentualReal),
    markup: round2(markup),
    valido: true,
  };
}

/** Simula preço e lucro para uma lista de margens, ex: [10,20,30,40,50] */
export function simularMargens(
  input: Omit<PricingInput, "margemDesejada">,
  margens: number[] = [10, 20, 30, 40, 50]
) {
  return margens.map((margemDesejada) => {
    const resultado = calcularPreco({ ...input, margemDesejada });
    return { margem: margemDesejada, ...resultado };
  });
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
