import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { saveWorkLog, saveSocialReport, getMembers, getFlags, saveFlag, genId, WorkLog, SocialReport, Flag, FlagType, FlagPriority } from '@/lib/store';
import { getUser } from '@/lib/auth';
import {
  ClipboardList, BarChart3, Check, RefreshCw, Image, ExternalLink,
  Info, ChevronDown, ChevronUp, HelpCircle, AlertCircle, Eye, Upload, Flag as FlagIcon
} from 'lucide-react';

const PLATFORMS_SOCIAL = ['Instagram', 'TikTok', 'Twitter', 'LinkedIn', 'YouTube', 'Facebook'];
const CONTENT_TYPES = ['Post', 'Story', 'Reel', 'Video', 'Thread', 'Article'];
type Tab = 'worklog' | 'social' | 'flag' | 'guide';

const nb: React.CSSProperties = { background:'#fffef9', border:'2px solid #1a1a1a', boxShadow:'4px 4px 0px #1a1a1a', borderRadius:4 };
const inp: React.CSSProperties = { background:'#fffef9', border:'2px solid #1a1a1a', borderRadius:4, padding:'10px 13px', color:'#1a1a1a', fontSize:13, fontFamily:"'Space Grotesk',sans-serif", width:'100%' };
const lbl = (text: string, req=false) => (
  <label style={{ display:'block', fontSize:10, fontWeight:700, marginBottom:5, letterSpacing:'0.06em', textTransform:'uppercase', color:'#4a4542' }}>
    {text}{req&&<span style={{color:'#ff6b35', marginLeft:3}}>*</span>}
  </label>
);
const tip = (text: string) => (
  <p style={{ fontSize:11, color:'#8a847a', marginTop:4, display:'flex', alignItems:'flex-start', gap:4, lineHeight:1.5 }}>
    <Info size={11} style={{flexShrink:0, marginTop:1}} color="#8a847a"/> {text}
  </p>
);

function ImgurGuide() {
  const [open, setOpen] = useState(false);
  const steps = [
    { n:'1', title:'Buka imgur.com', desc:'Kunjungi https://imgur.com di browser kamu. Tidak perlu daftar akun.', color:'#ff6b35' },
    { n:'2', title:'Upload Gambar', desc:'Klik tombol hijau "New Post" atau drag & drop gambar ke halaman. Bisa screenshot dari HP maupun laptop.', color:'#4361ee' },
    { n:'3', title:'Salin Link Langsung', desc:'Setelah upload, klik kanan gambar lalu "Copy image address". Atau klik tombol share dan pilih "Copy link". URL harus diawali https://i.imgur.com/', color:'#2dc653' },
    { n:'4', title:'Tempel ke Form', desc:'Paste URL tersebut ke kolom "URL Bukti Gambar" di form. Gambar akan otomatis tampil sebagai preview.', color:'#ff4d8d' },
  ];
  return (
    <div style={{ marginBottom:20, border:'2px solid #4361ee', borderRadius:4, overflow:'hidden', boxShadow:'3px 3px 0px #4361ee' }}>
      <button onClick={() => setOpen(!open)} style={{
        width:'100%', display:'flex', alignItems:'center', justifyContent:'space-between',
        padding:'12px 16px', background:'#4361ee', border:'none', cursor:'pointer',
        fontFamily:"'Space Grotesk',sans-serif",
      }}>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <HelpCircle size={14} color="#fffef9"/>
          <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:12, color:'#fffef9' }}>
            📸 CARA UPLOAD BUKTI GAMBAR VIA IMGUR
          </span>
        </div>
        {open ? <ChevronUp size={14} color="#fffef9"/> : <ChevronDown size={14} color="#fffef9"/>}
      </button>
      {open && (
        <div style={{ padding:'16px', background:'#eef2ff' }}>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:10, marginBottom:14 }}>
            {steps.map(s => (
              <div key={s.n} style={{ background:'#fffef9', border:`2px solid ${s.color}`, borderRadius:4, padding:'12px', boxShadow:`2px 2px 0px ${s.color}` }}>
                <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:6 }}>
                  <div style={{ width:24, height:24, background:s.color, border:'2px solid #1a1a1a', borderRadius:4, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                    <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:11, color:'#fffef9' }}>{s.n}</span>
                  </div>
                  <span style={{ fontWeight:700, fontSize:12 }}>{s.title}</span>
                </div>
                <p style={{ fontSize:11, color:'#4a4542', lineHeight:1.6 }}>{s.desc}</p>
              </div>
            ))}
          </div>
          <div style={{ background:'#fffef9', border:'1.5px solid #c8c0b0', borderRadius:4, padding:'10px 14px', display:'flex', gap:10, alignItems:'flex-start' }}>
            <AlertCircle size={14} color="#ff6b35" style={{flexShrink:0, marginTop:1}}/>
            <div>
              <div style={{ fontSize:11, fontWeight:700, color:'#cc4420', marginBottom:3 }}>Format URL yang benar:</div>
              <code style={{ fontSize:11, background:'#f5f0e8', padding:'3px 8px', borderRadius:3, display:'inline-block', marginBottom:4 }}>https://i.imgur.com/xxxxxxx.jpg</code>
              <div style={{ fontSize:11, color:'#8a847a' }}>Pastikan URL diawali <strong>https://i.imgur.com/</strong> (bukan imgur.com/a/ atau imgur.com/gallery/)</div>
            </div>
          </div>
          <a href="https://imgur.com" target="_blank" rel="noopener noreferrer" style={{
            display:'inline-flex', alignItems:'center', gap:6, marginTop:12,
            padding:'7px 14px', background:'#1a1a1a', border:'2px solid #1a1a1a', borderRadius:4,
            color:'#ffd60a', fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:11,
            boxShadow:'2px 2px 0px #ffd60a', textDecoration:'none',
          }}>
            <ExternalLink size={12}/> Buka imgur.com
          </a>
        </div>
      )}
    </div>
  );
}

