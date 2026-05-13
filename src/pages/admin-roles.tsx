import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import Head from 'next/head';
import { getAllRolePermissions, saveRolePermissions, resetRolePermissions, ALL_PERMISSIONS, PERMISSION_LABELS, ALL_ROLES, Permission, can } from '@/lib/auth';
import { Shield, RotateCcw, Save, CheckSquare, Square, Users } from 'lucide-react';
import { useRouter } from 'next/router';

const PERMISSION_GROUPS: { label: string; color: string; perms: Permission[] }[] = [
  { label:'Dashboard', color:'#ff6b35', perms:['view_dashboard'] },
  { label:'Catatan Kerja', color:'#4361ee', perms:['view_worklogs','create_worklogs','edit_worklogs','delete_worklogs'] },
  { label:'Insight Sosmed', color:'#e1306c', perms:['view_social','create_social','delete_social'] },
  { label:'Kalender', color:'#ff4d8d', perms:['view_calendar','create_calendar','delete_calendar','delete_own_calendar'] },
  { label:'Tim', color:'#7b2fff', perms:['view_team','manage_team'] },
  { label:'Flag & Issue', color:'#ff6b35', perms:['view_flags','create_flags','manage_flags'] },
  { label:'Tools', color:'#2dc653', perms:['export_pdf','share_calendar','backup_restore'] },
  { label:'Admin', color:'#1a1a1a', perms:['manage_users','manage_roles','edit_own_profile'] },
];

const nb: React.CSSProperties = { background:'#fffef9', border:'2px solid #1a1a1a', boxShadow:'4px 4px 0px #1a1a1a', borderRadius:4 };

