// lib/db.ts — Supabase real-time database layer
// Ini menggantikan localStorage untuk data yang perlu sync antar user

import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Credentials dari environment variables (set di Vercel dashboard)
// Fallback ke localStorage jika belum dikonfigurasi
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = () =>
  typeof window !== 'undefined' &&
  SUPABASE_URL.startsWith('https://') &&
  SUPABASE_ANON_KEY.length > 10;

let _client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!_client) {
    _client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      realtime: { params: { eventsPerSecond: 10 } }
    });
  }
  return _client;
}

// ─── Generic CRUD via Supabase ─────────────────────────────────
export async function dbGetAll<T>(table: string): Promise<T[] | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data, error } = await sb.from(table).select('*').order('created_at', { ascending: true });
  if (error) { console.error(`[DB] getAll ${table}:`, error.message); return null; }
  return data as T[];
}

export async function dbUpsert<T extends object>(table: string, row: T): Promise<boolean> {
  const sb = getSupabase();
  if (!sb) return false;
  const { error } = await sb.from(table).upsert(row as Record<string, unknown>, { onConflict: 'id' });
  if (error) { console.error(`[DB] upsert ${table}:`, error.message); return false; }
  return true;
}

export async function dbDelete(table: string, id: string): Promise<boolean> {
  const sb = getSupabase();
  if (!sb) return false;
  const { error } = await sb.from(table).delete().eq('id', id);
  if (error) { console.error(`[DB] delete ${table}:`, error.message); return false; }
  return true;
}

// Subscribe to real-time changes
export function subscribeToTable(
  table: string,
  callback: () => void
): (() => void) {
  const sb = getSupabase();
  if (!sb) return () => {};
  const channel = sb
    .channel(`timhore_${table}`)
    .on('postgres_changes', { event: '*', schema: 'public', table }, callback)
    .subscribe();
  return () => { sb.removeChannel(channel); };
}
