import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** null när miljövariablerna saknas i Vercel – då fungerar appen utan delning mellan telefoner. */
export const db: SupabaseClient | null =
  url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;

export const TABLE = "nyarsspelen_dragna_kort";
/** Tabellerna från SQL-fil 02. */
export const T = {
  lag: "nyarsspelen_lag",
  spelare: "nyarsspelen_spelare",
  poang: "nyarsspelen_poang",
  sjoelen: "nyarsspelen_sjoelen",
} as const;

export type Drawn = { spel: "dating" | "moord"; niva: string; kort: number; lag: number; skapad: string; spelare?: string | null };
export type Player = { id: number; lag: number; namn: string; joker: boolean; ledare?: boolean; alder?: number | null };
export type Point = { id: number; lag: number; poang: number; spel: string; notering: string | null; kalla: string | null };
export type SjoelRow = { id: number; namn: string; lag: number | null; poang: number };

type Err = { code?: string; message?: string } | null;

/** Tabellen eller kolumnen finns inte: en SQL-fil är inte körd i Supabase. */
export function isMissingTable(err: Err) {
  if (!err) return false;
  return ["42P01", "42703", "PGRST205", "PGRST204"].includes(err.code ?? "") || /schema cache|does not exist/i.test(err.message ?? "");
}

export const isDuplicate = (err: Err) => err?.code === "23505";

/** Pekar ut ett draget kort, så att poäng bara kan delas ut en gång för det. */
export const cardKey = (r: Drawn) => `${r.spel}|${r.niva}|${r.kort}|${r.skapad}`;
