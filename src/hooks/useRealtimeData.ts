import { useEffect, useCallback, useRef } from 'react';
import { useSyncContext } from '@/components/SyncProvider';

/**
 * useRealtimeSync — Auto-reload hook
 * Triggers onRefresh when:
 * 1. Supabase real-time gets update from another browser (via SyncProvider)
 * 2. Tab gets focus back
 * 3. Every intervalMs (default 3000ms)
 */
export function useRealtimeSync(onRefresh: () => void, intervalMs = 3000) {
  const { refreshKey } = useSyncContext();
  const cbRef = useRef(onRefresh);
  cbRef.current = onRefresh;

  // Trigger on Supabase real-time update
  useEffect(() => {
    if (refreshKey > 0) cbRef.current();
  }, [refreshKey]);

  // Trigger on window focus
  useEffect(() => {
    const onFocus = () => cbRef.current();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  // Trigger on interval
  useEffect(() => {
    const iv = setInterval(() => cbRef.current(), intervalMs);
    return () => clearInterval(iv);
  }, [intervalMs]);
}
