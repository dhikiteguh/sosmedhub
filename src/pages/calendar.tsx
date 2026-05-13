import { useEffect, useState, useCallback } from 'react';
import Layout from '@/components/Layout';
import Head from 'next/head';
import { getCalendarEvents, saveCalendarEvent, deleteCalendarEvent, getMembers, CalendarEvent, EventType, genId } from '@/lib/store';
import { getShareTokens, createShareToken, revokeShareToken, reactivateShareToken, deleteShareToken, ShareToken, getUser, can } from '@/lib/auth';
import { ChevronLeft, ChevronRight, Plus, X, Trash2, Clock, User, Tag, FileText, Share2, Copy, Check, RefreshCw, AlertCircle } from 'lucide-react';
import { useRealtimeSync } from '@/hooks/useRealtimeData';

const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const DAYS = ['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
const EVENT_TYPES: { val: EventType; label: string; color: string; bg: string }[] = [
  { val:'content',  label:'Konten',    color:'#e1306c', bg:'#fce4ec' },
  { val:'activity', label:'Aktivitas', color:'#4361ee', bg:'#e8eafd' },
  { val:'reminder', label:'Pengingat', color:'#ff6b35', bg:'#fff3ef' },
];
const PLATFORMS = ['Instagram','TikTok','Twitter','LinkedIn','YouTube','Facebook'];
const PLT_COLORS: Record<string,string> = { Instagram:'#e1306c',TikTok:'#69c9d0',Twitter:'#1da1f2',LinkedIn:'#0a66c2',YouTube:'#ff0000',Facebook:'#1877f2' };
const TYPE_ACCENT: Record<EventType,string> = { content:'#e1306c', activity:'#4361ee', reminder:'#ff6b35' };
function getDIM(y:number,m:number){return new Date(y,m+1,0).getDate();}
function getFirst(y:number,m:number){return new Date(y,m,1).getDay();}

type ModalType = 'add'|'view'|'share'|null;

export default function CalendarPage() {
  const today = new Date();
  const [year,setYear] = useState(today.getFullYear());
  const [month,setMonth] = useState(today.getMonth());
  const [events,setEvents] = useState<CalendarEvent[]>([]);
  const [members,setMembers] = useState<string[]>([]);
  const [currentUser,setCurrentUser] = useState<{name:string;role:string}|null>(null);
  const [selectedDate,setSelectedDate] = useState<string|null>(null);
  const [selectedEvent,setSelectedEvent] = useState<CalendarEvent|null>(null);
  const [modal,setModal] = useState<ModalType>(null);
  const [filterType,setFilterType] = useState<EventType|''>('');
  const [shareTokens,setShareTokens] = useState<ShareToken[]>([]);
  const [shareLabel,setShareLabel] = useState('');
  const [copiedToken,setCopiedToken] = useState('');

  const reload = useCallback(() => {
    setEvents(getCalendarEvents());
    setMembers(getMembers().map(m=>m.name));
    setShareTokens(getShareTokens());
  }, []);

  useEffect(() => {
    setCurrentUser(getUser());
  }, []);
  useRealtimeSync(reload, 2000);

  // Permission checks
  const canCreate = can('create_calendar');
  const canDeleteAll = can('delete_calendar');
  const canDeleteOwn = can('delete_own_calendar');

  const canDeleteEvent = (ev: CalendarEvent) => {
    if (canDeleteAll) return true;
    if (canDeleteOwn && ev.member === currentUser?.name) return true;
    return false;
  };

  const getPublicUrl = (token:string) => typeof window!=='undefined'?`${window.location.origin}/calendar-public?token=${token}`:'';

  const handleCreateToken = () => { if(!shareLabel.trim()) return; createShareToken(shareLabel.trim()); setShareLabel(''); setShareTokens(getShareTokens()); };
  const handleRevoke = (t:string) => { revokeShareToken(t); setShareTokens(getShareTokens()); };
  const handleDeleteToken = (t:string) => { deleteShareToken(t); setShareTokens(getShareTokens()); };
  const handleCopy = (t:string) => { navigator.clipboard.writeText(getPublicUrl(t)); setCopiedToken(t); setTimeout(()=>setCopiedToken(''),2000); };

  const emptyForm = () => ({ title:'', type:'content' as EventType, time:'', platform:'', member:currentUser?.name||'', description:'' });
  const [form,setForm] = useState(emptyForm());

  const prevMonth = () => { if(month===0){setMonth(11);setYear(y=>y-1);}else setMonth(m=>m-1); };
  const nextMonth = () => { if(month===11){setMonth(0);setYear(y=>y+1);}else setMonth(m=>m+1); };

  const daysInMonth = getDIM(year,month);
  const firstDay = getFirst(year,month);
  const totalCells = Math.ceil((firstDay+daysInMonth)/7)*7;
  const eventsOnDate = (d:string) => events.filter(e=>e.date===d&&(!filterType||e.type===filterType));
  const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;

  const handleDayClick = (dateStr:string) => {
    if (!canCreate) return;
    setSelectedDate(dateStr);
    setForm({...emptyForm(),member:currentUser?.name||''});
    setModal('add');
  };

  const handleEventClick = (e:CalendarEvent, ev:React.MouseEvent) => {
    ev.stopPropagation();
    setSelectedEvent(e);
    setModal('view');
  };

  const handleSave = (ev:React.FormEvent) => {
    ev.preventDefault();
    if (!form.title||!selectedDate) return;
    const color = form.platform?(PLT_COLORS[form.platform]||TYPE_ACCENT[form.type]):TYPE_ACCENT[form.type];
    saveCalendarEvent({ id:genId(), date:selectedDate, ...form, color, createdAt:new Date().toISOString() });
    reload(); setModal(null); setForm(emptyForm());
  };

  const handleDelete = (ev:CalendarEvent) => {
    if (!canDeleteEvent(ev)) return;
    if (!confirm('Hapus event ini?')) return;
    deleteCalendarEvent(ev.id);
    reload(); setModal(null);
  };

  const nb:React.CSSProperties = { background:'#fffef9', border:'2px solid #1a1a1a', boxShadow:'4px 4px 0px #1a1a1a', borderRadius:4 };
  const is:React.CSSProperties = { background:'#fffef9', border:'2px solid #1a1a1a', borderRadius:4, padding:'8px 12px', color:'#1a1a1a', fontSize:13, fontFamily:"'Space Grotesk',sans-serif", width:'100%' };
  const ls:React.CSSProperties = { display:'block', fontSize:11, fontWeight:700, marginBottom:5, letterSpacing:'0.06em', textTransform:'uppercase', color:'#4a4542' };

  const upcoming = events.filter(e=>e.date>=todayStr).sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||'')).slice(0,8);

  // Day events grouped for multi-event display
  const dayEventCounts = events.reduce<Record<string,number>>((acc,e) => { acc[e.date]=(acc[e.date]||0)+1; return acc; },{});

  return (
    <Layout>
      <Head><title>Kalender · Tim Hore. CO</title></Head>

      {/* Modal */}
      {modal && (
        <div onClick={()=>setModal(null)} style={{ position:'fixed',inset:0,background:'rgba(0,0,0,0.45)',zIndex:100,display:'flex',alignItems:'center',justifyContent:'center',padding:16 }}>
          <div onClick={e=>e.stopPropagation()} style={{ ...nb,width:'100%',maxWidth:modal==='share'?560:460,maxHeight:'90vh',overflowY:'auto' }}>
            {/* Header */}
            <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',padding:'14px 18px',borderBottom:'2px solid #1a1a1a', background:modal==='share'?'#4361ee':modal==='view'&&selectedEvent?TYPE_ACCENT[selectedEvent.type]:'#ffd60a' }}>
              <span style={{ fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:13,color:modal==='share'?'#fffef9':modal==='view'?'#fffef9':'#1a1a1a' }}>
                {modal==='share'?'🔗 Kelola Share Link Kalender':modal==='add'?`+ Tambah Event · ${selectedDate}`:selectedEvent?.title}
              </span>
              <button onClick={()=>setModal(null)} style={{ background:'transparent',border:`2px solid ${modal==='view'||modal==='share'?'rgba(255,255,255,0.5)':'#1a1a1a'}`,borderRadius:3,padding:'2px 7px',fontWeight:700,cursor:'pointer',color:modal==='view'||modal==='share'?'#fffef9':'#1a1a1a' }}>✕</button>
            </div>

            {/* ADD form */}
            {modal==='add' && canCreate && (
              <form onSubmit={handleSave} style={{ padding:18,display:'flex',flexDirection:'column',gap:13 }}>
                <div><label style={ls}>Judul Event *</label><input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Nama event atau pengingat" style={is} required/></div>
                <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:12 }}>
                  <div><label style={ls}>Tipe *</label>
                    <select value={form.type} onChange={e=>setForm({...form,type:e.target.value as EventType})} style={is}>
                      {EVENT_TYPES.map(t=><option key={t.val} value={t.val}>{t.label}</option>)}
                    </select></div>
                  <div><label style={ls}>Waktu</label><input type="time" value={form.time} onChange={e=>setForm({...form,time:e.target.value})} style={is}/></div>
                </div>
                <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:12 }}>
                  <div><label style={ls}>Platform</label>
                    <select value={form.platform} onChange={e=>setForm({...form,platform:e.target.value})} style={is}>
                      <option value="">Tidak ada</option>
                      {PLATFORMS.map(p=><option key={p} value={p}>{p}</option>)}
                    </select></div>
                  <div><label style={ls}>Anggota</label>
                    <select value={form.member} onChange={e=>setForm({...form,member:e.target.value})} style={is}>
                      <option value="">Pilih</option>
                      <option value="Semua Tim">Semua Tim</option>
                      {members.map(m=><option key={m} value={m}>{m}</option>)}
                    </select></div>
                </div>
                <div><label style={ls}>Deskripsi</label><textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} rows={2} style={{ ...is,resize:'vertical' }}/></div>
                <div style={{ display:'flex',gap:8,paddingTop:4 }}>
                  <button type="submit" style={{ flex:1,padding:'10px',background:'#ff6b35',border:'2px solid #1a1a1a',borderRadius:4,fontWeight:700,fontSize:13,boxShadow:'3px 3px 0px #1a1a1a',cursor:'pointer',fontFamily:"'Space Mono',monospace" }}>Simpan Event</button>
                  <button type="button" onClick={()=>setModal(null)} style={{ padding:'10px 14px',background:'#fffef9',border:'2px solid #1a1a1a',borderRadius:4,fontWeight:600,fontSize:13,cursor:'pointer' }}>Batal</button>
                </div>
              </form>
            )}

            {/* VIEW detail */}
            {modal==='view' && selectedEvent && (() => {
              const t = EVENT_TYPES.find(x=>x.val===selectedEvent.type)!;
              const isOwner = selectedEvent.member===currentUser?.name;
              const canDel = canDeleteEvent(selectedEvent);
              return (
                <div style={{ padding:18 }}>
                  <span style={{ fontSize:11,fontWeight:700,padding:'3px 10px',borderRadius:20,background:t.bg,color:t.color,border:`1.5px solid ${t.color}30` }}>{t.label}</span>
                  <div style={{ display:'flex',flexDirection:'column',gap:10,marginTop:14 }}>
                    {[
                      {icon:FileText,label:'Tanggal',val:selectedEvent.date},
                      selectedEvent.time?{icon:Clock,label:'Waktu',val:selectedEvent.time}:null,
                      selectedEvent.platform?{icon:Tag,label:'Platform',val:selectedEvent.platform}:null,
                      selectedEvent.member?{icon:User,label:'Anggota',val:selectedEvent.member}:null,
                      selectedEvent.description?{icon:FileText,label:'Deskripsi',val:selectedEvent.description}:null,
                    ].filter(Boolean).map((item,i)=>{
                      const {icon:I,label,val}=item!;
                      return (
                        <div key={i} style={{ display:'flex',gap:10,alignItems:'flex-start' }}>
                          <div style={{ width:26,height:26,background:'#f5f0e8',border:'1.5px solid #c8c0b0',borderRadius:4,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0 }}><I size={12} color="#4a4542"/></div>
                          <div><div style={{ fontSize:9,fontWeight:700,color:'#8a847a',letterSpacing:'0.06em',textTransform:'uppercase' as const }}>{label}</div><div style={{ fontSize:13,fontWeight:600,marginTop:1 }}>{val}</div></div>
                        </div>
                      );
                    })}
                  </div>
                  {canDel ? (
                    <button onClick={()=>handleDelete(selectedEvent)} style={{ marginTop:14,width:'100%',display:'flex',alignItems:'center',justifyContent:'center',gap:7,padding:'10px',background:'#fff0ee',border:'2px solid #ff6b35',borderRadius:4,color:'#cc4420',fontWeight:700,fontSize:13,boxShadow:'2px 2px 0px #cc4420',cursor:'pointer' }}>
                      <Trash2 size={13}/> Hapus Event
                    </button>
                  ) : (
                    <div style={{ marginTop:14,padding:'10px 14px',background:'#f5f0e8',border:'1.5px solid #c8c0b0',borderRadius:4,fontSize:12,color:'#8a847a',display:'flex',gap:6,alignItems:'center' }}>
                      <AlertCircle size={13}/> {isOwner?'Kamu tidak memiliki izin hapus event.':'Hanya pembuat event atau admin yang bisa menghapus.'}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* SHARE modal */}
            {modal==='share' && (
              <div style={{ padding:18,display:'flex',flexDirection:'column',gap:14 }}>
                <div style={{ background:'#f5f0e8',border:'1.5px solid #c8c0b0',borderRadius:4,padding:13 }}>
                  <div style={{ fontSize:11,fontWeight:700,letterSpacing:'0.05em',textTransform:'uppercase' as const,color:'#4a4542',marginBottom:9 }}>Buat Link Baru</div>
                  <div style={{ display:'flex',gap:7 }}>
                    <input value={shareLabel} onChange={e=>setShareLabel(e.target.value)} placeholder="Label (cth: Klien A, Tim Desain)" style={{ ...is,flex:1 }} onKeyDown={e=>e.key==='Enter'&&handleCreateToken()}/>
                    <button onClick={handleCreateToken} disabled={!shareLabel.trim()} style={{ padding:'8px 14px',background:shareLabel.trim()?'#4361ee':'#c8c0b0',border:'2px solid #1a1a1a',borderRadius:4,color:'#fffef9',fontWeight:700,fontSize:13,cursor:shareLabel.trim()?'pointer':'not-allowed' }}><Plus size={13}/></button>
                  </div>
                  <p style={{ fontSize:11,color:'#8a847a',marginTop:7 }}>Link publik hanya bisa melihat kalender — tidak bisa edit.</p>
                </div>
                <div>
                  <div style={{ fontSize:11,fontWeight:700,color:'#4a4542',letterSpacing:'0.05em',textTransform:'uppercase' as const,marginBottom:9 }}>Link Aktif ({shareTokens.filter(t=>t.active).length})</div>
                  {shareTokens.length===0&&<div style={{ textAlign:'center',padding:'20px',color:'#8a847a',fontSize:13,background:'#f5f0e8',border:'1.5px solid #c8c0b0',borderRadius:4 }}>Belum ada link. Buat di atas.</div>}
                  {shareTokens.map(t=>(
                    <div key={t.token} style={{ marginBottom:9,padding:12,borderRadius:4,background:t.active?'#fffef9':'#f5f0e8',border:`2px solid ${t.active?'#1a1a1a':'#c8c0b0'}`,boxShadow:t.active?'2px 2px 0px #1a1a1a':'none',opacity:t.active?1:0.6 }}>
                      <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:7 }}>
                        <div style={{ display:'flex',alignItems:'center',gap:7 }}>
                          <span style={{ fontSize:13,fontWeight:700 }}>{t.label}</span>
                          <span style={{ fontSize:9,fontWeight:700,padding:'1px 7px',borderRadius:20,background:t.active?'#e8fdf0':'#fee',color:t.active?'#1a7a3a':'#cc2200',border:`1.5px solid ${t.active?'#2dc653':'#ff6b35'}` }}>{t.active?'Aktif':'Nonaktif'}</span>
                        </div>
                      </div>
                      {t.active&&<div style={{ display:'flex',gap:6,marginBottom:7 }}>
                        <div style={{ flex:1,background:'#f5f0e8',border:'1.5px solid #c8c0b0',borderRadius:3,padding:'5px 9px',fontSize:10,color:'#4a4542',fontFamily:"'Space Mono',monospace",whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis' }}>{getPublicUrl(t.token)}</div>
                        <button onClick={()=>handleCopy(t.token)} style={{ padding:'5px 10px',background:copiedToken===t.token?'#2dc653':'#fffef9',border:'1.5px solid #1a1a1a',borderRadius:3,cursor:'pointer',display:'flex',alignItems:'center',gap:4,fontSize:10,fontWeight:700,color:copiedToken===t.token?'#fffef9':'#1a1a1a' }}>
                          {copiedToken===t.token?<Check size={11}/>:<Copy size={11}/>}{copiedToken===t.token?'Disalin!':'Salin'}
                        </button>
                      </div>}
                      <div style={{ display:'flex',gap:6 }}>
                        {t.active?(
                          <button onClick={()=>handleRevoke(t.token)} style={{ flex:1,padding:'6px',background:'#fff8e0',border:'1.5px solid #c8a800',borderRadius:3,fontSize:11,fontWeight:700,color:'#9a7800',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:4 }}><RefreshCw size={10}/>Nonaktifkan</button>
                        ):(
                          <button onClick={()=>{reactivateShareToken(t.token);setShareTokens(getShareTokens());}} style={{ flex:1,padding:'6px',background:'#e8fdf0',border:'1.5px solid #2dc653',borderRadius:3,fontSize:11,fontWeight:700,color:'#1a7a3a',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:4 }}><RefreshCw size={10}/>Aktifkan</button>
                        )}
                        <button onClick={()=>handleDeleteToken(t.token)} style={{ padding:'6px 11px',background:'#fff0ee',border:'1.5px solid #ff6b35',borderRadius:3,fontSize:11,fontWeight:700,color:'#cc4420',cursor:'pointer',display:'flex',alignItems:'center',gap:4 }}><Trash2 size={10}/>Hapus</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="fadeIn">
        {/* Header */}
        <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:20,flexWrap:'wrap',gap:10 }}>
          <div>
            <div style={{ display:'flex',alignItems:'center',gap:10,marginBottom:5 }}>
              <div style={{ background:'#ff4d8d',border:'2px solid #1a1a1a',borderRadius:4,padding:'4px 10px' }}><span style={{ fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:11 }}>KALENDER</span></div>
            </div>
            <h1 style={{ fontSize:24,fontWeight:700 }}>Jadwal & Konten</h1>
            <p style={{ color:'#8a847a',fontSize:13,marginTop:3 }}>Kelola jadwal tim, konten, dan pengingat — {events.length} event total</p>
          </div>
          <div style={{ display:'flex',gap:8,flexWrap:'wrap' }}>
            {canCreate && (
              <button onClick={()=>{const d=new Date();const ds=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;setSelectedDate(ds);setForm({...emptyForm(),member:currentUser?.name||''});setModal('add');}} style={{ display:'flex',alignItems:'center',gap:7,padding:'9px 16px',background:'#ff6b35',border:'2px solid #1a1a1a',borderRadius:4,fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:12,boxShadow:'3px 3px 0px #1a1a1a',cursor:'pointer' }}>
                <Plus size={13}/> Tambah Hari Ini
              </button>
            )}
            {can('share_calendar') && (
              <button onClick={()=>{setShareTokens(getShareTokens());setModal('share');}} style={{ display:'flex',alignItems:'center',gap:7,padding:'9px 16px',background:'#4361ee',border:'2px solid #1a1a1a',borderRadius:4,color:'#fffef9',fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:12,boxShadow:'3px 3px 0px #1a1a1a',cursor:'pointer' }}>
                <Share2 size={13}/> Share Link
              </button>
            )}
          </div>
        </div>

        <div style={{ display:'grid',gridTemplateColumns:'1fr 280px',gap:18,alignItems:'start' }}>
          {/* Calendar grid */}
          <div style={nb}>
            {/* Nav */}
            <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',padding:'13px 18px',borderBottom:'2px solid #1a1a1a',background:'#ffd60a' }}>
              <button onClick={prevMonth} style={{ background:'#fffef9',border:'2px solid #1a1a1a',borderRadius:4,padding:'5px 10px',boxShadow:'2px 2px 0px #1a1a1a',cursor:'pointer' }}><ChevronLeft size={14}/></button>
              <span style={{ fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:15 }}>{MONTHS[month]} {year}</span>
              <button onClick={nextMonth} style={{ background:'#fffef9',border:'2px solid #1a1a1a',borderRadius:4,padding:'5px 10px',boxShadow:'2px 2px 0px #1a1a1a',cursor:'pointer' }}><ChevronRight size={14}/></button>
            </div>
            {/* Filter */}
            <div style={{ padding:'9px 14px',borderBottom:'2px solid #1a1a1a',display:'flex',gap:5,flexWrap:'wrap',alignItems:'center' }}>
              <button onClick={()=>setFilterType('')} style={{ fontSize:10,padding:'3px 10px',fontWeight:700,borderRadius:3,background:!filterType?'#1a1a1a':'#fffef9',color:!filterType?'#fffef9':'#1a1a1a',border:'1.5px solid #1a1a1a',cursor:'pointer' }}>Semua</button>
              {EVENT_TYPES.map(t=>(
                <button key={t.val} onClick={()=>setFilterType(filterType===t.val?'':t.val)} style={{ fontSize:10,padding:'3px 10px',fontWeight:700,borderRadius:3,background:filterType===t.val?t.color:t.bg,color:filterType===t.val?'#fffef9':t.color,border:`1.5px solid ${t.color}`,cursor:'pointer' }}>{t.label}</button>
              ))}
              <span style={{ marginLeft:'auto',fontSize:10,color:'#8a847a',fontWeight:600 }}>Klik tanggal untuk tambah · {events.length} event</span>
            </div>
            {/* Day headers */}
            <div style={{ display:'grid',gridTemplateColumns:'repeat(7,1fr)',borderBottom:'2px solid #1a1a1a' }}>
              {DAYS.map((d,i)=>(
                <div key={d} style={{ padding:'9px 4px',textAlign:'center',fontSize:10,fontWeight:700,letterSpacing:'0.06em',background:i===0?'#fff0ee':i===6?'#eef2ff':'#f5f0e8',color:i===0?'#cc4420':i===6?'#4361ee':'#4a4542',borderRight:i<6?'1px solid #c8c0b0':'none' }}>{d}</div>
              ))}
            </div>
            {/* Grid cells */}
            <div style={{ display:'grid',gridTemplateColumns:'repeat(7,1fr)' }}>
              {Array.from({length:totalCells},(_,idx)=>{
                const dayNum=idx-firstDay+1;
                const isV=dayNum>=1&&dayNum<=daysInMonth;
                const dateStr=isV?`${year}-${String(month+1).padStart(2,'0')}-${String(dayNum).padStart(2,'0')}`:'';
                const dayEvs=dateStr?eventsOnDate(dateStr):[];
                const isToday=dateStr===todayStr;
                const isWknd=idx%7===0||idx%7===6;
                const total=dateStr?dayEventCounts[dateStr]||0:0;
                return (
                  <div key={idx} onClick={()=>isV&&handleDayClick(dateStr)} style={{
                    minHeight:88,padding:'4px 3px',
                    borderRight:idx%7<6?'1px solid #c8c0b0':'none',
                    borderBottom:idx<totalCells-7?'1px solid #c8c0b0':'none',
                    background:!isV?'#ede8de':isToday?'#fff8e7':isWknd?'#faf7f2':'#fffef9',
                    cursor:isV&&canCreate?'pointer':'default',transition:'background 0.1s',
                  }}
                    onMouseEnter={e=>{if(isV)( e.currentTarget as HTMLElement).style.background='#f0ebe0';}}
                    onMouseLeave={e=>{if(isV)(e.currentTarget as HTMLElement).style.background=!isV?'#ede8de':isToday?'#fff8e7':isWknd?'#faf7f2':'#fffef9';}}
                  >
                    {isV&&(
                      <>
                        <div style={{ fontSize:11,fontWeight:isToday?700:500,color:isToday?'#fffef9':'#1a1a1a',background:isToday?'#ff6b35':'transparent',width:isToday?20:'auto',height:isToday?20:'auto',borderRadius:isToday?3:0,display:'flex',alignItems:'center',justifyContent:'center',marginBottom:3,marginLeft:2 }}>{dayNum}</div>
                        {dayEvs.slice(0,3).map(ev=>(
                          <div key={ev.id} onClick={e=>{e.stopPropagation();handleEventClick(ev,e);}}
                            title={`${ev.title}${ev.member?' — '+ev.member:''}`}
                            style={{ fontSize:9,fontWeight:700,padding:'1px 4px',background:ev.color||TYPE_ACCENT[ev.type],color:'#fffef9',borderRadius:2,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',border:'1px solid rgba(0,0,0,0.15)',cursor:'pointer',marginBottom:2 }}>
                            {ev.time&&<span style={{opacity:0.8}}>{ev.time} </span>}{ev.title}
                          </div>
                        ))}
                        {total>3&&<div style={{ fontSize:8,fontWeight:700,color:'#8a847a',paddingLeft:3 }}>+{total-3} lagi</div>}
                        {canCreate&&<div style={{ position:'absolute',bottom:3,right:3,opacity:0,transition:'opacity 0.1s' }} className="add-btn"><Plus size={9} color="#8a847a"/></div>}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right panel */}
          <div style={{ display:'flex',flexDirection:'column',gap:14 }}>
            {/* Upcoming */}
            <div style={nb}>
              <div style={{ padding:'10px 14px',borderBottom:'2px solid #1a1a1a',background:'#4361ee',display:'flex',alignItems:'center',justifyContent:'space-between' }}>
                <span style={{ fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:12,color:'#fffef9' }}>🗓 Jadwal Mendatang</span>
                <span style={{ fontSize:9,color:'#b5c3ff',fontWeight:600 }}>{upcoming.length} event</span>
              </div>
              <div style={{ padding:10,display:'flex',flexDirection:'column',gap:7,maxHeight:360,overflowY:'auto' }}>
                {upcoming.length===0&&<div style={{ fontSize:12,color:'#8a847a',textAlign:'center',padding:'16px 0' }}>Tidak ada jadwal mendatang</div>}
                {upcoming.map(ev=>{
                  const t=EVENT_TYPES.find(x=>x.val===ev.type)!;
                  return (
                    <div key={ev.id} onClick={()=>{setSelectedEvent(ev);setModal('view');}} style={{ padding:'9px 11px',background:'#fffef9',border:'1.5px solid #c8c0b0',borderRadius:4,borderLeft:`4px solid ${ev.color||t?.color||'#4361ee'}`,cursor:'pointer',transition:'box-shadow 0.1s' }}
                      onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.boxShadow='2px 2px 0px #1a1a1a';}}
                      onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.boxShadow='none';}}
                    >
                      <div style={{ fontSize:11,fontWeight:700,marginBottom:3,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis' }}>{ev.title}</div>
                      <div style={{ display:'flex',gap:7,flexWrap:'wrap' }}>
                        <span style={{ fontSize:10,color:'#8a847a',fontWeight:600 }}>{ev.date}</span>
                        {ev.time&&<span style={{ fontSize:10,color:'#8a847a' }}>{ev.time}</span>}
                        {ev.member&&<span style={{ fontSize:10,color:'#4361ee',fontWeight:600 }}>→ {ev.member}</span>}
                        {t&&<span style={{ fontSize:9,fontWeight:700,color:t.color,background:t.bg,padding:'0 5px',borderRadius:2 }}>{t.label}</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Legend */}
            <div style={nb}>
              <div style={{ padding:'9px 14px',borderBottom:'2px solid #1a1a1a',background:'#f5f0e8' }}><span style={{ fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:11 }}>Keterangan</span></div>
              <div style={{ padding:'11px 14px',display:'flex',flexDirection:'column',gap:7 }}>
                {EVENT_TYPES.map(t=>(
                  <div key={t.val} style={{ display:'flex',alignItems:'center',gap:8 }}>
                    <div style={{ width:14,height:14,background:t.color,border:'1.5px solid #1a1a1a',borderRadius:2,flexShrink:0 }}/>
                    <span style={{ fontSize:12,fontWeight:600 }}>{t.label}</span>
                  </div>
                ))}
                <div style={{ fontSize:10,color:'#8a847a',marginTop:4,lineHeight:1.6,paddingTop:8,borderTop:'1px solid #ede8de' }}>
                  {canCreate?'Klik tanggal untuk tambah event.':'Kamu hanya bisa melihat kalender.'}<br/>
                  Klik event untuk detail. Hapus hanya event milikmu sendiri{canDeleteAll?' (Admin: semua)':''}.
                </div>
              </div>
            </div>

            {/* User info */}
            <div style={{ ...nb,padding:'11px 14px',background:'#f5f0e8',boxShadow:'2px 2px 0px #1a1a1a' }}>
              <div style={{ fontSize:10,fontWeight:700,color:'#8a847a',letterSpacing:'0.06em',textTransform:'uppercase' as const,marginBottom:6 }}>Login sebagai</div>
              <div style={{ fontSize:13,fontWeight:700 }}>{currentUser?.name||'—'}</div>
              <div style={{ fontSize:11,color:'#ff6b35',fontWeight:600 }}>{currentUser?.role}</div>
              <div style={{ marginTop:8,fontSize:11,color:'#8a847a',padding:'6px 8px',background:'#fffef9',border:'1.5px solid #c8c0b0',borderRadius:3 }}>
                {canDeleteAll?'✓ Bisa hapus semua event':canDeleteOwn?'✓ Bisa hapus event sendiri':'✗ Tidak bisa hapus event'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
