import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Sidebar from './Sidebar';
import { isLoggedIn, can, Permission } from '@/lib/auth';
import { ReactNode } from 'react';
import { ShieldOff } from 'lucide-react';

// Pemetaan halaman ke permission yang dibutuhkan
const PAGE_PERMISSIONS: Record<string, Permission> = {
  '/worklogs':     'view_worklogs',
  '/social':       'view_social',
  '/calendar':     'view_calendar',
  '/team':         'view_team',
  '/flags':        'view_flags',
  '/input':        'create_worklogs',
  '/export':       'export_pdf',
  '/backup':       'backup_restore',
  '/admin-roles':  'manage_roles',
  '/profile':      'edit_own_profile',
  '/my-tasks':     'create_worklogs',
};

export default function Layout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [hasAccess, setHasAccess] = useState(true);

  useEffect(() => {
    if (!isLoggedIn()) {
      router.replace('/login');
      return;
    }
    // Check permission untuk halaman ini
    const requiredPerm = PAGE_PERMISSIONS[router.pathname];
    if (requiredPerm && !can(requiredPerm)) {
      setHasAccess(false);
    } else {
      setHasAccess(true);
    }
    setAuthChecked(true);
  }, [router.pathname]);

  if (!authChecked) return null;
  if (!isLoggedIn()) return null;

  return (
    <div style={{ display:'flex', minHeight:'100vh' }}>
      <Sidebar />
      <main style={{ flex:1, padding:'28px 32px', overflowX:'hidden', background:'#f5f0e8' }}>
        {!hasAccess ? (
          <div style={{
            display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
            minHeight:'60vh', textAlign:'center', gap:16,
          }}>
            <div style={{
              width:72, height:72, background:'#fff0ee', border:'2px solid #ff6b35',
              borderRadius:4, display:'flex', alignItems:'center', justifyContent:'center',
              boxShadow:'4px 4px 0px #ff6b35',
            }}>
              <ShieldOff size={32} color="#ff6b35"/>
            </div>
            <div>
              <h2 style={{ fontFamily:"'Space Mono',monospace", fontSize:20, fontWeight:700, marginBottom:8 }}>
                Akses Ditolak
              </h2>
              <p style={{ fontSize:14, color:'#8a847a', lineHeight:1.6 }}>
                Role kamu tidak memiliki izin untuk mengakses halaman ini.<br/>
                Hubungi Admin jika membutuhkan akses.
              </p>
            </div>
            <button onClick={() => router.push('/')} style={{
              padding:'10px 20px', background:'#ff6b35', border:'2px solid #1a1a1a',
              borderRadius:4, fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:13,
              boxShadow:'3px 3px 0px #1a1a1a', cursor:'pointer',
            }}>← Kembali ke Dashboard</button>
          </div>
        ) : children}
      </main>
      <style>{`@media(max-width:768px){main{padding:68px 14px 28px!important;}}`}</style>
    </div>
  );
}
