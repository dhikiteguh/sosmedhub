/**
 * SyncProvider — Komponen yang mengelola real-time sync
 * 
 * Cara kerja:
 * 1. Saat mount: pull data terbaru dari Supabase ke localStorage
 * 2. Subscribe ke Supabase real-time changes
 * 3. Saat ada update dari browser lain: update localStorage + trigger re-render
 * 
 * Tanpa Supabase: hanya pakai localStorage (same-browser only)
 */
import { useEffect, useState, createContext, useContext, useCallback, ReactNode } from 'react';
import { startRealtimeSync, pullAllFromSupabase } from '@/lib/sync';
import { hasSupabase } from '@/lib/supabase';

type SyncStatus = 'offline' | 'syncing' | 'synced' | 'no-backend';

interface SyncContextType {
  status: SyncStatus;
  lastSync: string;
  triggerRefresh: () => void;
  refreshKey: number;
}

const SyncContext = createContext<SyncContextType>({
  status: 'no-backend',
  lastSync: '',
  triggerRefresh: () => {},
  refreshKey: 0,
});

export function useSyncContext() { return useContext(SyncContext); }

export default function SyncProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SyncStatus>('no-backend');
  const [lastSync, setLastSync] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const triggerRefresh = useCallback(() => {
    setRefreshKey(k => k + 1);
    setLastSync(new Date().toLocaleTimeString('id-ID'));
  }, []);

  useEffect(() => {
    if (!hasSupabase) {
      setStatus('no-backend');
      return;
    }

    setStatus('syncing');
    // Pull latest data from Supabase
    pullAllFromSupabase().then(() => {
      setStatus('synced');
      setLastSync(new Date().toLocaleTimeString('id-ID'));
      triggerRefresh();
    }).catch(() => setStatus('offline'));

    // Subscribe to real-time changes
    const unsub = startRealtimeSync(() => {
      setLastSync(new Date().toLocaleTimeString('id-ID'));
      triggerRefresh();
    });

    return unsub;
  }, [triggerRefresh]);

  return (
    <SyncContext.Provider value={{ status, lastSync, triggerRefresh, refreshKey }}>
      {/* Sync status bar - only shown when Supabase is configured */}
      {hasSupabase && (
        <div style={{
          position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 999,
          background: status === 'synced' ? '#1a7a3a' : status === 'syncing' ? '#9a7800' : '#cc4420',
          borderTop: '2px solid #1a1a1a',
          padding: '4px 16px',
          display: 'flex', alignItems: 'center', gap: 10,
          fontSize: 11, color: '#fffef9', fontFamily: "'Space Mono', monospace",
        }}>
          <div style={{
            width: 6, height: 6, borderRadius: '50%',
            background: status === 'synced' ? '#2dc653' : status === 'syncing' ? '#ffd60a' : '#ff6b35',
            animation: status === 'syncing' ? 'pulse 1s infinite' : 'none',
          }}/>
          {status === 'synced' ? `✓ SYNCED — ${lastSync}` : status === 'syncing' ? 'Menyinkronkan data...' : '⚠ Koneksi terputus'}
          <div style={{ marginLeft: 'auto', fontSize: 9, opacity: 0.7 }}>Tim Hore. CO · Real-time Sync</div>
          <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}`}</style>
        </div>
      )}
      {children}
    </SyncContext.Provider>
  );
}
