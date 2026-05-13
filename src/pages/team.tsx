import { useEffect, useState, useCallback } from 'react';
import { useSync } from '@/hooks/useSync';
import Layout from '@/components/Layout';
import Head from 'next/head';
import { getMembers, getWorkLogs, getSocialReports, TeamMember } from '@/lib/store';
import { can, getUser } from '@/lib/auth';
import { Clock, CheckSquare, BarChart3, Eye, Heart, TrendingUp, UserCircle, Mail, ExternalLink, RefreshCw } from 'lucide-react';
import { useRealtimeSync } from '@/hooks/useRealtimeData';
import Link from 'next/link';

const MBCOLORS = ['#ff6b35','#4361ee','#2dc653','#ff4d8d','#7b2fff','#ffd60a'];

export default function TeamPage() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [logs, setLogs]       = useState<ReturnType<typeof getWorkLogs>>([]);
  const [social, setSocial]   = useState<ReturnType<typeof getSocialReports>>([]);
  const [currentUser, setCurrentUser] = useState<{ name:string; role:string }|null>(null);
  const [lastUpdate, setLastUpdate] = useState('');

  const reload = useCallback(() => {
    setMembers(getMembers());
    setLogs(getWorkLogs());
    setSocial(getSocialReports());
    setLastUpdate(new Date().toLocaleTimeString('id-ID'));
  }, []);

  useEffect(() => { setCurrentUser(getUser()); }, []);
  useRealtimeSync(reload, 2000);

  const memberStats = (name: string) => {
    const ml = logs.filter(l => l.member === name);
    const sl = social.filter(s => s.platform); // any social from same person (nama tidak ada di social)
    const totalHours = ml.reduce((s,l)=>s+l.hours, 0);
    const done = ml.filter(l=>l.status==='done').length;
    const progress = ml.filter(l=>l.status==='progress').length;
    const blocked = ml.filter(l=>l.status==='blocked').length;
    const completion = ml.length > 0 ? Math.round((done/ml.length)*100) : 0;
    return { tasks:ml.length, totalHours, done, progress, blocked, completion };
  };

  // Only admin/manage_team can edit members
  const canManage = can('manage_team');

  return (
    <Layout>
      <Head><title>Tim · Tim Hore. CO</title></Head>
      <div className="fadeIn" style={{ display:'flex', flexDirection:'column', gap:16 }}>

        {/* Header */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12 }}>
          <div>
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:5 }}>
              <div style={{ background:'#7b2fff', border:'2px solid #1a1a1a', borderRadius:4, padding:'4px 10px' }}>
                <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:11, color:'#fffef9' }}>TIM</span>
              </div>
            </div>
            <h1 style={{ fontSize:24, fontWeight:700 }}>Anggota Tim</h1>
            <p style={{ color:'#8a847a', fontSize:13, marginTop:3 }}>
              {members.length} anggota · {logs.length} total task · Update: {lastUpdate}
            </p>
          </div>
          <div style={{ display:'flex', gap:8, alignItems:'center' }}>
            <button onClick={reload} style={{ display:'flex', alignItems:'center', gap:6, padding:'8px 14px', background:'#f5f0e8', border:'2px solid #1a1a1a', borderRadius:4, fontWeight:600, fontSize:12, cursor:'pointer', boxShadow:'2px 2px 0px #1a1a1a' }}>
              <RefreshCw size={12}/> Refresh
            </button>
            {canManage && (
              <div style={{ padding:'8px 14px', background:'#fff8e0', border:'2px solid #ffd60a', borderRadius:4, fontSize:12, fontWeight:700, color:'#9a7800' }}>
                ⚡ Mode Admin — Kelola via halaman Profil
              </div>
            )}
          </div>
        </div>

        {/* Access notice for non-admin */}
        {!canManage && (
          <div style={{ background:'#f5f0e8', border:'1.5px solid #c8c0b0', borderRadius:4, padding:'11px 16px', fontSize:12, color:'#4a4542', display:'flex', gap:8, alignItems:'center' }}>
            <UserCircle size={14} color="#8a847a"/>
            Halaman ini hanya untuk melihat profil tim. Untuk edit profil kamu sendiri, klik avatar di sidebar atau <Link href="/profile" style={{ color:'#4361ee', fontWeight:700 }}>buka halaman Profil</Link>.
          </div>
        )}

        {/* Team stats summary */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10 }}>
          {[
            { label:'Total Anggota',  val:members.length,                                     color:'#7b2fff' },
            { label:'Total Task',     val:logs.length,                                         color:'#4361ee' },
            { label:'Total Jam',      val:`${logs.reduce((s,l)=>s+l.hours,0)}h`,               color:'#ff6b35' },
            { label:'Task Selesai',   val:logs.filter(l=>l.status==='done').length,             color:'#2dc653' },
          ].map(({ label, val, color }) => (
            <div key={label} style={{ background:'#fffef9', border:'2px solid #1a1a1a', boxShadow:'2px 2px 0px #1a1a1a', borderRadius:4, padding:'12px 14px', borderTop:`3px solid ${color}` }}>
              <div style={{ fontSize:22, fontFamily:"'Space Mono',monospace", fontWeight:700, color }}>{val}</div>
              <div style={{ fontSize:11, color:'#8a847a', marginTop:2, fontWeight:600 }}>{label}</div>
            </div>
          ))}
        </div>

        {/* Member cards */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))', gap:14 }}>
          {members.map((m, idx) => {
            const color = MBCOLORS[idx % MBCOLORS.length];
            const stats = memberStats(m.name);
            const isMe = currentUser?.name === m.name;
            return (
              <div key={m.id} style={{ background:'#fffef9', border:'2px solid #1a1a1a', boxShadow:`4px 4px 0px ${color}`, borderRadius:4, overflow:'hidden', position:'relative' }}>
                {/* Top accent */}
                <div style={{ height:4, background:color }}/>

                {/* Badge for current user */}
                {isMe && (
                  <div style={{ position:'absolute', top:10, right:10, background:'#ffd60a', border:'2px solid #1a1a1a', borderRadius:3, padding:'2px 8px', fontSize:9, fontWeight:700 }}>
                    KAMU
                  </div>
                )}

                <div style={{ padding:'16px 18px' }}>
                  {/* Profile */}
                  <div style={{ display:'flex', gap:14, alignItems:'flex-start', marginBottom:14 }}>
                    {m.profileImage ? (
                      <img src={m.profileImage} alt={m.name} style={{ width:52, height:52, borderRadius:4, border:`3px solid ${color}`, objectFit:'cover', flexShrink:0 }}
                        onError={e=>{(e.target as HTMLImageElement).style.display='none';}}/>
                    ) : (
                      <div style={{ width:52, height:52, background:color, border:`2px solid #1a1a1a`, borderRadius:4, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, fontWeight:700, color:color==='#ffd60a'?'#1a1a1a':'#fffef9', flexShrink:0, fontFamily:"'Space Mono',monospace" }}>
                        {m.avatar}
                      </div>
                    )}
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:15, fontWeight:700, fontFamily:"'Space Mono',monospace", marginBottom:3 }}>{m.name}</div>
                      <div style={{ fontSize:11, fontWeight:700, color, marginBottom:4 }}>{m.role}</div>
                      {m.bio && <div style={{ fontSize:11, color:'#4a4542', lineHeight:1.5, display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical' as const, overflow:'hidden' }}>{m.bio}</div>}
                      {m.email && <div style={{ fontSize:10, color:'#8a847a', marginTop:3, display:'flex', alignItems:'center', gap:4 }}><Mail size={9}/>{m.email}</div>}
                    </div>
                  </div>

                  {/* Stats grid */}
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:7, marginBottom:12 }}>
                    {[
                      { label:'Total Task', val:stats.tasks,      color:'#4361ee' },
                      { label:'Jam Kerja',  val:`${stats.totalHours}h`, color:'#ff6b35' },
                      { label:'Selesai',    val:stats.done,        color:'#2dc653' },
                    ].map(({ label, val, color:c }) => (
                      <div key={label} style={{ background:'#f5f0e8', border:`1.5px solid ${c}40`, borderRadius:4, padding:'9px 8px', textAlign:'center' }}>
                        <div style={{ fontSize:18, fontFamily:"'Space Mono',monospace", fontWeight:700, color:c }}>{val}</div>
                        <div style={{ fontSize:9, color:'#8a847a', fontWeight:600, marginTop:2 }}>{label}</div>
                      </div>
                    ))}
                  </div>

                  {/* Completion bar */}
                  <div style={{ marginBottom:12 }}>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:5 }}>
                      <span style={{ fontSize:10, color:'#8a847a', fontWeight:600 }}>Completion Rate</span>
                      <div style={{ display:'flex', gap:6 }}>
                        {stats.progress>0&&<span style={{ fontSize:9, fontWeight:700, color:'#4361ee', background:'#eef2ff', padding:'1px 6px', borderRadius:20 }}>{stats.progress} on-going</span>}
                        {stats.blocked>0&&<span style={{ fontSize:9, fontWeight:700, color:'#ff6b35', background:'#fff0ee', padding:'1px 6px', borderRadius:20 }}>{stats.blocked} blocked</span>}
                        <span style={{ fontSize:10, fontWeight:700, color:stats.completion>=70?'#2dc653':stats.completion>=40?'#4361ee':'#ff6b35' }}>{stats.completion}%</span>
                      </div>
                    </div>
                    <div style={{ height:7, background:'#ede8de', borderRadius:4, overflow:'hidden', border:'1.5px solid #c8c0b0' }}>
                      <div style={{ height:'100%', width:`${stats.completion}%`, background:stats.completion>=70?'#2dc653':stats.completion>=40?color:'#ff6b35', borderRadius:4, transition:'width 0.5s ease' }}/>
                    </div>
                  </div>

                  {/* Recent tasks */}
                  {logs.filter(l=>l.member===m.name).slice(0,2).map(l=>{
                    const sc = l.status==='done'?'#2dc653':l.status==='progress'?'#4361ee':'#ff6b35';
                    return (
                      <div key={l.id} style={{ display:'flex', gap:8, alignItems:'center', padding:'6px 8px', background:l.status==='done'?'#f5f0e8':'#fff', border:'1.5px solid #c8c0b0', borderRadius:3, marginBottom:4, borderLeft:`3px solid ${sc}` }}>
                        <div style={{ width:7, height:7, borderRadius:'50%', background:sc, flexShrink:0 }}/>
                        <span style={{ fontSize:11, fontWeight:500, flex:1, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{l.task}</span>
                        <span style={{ fontSize:10, color:'#8a847a', flexShrink:0 }}>{l.hours}h</span>
                      </div>
                    );
                  })}

                  {/* Action buttons */}
                  <div style={{ display:'flex', gap:7, marginTop:10, paddingTop:10, borderTop:'1px solid #ede8de' }}>
                    {isMe && (
                      <Link href="/profile" style={{ flex:1 }}>
                        <button style={{ width:'100%', padding:'7px', background:color, border:'2px solid #1a1a1a', borderRadius:4, fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:11, color:color==='#ffd60a'?'#1a1a1a':'#fffef9', boxShadow:'2px 2px 0px #1a1a1a', cursor:'pointer' }}>
                          ✏ Edit Profil
                        </button>
                      </Link>
                    )}
                    <Link href={`/worklogs?member=${encodeURIComponent(m.name)}`} style={{ flex:1 }}>
                      <button style={{ width:'100%', padding:'7px', background:'#f5f0e8', border:'1.5px solid #1a1a1a', borderRadius:4, fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:11, cursor:'pointer' }}>
                        📋 Log Kerja
                      </button>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Layout>
  );
}
