import { createClient } from "@/lib/supabase/server";
import { SuppliersManager } from "./suppliers-manager";

export default async function AdminFornecedoresPage() {
  const supabase = await createClient();
  const { data: suppliers } = await supabase
    .from("suppliers")
    .select("id, name, contact, website, notes, avg_lead_time_days, avg_shipping_cost, status")
    .order("name");

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 md:px-6">
      <SuppliersManager initialSuppliers={suppliers ?? []} />
    </div>
  );
}
