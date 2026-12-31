import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** null när miljövariablerna saknas i Vercel – då fungerar appen utan delning mellan telefoner. */
export const db: SupabaseClient | null =
  url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;

export type Drawn = { spel: "dating" | "moord"; niva: string; kort: number; lag: number; skapad: string };

export const TABLE = "nyarsspelen_dragna_kort";

/** Tabellen finns inte: SQL-filen 01 är inte körd i Supabase. */
export function isMissingTable(err: { code?: string; message?: string } | null) {
  if (!err) return false;
  return err.code === "42P01" || err.code === "PGRST205" || /dragna_kort/.test(err.message ?? "") && /not (exist|find)|schema cache/i.test(err.message ?? "");
}

export const isDuplicate = (err: { code?: string } | null) => err?.code === "23505";
