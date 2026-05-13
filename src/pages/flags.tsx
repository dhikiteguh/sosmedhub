import { useEffect, useState, useCallback } from 'react';
import Layout from '@/components/Layout';
import Head from 'next/head';
import { getFlags, saveFlag, deleteFlag, addFlagComment, getMembers, genId, Flag, FlagType, FlagPriority, FlagStatus, FlagComment } from '@/lib/store';
import { getUser, can } from '@/lib/auth';
import { Flag as FlagIcon, Plus, X, Trash2, MessageCircle, ChevronDown, ChevronUp, Clock, User, Tag, AlertTriangle, CheckCircle, Circle, Zap, Send, Image } from 'lucide-react';

const TYPE_MAP: Record<FlagType, { label:string; color:string; bg:string; emoji:string }> = {
  event:    { label:'Event',    color:'#4361ee', bg:'#eef2ff', emoji:'📅' },
  issue:    { label:'Issue',    color:'#ff6b35', bg:'#fff0ee', emoji:'⚠️' },
  bug:      { label:'Bug',      color:'#e1306c', bg:'#fce4ec', emoji:'🐛' },
  feature:  { label:'Feature',  color:'#2dc653', bg:'#e8fdf0', emoji:'✨' },
  campaign: { label:'Campaign', color:'#7b2fff', bg:'#f3eeff', emoji:'🎯' },
};

const PRIORITY_MAP: Record<FlagPriority, { label:string; color:string; bg:string; icon: React.ElementType }> = {
  low:      { label:'Low',      color:'#8a847a', bg:'#f5f0e8', icon:Circle },
  medium:   { label:'Medium',   color:'#ffd60a', bg:'#fffbe6', icon:ChevronDown },
  high:     { label:'High',     color:'#ff6b35', bg:'#fff0ee', icon:ChevronUp },
  critical: { label:'Critical', color:'#e1306c', bg:'#fce4ec', icon:AlertTriangle },
};

const STATUS_MAP: Record<FlagStatus, { label:string; color:string; bg:string; icon: React.ElementType }> = {
  open:        { label:'Open',       color:'#4361ee', bg:'#eef2ff', icon:Circle },
  in_progress: { label:'In Progress',color:'#ff6b35', bg:'#fff0ee', icon:Zap },
  resolved:    { label:'Resolved',   color:'#2dc653', bg:'#e8fdf0', icon:CheckCircle },
  closed:      { label:'Closed',     color:'#8a847a', bg:'#f5f0e8', icon:X },
};

const nb: React.CSSProperties = { background:'#fffef9', border:'2px solid #1a1a1a', boxShadow:'4px 4px 0px #1a1a1a', borderRadius:4 };
const inp: React.CSSProperties = { background:'#fffef9', border:'2px solid #1a1a1a', borderRadius:4, padding:'9px 12px', color:'#1a1a1a', fontSize:13, fontFamily:"'Space Grotesk',sans-serif", width:'100%' };
const lbl: React.CSSProperties = { display:'block', fontSize:10, fontWeight:700, marginBottom:5, letterSpacing:'0.06em', textTransform:'uppercase' as const, color:'#4a4542' };

