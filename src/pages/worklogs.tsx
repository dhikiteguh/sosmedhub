import { useEffect, useState, useCallback } from 'react';
import { useRealtimeSync } from '@/hooks/useRealtimeData';
import Layout from '@/components/Layout';
import Head from 'next/head';
import { getWorkLogs, deleteWorkLog, WorkLog } from '@/lib/store';
import { getUser, can } from '@/lib/auth';
import { Trash2, Search, Clock, PlusCircle, Filter, Eye, Image, ChevronDown, ChevronUp } from 'lucide-react';
import Link from 'next/link';

const STATUS_MAP = {
  done:     { label:'Selesai',  color:'#2dc653', bg:'rgba(45,198,83,0.12)'  },
  progress: { label:'On-going', color:'#4361ee', bg:'rgba(67,97,238,0.12)'  },
  blocked:  { label:'Blocked',  color:'#ff6b35', bg:'rgba(255,107,53,0.12)' },
};

const MBCOLORS = ['#ff6b35','#4361ee','#2dc653','#ff4d8d','#7b2fff','#ffd60a'];
const nb: React.CSSProperties = { background:'#fffef9', border:'2px solid #1a1a1a', boxShadow:'4px 4px 0px #1a1a1a', borderRadius:4 };
const inp: React.CSSProperties = { background:'#fffef9', border:'2px solid #1a1a1a', borderRadius:4, padding:'8px 12px', color:'#1a1a1a', fontSize:13, fontFamily:"'Space Grotesk',sans-serif" };

