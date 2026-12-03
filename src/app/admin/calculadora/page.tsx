import { createClient } from "@/lib/supabase/server";
import { CalculatorClient } from "./calculator-client";

export default async function CalculadoraPage() {
  const supabase = await createClient();
  const { data: products } = await supabase
    .from("products")
    .select("id, name")
    .order("name");

  return <CalculatorClient products={products ?? []} />;
}