export default function FlagsPage() {
  const [flags, setFlags] = useState<Flag[]>([]);
  const [members, setMembers] = useState<string[]>([]);
  const [user, setUser] = useState<{ name:string; role:string } | null>(null);
  const [filterType, setFilterType] = useState<FlagType|''>('');
  const [filterStatus, setFilterStatus] = useState<FlagStatus|''>('');
  const [filterPriority, setFilterPriority] = useState<FlagPriority|''>('');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedFlag, setSelectedFlag] = useState<Flag|null>(null);
  const [commentText, setCommentText] = useState('');
  const [commentImg, setCommentImg] = useState('');

  const emptyForm = (): Omit<Flag,'id'|'comments'|'createdAt'|'updatedAt'> => ({
    title:'', description:'', type:'issue', priority:'medium', status:'open',
    assignees:[], reporter: user?.name||'', dueDate:'', imageUrl:'', tags:[], relatedDate:'',
  });
  const [form, setForm] = useState(emptyForm);
  const [tagInput, setTagInput] = useState('');

  const reload = useCallback(() => {
    setFlags(getFlags());
    setMembers(getMembers().map(m=>m.name));
    setUser(getUser());
  }, []);

  useEffect(() => { reload(); }, [reload]);

  const filtered = flags
    .filter(f=>!filterType||f.type===filterType)
    .filter(f=>!filterStatus||f.status===filterStatus)
    .filter(f=>!filterPriority||f.priority===filterPriority)
    .filter(f=>!search||f.title.toLowerCase().includes(search.toLowerCase())||f.description.toLowerCase().includes(search.toLowerCase()))
    .sort((a,b)=>{
      const po = {critical:0,high:1,medium:2,low:3};
      return (po[a.priority]||3)-(po[b.priority]||3)||b.createdAt.localeCompare(a.createdAt);
    });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const flag: Flag = {
      id: genId(), ...form,
      reporter: user?.name||'',
      comments: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    saveFlag(flag); setShowForm(false);
    setForm(emptyForm());
    setTagInput('');
    reload();
  };

  const handleStatusChange = (flag: Flag, status: FlagStatus) => {
    saveFlag({ ...flag, status });
    if (selectedFlag?.id===flag.id) setSelectedFlag({ ...flag, status });
    reload();
  };

  const handleDelete = (id: string) => {
    if (!confirm('Hapus flag ini?')) return;
    deleteFlag(id); setSelectedFlag(null); reload();
  };

  const handleAddComment = () => {
    if (!commentText.trim()||!selectedFlag||!user) return;
    const comment: FlagComment = { id:genId(), author:user.name, content:commentText, imageUrl:commentImg||undefined, createdAt:new Date().toISOString() };
    addFlagComment(selectedFlag.id, comment); setCommentText(''); setCommentImg('');
    const updated = getFlags().find(f=>f.id===selectedFlag.id);
    if (updated) setSelectedFlag(updated);
    reload();
  };

  const openFlag = (flag: Flag) => {
    const fresh = getFlags().find(f=>f.id===flag.id)||flag;
    setSelectedFlag(fresh);
  };

  const addTag = () => {
    if (!tagInput.trim()) return;
    setForm({ ...form, tags:[...form.tags, tagInput.trim().toLowerCase()] });
    setTagInput('');
  };

  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});

  const canManage = can('manage_flags');
  const canCreate = can('create_flags');

  return (
    <Layout>
      <Head><title>Flag & Issue · Tim Hore. CO</title></Head>
      <div className="fadeIn" style={{display:'flex',flexDirection:'column',gap:16}}>

        {/* Header */}
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:12}}>
          <div>
            <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:5}}>
              <div style={{background:'#ff6b35',border:'2px solid #1a1a1a',borderRadius:4,padding:'4px 10px'}}>
                <span style={{fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:11}}>🚩 FLAG & ISSUE</span>
              </div>
            </div>
            <h1 style={{fontSize:24,fontWeight:700}}>Flag, Event & Issue</h1>
            <p style={{color:'#8a847a',fontSize:13,marginTop:3}}>{flags.length} total · {flags.filter(f=>f.status==='open').length} open · {flags.filter(f=>f.status==='in_progress').length} in progress</p>
          </div>
          {canCreate && (
            <button onClick={()=>setShowForm(!showForm)} style={{
              display:'flex',alignItems:'center',gap:8,padding:'10px 18px',
              background:showForm?'#fffef9':'#1a1a1a',border:'2px solid #1a1a1a',borderRadius:4,
              color:showForm?'#1a1a1a':'#ff6b35',fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:12,
              boxShadow:'4px 4px 0px #ff6b35',cursor:'pointer',transition:'transform 0.1s,box-shadow 0.1s',
            }}
              onMouseEnter={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='translate(-2px,-2px)';el.style.boxShadow='6px 6px 0px #ff6b35';}}
              onMouseLeave={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='';el.style.boxShadow='4px 4px 0px #ff6b35';}}
            >{showForm?<X size={14}/>:<Plus size={14}/>} {showForm?'Tutup':'Buat Flag Baru'}</button>
          )}
        </div>

        {/* Create Form */}
        {showForm && canCreate && (
          <div style={{...nb,overflow:'hidden',boxShadow:'4px 4px 0px #ff6b35'}}>
            <div style={{padding:'12px 18px',borderBottom:'2px solid #1a1a1a',background:'#ff6b35'}}>
              <span style={{fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:13}}>🚩 BUAT FLAG / ISSUE BARU</span>
            </div>
            <form onSubmit={handleSubmit} style={{padding:'20px',display:'flex',flexDirection:'column',gap:14}}>
              <div>
                <label style={lbl}>Judul Flag *</label>
                <input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Deskripsi singkat issue atau event..." style={inp} required maxLength={200}/>
              </div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:12}}>
                <div>
                  <label style={lbl}>Tipe</label>
                  <select value={form.type} onChange={e=>setForm({...form,type:e.target.value as FlagType})} style={inp}>
                    {(Object.entries(TYPE_MAP) as [FlagType,typeof TYPE_MAP[FlagType]][]).map(([k,v])=>(
                      <option key={k} value={k}>{v.emoji} {v.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={lbl}>Prioritas</label>
                  <select value={form.priority} onChange={e=>setForm({...form,priority:e.target.value as FlagPriority})} style={inp}>
                    {Object.entries(PRIORITY_MAP).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
                <div>
                  <label style={lbl}>Due Date</label>
                  <input type="date" value={form.dueDate||''} onChange={e=>setForm({...form,dueDate:e.target.value})} style={inp}/>
                </div>
              </div>
              <div>
                <label style={lbl}>Deskripsi</label>
                <textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} rows={3} placeholder="Jelaskan detail issue, konteks, atau rencana event..." style={{...inp,resize:'vertical'}}/>
              </div>
              <div>
                <label style={lbl}>Assign ke (bisa lebih dari satu)</label>
                <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                  {members.map(m=>{
                    const sel = form.assignees.includes(m);
                    return (
                      <button type="button" key={m} onClick={()=>setForm({...form,assignees:sel?form.assignees.filter(a=>a!==m):[...form.assignees,m]})} style={{
                        padding:'5px 12px',borderRadius:4,fontSize:12,fontWeight:700,cursor:'pointer',
                        background:sel?'#4361ee':'#f5f0e8',color:sel?'#fffef9':'#4a4542',
                        border:`2px solid ${sel?'#4361ee':'#c8c0b0'}`,boxShadow:sel?'2px 2px 0px #1a1a1a30':'none',
                      }}>{sel?'✓ ':''}{m}</button>
                    );
                  })}
                </div>
              </div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
                <div>
                  <label style={lbl}>Tags</label>
                  <div style={{display:'flex',gap:6}}>
                    <input value={tagInput} onChange={e=>setTagInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addTag();}}} placeholder="Ketik + Enter" style={{...inp,flex:1}}/>
                    <button type="button" onClick={addTag} style={{padding:'9px 12px',background:'#ffd60a',border:'2px solid #1a1a1a',borderRadius:4,fontWeight:700,fontSize:12,cursor:'pointer'}}>+</button>
                  </div>
                  {form.tags.length>0&&<div style={{display:'flex',flexWrap:'wrap',gap:4,marginTop:6}}>{form.tags.map(t=>(
                    <span key={t} style={{fontSize:10,fontWeight:700,padding:'2px 8px',background:'#1a1a1a',color:'#ffd60a',borderRadius:3,cursor:'pointer'}} onClick={()=>setForm({...form,tags:form.tags.filter(x=>x!==t)})}>{t} ×</span>
                  ))}</div>}
                </div>
                <div>
                  <label style={lbl}>URL Gambar (Imgur)</label>
                  <input value={form.imageUrl||''} onChange={e=>setForm({...form,imageUrl:e.target.value})} placeholder="https://i.imgur.com/xxx.jpg" style={{...inp,fontSize:11,fontFamily:"'Space Mono',monospace"}}/>
                </div>
              </div>
              <div style={{display:'flex',gap:10,paddingTop:6,borderTop:'2px solid #ede8de'}}>
                <button type="submit" style={{flex:1,padding:'11px',background:'#ff6b35',border:'2px solid #1a1a1a',borderRadius:4,fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:13,boxShadow:'3px 3px 0px #1a1a1a',cursor:'pointer'}}>
                  🚩 SIMPAN FLAG
                </button>
                <button type="button" onClick={()=>{setShowForm(false);setForm(emptyForm());}} style={{padding:'11px 16px',background:'#fffef9',border:'2px solid #1a1a1a',borderRadius:4,fontWeight:600,cursor:'pointer'}}>Batal</button>
              </div>
            </form>
          </div>
        )}

        {/* Filters */}
        <div style={{...nb,padding:'12px 16px',display:'flex',gap:8,flexWrap:'wrap',alignItems:'center',boxShadow:'2px 2px 0px #1a1a1a'}}>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari flag..." style={{...inp,width:180,padding:'7px 12px'}}/>
          <select value={filterType} onChange={e=>setFilterType(e.target.value as FlagType|'')} style={{...inp,width:'auto',padding:'7px 10px'}}>
            <option value="">Semua Tipe</option>
            {Object.entries(TYPE_MAP).map(([k,v])=><option key={k} value={k}>{v.emoji} {v.label}</option>)}
          </select>
          <select value={filterStatus} onChange={e=>setFilterStatus(e.target.value as FlagStatus|'')} style={{...inp,width:'auto',padding:'7px 10px'}}>
            <option value="">Semua Status</option>
            {Object.entries(STATUS_MAP).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
          </select>
          <select value={filterPriority} onChange={e=>setFilterPriority(e.target.value as FlagPriority|'')} style={{...inp,width:'auto',padding:'7px 10px'}}>
            <option value="">Semua Prioritas</option>
            {Object.entries(PRIORITY_MAP).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
          </select>
          <span style={{marginLeft:'auto',fontSize:11,color:'#8a847a',fontWeight:600}}>{filtered.length} flag</span>
        </div>

        <div style={{display:'grid',gridTemplateColumns:selectedFlag?'1fr 400px':'1fr',gap:16,alignItems:'start'}}>
          {/* Flag list */}
          <div style={{display:'flex',flexDirection:'column',gap:10}}>
            {filtered.length===0&&(
              <div style={{...nb,padding:'40px',textAlign:'center',color:'#8a847a'}}>
                <FlagIcon size={32} color="#c8c0b0" style={{marginBottom:12}}/><br/>
                Tidak ada flag ditemukan
              </div>
            )}
            {filtered.map(flag=>{
              const T=TYPE_MAP[flag.type];
              const P=PRIORITY_MAP[flag.priority];
              const S=STATUS_MAP[flag.status];
              const SI=S.icon;
              const isSelected=selectedFlag?.id===flag.id;
              return (
                <div key={flag.id} onClick={()=>isSelected?setSelectedFlag(null):openFlag(flag)} style={{
                  ...nb, padding:'14px 16px', cursor:'pointer',
                  borderLeft:`4px solid ${T.color}`,
                  boxShadow:isSelected?`4px 4px 0px ${T.color}`:'4px 4px 0px #1a1a1a',
                  borderColor:isSelected?T.color:'#1a1a1a',
                  transition:'box-shadow 0.1s,border-color 0.1s',
                }}>
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:10,marginBottom:8}}>
                    <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap'}}>
                      <span style={{fontSize:11,fontWeight:700,padding:'2px 9px',borderRadius:3,background:T.bg,color:T.color,border:`1.5px solid ${T.color}40`}}>{T.emoji} {T.label}</span>
                      <span style={{fontSize:11,fontWeight:700,padding:'2px 9px',borderRadius:3,background:P.bg,color:P.color,border:`1.5px solid ${P.color}40`}}>{P.label}</span>
                      <span style={{fontSize:11,fontWeight:700,padding:'2px 9px',borderRadius:3,background:S.bg,color:S.color,border:`1.5px solid ${S.color}40`,display:'flex',alignItems:'center',gap:4}}>
                        <SI size={10}/>{S.label}
                      </span>
                    </div>
                    <div style={{display:'flex',gap:6,flexShrink:0}}>
                      {canManage && (
                        <button onClick={e=>{e.stopPropagation();handleDelete(flag.id);}} style={{background:'#fff0ee',border:'1.5px solid #ff6b35',borderRadius:3,padding:'3px 7px',cursor:'pointer',display:'flex'}}>
                          <Trash2 size={11} color="#cc4420"/>
                        </button>
                      )}
                    </div>
                  </div>
                  <h3 style={{fontSize:14,fontWeight:700,marginBottom:5,lineHeight:1.3}}>{flag.title}</h3>
                  <p style={{fontSize:12,color:'#4a4542',marginBottom:8,lineHeight:1.5,display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical' as const,overflow:'hidden'}}>{flag.description}</p>
                  <div style={{display:'flex',gap:12,flexWrap:'wrap',alignItems:'center'}}>
                    <span style={{fontSize:11,color:'#8a847a',display:'flex',alignItems:'center',gap:4}}><User size={10}/>{flag.reporter}</span>
                    {flag.dueDate&&<span style={{fontSize:11,color:'#8a847a',display:'flex',alignItems:'center',gap:4}}><Clock size={10}/>Due: {flag.dueDate}</span>}
                    <span style={{fontSize:11,color:'#8a847a',display:'flex',alignItems:'center',gap:4}}><MessageCircle size={10}/>{flag.comments.length} komentar</span>
                    {flag.assignees.length>0&&<span style={{fontSize:11,color:'#8a847a'}}>→ {flag.assignees.slice(0,2).join(', ')}{flag.assignees.length>2?` +${flag.assignees.length-2}`:''}</span>}
                    {flag.tags.map(t=>(
                      <span key={t} style={{fontSize:9,fontWeight:700,padding:'1px 6px',background:'#1a1a1a',color:'#ffd60a',borderRadius:2}}>{t}</span>
                    ))}
                  </div>
                  {/* Quick status change */}
                  <div style={{display:'flex',gap:4,marginTop:10,paddingTop:8,borderTop:'1px solid #ede8de'}} onClick={e=>e.stopPropagation()}>
                    {(Object.entries(STATUS_MAP) as [FlagStatus,typeof STATUS_MAP[FlagStatus]][]).map(([k,v])=>(
                      <button key={k} onClick={()=>handleStatusChange(flag,k)} style={{
                        fontSize:10,fontWeight:700,padding:'3px 9px',borderRadius:3,cursor:'pointer',
                        background:flag.status===k?v.color:'#f5f0e8',
                        color:flag.status===k?'#fffef9':v.color,
                        border:`1.5px solid ${flag.status===k?v.color:'#c8c0b0'}`,
                      }}>{v.label}</button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Flag detail panel */}
          {selectedFlag&&(()=>{
            const T=TYPE_MAP[selectedFlag.type];
            const P=PRIORITY_MAP[selectedFlag.priority];
            const S=STATUS_MAP[selectedFlag.status];
            return (
              <div style={{...nb,overflow:'hidden',position:'sticky',top:20,boxShadow:`4px 4px 0px ${T.color}`}}>
                <div style={{background:T.color,borderBottom:'2px solid #1a1a1a',padding:'12px 16px',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                  <span style={{fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:12,color:'#fffef9'}}>{T.emoji} {T.label.toUpperCase()}</span>
                  <button onClick={()=>setSelectedFlag(null)} style={{background:'transparent',border:'2px solid rgba(255,255,255,0.5)',borderRadius:3,padding:'2px 6px',color:'#fffef9',cursor:'pointer',fontWeight:700}}>✕</button>
                </div>
                <div style={{padding:'14px 16px',maxHeight:'80vh',overflowY:'auto'}}>
                  <h2 style={{fontSize:15,fontWeight:700,marginBottom:10,lineHeight:1.4}}>{selectedFlag.title}</h2>
                  <div style={{display:'flex',gap:6,flexWrap:'wrap',marginBottom:12}}>
                    <span style={{fontSize:10,fontWeight:700,padding:'2px 8px',borderRadius:3,background:P.bg,color:P.color,border:`1.5px solid ${P.color}40`}}>{P.label}</span>
                    <span style={{fontSize:10,fontWeight:700,padding:'2px 8px',borderRadius:3,background:S.bg,color:S.color,border:`1.5px solid ${S.color}40`}}>{S.label}</span>
                  </div>
                  <p style={{fontSize:13,color:'#4a4542',lineHeight:1.6,marginBottom:12}}>{selectedFlag.description}</p>
                  {selectedFlag.imageUrl&&<img src={selectedFlag.imageUrl} alt="Flag" style={{width:'100%',borderRadius:3,border:'1.5px solid #c8c0b0',marginBottom:12,maxHeight:160,objectFit:'cover'}} onError={e=>{(e.target as HTMLImageElement).style.display='none';}}/>}
                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:14}}>
                    {[
                      {icon:User,label:'Reporter',val:selectedFlag.reporter},
                      {icon:Clock,label:'Due Date',val:selectedFlag.dueDate||'—'},
                      {icon:Tag,label:'Assignee',val:selectedFlag.assignees.join(', ')||'—'},
                    ].map(({icon:I,label,val})=>(
                      <div key={label} style={{background:'#f5f0e8',border:'1.5px solid #c8c0b0',borderRadius:4,padding:'8px 10px'}}>
                        <div style={{fontSize:9,fontWeight:700,color:'#8a847a',letterSpacing:'0.06em',textTransform:'uppercase',marginBottom:3}}>{label}</div>
                        <div style={{fontSize:12,fontWeight:600,display:'flex',alignItems:'center',gap:5}}><I size={10} color="#8a847a"/>{val}</div>
                      </div>
                    ))}
                    {selectedFlag.tags.length>0&&(
                      <div style={{background:'#f5f0e8',border:'1.5px solid #c8c0b0',borderRadius:4,padding:'8px 10px',gridColumn:'1/-1'}}>
                        <div style={{fontSize:9,fontWeight:700,color:'#8a847a',letterSpacing:'0.06em',textTransform:'uppercase',marginBottom:5}}>Tags</div>
                        <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>{selectedFlag.tags.map(t=><span key={t} style={{fontSize:9,fontWeight:700,padding:'1px 6px',background:'#1a1a1a',color:'#ffd60a',borderRadius:2}}>{t}</span>)}</div>
                      </div>
                    )}
                  </div>

                  {/* Comments */}
                  <div style={{borderTop:'2px solid #ede8de',paddingTop:12}}>
                    <div style={{fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:11,marginBottom:10}}>💬 DISKUSI ({selectedFlag.comments.length})</div>
                    <div style={{display:'flex',flexDirection:'column',gap:8,marginBottom:12,maxHeight:200,overflowY:'auto'}}>
                      {selectedFlag.comments.length===0&&<p style={{fontSize:12,color:'#8a847a',textAlign:'center',padding:'12px 0'}}>Belum ada komentar</p>}
                      {selectedFlag.comments.map(c=>(
                        <div key={c.id} style={{background:'#f5f0e8',border:'1.5px solid #c8c0b0',borderRadius:4,padding:'9px 11px'}}>
                          <div style={{display:'flex',justifyContent:'space-between',marginBottom:5}}>
                            <span style={{fontSize:11,fontWeight:700}}>{c.author}</span>
                            <span style={{fontSize:10,color:'#8a847a'}}>{fmtDate(c.createdAt)}</span>
                          </div>
                          <p style={{fontSize:12,color:'#4a4542',lineHeight:1.5,margin:0}}>{c.content}</p>
                          {c.imageUrl&&<img src={c.imageUrl} alt="Bukti" style={{width:'100%',borderRadius:3,marginTop:6,maxHeight:100,objectFit:'cover',border:'1px solid #c8c0b0'}} onError={e=>{(e.target as HTMLImageElement).style.display='none';}}/>}
                        </div>
                      ))}
                    </div>
                    {/* Add comment */}
                    <div style={{display:'flex',flexDirection:'column',gap:6}}>
                      <textarea value={commentText} onChange={e=>setCommentText(e.target.value)} placeholder="Tulis komentar / update status..." rows={2} style={{...inp,resize:'vertical',fontSize:12}}/>
                      <input value={commentImg} onChange={e=>setCommentImg(e.target.value)} placeholder="URL gambar bukti Imgur (opsional)" style={{...inp,fontSize:11,fontFamily:"'Space Mono',monospace"}}/>
                      <button onClick={handleAddComment} disabled={!commentText.trim()} style={{
                        padding:'9px',background:commentText.trim()?T.color:'#c8c0b0',border:'2px solid #1a1a1a',borderRadius:4,
                        fontWeight:700,fontSize:12,color:'#fffef9',cursor:commentText.trim()?'pointer':'not-allowed',
                        display:'flex',alignItems:'center',justifyContent:'center',gap:6,
                        boxShadow:commentText.trim()?'2px 2px 0px #1a1a1a':'none',fontFamily:"'Space Mono',monospace",
                      }}>
                        <Send size={12}/> KIRIM KOMENTAR
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </Layout>
  );
}
