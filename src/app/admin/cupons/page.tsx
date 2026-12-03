import { createClient } from "@/lib/supabase/server";
import { CouponsManager } from "./coupons-manager";

export default async function AdminCuponsPage() {
  const supabase = await createClient();
  const { data: coupons } = await supabase
    .from("coupons")
    .select("id, code, discount_type, discount_value, min_order_value, max_uses, used_count, valid_until, active")
    .order("valid_from", { ascending: false });

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 md:px-6">
      <CouponsManager initialCoupons={coupons ?? []} />
    </div>
  );
}
