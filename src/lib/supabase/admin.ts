import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// DANGER: this client uses the secret API key and bypasses RLS entirely.
// - Import this ONLY inside Route Handlers / Server Actions that already
//   verified the caller is an admin (check profiles.role first).
// - The `server-only` import above makes Next.js throw a build error if
//   this file is ever imported from a Client Component by mistake.
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false } }
  );
}
