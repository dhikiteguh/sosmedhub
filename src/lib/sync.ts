/**
 * sync.ts — Real-time sync layer for Tim Hore. CO
 * 
 * Strategy:
 * 1. DENGAN Supabase (recommended): full real-time sync antar browser/device
 * 2. TANPA Supabase: localStorage only (same browser only)
 * 
 * Data disimpan di Supabase table: "timhore_data"
 * Schema: { key TEXT PRIMARY KEY, value JSONB, updated_at TIMESTAMPTZ }
 */

import { supabase, hasSupabase } from './supabase';
export { hasSupabase };

const TABLE = 'timhore_data';

// Callback registry for real-time updates
type Listener = () => void;
const listeners: Record<string, Set<Listener>> = {};

export function onDataChange(key: string, cb: Listener): () => void {
  if (!listeners[key]) listeners[key] = new Set();
  listeners[key].add(cb);
  return () => listeners[key].delete(cb);
}

function notifyListeners(key: string) {
  listeners[key]?.forEach(cb => cb());
  // Also notify '*' wildcard listeners
  listeners['*']?.forEach(cb => cb());
}

// ── Core get/set with Supabase sync ──

export async function syncGet<T>(key: string, fallback: T): Promise<T> {
  if (hasSupabase && supabase) {
    try {
      const { data, error } = await supabase!
        .from(TABLE)
        .select('value')
        .eq('key', key)
        .single();
      if (!error && data) return data.value as T;
    } catch {}
  }
  // Fallback to localStorage
  if (typeof window !== 'undefined') {
    try {
      const v = localStorage.getItem('tt_' + key);
      if (v) return JSON.parse(v);
    } catch {}
  }
  return fallback;
}

export async function syncSet(key: string, value: unknown): Promise<void> {
  // Always write to localStorage for instant access
  if (typeof window !== 'undefined') {
    try { localStorage.setItem('tt_' + key, JSON.stringify(value)); } catch {}
  }
  
  // Also write to Supabase for cross-browser sync
  if (hasSupabase && supabase) {
    try {
      await supabase!.from(TABLE).upsert({
        key,
        value,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'key' });
    } catch {}
  }
  
  notifyListeners(key);
}

// Synchronous version for backwards compatibility (reads localStorage only)
export function syncGetSync<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const v = localStorage.getItem('tt_' + key);
    if (v) return JSON.parse(v);
  } catch {}
  return fallback;
}

// ── Real-time subscription ──
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let realtimeSub: any = null;

export function startRealtimeSync(onUpdate: () => void): () => void {
  if (!hasSupabase || !supabase) return () => {};
  
  try {
    realtimeSub = supabase!
      .channel('timhore-sync')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: TABLE,
      }, async (payload) => {
        // When another browser writes data, pull it to localStorage
        if (payload.new && typeof payload.new === 'object') {
          const { key, value } = payload.new as { key: string; value: unknown };
          if (typeof window !== 'undefined') {
            try { localStorage.setItem('tt_' + key, JSON.stringify(value)); } catch {}
          }
          notifyListeners(key);
          onUpdate();
        }
      })
      .subscribe();
  } catch {}
  
  return () => {
    try { realtimeSub?.unsubscribe(); } catch {}
  };
}

// ── Initial load: pull all data from Supabase to localStorage ──
export async function pullAllFromSupabase(): Promise<void> {
  if (!hasSupabase || !supabase) return;
  try {
    const { data } = await supabase!.from(TABLE).select('key, value');
    if (data && typeof window !== 'undefined') {
      for (const row of data) {
        try { localStorage.setItem('tt_' + row.key, JSON.stringify(row.value)); } catch {}
      }
    }
  } catch {}
}

// ── Push all localStorage data to Supabase (initial setup) ──
export async function pushAllToSupabase(keys: string[]): Promise<void> {
  if (!hasSupabase || !supabase || typeof window === 'undefined') return;
  try {
    const rows = keys.map(key => {
      const raw = localStorage.getItem('tt_' + key);
      return { key, value: raw ? JSON.parse(raw) : null, updated_at: new Date().toISOString() };
    }).filter(r => r.value !== null);
    
    if (rows.length > 0) {
      await supabase!.from(TABLE).upsert(rows, { onConflict: 'key' });
    }
  } catch {}
}