function ImagePreview({ url }: { url: string }) {
  const [status, setStatus] = useState<'idle'|'loading'|'ok'|'err'>('idle');
  const isImgur = url.startsWith('https://i.imgur.com/');
  const isValid = url.startsWith('https://') && (url.match(/\.(jpg|jpeg|png|gif|webp)$/i) || isImgur);

  useEffect(() => {
    if (!url) { setStatus('idle'); return; }
    if (!isValid) { setStatus('err'); return; }
    setStatus('loading');
  }, [url]);

  if (!url) return null;

  return (
    <div style={{ marginTop:8, border:'2px solid #1a1a1a', borderRadius:4, overflow:'hidden', background:'#f5f0e8' }}>
      <div style={{ padding:'6px 12px', background:'#1a1a1a', display:'flex', alignItems:'center', gap:6 }}>
        <Eye size={11} color={isImgur?'#2dc653':'#ffd60a'}/>
        <span style={{ fontSize:10, fontWeight:700, color:isImgur?'#2dc653':'#ffd60a', fontFamily:"'Space Mono',monospace" }}>
          {isImgur ? '✓ IMGUR TERDETEKSI' : '⚠ BUKAN URL IMGUR'}
        </span>
      </div>
      {isValid ? (
        <div style={{ position:'relative' }}>
          {status==='loading' && <div style={{ padding:'20px', textAlign:'center', fontSize:12, color:'#8a847a' }}>Memuat preview...</div>}
          <img
            src={url} alt="Preview bukti"
            onLoad={() => setStatus('ok')} onError={() => setStatus('err')}
            style={{ width:'100%', maxHeight:200, objectFit:'cover', display:status==='ok'?'block':'none' }}
          />
          {status==='err' && (
            <div style={{ padding:'14px', textAlign:'center', fontSize:12, color:'#cc4420', display:'flex', alignItems:'center', justifyContent:'center', gap:6 }}>
              <AlertCircle size={14}/> Gambar tidak bisa dimuat. Cek URL.
            </div>
          )}
        </div>
      ) : (
        <div style={{ padding:'12px', fontSize:11, color:'#cc4420', display:'flex', gap:6, alignItems:'center' }}>
          <AlertCircle size={13}/> URL tidak valid. Gunakan format: https://i.imgur.com/xxx.jpg
        </div>
      )}
    </div>
  );
}

