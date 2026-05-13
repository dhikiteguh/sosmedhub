import { useEffect, useCallback, useRef } from 'react';
import { useSyncContext } from '@/components/SyncProvider';

/**
 * useAutoRefresh — Hook yang auto-reload data ketika:
 * 1. Supabase real-time mendapat update dari browser lain
 * 2. Tab mendapat fokus kembali
 * 3. Setiap interval tertentu (default 5 detik)
 */
export function useAutoRefresh(onRefresh: () => void, intervalMs = 5000) {
  const { refreshKey } = useSyncContext();
  const cbRef = useRef(onRefresh);
  cbRef.current = onRefresh;

  // Refresh when Supabase sync triggers
  useEffect(() => {
    if (refreshKey > 0) cbRef.current();
  }, [refreshKey]);

  // Refresh on window focus
  useEffect(() => {
    const onFocus = () => cbRef.current();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  // Refresh on interval
  useEffect(() => {
    const iv = setInterval(() => cbRef.current(), intervalMs);
    return () => clearInterval(iv);
  }, [intervalMs]);
}
