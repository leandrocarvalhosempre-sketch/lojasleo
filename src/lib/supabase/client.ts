"use client";

import { createBrowserClient } from "@supabase/ssr";

// Client-side Supabase client. Uses only the public anon key — safe to
// ship to the browser. Row Level Security enforces what it can access.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
