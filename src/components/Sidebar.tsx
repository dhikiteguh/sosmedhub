import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { LayoutDashboard, ClipboardList, BarChart3, Users, PlusCircle, Menu, X, LogOut, CalendarDays, FileDown, Database, Flag, Shield, UserCircle, ListTodo } from 'lucide-react';
import { getUser, logout, User, can } from '@/lib/auth';
import { getMembers } from '@/lib/store';

const ALL_NAV = [
  { href:'/',            icon:LayoutDashboard, label:'Dashboard',      color:'#ff6b35', perm:null },
  { href:'/worklogs',   icon:ClipboardList,   label:'Catatan Kerja',  color:'#4361ee', perm:'view_worklogs' },
  { href:'/social',     icon:BarChart3,       label:'Insight Sosmed', color:'#2dc653', perm:'view_social' },
  { href:'/calendar',   icon:CalendarDays,    label:'Kalender',       color:'#ff4d8d', perm:'view_calendar' },
  { href:'/flags',      icon:Flag,            label:'Flag & Issue',   color:'#ff6b35', perm:'view_flags' },
  { href:'/team',       icon:Users,           label:'Tim',            color:'#7b2fff', perm:'view_team' },
  { href:'/my-tasks',   icon:ListTodo,        label:'Task Saya',      color:'#ff4d8d', perm:'create_worklogs' },
  { href:'/input',      icon:PlusCircle,      label:'Input Data',     color:'#ffd60a', perm:'create_worklogs' },
  { href:'/export',     icon:FileDown,        label:'Export PDF',     color:'#ff6b35', perm:'export_pdf' },
  { href:'/backup',     icon:Database,        label:'Backup Data',    color:'#2dc653', perm:'backup_restore' },
] as const;

const ADMIN_NAV = [
  { href:'/admin-roles', icon:Shield, label:'Kelola Akses', color:'#ffd60a', perm:'manage_roles' },
] as const;

type NavPerm = typeof ALL_NAV[number]['perm'] | typeof ADMIN_NAV[number]['perm'];

const MBCOLORS = ['#ff6b35','#4361ee','#2dc653','#ff4d8d','#7b2fff','#ffd60a'];

