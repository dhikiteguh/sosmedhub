import { useEffect, useState, useCallback } from 'react';
import Layout from '@/components/Layout';
import Head from 'next/head';
import { getWorkLogs, saveWorkLog, deleteWorkLog, WorkLog, genId, getMembers } from '@/lib/store';
import { getUser, can } from '@/lib/auth';
import { CheckSquare, Clock, AlertTriangle, Loader, Plus, Edit2, X, Check, Trash2, Image, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import { useRealtimeSync } from '@/hooks/useRealtimeData';
import Link from 'next/link';

const STATUS_MAP = {
  done:     { label:'✓ Selesai',  color:'#2dc653', bg:'#e8fdf0', border:'#2dc653' },
  progress: { label:'⟳ On-going', color:'#4361ee', bg:'#eef2ff', border:'#4361ee' },
  blocked:  { label:'✕ Blocked',  color:'#ff6b35', bg:'#fff0ee', border:'#ff6b35' },
};

const PLATFORMS = ['','Instagram','TikTok','Twitter','LinkedIn','YouTube','Facebook'];
const nb:React.CSSProperties = { background:'#fffef9', border:'2px solid #1a1a1a', boxShadow:'4px 4px 0px #1a1a1a', borderRadius:4 };
const inp:React.CSSProperties = { background:'#fffef9', border:'2px solid #1a1a1a', borderRadius:4, padding:'9px 12px', color:'#1a1a1a', fontSize:13, fontFamily:"'Space Grotesk',sans-serif", width:'100%' };
const lbl:React.CSSProperties = { display:'block', fontSize:10, fontWeight:700, marginBottom:5, letterSpacing:'0.06em', textTransform:'uppercase' as const, color:'#4a4542' };

export default function MyTasksPage() {
  const [logs, setLogs] = useState<WorkLog[]>([]);
  const [user, setUser] = useState<{ name:string; role:string }|null>(null);
  const [editingId, setEditingId] = useState<string|null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [expandedId, setExpandedId] = useState<string|null>(null);
  const [filterStatus, setFilterStatus] = useState<WorkLog['status']|''>('');
  const [lastUpdate, setLastUpdate] = useState('');

  type EditForm = { task:string; project:string; platform:string; hours:number; status:WorkLog['status']; notes:string; imageUrl:string; date:string };
  const emptyEdit = (log?: WorkLog): EditForm => ({
    task: log?.task||'', project: log?.project||'', platform: log?.platform||'',
    hours: log?.hours||1, status: log?.status||'done', notes: log?.notes||'',
    imageUrl: log?.imageUrl||'', date: log?.date||new Date().toISOString().slice(0,10),
  });
  const [editForm, setEditForm] = useState<EditForm>(emptyEdit());

  const reload = useCallback(() => {
    const u = getUser();
    setUser(u);
    if (u) {
      const all = getWorkLogs();
      setLogs(all.filter(l => l.member === u.name));
    }
    setLastUpdate(new Date().toLocaleTimeString('id-ID'));
  }, []);

  useRealtimeSync(reload, 2000);

  const myLogs = logs.filter(l => !filterStatus || l.status === filterStatus).sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt.localeCompare(a.createdAt));

  const stats = {
    total: logs.length,
    done: logs.filter(l=>l.status==='done').length,
    progress: logs.filter(l=>l.status==='progress').length,
    blocked: logs.filter(l=>l.status==='blocked').length,
    hours: logs.reduce((s,l)=>s+l.hours,0),
  };
  const completion = logs.length > 0 ? Math.round((stats.done/logs.length)*100) : 0;

  const handleUpdateStatus = (log: WorkLog, status: WorkLog['status']) => {
    saveWorkLog({ ...log, status, updatedAt: new Date().toISOString() }); reload();
  };

  const startEdit = (log: WorkLog) => {
    setEditingId(log.id);
    setEditForm(emptyEdit(log));
    setShowAddForm(false);
  };

  const handleSaveEdit = (log: WorkLog) => {
    saveWorkLog({ ...log, ...editForm, updatedAt: new Date().toISOString() }); setEditingId(null); reload();
  };

  const handleDelete = (id: string) => {
    if (!confirm('Hapus catatan ini?')) return;
    deleteWorkLog(id); reload();
  };

  const handleAddNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm.task.trim() || !editForm.project.trim() || !user) return;
    saveWorkLog({ id:genId(), member:user.name, ...editForm, createdAt:new Date().toISOString() }); setShowAddForm(false); setEditForm(emptyEdit()); reload();
  };

  const EditFields = ({ onSave, onCancel }: { onSave: () => void; onCancel: () => void }) => (
    <div style={{ padding:'14px', background:'#eef2ff', border:'2px solid #4361ee', borderRadius:4, display:'flex', flexDirection:'column', gap:11 }}>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
        <div><label style={lbl}>Tanggal</label><input type="date" value={editForm.date} onChange={e=>setEditForm({...editForm,date:e.target.value})} style={inp}/></div>
        <div><label style={lbl}>Jam Kerja</label><input type="number" min={0.5} max={24} step={0.5} value={editForm.hours} onChange={e=>setEditForm({...editForm,hours:+e.target.value})} style={inp}/></div>
      </div>
      <div><label style={lbl}>Deskripsi Task *</label><input value={editForm.task} onChange={e=>setEditForm({...editForm,task:e.target.value})} placeholder="Apa yang dikerjakan?" style={inp} required/></div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
        <div><label style={lbl}>Proyek *</label><input value={editForm.project} onChange={e=>setEditForm({...editForm,project:e.target.value})} placeholder="Nama proyek/campaign" style={inp} required/></div>
        <div><label style={lbl}>Platform</label>
          <select value={editForm.platform} onChange={e=>setEditForm({...editForm,platform:e.target.value})} style={inp}>
            {PLATFORMS.map(p=><option key={p} value={p}>{p||'Tidak ada'}</option>)}
          </select></div>
      </div>
      <div><label style={lbl}>Status</label>
        <div style={{ display:'flex', gap:7 }}>
          {(Object.entries(STATUS_MAP) as [WorkLog['status'],typeof STATUS_MAP[WorkLog['status']]][]).map(([k,v])=>(
            <button type="button" key={k} onClick={()=>setEditForm({...editForm,status:k})} style={{
              flex:1,padding:'8px',fontWeight:700,fontSize:12,borderRadius:4,cursor:'pointer',
              background:editForm.status===k?v.color:'#fffef9',color:editForm.status===k?'#fffef9':v.color,
              border:`2px solid ${v.color}`,boxShadow:editForm.status===k?'2px 2px 0px rgba(0,0,0,0.1)':'none',
              fontFamily:"'Space Grotesk',sans-serif",
            }}>{v.label}</button>
          ))}
        </div>
        {editForm.status==='blocked' && <p style={{ fontSize:11,color:'#cc4420',marginTop:4,fontWeight:600 }}>⚠ Jelaskan hambatan di kolom catatan</p>}
      </div>
      <div><label style={lbl}>Catatan</label><textarea value={editForm.notes} onChange={e=>setEditForm({...editForm,notes:e.target.value})} placeholder="Catatan, progress detail, atau hambatan..." rows={2} style={{ ...inp,resize:'vertical' }}/></div>
      <div><label style={lbl}>URL Bukti Gambar (Imgur)</label><input value={editForm.imageUrl} onChange={e=>setEditForm({...editForm,imageUrl:e.target.value})} placeholder="https://i.imgur.com/xxx.jpg" style={{ ...inp,fontFamily:"'Space Mono',monospace",fontSize:11 }}/></div>
      <div style={{ display:'flex', gap:8 }}>
        <button onClick={onSave} style={{ flex:1,padding:'9px',background:'#4361ee',border:'2px solid #1a1a1a',borderRadius:4,color:'#fffef9',fontWeight:700,fontSize:13,cursor:'pointer',fontFamily:"'Space Mono',monospace",boxShadow:'3px 3px 0px #1a1a1a' }}>
          <Check size={13} style={{display:'inline',marginRight:5}}/> Simpan
        </button>
        <button onClick={onCancel} style={{ padding:'9px 14px',background:'#fffef9',border:'2px solid #1a1a1a',borderRadius:4,fontWeight:600,cursor:'pointer' }}>Batal</button>
      </div>
    </div>
  );

  if (!user) return <Layout><div style={{padding:40,textAlign:'center',color:'#8a847a'}}>Memuat...</div></Layout>;

  return (
    <Layout>
      <Head><title>Task Saya · Tim Hore. CO</title></Head>
      <div className="fadeIn" style={{ display:'flex', flexDirection:'column', gap:16 }}>

        {/* Header */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12 }}>
          <div>
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:5 }}>
              <div style={{ background:'#ff4d8d', border:'2px solid #1a1a1a', borderRadius:4, padding:'4px 10px' }}>
                <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:11, color:'#fffef9' }}>TASK SAYA</span>
              </div>
            </div>
            <h1 style={{ fontSize:24, fontWeight:700 }}>Catatan Kerja: {user.name}</h1>
            <p style={{ color:'#8a847a', fontSize:13, marginTop:3 }}>{user.role} · {stats.total} task · Update: {lastUpdate}</p>
          </div>
          <div style={{ display:'flex', gap:8 }}>
            <button onClick={reload} style={{ display:'flex',alignItems:'center',gap:6,padding:'9px 14px',background:'#f5f0e8',border:'2px solid #1a1a1a',borderRadius:4,fontWeight:600,fontSize:12,cursor:'pointer',boxShadow:'2px 2px 0px #1a1a1a' }}>
              <RefreshCw size={12}/> Refresh
            </button>
            {can('create_worklogs') && (
              <button onClick={()=>{setShowAddForm(!showAddForm);setEditingId(null);setEditForm(emptyEdit());}} style={{ display:'flex',alignItems:'center',gap:8,padding:'9px 18px',background:showAddForm?'#f5f0e8':'#1a1a1a',border:'2px solid #1a1a1a',borderRadius:4,color:showAddForm?'#1a1a1a':'#ff6b35',fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:12,boxShadow:'4px 4px 0px #ff6b35',cursor:'pointer' }}>
                {showAddForm?<X size={13}/>:<Plus size={13}/>} {showAddForm?'Tutup':'+ Catatan Baru'}
              </button>
            )}
          </div>
        </div>

        {/* Stats */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:10 }}>
          {[
            { label:'Total Task',  val:stats.total,    color:'#4361ee' },
            { label:'Selesai',     val:stats.done,     color:'#2dc653' },
            { label:'On-going',    val:stats.progress, color:'#4361ee' },
            { label:'Blocked',     val:stats.blocked,  color:'#ff6b35' },
            { label:'Total Jam',   val:`${stats.hours}h`, color:'#7b2fff' },
          ].map(({ label,val,color }) => (
            <div key={label} style={{ ...nb,padding:'11px 13px',borderTop:`3px solid ${color}`,boxShadow:'2px 2px 0px #1a1a1a' }}>
              <div style={{ fontSize:20,fontFamily:"'Space Mono',monospace",fontWeight:700,color }}>{val}</div>
              <div style={{ fontSize:10,color:'#8a847a',marginTop:2,fontWeight:600 }}>{label}</div>
            </div>
          ))}
        </div>

        {/* Completion bar */}
        <div style={{ ...nb,padding:'12px 16px',boxShadow:'2px 2px 0px #1a1a1a' }}>
          <div style={{ display:'flex',justifyContent:'space-between',marginBottom:7 }}>
            <span style={{ fontSize:12,fontWeight:700 }}>Progress Keseluruhan</span>
            <span style={{ fontSize:13,fontFamily:"'Space Mono',monospace",fontWeight:700,color:completion>=70?'#2dc653':completion>=40?'#4361ee':'#ff6b35' }}>{completion}%</span>
          </div>
          <div style={{ height:10,background:'#ede8de',borderRadius:5,overflow:'hidden',border:'2px solid #1a1a1a' }}>
            <div style={{ height:'100%',width:`${completion}%`,background:completion>=70?'#2dc653':completion>=40?'#4361ee':'#ff6b35',borderRadius:5,transition:'width 0.5s ease' }}/>
          </div>
          <div style={{ display:'flex',gap:14,marginTop:8 }}>
            {[{l:'Selesai',v:stats.done,c:'#2dc653'},{l:'On-going',v:stats.progress,c:'#4361ee'},{l:'Blocked',v:stats.blocked,c:'#ff6b35'}].map(({l,v,c})=>(
              <span key={l} style={{ fontSize:11,color:c,fontWeight:600 }}>{v} {l}</span>
            ))}
          </div>
        </div>

        {/* Add form */}
        {showAddForm && can('create_worklogs') && (
          <div style={{ ...nb,overflow:'hidden',boxShadow:'4px 4px 0px #ff6b35' }}>
            <div style={{ padding:'11px 16px',borderBottom:'2px solid #1a1a1a',background:'#ff6b35' }}>
              <span style={{ fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:13 }}>+ TAMBAH CATATAN KERJA BARU</span>
            </div>
            <form onSubmit={handleAddNew} style={{ padding:'16px' }}>
              <EditFields onSave={()=>{}} onCancel={()=>{setShowAddForm(false);setEditForm(emptyEdit());}}/>
              <button type="submit" style={{ display:'none' }}/>
            </form>
          </div>
        )}

        {/* Filter */}
        <div style={{ ...nb,padding:'10px 14px',display:'flex',gap:8,alignItems:'center',boxShadow:'2px 2px 0px #1a1a1a',flexWrap:'wrap' }}>
          <span style={{ fontSize:11,fontWeight:700,color:'#4a4542' }}>Filter:</span>
        
          {[
            { val:'',        label:'Semua' },
            { val:'done',    label:'Selesai' },
            { val:'progress',label:'On-going' },
            { val:'blocked', label:'Blocked' },
          ].map(({ val, label }) => (
            <button key={val} onClick={()=>setFilterStatus(val as WorkLog['status']|'')} style={{
              padding:'5px 13px',fontWeight:700,fontSize:11,borderRadius:4,cursor:'pointer',
              background:filterStatus===val?'#1a1a1a':'#f5f0e8',color:filterStatus===val?'#fffef9':'#4a4542',
              border:`1.5px solid ${filterStatus===val?'#1a1a1a':'#c8c0b0'}`,fontFamily:"'Space Grotesk',sans-serif",
            }}>{label}</button>
          ))}
          <span style={{ marginLeft:'auto',fontSize:11,color:'#8a847a',fontWeight:600 }}>{myLogs.length} task</span>
        </div>

        {/* Task list */}
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {myLogs.length===0 && (
            <div style={{ ...nb,padding:'40px',textAlign:'center',color:'#8a847a' }}>
              <CheckSquare size={32} color="#c8c0b0" style={{marginBottom:12}}/><br/>
              Belum ada catatan kerja. {can('create_worklogs')&&<>Klik "<strong>+ Catatan Baru</strong>" untuk mulai.</>}
            </div>
          )}
          {myLogs.map((log) => {
            const s = STATUS_MAP[log.status];
            const isEditing = editingId===log.id;
            const isExpanded = expandedId===log.id;
            return (
              <div key={log.id} style={{ ...nb,padding:0,overflow:'hidden',borderLeft:`4px solid ${s.color}`,boxShadow:`3px 3px 0px ${s.color}40` }}>
                {/* Card header */}
                <div style={{ padding:'12px 14px',display:'flex',gap:12,alignItems:'flex-start',background:'#fffef9' }}>
                  <div style={{ flex:1,minWidth:0 }}>
                    <div style={{ display:'flex',alignItems:'center',gap:8,flexWrap:'wrap',marginBottom:5 }}>
                      <span style={{ fontSize:13,fontWeight:700 }}>{log.task}</span>
                      <span style={{ fontSize:10,fontWeight:700,padding:'2px 8px',borderRadius:20,background:s.bg,color:s.color,border:`1.5px solid ${s.color}40` }}>{s.label}</span>
                      {log.imageUrl && <span style={{ fontSize:10,color:'#4361ee',display:'flex',alignItems:'center',gap:3 }}><Image size={10}/> Bukti</span>}
                    </div>
                    <div style={{ display:'flex',gap:10,flexWrap:'wrap' }}>
                      <span style={{ fontSize:11,color:'#8a847a' }}>📁 {log.project}</span>
                      {log.platform&&<span style={{ fontSize:11,color:'#8a847a' }}>🌐 {log.platform}</span>}
                      <span style={{ fontSize:11,color:'#4361ee',fontWeight:600 }}><Clock size={10} style={{display:'inline',marginRight:2}}/>{log.hours}h</span>
                      <span style={{ fontSize:11,color:'#8a847a' }}>📅 {log.date}</span>
                      {log.updatedAt && <span style={{ fontSize:10,color:'#c8c0b0' }}>diupdate {new Date(log.updatedAt).toLocaleDateString('id-ID')}</span>}
                    </div>
                  </div>
                  <div style={{ display:'flex',gap:5,flexShrink:0 }}>
                    {(log.notes||log.imageUrl) && (
                      <button onClick={()=>setExpandedId(isExpanded?null:log.id)} style={{ background:'#f5f0e8',border:'1.5px solid #c8c0b0',borderRadius:3,padding:'5px 7px',cursor:'pointer',display:'flex',alignItems:'center',gap:3,fontSize:10 }}>
                        {isExpanded?<ChevronUp size={11}/>:<ChevronDown size={11}/>}
                      </button>
                    )}
                    <button onClick={()=>isEditing?setEditingId(null):startEdit(log)} style={{ background:isEditing?'#eef2ff':'#f5f0e8',border:`1.5px solid ${isEditing?'#4361ee':'#c8c0b0'}`,borderRadius:3,padding:'5px 7px',cursor:'pointer',display:'flex' }}>
                      <Edit2 size={11} color={isEditing?'#4361ee':'#8a847a'}/>
                    </button>
                    <button onClick={()=>handleDelete(log.id)} style={{ background:'#fff0ee',border:'1.5px solid #ff6b35',borderRadius:3,padding:'5px 7px',cursor:'pointer',display:'flex' }}>
                      <Trash2 size={11} color="#cc4420"/>
                    </button>
                  </div>
                </div>

                {/* Quick status update buttons */}
                {!isEditing && (
                  <div style={{ padding:'8px 14px',borderTop:'1px solid #ede8de',background:'#faf7f2',display:'flex',gap:5 }}>
                    <span style={{ fontSize:10,color:'#8a847a',alignSelf:'center',fontWeight:600,marginRight:4 }}>Update:</span>
                    {(Object.entries(STATUS_MAP) as [WorkLog['status'],typeof STATUS_MAP[WorkLog['status']]][]).map(([k,v])=>(
                      <button key={k} onClick={()=>handleUpdateStatus(log,k)} style={{
                        padding:'4px 10px',fontWeight:700,fontSize:10,borderRadius:3,cursor:'pointer',
                        background:log.status===k?v.color:v.bg,color:log.status===k?'#fffef9':v.color,
                        border:`1.5px solid ${v.color}`,opacity:log.status===k?1:0.7,
                        fontFamily:"'Space Grotesk',sans-serif",
                      }}>{v.label}</button>
                    ))}
                  </div>
                )}

                {/* Expanded notes/image */}
                {isExpanded && !isEditing && (
                  <div style={{ padding:'12px 14px',background:'#f5f0e8',borderTop:'1.5px solid #ede8de' }}>
                    {log.notes && <p style={{ fontSize:12,color:'#4a4542',lineHeight:1.6,marginBottom:log.imageUrl?10:0 }}>📝 {log.notes}</p>}
                    {log.imageUrl && (
                      <div>
                        <div style={{ fontSize:10,fontWeight:700,color:'#8a847a',textTransform:'uppercase' as const,letterSpacing:'0.06em',marginBottom:6 }}>Bukti Gambar</div>
                        <img src={log.imageUrl} alt="Bukti" style={{ maxWidth:400,width:'100%',borderRadius:4,border:'2px solid #1a1a1a',maxHeight:200,objectFit:'cover' }} onError={e=>{(e.target as HTMLImageElement).style.display='none';}}/>
                      </div>
                    )}
                  </div>
                )}

                {/* Edit form */}
                {isEditing && (
                  <div style={{ padding:'14px',borderTop:'2px solid #4361ee',background:'#f5f0e8' }}>
                    <EditFields onSave={()=>handleSaveEdit(log)} onCancel={()=>setEditingId(null)}/>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Link to all worklogs */}
        <div style={{ textAlign:'center',paddingTop:8 }}>
          <Link href="/worklogs">
            <button style={{ padding:'10px 24px',background:'#f5f0e8',border:'2px solid #1a1a1a',borderRadius:4,fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:12,cursor:'pointer',boxShadow:'3px 3px 0px #1a1a1a' }}>
              📋 Lihat Semua Catatan Tim →
            </button>
          </Link>
        </div>
      </div>
    </Layout>
  );
}