export default function InputPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('worklog');
  const [user, setUser] = useState<ReturnType<typeof getUser>>(null);
  const [members, setMembers] = useState<{ id: string; name: string }[]>([]);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setUser(getUser());
    setMembers(getMembers());
    setFlags(getFlags());
    setFlagMembers(getMembers().map(m => m.name));
    if (router.query.tab === 'social') setTab('social');
    if (router.query.tab === 'guide') setTab('guide');
    if (router.query.tab === 'flag') setTab('flag');
  }, [router.query.tab]);

  type WfState = {
    date: string; member: string; task: string; project: string;
    platform: string; hours: number; status: WorkLog['status']; notes: string; imageUrl: string;
    relatedFlagId?: string;
  };
  const emptyLog = (): WfState => ({
    date: new Date().toISOString().slice(0,10),
    member:'', task:'', project:'', platform:'', hours:1, status:'done', notes:'', imageUrl:'',
  });
  const [wf, setWf] = useState<WfState>(emptyLog);

  const emptySocial = () => ({
    date: new Date().toISOString().slice(0,10),
    platform:'Instagram' as SocialReport['platform'],
    contentTitle:'', contentType:'Post' as SocialReport['contentType'],
    reach:0, impressions:0, engagement:0, likes:0, comments:0,
    shares:0, saves:0, clicks:0, followers:0, notes:'', imageUrl:'',
  });
  const [sf, setSf] = useState(emptySocial);

  // Flag form
  const [flags, setFlags] = useState<Flag[]>([]);
  const [flagMembers, setFlagMembers] = useState<string[]>([]);
  const emptyFlag = () => ({
    title:'', description:'', type:'issue' as FlagType, priority:'medium' as FlagPriority,
    assignees:[] as string[], dueDate:'', imageUrl:'', tags:[] as string[], tagInput:'',
  });
  const [ff, setFf] = useState(emptyFlag());
  const [flagSaved, setFlagSaved] = useState(false);

  const flash = () => { setSaved(true); setTimeout(() => setSaved(false), 3000); };

  const submitWorkLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wf.member || !wf.task || !wf.project) return alert('Lengkapi kolom wajib (*)');
    const log: WorkLog = { id:genId(), ...wf, createdAt:new Date().toISOString() };
    saveWorkLog(log); setWf(emptyLog()); flash();
  };

  const submitSocial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sf.contentTitle) return alert('Lengkapi judul konten');
    const r: SocialReport = { id:genId(), ...sf, createdAt:new Date().toISOString() };
    saveSocialReport(r); setSf(emptySocial()); flash();
  };

  const g2: React.CSSProperties = { display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 };
  const g3: React.CSSProperties = { display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:14 };

  const TABS = [
    { key:'worklog', icon:ClipboardList, label:'Catatan Kerja', color:'#4361ee' },
    { key:'social',  icon:BarChart3,    label:'Laporan Sosmed', color:'#e1306c' },
    { key:'flag',    icon:FlagIcon,         label:'Flag & Issue', color:'#ff6b35' },
    { key:'guide',   icon:HelpCircle,   label:'Panduan Pengisian', color:'#ffd60a' },
  ] as const;

  return (
    <Layout>
      <Head><title>Input Data · Tim Hore. CO</title></Head>
      <div className="fadeIn" style={{ display:'flex', flexDirection:'column', gap:0 }}>

        {/* Header */}
        <div style={{ marginBottom:22 }}>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:6 }}>
            <div style={{ background:'#ff6b35', border:'2px solid #1a1a1a', borderRadius:4, padding:'4px 10px' }}>
              <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:11 }}>INPUT DATA</span>
            </div>
          </div>
          <h1 style={{ fontSize:24, fontWeight:700 }}>Input Data Tim</h1>
          <p style={{ color:'#8a847a', marginTop:3, fontSize:13 }}>Catat aktivitas kerja, laporan sosmed, dan sertakan bukti gambar dari Imgur</p>
        </div>

        {/* Tabs */}
        <div style={{ display:'flex', gap:0, marginBottom:22, background:'#fffef9', border:'2px solid #1a1a1a', borderRadius:4, padding:4, boxShadow:'3px 3px 0px #1a1a1a' }}>
          {TABS.map(({ key, icon:Icon, label, color }) => {
            const active = tab === key;
            return (
              <button key={key} onClick={() => setTab(key as Tab)} style={{
                flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:7,
                padding:'10px 8px', borderRadius:3, fontWeight:700, fontSize:12,
                background: active ? color : 'transparent',
                color: active ? (color==='#ffd60a'?'#1a1a1a':'#fffef9') : '#8a847a',
                border: active ? '1.5px solid rgba(0,0,0,0.15)' : '1.5px solid transparent',
                boxShadow: active ? '2px 2px 0px rgba(0,0,0,0.15)' : 'none',
                transition:'all 0.12s', cursor:'pointer', fontFamily:"'Space Grotesk',sans-serif",
              }}>
                <Icon size={14}/> {label}
              </button>
            );
          })}
        </div>

        {/* Success toast */}
        {saved && (
          <div style={{ display:'flex', alignItems:'center', gap:10, background:'#e8fdf0', border:'2px solid #2dc653', borderRadius:4, padding:'12px 16px', marginBottom:18, boxShadow:'3px 3px 0px #2dc653' }}>
            <Check size={15} color="#2dc653"/>
            <span style={{ fontWeight:700, fontSize:13, color:'#1a7a3a' }}>✓ Data berhasil disimpan!</span>
          </div>
        )}


        {/* ══ FLAG FORM ══ */}
        {tab === 'flag' && (
          <div style={{ display:'flex', flexDirection:'column', gap:18 }}>
            {/* Existing flags dropdown */}
            <div style={nb}>
              <div style={{ padding:'12px 18px', borderBottom:'2px solid #1a1a1a', background:'#ff6b35', display:'flex', alignItems:'center', gap:8 }}>
                <FlagIcon size={14}/>
                <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:13 }}>FLAG & ISSUE AKTIF</span>
              </div>
              <div style={{ padding:'14px 16px', display:'flex', flexDirection:'column', gap:8 }}>
                {flags.filter(f=>f.status!=='closed'&&f.status!=='resolved').length===0 && (
                  <p style={{ fontSize:13, color:'#8a847a', textAlign:'center', padding:'12px 0' }}>Tidak ada flag aktif. Buat baru di bawah.</p>
                )}
                {flags.filter(f=>f.status!=='closed'&&f.status!=='resolved').map(flag=>{
                  const tcolor = flag.type==='issue'?'#ff6b35':flag.type==='bug'?'#e1306c':flag.type==='campaign'?'#7b2fff':flag.type==='feature'?'#2dc653':'#4361ee';
                  const pcolor = flag.priority==='critical'?'#e1306c':flag.priority==='high'?'#ff6b35':flag.priority==='medium'?'#ffd60a':'#8a847a';
                  return (
                    <div key={flag.id} style={{ padding:'11px 14px', background:'#f5f0e8', border:`2px solid ${tcolor}`, borderRadius:4, boxShadow:`2px 2px 0px ${tcolor}80` }}>
                      <div style={{ display:'flex', gap:7, marginBottom:5, alignItems:'center', flexWrap:'wrap' }}>
                        <span style={{ fontSize:10,fontWeight:700,padding:'2px 8px',borderRadius:3,background:tcolor+'20',color:tcolor,border:`1.5px solid ${tcolor}40` }}>{flag.type}</span>
                        <span style={{ fontSize:10,fontWeight:700,padding:'2px 8px',borderRadius:3,background:pcolor+'20',color:pcolor,border:`1.5px solid ${pcolor}40` }}>{flag.priority}</span>
                        <span style={{ fontSize:10,fontWeight:700,padding:'2px 8px',borderRadius:3,background:'#fff',color:'#4361ee',border:'1.5px solid #4361ee40' }}>{flag.status.replace('_',' ')}</span>
                        <span style={{ marginLeft:'auto', fontSize:10, color:'#8a847a' }}>{flag.comments.length} komentar</span>
                      </div>
                      <div style={{ fontSize:13, fontWeight:700, marginBottom:3 }}>{flag.title}</div>
                      <div style={{ fontSize:11, color:'#4a4542', marginBottom:6, lineHeight:1.5 }}>{flag.description}</div>
                      {flag.assignees.length>0 && <div style={{ fontSize:10, color:'#8a847a' }}>Assigned: {flag.assignees.join(', ')}</div>}
                      {flag.dueDate && <div style={{ fontSize:10, color:'#ff6b35', fontWeight:600 }}>Due: {flag.dueDate}</div>}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Create new flag */}
            <div style={nb}>
              <div style={{ padding:'12px 18px', borderBottom:'2px solid #1a1a1a', background:'#1a1a1a', display:'flex', alignItems:'center', gap:8 }}>
                <FlagIcon size={14} color="#ff6b35"/>
                <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:13, color:'#ff6b35' }}>BUAT FLAG / ISSUE BARU</span>
              </div>
              <form onSubmit={e=>{
                e.preventDefault();
                if (!ff.title.trim() || !user) return;
                const userName = user?.name || '';
                const newFlag = {
                  id:genId(), title:ff.title, description:ff.description,
                  type:ff.type, priority:ff.priority, status:'open' as const,
                  assignees:ff.assignees, reporter:userName,
                  dueDate:ff.dueDate, imageUrl:ff.imageUrl, tags:ff.tags,
                  comments:[], relatedDate:'',
                  createdAt:new Date().toISOString(), updatedAt:new Date().toISOString(),
                };
                saveFlag(newFlag);
                setFf(emptyFlag());
                setFlags(getFlags());
                setFlagSaved(true);
                setTimeout(()=>setFlagSaved(false),2500);
              }} style={{ padding:'18px 20px', display:'flex', flexDirection:'column', gap:14 }}>
                {flagSaved && (
                  <div style={{ display:'flex',alignItems:'center',gap:10,background:'#e8fdf0',border:'2px solid #2dc653',borderRadius:4,padding:'10px 14px',boxShadow:'2px 2px 0px #2dc653' }}>
                    <Check size={14} color="#2dc653"/>
                    <span style={{ fontSize:13,fontWeight:700,color:'#1a7a3a' }}>✓ Flag berhasil dibuat!</span>
                  </div>
                )}
                <div>
                  {lbl('Judul Flag / Issue *')}
                  <input value={ff.title} onChange={e=>setFf({...ff,title:e.target.value})} placeholder="Deskripsi singkat masalah atau event..." style={inp} required maxLength={200}/>
                </div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12 }}>
                  <div>
                    {lbl('Tipe')}
                    <select value={ff.type} onChange={e=>setFf({...ff,type:e.target.value as FlagType})} style={inp}>
                      <option value="issue">⚠️ Issue</option>
                      <option value="event">📅 Event</option>
                      <option value="bug">🐛 Bug</option>
                      <option value="feature">✨ Feature</option>
                      <option value="campaign">🎯 Campaign</option>
                    </select>
                  </div>
                  <div>
                    {lbl('Prioritas')}
                    <select value={ff.priority} onChange={e=>setFf({...ff,priority:e.target.value as FlagPriority})} style={inp}>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical 🔴</option>
                    </select>
                  </div>
                  <div>
                    {lbl('Due Date')}
                    <input type="date" value={ff.dueDate} onChange={e=>setFf({...ff,dueDate:e.target.value})} style={inp}/>
                  </div>
                </div>
                <div>
                  {lbl('Deskripsi')}
                  <textarea value={ff.description} onChange={e=>setFf({...ff,description:e.target.value})} rows={3} placeholder="Detail issue, konteks, atau rencana event..." style={{ ...inp,resize:'vertical' as const }}/>
                </div>
                <div>
                  {lbl('Assign ke Anggota')}
                  <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                    {flagMembers.map(m=>{
                      const sel=ff.assignees.includes(m);
                      return (
                        <button type="button" key={m} onClick={()=>setFf({...ff,assignees:sel?ff.assignees.filter(a=>a!==m):[...ff.assignees,m]})} style={{ padding:'5px 12px',borderRadius:4,fontSize:12,fontWeight:700,cursor:'pointer',background:sel?'#4361ee':'#f5f0e8',color:sel?'#fffef9':'#4a4542',border:`2px solid ${sel?'#4361ee':'#c8c0b0'}`,boxShadow:sel?'2px 2px 0px #1a1a1a30':'none',fontFamily:"'Space Grotesk',sans-serif" }}>
                          {sel?'✓ ':''}{m}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                  <div>
                    {lbl('URL Gambar (Imgur, opsional)')}
                    <input value={ff.imageUrl} onChange={e=>setFf({...ff,imageUrl:e.target.value})} placeholder="https://i.imgur.com/xxx.jpg" style={{ ...inp,fontSize:11,fontFamily:"'Space Mono',monospace" }}/>
                  </div>
                  <div>
                    {lbl('Tags (Enter untuk tambah)')}
                    <div style={{ display:'flex', gap:6 }}>
                      <input value={ff.tagInput||''} onChange={e=>setFf({...ff,tagInput:e.target.value})} onKeyDown={e=>{ if(e.key==='Enter'){e.preventDefault();if(ff.tagInput?.trim()){setFf({...ff,tags:[...ff.tags,ff.tagInput.trim().toLowerCase()],tagInput:''});}} }} placeholder="Ketik + Enter" style={{ ...inp,flex:1 }}/>
                      <button type="button" onClick={()=>{if(ff.tagInput?.trim())setFf({...ff,tags:[...ff.tags,ff.tagInput.trim().toLowerCase()],tagInput:''}); }} style={{ padding:'8px 12px',background:'#ffd60a',border:'2px solid #1a1a1a',borderRadius:4,fontWeight:700,fontSize:13,cursor:'pointer' }}>+</button>
                    </div>
                    {ff.tags.length>0&&<div style={{ display:'flex',flexWrap:'wrap',gap:4,marginTop:6 }}>{ff.tags.map(t=><span key={t} style={{ fontSize:10,fontWeight:700,padding:'2px 8px',background:'#1a1a1a',color:'#ffd60a',borderRadius:3,cursor:'pointer' }} onClick={()=>setFf({...ff,tags:ff.tags.filter(x=>x!==t)})}>{t} ×</span>)}</div>}
                  </div>
                </div>
                <div style={{ display:'flex',gap:10,paddingTop:6,borderTop:'2px solid #ede8de' }}>
                  <button type="submit" style={{ flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:8,padding:'12px',background:'#ff6b35',border:'2px solid #1a1a1a',borderRadius:4,color:'#fffef9',fontWeight:700,fontSize:14,boxShadow:'4px 4px 0px #1a1a1a',cursor:'pointer',fontFamily:"'Space Mono',monospace",transition:'transform 0.1s,box-shadow 0.1s' }}
                    onMouseEnter={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='translate(-2px,-2px)';el.style.boxShadow='6px 6px 0px #1a1a1a';}}
                    onMouseLeave={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='';el.style.boxShadow='4px 4px 0px #1a1a1a';}}
                  ><FlagIcon size={15}/> BUAT FLAG</button>
                  <button type="button" onClick={()=>{setFf(emptyFlag());}} style={{ padding:'12px 16px',background:'#fffef9',border:'2px solid #1a1a1a',borderRadius:4,fontWeight:600,fontSize:13,cursor:'pointer',display:'flex',alignItems:'center',gap:6 }}><RefreshCw size={13}/> Reset</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ══ GUIDE TAB ══ */}
        {tab === 'guide' && (
          <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
            <div style={nb}>
              <div style={{ padding:'12px 18px', borderBottom:'2px solid #1a1a1a', background:'#ffd60a' }}>
                <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:13 }}>📋 PANDUAN LENGKAP PENGISIAN DATA</span>
              </div>
              <div style={{ padding:'20px 24px', display:'flex', flexDirection:'column', gap:24 }}>

                {/* Section: Catatan Kerja */}
                <div>
                  <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:14 }}>
                    <div style={{ width:32, height:32, background:'#4361ee', border:'2px solid #1a1a1a', borderRadius:4, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                      <ClipboardList size={15} color="#fffef9"/>
                    </div>
                    <h2 style={{ fontFamily:"'Space Mono',monospace", fontSize:15, fontWeight:700 }}>Tab 1: Catatan Kerja Tim</h2>
                  </div>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
                    {[
                      { field:'Tanggal', req:true, desc:'Isi tanggal kamu mengerjakan task tersebut. Default hari ini.' },
                      { field:'Anggota Tim', req:true, desc:'Pilih nama kamu dari dropdown. Pastikan nama sudah terdaftar di menu Tim.' },
                      { field:'Deskripsi Task', req:true, desc:'Jelaskan apa yang dikerjakan. Spesifik, contoh: "Membuat 3 carousel Instagram untuk campaign Ramadan".' },
                      { field:'Nama Proyek', req:true, desc:'Nama campaign atau proyek yang sedang dikerjakan. Gunakan nama yang konsisten dengan tim.' },
                      { field:'Platform', req:false, desc:'Pilih platform sosmed yang relevan dengan task ini. Kosongkan jika tidak terkait sosmed.' },
                      { field:'Jam Kerja', req:true, desc:'Berapa jam yang dihabiskan untuk task ini. Bisa desimal, contoh: 1.5 = 1 jam 30 menit.' },
                      { field:'Status', req:true, desc:'Selesai = task tuntas. On-going = masih berjalan. Blocked = ada hambatan (wajib tulis di catatan).' },
                      { field:'Catatan', req:false, desc:'Link referensi, catatan progress, atau penjelasan jika status Blocked. Maksimal informatif.' },
                      { field:'URL Bukti Gambar', req:false, desc:'Screenshot hasil kerja (desain, draft, dll) yang sudah diupload ke i.imgur.com. Lihat panduan Imgur di atas form.' },
                    ].map(({ field, req, desc }) => (
                      <div key={field} style={{ padding:'10px 12px', background:'#f5f0e8', border:'1.5px solid #c8c0b0', borderRadius:4 }}>
                        <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:4 }}>
                          <span style={{ fontSize:12, fontWeight:700 }}>{field}</span>
                          {req && <span style={{ fontSize:9, fontWeight:700, background:'#ff6b35', color:'#fffef9', padding:'1px 5px', borderRadius:20 }}>WAJIB</span>}
                          {!req && <span style={{ fontSize:9, fontWeight:700, background:'#ede8de', color:'#8a847a', padding:'1px 5px', borderRadius:20 }}>OPSIONAL</span>}
                        </div>
                        <p style={{ fontSize:11, color:'#4a4542', lineHeight:1.5 }}>{desc}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ height:2, background:'#ede8de' }}/>

                {/* Section: Laporan Sosmed */}
                <div>
                  <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:14 }}>
                    <div style={{ width:32, height:32, background:'#e1306c', border:'2px solid #1a1a1a', borderRadius:4, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                      <BarChart3 size={15} color="#fffef9"/>
                    </div>
                    <h2 style={{ fontFamily:"'Space Mono',monospace", fontSize:15, fontWeight:700 }}>Tab 2: Laporan Insight Sosial Media</h2>
                  </div>
                  <p style={{ fontSize:13, color:'#4a4542', marginBottom:12, lineHeight:1.6, padding:'10px 14px', background:'#fce4ec', border:'1.5px solid #e1306c30', borderRadius:4 }}>
                    <strong>Kapan diisi?</strong> Setiap kali konten sudah dirilis dan kamu memiliki data insight dari platform (minimal 24 jam setelah posting untuk data yang stabil).
                  </p>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:10, marginBottom:14 }}>
                    {[
                      { field:'Reach', desc:'Jumlah akun unik yang melihat konten. Cek di menu Insight/Analytics platform.' },
                      { field:'Impresi', desc:'Total tayangan konten (1 akun bisa lihat berkali-kali). Selalu ≥ Reach.' },
                      { field:'Engagement Rate', desc:'Persentase interaksi. Hitung: (likes+komen+share) / Reach × 100. Atau ambil langsung dari insight.' },
                      { field:'Likes', desc:'Jumlah like/heart/thumbs up di konten.' },
                      { field:'Komentar', desc:'Total komentar yang masuk di konten tersebut.' },
                      { field:'Share / Repost', desc:'Berapa kali konten di-share atau di-repost orang lain.' },
                      { field:'Simpan', desc:'Jumlah yang menyimpan konten ke koleksi (Instagram/TikTok). Tulis 0 jika tidak ada data.' },
                      { field:'Klik', desc:'Total klik link/bio/sticker yang ada di atau berkaitan dengan konten.' },
                      { field:'Total Followers', desc:'Jumlah followers/subscriber akun SAAT INI (bukan saat konten diposting).' },
                    ].map(({ field, desc }) => (
                      <div key={field} style={{ padding:'10px 12px', background:'#f5f0e8', border:'1.5px solid #c8c0b0', borderRadius:4 }}>
                        <div style={{ fontSize:12, fontWeight:700, marginBottom:4, color:'#e1306c' }}>{field}</div>
                        <p style={{ fontSize:11, color:'#4a4542', lineHeight:1.5 }}>{desc}</p>
                      </div>
                    ))}
                  </div>
                  <div style={{ padding:'12px 16px', background:'#fff8e0', border:'2px solid #ffd60a', borderRadius:4, fontSize:12, color:'#4a4542', display:'flex', gap:8 }}>
                    <Info size={14} color="#c8a800" style={{flexShrink:0, marginTop:1}}/>
                    <div>
                      <strong>URL Bukti Gambar:</strong> Sangat disarankan untuk upload screenshot halaman Insight dari platform (menampilkan angka-angka) ke Imgur, lalu paste URL-nya di sini sebagai bukti data yang akurat.
                    </div>
                  </div>
                </div>

                <div style={{ height:2, background:'#ede8de' }}/>

                {/* Imgur guide inside guide tab */}
                <div>
                  <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:14 }}>
                    <div style={{ width:32, height:32, background:'#2dc653', border:'2px solid #1a1a1a', borderRadius:4, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                      <Upload size={15} color="#fffef9"/>
                    </div>
                    <h2 style={{ fontFamily:"'Space Mono',monospace", fontSize:15, fontWeight:700 }}>Cara Upload Gambar via Imgur</h2>
                  </div>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10, marginBottom:14 }}>
                    {[
                      { n:'1', c:'#ff6b35', t:'Buka imgur.com', d:'Kunjungi https://imgur.com di browser. Tidak perlu login/daftar akun — bisa upload langsung sebagai tamu.' },
                      { n:'2', c:'#4361ee', t:'Pilih / Drag Gambar', d:'Klik area upload atau drag & drop file gambar (JPG/PNG/GIF). Ukuran maks 20MB. Screenshot dari HP juga bisa.' },
                      { n:'3', c:'#2dc653', t:'Salin Direct Link', d:'Setelah upload, klik gambar. Klik kanan → "Copy Image Address". Atau di bagian kanan ada tombol copy link. Pastikan URL-nya https://i.imgur.com/xxxxx.jpg' },
                      { n:'4', c:'#ff4d8d', t:'Paste ke Form', d:'Tempel URL di kolom "URL Bukti Gambar". Gambar akan langsung tampil sebagai preview di bawah kolom untuk konfirmasi.' },
                    ].map(({ n, c, t, d }) => (
                      <div key={n} style={{ padding:'14px', background:'#fffef9', border:`2px solid ${c}`, borderRadius:4, boxShadow:`2px 2px 0px ${c}` }}>
                        <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                          <div style={{ width:24, height:24, background:c, border:'2px solid #1a1a1a', borderRadius:3, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                            <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:11, color:'#fffef9' }}>{n}</span>
                          </div>
                          <span style={{ fontWeight:700, fontSize:12 }}>{t}</span>
                        </div>
                        <p style={{ fontSize:11, color:'#4a4542', lineHeight:1.6 }}>{d}</p>
                      </div>
                    ))}
                  </div>
                  <div style={{ display:'flex', gap:10, alignItems:'center', padding:'12px 16px', background:'#f5f0e8', border:'1.5px solid #c8c0b0', borderRadius:4, flexWrap:'wrap' }}>
                    <code style={{ fontSize:12, background:'#fffef9', padding:'4px 10px', border:'1.5px solid #1a1a1a', borderRadius:3 }}>https://i.imgur.com/AbC123x.jpg</code>
                    <span style={{ fontSize:11, color:'#8a847a' }}>← Contoh URL yang valid</span>
                    <a href="https://imgur.com" target="_blank" rel="noopener noreferrer" style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:5, padding:'6px 12px', background:'#1a1a1a', border:'2px solid #1a1a1a', borderRadius:3, color:'#ffd60a', fontSize:11, fontWeight:700, boxShadow:'2px 2px 0px #ffd60a', textDecoration:'none', fontFamily:"'Space Mono',monospace" }}>
                      <ExternalLink size={11}/> imgur.com
                    </a>
                  </div>
                </div>

                <div style={{ height:2, background:'#ede8de' }}/>

                {/* Tips */}
                <div>
                  <div style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:13, marginBottom:12 }}>💡 Tips & Best Practice</div>
                  <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                    {[
                      { emoji:'📅', tip:'Isi catatan kerja setiap hari, jangan ditumpuk. Data harian lebih akurat dan mudah dilacak.' },
                      { emoji:'📸', tip:'Selalu sertakan bukti gambar untuk laporan sosmed — screenshot insight dari aplikasi lebih dipercaya daripada input manual.' },
                      { emoji:'🎯', tip:'Engagement Rate ideal berbeda per platform: Instagram ≥ 3%, TikTok ≥ 5%, Twitter ≥ 1%, YouTube ≥ 4%.' },
                      { emoji:'🔢', tip:'Isi semua kolom angka sesuai data asli. Jika tidak ada data (contoh: saves di Twitter), isi 0.' },
                      { emoji:'📝', tip:'Kolom Catatan/Analisis di laporan sosmed sangat berguna: tulis temuan menarik, waktu posting terbaik, atau rekomendasi ke depan.' },
                      { emoji:'🔗', tip:'Gunakan nama proyek yang konsisten antar-anggota tim agar filter dan laporan bisa dikelompokkan dengan benar.' },
                    ].map(({ emoji, tip:t }) => (
                      <div key={emoji} style={{ display:'flex', gap:10, padding:'10px 12px', background:'#f5f0e8', border:'1.5px solid #c8c0b0', borderRadius:4 }}>
                        <span style={{ fontSize:16, flexShrink:0 }}>{emoji}</span>
                        <span style={{ fontSize:12, color:'#4a4542', lineHeight:1.6 }}>{t}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ══ WORKLOG FORM ══ */}
        {tab === 'worklog' && (
          <form onSubmit={submitWorkLog}>
            <div style={{ display:'flex', flexDirection:'column', gap:18 }}>
              <ImgurGuide />
              <div style={nb}>
                <div style={{ padding:'12px 18px', borderBottom:'2px solid #1a1a1a', background:'#4361ee', display:'flex', alignItems:'center', gap:8 }}>
                  <ClipboardList size={14} color="#fffef9"/>
                  <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:13, color:'#fffef9' }}>FORM CATATAN KERJA TIM</span>
                </div>
                <div style={{ padding:'20px 22px', display:'flex', flexDirection:'column', gap:16 }}>

                  <div style={g2}>
                    <div>
                      {lbl('Tanggal', true)}
                      <input type="date" value={wf.date} onChange={e=>setWf({...wf,date:e.target.value})} style={inp} required/>
                      {tip('Tanggal saat task dikerjakan')}
                    </div>
                    <div>
                      {lbl('Anggota Tim', true)}
                      <select value={wf.member} onChange={e=>setWf({...wf,member:e.target.value})} style={inp} required>
                        <option value="">— Pilih nama kamu —</option>
                        {members.map(m=><option key={m.id} value={m.name}>{m.name}</option>)}
                      </select>
                      {tip('Pastikan nama sudah terdaftar di menu Tim')}
                    </div>
                  </div>

                  <div>
                    {lbl('Deskripsi Task', true)}
                    <input value={wf.task} onChange={e=>setWf({...wf,task:e.target.value})}
                      placeholder="Contoh: Membuat 3 konten carousel Instagram untuk campaign Lebaran"
                      style={inp} required maxLength={200}/>
                    {tip('Spesifik dan jelas — apa yang dikerjakan dan hasilnya')}
                  </div>

                  <div style={g3}>
                    <div>
                      {lbl('Nama Proyek', true)}
                      <input value={wf.project} onChange={e=>setWf({...wf,project:e.target.value})}
                        placeholder="Campaign Mei / Brand Refresh" style={inp} required/>
                      {tip('Nama konsisten dengan tim')}
                    </div>
                    <div>
                      {lbl('Platform')}
                      <select value={wf.platform} onChange={e=>setWf({...wf,platform:e.target.value})} style={inp}>
                        <option value="">Tidak ada</option>
                        {PLATFORMS_SOCIAL.map(p=><option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                    <div>
                      {lbl('Jam Kerja', true)}
                      <input type="number" min={0.5} max={24} step={0.5} value={wf.hours}
                        onChange={e=>setWf({...wf,hours:+e.target.value})} style={inp} required/>
                      {tip('0.5 = 30 menit, 1.5 = 1j 30m')}
                    </div>
                  </div>

                  <div>
                    {lbl('Status Task', true)}
                    <div style={{ display:'flex', gap:8, marginTop:2 }}>
                      {([
                        { val:'done',     label:'✓ Selesai',  color:'#2dc653', bg:'#e8fdf0' },
                        { val:'progress', label:'⟳ On-going', color:'#4361ee', bg:'#eef2ff' },
                        { val:'blocked',  label:'✕ Blocked',  color:'#ff6b35', bg:'#fff0ee' },
                      ] as { val:WorkLog['status']; label:string; color:string; bg:string }[]).map(({ val, label, color, bg }) => (
                        <button type="button" key={val} onClick={()=>setWf({...wf,status:val})} style={{
                          flex:1, padding:'9px', fontWeight:700, fontSize:12, borderRadius:4,
                          background: wf.status===val ? color : bg,
                          color: wf.status===val ? '#fffef9' : color,
                          border: `2px solid ${color}`,
                          boxShadow: wf.status===val ? `2px 2px 0px ${color}80` : 'none',
                          transition:'all 0.12s', cursor:'pointer', fontFamily:"'Space Grotesk',sans-serif",
                        }}>{label}</button>
                      ))}
                    </div>
                    {wf.status==='blocked' && <p style={{ fontSize:11, color:'#cc4420', marginTop:5, fontWeight:600 }}>⚠ Status Blocked — jelaskan hambatannya di kolom Catatan di bawah</p>}
                  </div>

                  {/* Flag/Issue linkage */}
                  {flags.length > 0 && (
                    <div style={{ background:'#fff8e0', border:'2px solid #ffd60a', borderRadius:4, padding:'12px 14px' }}>
                      <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:8 }}>
                        <span style={{ fontSize:13 }}>🚩</span>
                        {lbl('Tautkan ke Flag / Issue (opsional)')}
                      </div>
                      <select value={wf.relatedFlagId||''} onChange={e=>setWf({...wf,relatedFlagId:e.target.value})} style={inp}>
                        <option value="">— Tidak tautkan ke flag —</option>
                        {flags.map(f=>(
                          <option key={f.id} value={f.id}>
                            {f.type==='issue'?'⚠':f.type==='bug'?'🐛':f.type==='campaign'?'🎯':f.type==='feature'?'✨':'📅'} [{f.priority.toUpperCase()}] {f.title}
                          </option>
                        ))}
                      </select>
                      {wf.relatedFlagId && (
                        <p style={{ fontSize:11, color:'#9a7800', marginTop:5, display:'flex', alignItems:'center', gap:4 }}>
                          ✓ Task ini akan terhubung dengan flag yang dipilih
                        </p>
                      )}
                    </div>
                  )}

                  <div>
                    {lbl('Catatan')}
                    <textarea value={wf.notes} onChange={e=>setWf({...wf,notes:e.target.value})}
                      placeholder="Link referensi, progress detail, atau hambatan jika status Blocked..."
                      rows={2} style={{ ...inp, resize:'vertical' }}/>
                  </div>

                  {/* Image URL */}
                  <div style={{ background:'#f5f0e8', border:'2px solid #c8c0b0', borderRadius:4, padding:'14px 16px' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                      <Image size={14} color="#4361ee"/>
                      {lbl('URL Bukti Gambar (Imgur)')}
                    </div>
                    <input value={wf.imageUrl} onChange={e=>setWf({...wf,imageUrl:e.target.value})}
                      placeholder="https://i.imgur.com/xxxxxxx.jpg"
                      style={{ ...inp, fontFamily:"'Space Mono',monospace", fontSize:12 }}/>
                    {tip('Disarankan: screenshot hasil kerja, draft desain, atau bukti aktivitas. Upload ke imgur.com terlebih dahulu.')}
                    <ImagePreview url={wf.imageUrl}/>
                  </div>

                  <div style={{ display:'flex', gap:10, paddingTop:4, borderTop:'2px solid #ede8de' }}>
                    <button type="submit" style={{
                      flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:8,
                      padding:'12px', background:'#4361ee', border:'2px solid #1a1a1a', borderRadius:4,
                      color:'#fffef9', fontWeight:700, fontSize:14, boxShadow:'4px 4px 0px #1a1a1a',
                      cursor:'pointer', fontFamily:"'Space Mono',monospace", transition:'transform 0.1s,box-shadow 0.1s',
                    }}
                      onMouseEnter={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='translate(-2px,-2px)';el.style.boxShadow='6px 6px 0px #1a1a1a';}}
                      onMouseLeave={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='';el.style.boxShadow='4px 4px 0px #1a1a1a';}}
                    ><Check size={15}/> SIMPAN CATATAN</button>
                    <button type="button" onClick={()=>setWf(emptyLog())} style={{
                      padding:'12px 16px', background:'#fffef9', border:'2px solid #1a1a1a', borderRadius:4,
                      fontWeight:600, fontSize:13, cursor:'pointer', display:'flex', alignItems:'center', gap:6,
                    }}><RefreshCw size={13}/> Reset</button>
                    <button type="button" onClick={()=>setTab('guide')} style={{
                      padding:'12px 14px', background:'#ffd60a', border:'2px solid #1a1a1a', borderRadius:4,
                      fontWeight:700, fontSize:12, cursor:'pointer', display:'flex', alignItems:'center', gap:5,
                      fontFamily:"'Space Mono',monospace",
                    }}><HelpCircle size={13}/> Panduan</button>
                  </div>
                </div>
              </div>
            </div>
          </form>
        )}

        {/* ══ SOCIAL FORM ══ */}
        {tab === 'social' && (
          <form onSubmit={submitSocial}>
            <div style={{ display:'flex', flexDirection:'column', gap:18 }}>
              <ImgurGuide />
              <div style={nb}>
                <div style={{ padding:'12px 18px', borderBottom:'2px solid #1a1a1a', background:'#e1306c', display:'flex', alignItems:'center', gap:8 }}>
                  <BarChart3 size={14} color="#fffef9"/>
                  <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:13, color:'#fffef9' }}>FORM LAPORAN INSIGHT SOSIAL MEDIA</span>
                </div>
                <div style={{ padding:'20px 22px', display:'flex', flexDirection:'column', gap:16 }}>

                  <div style={g3}>
                    <div>
                      {lbl('Tanggal Rilis', true)}
                      <input type="date" value={sf.date} onChange={e=>setSf({...sf,date:e.target.value})} style={inp} required/>
                    </div>
                    <div>
                      {lbl('Platform', true)}
                      <select value={sf.platform} onChange={e=>setSf({...sf,platform:e.target.value as SocialReport['platform']})} style={inp} required>
                        {PLATFORMS_SOCIAL.map(p=><option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                    <div>
                      {lbl('Tipe Konten', true)}
                      <select value={sf.contentType} onChange={e=>setSf({...sf,contentType:e.target.value as SocialReport['contentType']})} style={inp} required>
                        {CONTENT_TYPES.map(t=><option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                  </div>

                  <div>
                    {lbl('Judul / Deskripsi Konten', true)}
                    <input value={sf.contentTitle} onChange={e=>setSf({...sf,contentTitle:e.target.value})}
                      placeholder="Contoh: Carousel Promo Lebaran — 5 Outfit Terbaik"
                      style={inp} required maxLength={200}/>
                    {tip('Tulis judul atau deskripsi singkat isi konten yang dirilis')}
                  </div>

                  {/* Metrics */}
                  <div style={{ background:'#f5f0e8', border:'2px solid #c8c0b0', borderRadius:4, padding:'16px' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:14 }}>
                      <div style={{ width:4, height:20, background:'#e1306c', borderRadius:2 }}/>
                      <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:12 }}>METRIK PERFORMA</span>
                      <span style={{ fontSize:10, color:'#8a847a' }}>— ambil dari halaman Insight platform</span>
                    </div>
                    <div style={g3}>
                      {[
                        { key:'reach',       label:'Reach',        hint:'Akun unik yang melihat' },
                        { key:'impressions', label:'Impresi',       hint:'Total tayangan konten' },
                        { key:'engagement',  label:'Engagement %',  hint:'Rate interaksi (desimal)', step:'0.1' },
                        { key:'likes',       label:'Likes / Heart', hint:'Total like/reaction' },
                        { key:'comments',    label:'Komentar',      hint:'Total komentar masuk' },
                        { key:'shares',      label:'Share / Repost',hint:'Total dibagikan' },
                        { key:'saves',       label:'Simpan',        hint:'Disimpan ke koleksi' },
                        { key:'clicks',      label:'Klik Link',     hint:'Klik ke bio/link/sticker' },
                        { key:'followers',   label:'Total Followers',hint:'Followers akun saat ini' },
                      ].map(({ key, label, hint, step }) => (
                        <div key={key}>
                          <label style={{ display:'block', fontSize:10, fontWeight:700, marginBottom:3, letterSpacing:'0.05em', textTransform:'uppercase', color:'#4a4542' }}>{label}</label>
                          <input type="number" min={0} step={step||'1'}
                            value={(sf as Record<string,unknown>)[key] as number}
                            onChange={e=>setSf({...sf,[key]:+e.target.value})}
                            style={inp}/>
                          <p style={{ fontSize:10, color:'#8a847a', marginTop:2 }}>{hint}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    {lbl('Catatan / Analisis')}
                    <textarea value={sf.notes} onChange={e=>setSf({...sf,notes:e.target.value})}
                      placeholder="Temuan menarik, waktu posting terbaik, rekomendasi untuk konten berikutnya..."
                      rows={2} style={{ ...inp, resize:'vertical' }}/>
                  </div>

                  {/* Image URL */}
                  <div style={{ background:'#f5f0e8', border:'2px solid #c8c0b0', borderRadius:4, padding:'14px 16px' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                      <Image size={14} color="#e1306c"/>
                      {lbl('URL Screenshot Insight (Imgur)')}
                    </div>
                    <input value={sf.imageUrl} onChange={e=>setSf({...sf,imageUrl:e.target.value})}
                      placeholder="https://i.imgur.com/xxxxxxx.jpg"
                      style={{ ...inp, fontFamily:"'Space Mono',monospace", fontSize:12 }}/>
                    {tip('Sangat disarankan: screenshot halaman insight platform sebagai bukti data akurat')}
                    <ImagePreview url={sf.imageUrl}/>
                  </div>

                  <div style={{ display:'flex', gap:10, paddingTop:4, borderTop:'2px solid #ede8de' }}>
                    <button type="submit" style={{
                      flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:8,
                      padding:'12px', background:'#e1306c', border:'2px solid #1a1a1a', borderRadius:4,
                      color:'#fffef9', fontWeight:700, fontSize:14, boxShadow:'4px 4px 0px #1a1a1a',
                      cursor:'pointer', fontFamily:"'Space Mono',monospace", transition:'transform 0.1s,box-shadow 0.1s',
                    }}
                      onMouseEnter={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='translate(-2px,-2px)';el.style.boxShadow='6px 6px 0px #1a1a1a';}}
                      onMouseLeave={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='';el.style.boxShadow='4px 4px 0px #1a1a1a';}}
                    ><Check size={15}/> SIMPAN LAPORAN</button>
                    <button type="button" onClick={()=>setSf(emptySocial())} style={{ padding:'12px 16px', background:'#fffef9', border:'2px solid #1a1a1a', borderRadius:4, fontWeight:600, fontSize:13, cursor:'pointer', display:'flex', alignItems:'center', gap:6 }}><RefreshCw size={13}/> Reset</button>
                    <button type="button" onClick={()=>setTab('guide')} style={{ padding:'12px 14px', background:'#ffd60a', border:'2px solid #1a1a1a', borderRadius:4, fontWeight:700, fontSize:12, cursor:'pointer', display:'flex', alignItems:'center', gap:5, fontFamily:"'Space Mono',monospace" }}><HelpCircle size={13}/> Panduan</button>
                  </div>
                </div>
              </div>
            </div>
          </form>
        )}
      </div>
    </Layout>
  );
}