export default function AdminRolesPage() {
  const router = useRouter();
  const [perms, setPerms] = useState<Record<string, Permission[]>>({});
  const [saved, setSaved] = useState(false);
  const [selectedRole, setSelectedRole] = useState(ALL_ROLES[0]);

  useEffect(() => {
    if (!can('manage_roles')) { router.replace('/'); return; }
    setPerms(getAllRolePermissions());
  }, [router]);

  const toggle = (role: string, perm: Permission) => {
    const current = perms[role] || [];
    const updated = current.includes(perm) ? current.filter(p => p !== perm) : [...current, perm];
    setPerms({ ...perms, [role]: updated });
  };

  const toggleAll = (role: string, groupPerms: Permission[]) => {
    const current = perms[role] || [];
    const allOn = groupPerms.every(p => current.includes(p));
    const updated = allOn
      ? current.filter(p => !groupPerms.includes(p))
      : Array.from(new Set([...current, ...groupPerms]));
    setPerms({ ...perms, [role]: updated });
  };

  const handleSave = () => {
    saveRolePermissions(perms);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleReset = () => {
    if (!confirm('Reset semua hak akses ke default? Perubahan custom akan hilang.')) return;
    resetRolePermissions();
    setPerms(getAllRolePermissions());
  };

  const roleColors: Record<string, string> = {
    'Admin':'#ff6b35','Social Media Research':'#4361ee','Engineer Development':'#2dc653',
    'Graphic Designer':'#ff4d8d','Copywriter':'#7b2fff','Pentester':'#e1306c','Administration':'#ffd60a',
  };

  const rolePerm = perms[selectedRole] || [];

  return (
    <Layout>
      <Head><title>Kelola Hak Akses · Tim Hore. CO</title></Head>
      <div className="fadeIn" style={{ display:'flex', flexDirection:'column', gap:16 }}>

        {/* Header */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12 }}>
          <div>
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:5 }}>
              <div style={{ background:'#1a1a1a', border:'2px solid #1a1a1a', borderRadius:4, padding:'4px 10px' }}>
                <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:11, color:'#ffd60a' }}>⚡ SUPER ROOT</span>
              </div>
            </div>
            <h1 style={{ fontSize:24, fontWeight:700 }}>Kelola Hak Akses</h1>
            <p style={{ color:'#8a847a', fontSize:13, marginTop:3 }}>Atur permission tiap role secara dinamis. Hanya bisa diakses Admin.</p>
          </div>
          <div style={{ display:'flex', gap:8 }}>
            <button onClick={handleReset} style={{
              display:'flex', alignItems:'center', gap:7, padding:'10px 14px',
              background:'#fff0ee', border:'2px solid #ff6b35', borderRadius:4,
              color:'#cc4420', fontWeight:700, fontSize:12, cursor:'pointer',
              boxShadow:'3px 3px 0px #ff6b35',
            }}>
              <RotateCcw size={13}/> Reset Default
            </button>
            <button onClick={handleSave} style={{
              display:'flex', alignItems:'center', gap:7, padding:'10px 18px',
              background:'#1a1a1a', border:'2px solid #1a1a1a', borderRadius:4,
              color:'#2dc653', fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:12,
              boxShadow:'4px 4px 0px #2dc653', cursor:'pointer',
              transition:'transform 0.1s,box-shadow 0.1s',
            }}
              onMouseEnter={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='translate(-2px,-2px)';el.style.boxShadow='6px 6px 0px #2dc653';}}
              onMouseLeave={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='';el.style.boxShadow='4px 4px 0px #2dc653';}}
            >
              <Save size={13}/> SIMPAN PERUBAHAN
            </button>
          </div>
        </div>

        {saved && (
          <div style={{ display:'flex', alignItems:'center', gap:10, background:'#e8fdf0', border:'2px solid #2dc653', borderRadius:4, padding:'11px 16px', boxShadow:'3px 3px 0px #2dc653' }}>
            <CheckSquare size={15} color="#2dc653"/>
            <span style={{ fontWeight:700, fontSize:13, color:'#1a7a3a' }}>✓ Hak akses berhasil disimpan dan aktif sekarang!</span>
          </div>
        )}

        <div style={{ display:'grid', gridTemplateColumns:'200px 1fr', gap:16, alignItems:'start' }}>
          {/* Role selector */}
          <div style={nb}>
            <div style={{ padding:'10px 14px', borderBottom:'2px solid #1a1a1a', background:'#1a1a1a' }}>
              <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:11, color:'#fffef9', display:'flex', alignItems:'center', gap:6 }}>
                <Users size={12}/> ROLE
              </span>
            </div>
            <div style={{ padding:'8px' }}>
              {ALL_ROLES.map(role => {
                const c = roleColors[role]||'#4361ee';
                const active = selectedRole===role;
                const count = (perms[role]||[]).length;
                return (
                  <button key={role} onClick={()=>setSelectedRole(role)} style={{
                    width:'100%', textAlign:'left', padding:'9px 11px', borderRadius:4, marginBottom:4,
                    background: active ? c : '#fffef9',
                    border: `2px solid ${active ? c : '#c8c0b0'}`,
                    boxShadow: active ? '2px 2px 0px #1a1a1a' : 'none',
                    cursor:'pointer', transition:'all 0.1s',
                  }}>
                    <div style={{ fontSize:12, fontWeight:700, color: active ? (c==='#ffd60a'?'#1a1a1a':'#fffef9') : '#1a1a1a', marginBottom:2 }}>{role}</div>
                    <div style={{ fontSize:10, color: active ? (c==='#ffd60a'?'#1a1a1a80':'rgba(255,255,255,0.7)') : '#8a847a' }}>{count} permission</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Permission matrix */}
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            <div style={{ ...nb, padding:'12px 16px', display:'flex', alignItems:'center', gap:10 }}>
              <Shield size={16} color={roleColors[selectedRole]||'#4361ee'}/>
              <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:14 }}>{selectedRole}</span>
              <span style={{ fontSize:12, color:'#8a847a' }}>— {rolePerm.length}/{ALL_PERMISSIONS.length} permission aktif</span>
              <div style={{ marginLeft:'auto', height:8, width:160, background:'#ede8de', borderRadius:4, border:'1px solid #c8c0b0', overflow:'hidden' }}>
                <div style={{ height:'100%', width:`${(rolePerm.length/ALL_PERMISSIONS.length)*100}%`, background:roleColors[selectedRole]||'#4361ee', borderRadius:4 }}/>
              </div>
            </div>

            {PERMISSION_GROUPS.map(group => {
              const allOn = group.perms.every(p => rolePerm.includes(p));
              const someOn = group.perms.some(p => rolePerm.includes(p));
              const isAdmin = selectedRole === 'Admin';
              return (
                <div key={group.label} style={nb}>
                  <div style={{ padding:'10px 14px', borderBottom:'2px solid #1a1a1a', background:group.color, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                    <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:11, color:'#fffef9' }}>{group.label.toUpperCase()}</span>
                    <button onClick={()=>toggleAll(selectedRole, group.perms)} disabled={isAdmin} style={{
                      display:'flex', alignItems:'center', gap:5, padding:'3px 10px',
                      background:'rgba(255,255,255,0.2)', border:'1.5px solid rgba(255,255,255,0.4)',
                      borderRadius:3, color:'#fffef9', fontSize:10, fontWeight:700, cursor:isAdmin?'not-allowed':'pointer',
                    }}>
                      {allOn ? <CheckSquare size={11}/> : someOn ? <Square size={11}/> : <Square size={11}/>}
                      {allOn ? 'Nonaktifkan Semua' : 'Aktifkan Semua'}
                    </button>
                  </div>
                  <div style={{ padding:'12px 14px', display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:8 }}>
                    {group.perms.map(perm => {
                      const active = rolePerm.includes(perm);
                      const locked = isAdmin; // Admin always has all perms
                      return (
                        <button key={perm} onClick={()=>!locked&&toggle(selectedRole, perm)} style={{
                          display:'flex', alignItems:'center', gap:8, padding:'9px 12px', borderRadius:4,
                          background: active ? group.color+'18' : '#f5f0e8',
                          border: `2px solid ${active ? group.color : '#c8c0b0'}`,
                          cursor: locked ? 'not-allowed' : 'pointer',
                          boxShadow: active ? `2px 2px 0px ${group.color}40` : 'none',
                          transition:'all 0.1s', textAlign:'left', opacity: locked ? 0.7 : 1,
                        }}>
                          <div style={{ width:18, height:18, borderRadius:3, border:`2px solid ${active?group.color:'#c8c0b0'}`, background:active?group.color:'#fffef9', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                            {active && <span style={{ color:'#fffef9', fontSize:10, fontWeight:900 }}>✓</span>}
                          </div>
                          <div>
                            <div style={{ fontSize:12, fontWeight:active?700:500, color:active?group.color:'#1a1a1a' }}>{PERMISSION_LABELS[perm]}</div>
                            <div style={{ fontSize:9, color:'#8a847a', fontFamily:"'Space Mono',monospace" }}>{perm}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ ...nb, padding:'14px 18px', background:'#fff8e0', border:'2px solid #ffd60a', boxShadow:'3px 3px 0px #c8a800' }}>
          <div style={{ fontSize:12, color:'#4a4542', lineHeight:1.7 }}>
            <strong>⚠ Catatan:</strong> Perubahan hak akses aktif saat user login ulang. Role <strong>Admin</strong> selalu memiliki semua permission dan tidak bisa dikurangi.
            Data permission tersimpan di browser (localStorage) — untuk deployment multi-device yang sesungguhnya, gunakan backend/database.
          </div>
        </div>
      </div>
    </Layout>
  );
}