export default function Sidebar() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [memberIdx, setMemberIdx] = useState(0);

  useEffect(() => {
    const u = getUser();
    setUser(u);
    if (u) {
      const idx = getMembers().findIndex(m => m.name === u.name);
      setMemberIdx(idx >= 0 ? idx : 0);
    }
  }, []);

  const handleLogout = () => { logout(); router.push('/login'); };
  const avatarColor = MBCOLORS[memberIdx % MBCOLORS.length];

  const visibleNav = ALL_NAV.filter(item => {
    if (!item.perm) return true;
    return can(item.perm as Parameters<typeof can>[0], user?.role);
  });

  const visibleAdmin = ADMIN_NAV.filter(item =>
    can(item.perm as Parameters<typeof can>[0], user?.role)
  );

  return (
    <>
      <button onClick={() => setOpen(!open)} className="mob-menu" style={{ display:'none', position:'fixed', top:12, left:12, zIndex:200, background:'#fffef9', border:'2px solid #1a1a1a', boxShadow:'2px 2px 0px #1a1a1a', borderRadius:4, padding:'8px', cursor:'pointer' }}>
        {open ? <X size={18}/> : <Menu size={18}/>}
      </button>
      {open && <div onClick={() => setOpen(false)} className="mob-overlay" style={{ display:'none', position:'fixed', inset:0, zIndex:150, background:'rgba(0,0,0,0.5)' }}/>}

      <aside style={{ width:220, minHeight:'100vh', flexShrink:0, background:'#1a1a1a', borderRight:'2px solid #1a1a1a', display:'flex', flexDirection:'column', position:'sticky', top:0 }}>
        {/* Logo */}
        <div style={{ padding:'16px 14px 12px', borderBottom:'2px solid #2a2a2a', display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:32, height:32, background:'#ff6b35', borderRadius:4, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
            <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:14, color:'#1a1a1a' }}>TH</span>
          </div>
          <div>
            <div style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:12, color:'#fffef9', lineHeight:1.2 }}>Tim Hore. CO</div>
            <div style={{ fontSize:9, color:'#555', letterSpacing:'0.08em', textTransform:'uppercase', fontWeight:600 }}>Social Studio</div>
          </div>
        </div>

        {/* Main Nav */}
        <nav style={{ padding:'10px 8px', flex:1, overflowY:'auto' }}>
          <div style={{ fontSize:9, color:'#444', padding:'6px 8px 4px', fontWeight:700, letterSpacing:'0.1em', textTransform:'uppercase' }}>Menu</div>
          {visibleNav.map(({ href, icon:Icon, label, color }) => {
            const active = router.pathname === href;
            return (
              <Link key={href} href={href} onClick={() => setOpen(false)}>
                <div style={{ display:'flex', alignItems:'center', gap:9, padding:'8px 10px', borderRadius:4, marginBottom:1, background:active?color:'transparent', color:active?'#1a1a1a':'#888', fontWeight:active?700:500, border:active?'1.5px solid rgba(0,0,0,0.15)':'1.5px solid transparent', boxShadow:active?'2px 2px 0px rgba(0,0,0,0.2)':'none', transition:'all 0.12s', cursor:'pointer' }}
                  onMouseEnter={e=>{if(!active){const el=e.currentTarget as HTMLElement;el.style.background='#2a2a2a';el.style.color='#fffef9';}}}
                  onMouseLeave={e=>{if(!active){const el=e.currentTarget as HTMLElement;el.style.background='transparent';el.style.color='#888';}}}
                >
                  <Icon size={14}/><span style={{ fontSize:12 }}>{label}</span>
                </div>
              </Link>
            );
          })}

          {/* Admin section */}
          {visibleAdmin.length > 0 && (
            <>
              <div style={{ fontSize:9, color:'#444', padding:'10px 8px 4px', fontWeight:700, letterSpacing:'0.1em', textTransform:'uppercase', borderTop:'1px solid #2a2a2a', marginTop:8 }}>Admin</div>
              {visibleAdmin.map(({ href, icon:Icon, label, color }) => {
                const active = router.pathname === href;
                return (
                  <Link key={href} href={href} onClick={() => setOpen(false)}>
                    <div style={{ display:'flex', alignItems:'center', gap:9, padding:'8px 10px', borderRadius:4, marginBottom:1, background:active?color:'transparent', color:active?'#1a1a1a':'#888', fontWeight:active?700:500, border:active?'1.5px solid rgba(0,0,0,0.15)':'1.5px solid transparent', boxShadow:active?'2px 2px 0px rgba(0,0,0,0.2)':'none', transition:'all 0.12s', cursor:'pointer' }}
                      onMouseEnter={e=>{if(!active){const el=e.currentTarget as HTMLElement;el.style.background='#2a2a2a';el.style.color='#fffef9';}}}
                      onMouseLeave={e=>{if(!active){const el=e.currentTarget as HTMLElement;el.style.background='transparent';el.style.color='#888';}}}
                    >
                      <Icon size={14}/><span style={{ fontSize:12 }}>{label}</span>
                    </div>
                  </Link>
                );
              })}
            </>
          )}
        </nav>

        {/* User card + profile + logout */}
        <div style={{ borderTop:'2px solid #2a2a2a', padding:'10px 8px' }}>
          {user && (
            <Link href="/profile" onClick={() => setOpen(false)}>
              <div style={{ display:'flex', alignItems:'center', gap:9, marginBottom:8, padding:'8px 10px', background:'#2a2a2a', borderRadius:4, border:'1.5px solid #333', cursor:'pointer', transition:'border-color 0.12s' }}
                onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.borderColor='#ff6b35';}}
                onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.borderColor='#333';}}
              >
                <div style={{ width:28, height:28, background:avatarColor, borderRadius:4, display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:700, color:avatarColor==='#ffd60a'?'#1a1a1a':'#fffef9', flexShrink:0 }}>
                  {user.name.split(' ').map((n:string)=>n[0]).join('').toUpperCase().slice(0,2)}
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:11, fontWeight:700, color:'#fffef9', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{user.name}</div>
                  <div style={{ fontSize:9, color:'#ff6b35', marginTop:1, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', fontWeight:600 }}>{user.role}</div>
                </div>
                <UserCircle size={12} color="#555"/>
              </div>
            </Link>
          )}
          <button onClick={handleLogout} style={{ width:'100%', display:'flex', alignItems:'center', gap:7, padding:'8px 10px', background:'transparent', border:'1.5px solid #2a2a2a', borderRadius:4, color:'#555', fontSize:12, fontWeight:600, transition:'all 0.12s', cursor:'pointer' }}
            onMouseEnter={e=>{const el=e.currentTarget as HTMLElement;el.style.background='#ff6b3520';el.style.color='#ff6b35';el.style.borderColor='#ff6b35';}}
            onMouseLeave={e=>{const el=e.currentTarget as HTMLElement;el.style.background='transparent';el.style.color='#555';el.style.borderColor='#2a2a2a';}}
          >
            <LogOut size={12}/> Keluar
          </button>
        </div>
      </aside>

      <style>{`
        @media(max-width:768px){
          .mob-menu{display:flex!important;}
          .mob-overlay{display:block!important;}
          aside{position:fixed!important;left:${open?'0':'-240px'}!important;z-index:160!important;transition:left 0.25s ease!important;}
        }
      `}</style>
    </>
  );
}
