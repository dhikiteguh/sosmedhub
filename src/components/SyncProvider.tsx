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
  triggerRefresh: () => { },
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
    import('@/lib/store').then(m => m.pullFromSupabase()).then(() => {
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
      {children}
    </SyncContext.Provider>
  );
}
