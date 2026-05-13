// useSync.ts - compatibility shim
// broadcastUpdate triggers the SyncProvider refresh
import { useSyncContext } from '@/components/SyncProvider';

export function useSync() {
  return useSyncContext();
}

export function broadcastUpdate() {
  // Trigger localStorage event for same-tab instant update
  // The SyncProvider handles cross-tab via Supabase
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('timhore-update'));
  }
}