export default function WorkLogs() {
  const [logs, setLogs] = useState<WorkLog[]>([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterMember, setFilterMember] = useState('');
  const [filterProject, setFilterProject] = useState('');
  const [expandedId, setExpandedId] = useState<string|null>(null);
  const [user, setUser] = useState<{ name:string; role:string }|null>(null);
  const [sortBy, setSortBy] = useState<'date'|'member'|'hours'>('date');

  const reload = useCallback(() => {
    setLogs(getWorkLogs());
    setUser(getUser());
  }, []);

  useRealtimeSync(reload, 2000);

  const members = Array.from(new Set(logs.map(l=>l.member))).sort();
  const projects = Array.from(new Set(logs.map(l=>l.project))).sort();

  const filtered = logs
    .filter(l=>!search||(l.task+l.member+l.project).toLowerCase().includes(search.toLowerCase()))
    .filter(l=>!filterStatus||l.status===filterStatus)
    .filter(l=>!filterMember||l.member===filterMember)
    .filter(l=>!filterProject||l.project===filterProject)
    .sort((a,b)=>{
      if (sortBy==='date') return b.date.localeCompare(a.date)||b.createdAt.localeCompare(a.createdAt);
      if (sortBy==='member') return a.member.localeCompare(b.member);
      if (sortBy==='hours') return b.hours-a.hours;
      return 0;
    });

  const totalHours = filtered.reduce((s,l)=>s+l.hours,0);
  const doneCount = filtered.filter(l=>l.status==='done').length;
  const progressCount = filtered.filter(l=>l.status==='progress').length;

  const handleDelete = (id: string) => {
    if (!can('delete_worklogs')) return alert('Tidak ada hak akses hapus catatan kerja.');
    if (confirm('Hapus catatan ini?')) { deleteWorkLog(id); reload(); }
  };

  const memberColor = (name: string) => MBCOLORS[members.indexOf(name)%MBCOLORS.length];

  return (
    <Layout>
      <Head><title>Catatan Kerja · Tim Hore. CO</title></Head>
      <div className="fadeIn" style={{ display:'flex', flexDirection:'column', gap:16 }}>

        {/* Header */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12 }}>
          <div>
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:5 }}>
              <div style={{ background:'#4361ee', border:'2px solid #1a1a1a', borderRadius:4, padding:'4px 10px' }}>
                <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:11, color:'#fffef9' }}>CATATAN KERJA</span>
              </div>
            </div>
            <h1 style={{ fontSize:24, fontWeight:700 }}>Log Aktivitas Tim</h1>
            <p style={{ color:'#8a847a', fontSize:13, marginTop:3 }}>
              {filtered.length} catatan · {totalHours}h total · {doneCount} selesai · {progressCount} on-going
            </p>
          </div>
          {can('create_worklogs') && (
            <Link href="/input?tab=worklog">
              <button style={{ display:'flex', alignItems:'center', gap:8, padding:'10px 18px', background:'#1a1a1a', border:'2px solid #1a1a1a', borderRadius:4, color:'#ff6b35', fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:12, boxShadow:'4px 4px 0px #ff6b35', cursor:'pointer', transition:'transform 0.1s,box-shadow 0.1s' }}
                onMouseEnter={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='translate(-2px,-2px)';el.style.boxShadow='6px 6px 0px #ff6b35';}}
                onMouseLeave={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='';el.style.boxShadow='4px 4px 0px #ff6b35';}}
              ><PlusCircle size={13}/> INPUT BARU</button>
            </Link>
          )}
        </div>

        {/* Summary stats */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10 }}>
          {[
            { label:'Total Jam', val:`${totalHours}h`, color:'#4361ee', bg:'#eef2ff' },
            { label:'Task Selesai', val:`${doneCount}`, color:'#2dc653', bg:'#e8fdf0' },
            { label:'On-going', val:`${progressCount}`, color:'#ff6b35', bg:'#fff0ee' },
            { label:'Blocked', val:`${filtered.filter(l=>l.status==='blocked').length}`, color:'#e1306c', bg:'#fce4ec' },
          ].map(({ label, val, color, bg }) => (
            <div key={label} style={{ ...nb, padding:'12px 14px', borderTop:`3px solid ${color}`, boxShadow:'2px 2px 0px #1a1a1a' }}>
              <div style={{ fontSize:22, fontFamily:"'Space Mono',monospace", fontWeight:700, color }}>{val}</div>
              <div style={{ fontSize:11, color:'#8a847a', marginTop:2, fontWeight:600 }}>{label}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div style={{ ...nb, padding:'12px 14px', display:'flex', gap:8, flexWrap:'wrap', alignItems:'center', boxShadow:'2px 2px 0px #1a1a1a' }}>
          <div style={{ position:'relative', flex:'1 1 180px' }}>
            <Search size={13} style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', color:'#8a847a' }}/>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari task, anggota, proyek..." style={{ ...inp, paddingLeft:30, width:'100%' }}/>
          </div>
          <Filter size={13} color="#8a847a"/>
          <select value={filterStatus} onChange={e=>setFilterStatus(e.target.value)} style={{ ...inp }}>
            <option value="">Semua Status</option>
            <option value="done">Selesai</option>
            <option value="progress">On-going</option>
            <option value="blocked">Blocked</option>
          </select>
          <select value={filterMember} onChange={e=>setFilterMember(e.target.value)} style={{ ...inp }}>
            <option value="">Semua Anggota</option>
            {members.map(m=><option key={m} value={m}>{m}</option>)}
          </select>
          <select value={filterProject} onChange={e=>setFilterProject(e.target.value)} style={{ ...inp }}>
            <option value="">Semua Proyek</option>
            {projects.map(p=><option key={p} value={p}>{p}</option>)}
          </select>
          <select value={sortBy} onChange={e=>setSortBy(e.target.value as typeof sortBy)} style={{ ...inp }}>
            <option value="date">Tanggal (terbaru)</option>
            <option value="member">Nama Anggota</option>
            <option value="hours">Jam Kerja</option>
          </select>
        </div>

        {/* Cards */}
        <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
          {filtered.length===0 && (
            <div style={{ ...nb, padding:'40px', textAlign:'center', color:'#8a847a' }}>
              Tidak ada catatan ditemukan
            </div>
          )}
          {filtered.map((log, idx) => {
            const mc = memberColor(log.member);
            const s = STATUS_MAP[log.status];
            const expanded = expandedId===log.id;
            const isOwn = user?.name===log.member;
            return (
              <div key={log.id} style={{ ...nb, borderLeft:`4px solid ${mc}`, padding:0, overflow:'hidden', boxShadow:'3px 3px 0px #1a1a1a', transition:'box-shadow 0.1s' }}>
                <div style={{ padding:'12px 14px', display:'flex', gap:12, alignItems:'center', background: idx%2===0?'#fffef9':'#faf7f2' }}>
                  {/* Avatar */}
                  <div style={{ width:36, height:36, background:mc, border:'2px solid #1a1a1a', borderRadius:4, display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, color:mc==='#ffd60a'?'#1a1a1a':'#fffef9', flexShrink:0 }}>
                    {log.member.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2)}
                  </div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap', marginBottom:4 }}>
                      <span style={{ fontSize:13, fontWeight:700 }}>{log.task}</span>
                      <span style={{ fontSize:10, fontWeight:700, padding:'2px 8px', borderRadius:20, background:s.bg, color:s.color, border:`1.5px solid ${s.color}40` }}>{s.label}</span>
                      {log.imageUrl && <span style={{ fontSize:10, color:'#4361ee', display:'flex', alignItems:'center', gap:3 }}><Image size={10}/> Bukti</span>}
                    </div>
                    <div style={{ display:'flex', gap:12, flexWrap:'wrap' }}>
                      <span style={{ fontSize:11, fontWeight:600, color:mc }}>{log.member}</span>
                      <span style={{ fontSize:11, color:'#8a847a' }}>📁 {log.project}</span>
                      {log.platform&&<span style={{ fontSize:11, color:'#8a847a' }}>🌐 {log.platform}</span>}
                      <span style={{ fontSize:11, color:'#4361ee', display:'flex', alignItems:'center', gap:3 }}><Clock size={10}/>{log.hours}h</span>
                      <span style={{ fontSize:11, color:'#8a847a' }}>📅 {log.date}</span>
                    </div>
                  </div>
                  <div style={{ display:'flex', gap:6, flexShrink:0 }}>
                    {(log.notes||log.imageUrl) && (
                      <button onClick={()=>setExpandedId(expanded?null:log.id)} style={{ background:'#f5f0e8', border:'1.5px solid #c8c0b0', borderRadius:3, padding:'5px 8px', cursor:'pointer', display:'flex', alignItems:'center', gap:4, fontSize:11, fontWeight:600 }}>
                        <Eye size={11}/> {expanded?<ChevronUp size={11}/>:<ChevronDown size={11}/>}
                      </button>
                    )}
                    {(can('delete_worklogs')||(isOwn&&can('delete_worklogs'))) && (
                      <button onClick={()=>handleDelete(log.id)} style={{ background:'#fff0ee', border:'1.5px solid #ff6b35', borderRadius:3, padding:'5px 8px', cursor:'pointer', display:'flex' }}>
                        <Trash2 size={11} color="#cc4420"/>
                      </button>
                    )}
                  </div>
                </div>
                {/* Expanded detail */}
                {expanded && (
                  <div style={{ padding:'12px 14px', background:'#f5f0e8', borderTop:'2px solid #ede8de' }}>
                    {log.notes && <p style={{ fontSize:12, color:'#4a4542', lineHeight:1.6, marginBottom:log.imageUrl?10:0 }}>📝 {log.notes}</p>}
                    {log.imageUrl && (
                      <div>
                        <div style={{ fontSize:10, fontWeight:700, color:'#8a847a', letterSpacing:'0.06em', textTransform:'uppercase', marginBottom:6 }}>Bukti Gambar</div>
                        <img src={log.imageUrl} alt="Bukti" style={{ maxWidth:400, width:'100%', borderRadius:4, border:'2px solid #1a1a1a', maxHeight:200, objectFit:'cover' }} onError={e=>{(e.target as HTMLImageElement).style.display='none';}}/>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Layout>
  );
}
