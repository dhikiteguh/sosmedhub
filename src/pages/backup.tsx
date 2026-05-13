import { useEffect, useRef, useState } from 'react';
import Layout from '@/components/Layout';
import Head from 'next/head';
import { buildBackup, importBackup, BackupData, getMembers, getWorkLogs, getSocialReports, getCalendarEvents } from '@/lib/store';
import { ALL_USERS } from '@/lib/auth';
import {
  Download, Upload, CheckCircle, XCircle,
  AlertTriangle, RefreshCw, FileJson, Clock, Users,
  ClipboardList, BarChart3, CalendarDays, Shield, Trash2
} from 'lucide-react';

const nb: React.CSSProperties = { background: '#fffef9', border: '2px solid #1a1a1a', boxShadow: '4px 4px 0px #1a1a1a', borderRadius: 4 };
type BackupMeta = { filename: string; date: string; size: string; data: BackupData };
type AlertState = { type: 'ok'|'err'|'warn'; msg: string }|null;

export default function BackupPage() {
  const [counts, setCounts] = useState({ members:0, logs:0, social:0, events:0, tokens:0 });
  const [localBackups, setLocalBackups] = useState<BackupMeta[]>([]);
  const [alert, setAlert] = useState<AlertState>(null);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [previewBackup, setPreviewBackup] = useState<BackupMeta|null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const flash = (type:'ok'|'err'|'warn', msg:string) => { setAlert({type,msg}); setTimeout(()=>setAlert(null),5000); };

  const loadCounts = () => {
    if(typeof window==='undefined') return;
    const tokens = (() => { try{return JSON.parse(localStorage.getItem('tt_share_tokens')||'[]');}catch{return[];} })();
    setCounts({ members:getMembers().length, logs:getWorkLogs().length, social:getSocialReports().length, events:getCalendarEvents().length, tokens:tokens.length });
  };

  const loadLocalBackups = () => {
    if(typeof window==='undefined') return;
    const saved:BackupMeta[] = [];
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i);
      if(key&&key.startsWith('tt_backup_')){
        try{
          const raw=localStorage.getItem(key)!;
          const data:BackupData=JSON.parse(raw);
          saved.push({filename:key.replace('tt_backup_',''),date:data.exportedAt,size:`${(raw.length/1024).toFixed(1)} KB`,data});
        }catch{}
      }
    }
    setLocalBackups(saved.sort((a,b)=>b.date.localeCompare(a.date)));
  };

  useEffect(()=>{ loadCounts(); loadLocalBackups(); },[]);

  const handleExport = () => {
    setLoading(true);
    try {
      const usersSnap = ALL_USERS.map(u=>({name:u.name,email:u.email,role:u.role}));
      const backup = buildBackup(usersSnap);
      const json = JSON.stringify(backup, null, 2);
      const blob = new Blob([json],{type:'application/json'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const ts = new Date().toISOString().replace(/[:.]/g,'-').slice(0,19);
      const fname = `timhore-backup-${ts}.json`;
      a.href=url; a.download=fname; a.click(); URL.revokeObjectURL(url);
      localStorage.setItem(`tt_backup_${fname}`,json);
      loadLocalBackups();
      flash('ok',`Backup berhasil didownload: ${fname}`);
    } catch(e){ flash('err',`Gagal export: ${e}`); }
    setLoading(false);
  };

  const parseFile = (file:File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data:BackupData = JSON.parse(ev.target?.result as string);
        if(!data.version||!data.exportedAt){flash('err','File tidak valid: bukan format backup Tim Hore. CO.');return;}
        const sizeKb = ((ev.target?.result as string).length/1024).toFixed(1);
        setPreviewBackup({filename:file.name,date:data.exportedAt,size:`${sizeKb} KB`,data});
      }catch{ flash('err','File tidak bisa dibaca. Pastikan format JSON yang benar.'); }
    };
    reader.readAsText(file);
  };

  const handleFileInput = (e:React.ChangeEvent<HTMLInputElement>) => { const f=e.target.files?.[0]; if(f)parseFile(f); e.target.value=''; };
  const handleDrop = (e:React.DragEvent) => { e.preventDefault(); setDragOver(false); const f=e.dataTransfer.files?.[0]; if(f&&f.name.endsWith('.json'))parseFile(f); else flash('err','Hanya file .json.'); };

  const handleRestore = (data:BackupData) => {
    if(!confirm('Restore akan MENGGANTI semua data saat ini. Lanjutkan?'))return;
    setLoading(true);
    const result = importBackup(data);
    setLoading(false);
    if(result.ok){ flash('ok',result.message+' Refresh halaman untuk melihat perubahan.'); setPreviewBackup(null); loadCounts(); }
    else flash('err',result.message);
  };

  const clearAllData = () => {
    if(!confirm('⚠️ HAPUS SEMUA DATA?\n\nSemua catatan kerja, laporan sosmed, event kalender akan dihapus.\n\nLanjutkan?'))return;
    ['tt_members','tt_worklogs','tt_social','tt_events','tt_share_tokens','tt_initialized'].forEach(k=>localStorage.removeItem(k));
    loadCounts(); flash('warn','Semua data berhasil dihapus. Reload untuk reset ke data default.');
  };

  const fmtDate = (iso:string) => new Date(iso).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'});
  const alertColor = alert?.type==='ok'?'#2dc653':alert?.type==='err'?'#ff6b35':'#c8a800';
  const alertBg = alert?.type==='ok'?'#e8fdf0':alert?.type==='err'?'#fff0ee':'#fffbe6';
  const AlertIcon = alert?.type==='ok'?CheckCircle:alert?.type==='err'?XCircle:AlertTriangle;

  const inp: React.CSSProperties = {
    background:'#fffef9',border:'2px solid #1a1a1a',borderRadius:4,
    padding:'9px 12px',fontSize:13,fontFamily:"'Space Grotesk',sans-serif",color:'#1a1a1a',
  };

  const nbtnHover = (e:React.MouseEvent,enter:boolean,sh:string) => {
    const el = e.currentTarget as HTMLElement;
    el.style.transform = enter?'translate(-2px,-2px)':'';
    el.style.boxShadow = enter?`6px 6px 0px ${sh}`:`4px 4px 0px ${sh}`;
  };

  return (
    <Layout>
      <Head><title>Backup Data · Tim Hore. CO</title></Head>
      <div className="fadeIn" style={{display:'flex',flexDirection:'column',gap:20}}>

        {/* Header */}
        <div>
          <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:6}}>
            <div style={{background:'#2dc653',border:'2px solid #1a1a1a',borderRadius:4,padding:'4px 10px'}}>
              <span style={{fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:11}}>BACKUP & RESTORE</span>
            </div>
          </div>
          <h1 style={{fontSize:26,fontWeight:700}}>Kelola Data</h1>
          <p style={{color:'#8a847a',marginTop:4}}>Export, import, dan restore semua data platform secara fleksibel</p>
        </div>

        {/* Alert */}
        {alert&&(
          <div style={{display:'flex',alignItems:'center',gap:10,padding:'12px 16px',background:alertBg,border:`2px solid ${alertColor}`,borderRadius:4,boxShadow:`3px 3px 0px ${alertColor}`}}>
            <AlertIcon size={16} color={alertColor} style={{flexShrink:0}}/>
            <span style={{fontSize:13,fontWeight:600,color:'#1a1a1a'}}>{alert.msg}</span>
          </div>
        )}

        {/* Snapshot */}
        <div style={nb}>
          <div style={{padding:'12px 18px',borderBottom:'2px solid #1a1a1a',background:'#ffd60a',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
            <span style={{fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:13}}>📊 Data Saat Ini</span>
            <button onClick={loadCounts} style={{background:'transparent',border:'1.5px solid #1a1a1a',borderRadius:3,padding:'3px 8px',fontSize:11,fontWeight:700,cursor:'pointer',display:'flex',alignItems:'center',gap:4}}>
              <RefreshCw size={10}/> Refresh
            </button>
          </div>
          <div style={{padding:'14px 16px',display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:10}}>
            {[
              {icon:Users,label:'Anggota Tim',val:counts.members,color:'#7b2fff'},
              {icon:ClipboardList,label:'Catatan Kerja',val:counts.logs,color:'#4361ee'},
              {icon:BarChart3,label:'Laporan Sosmed',val:counts.social,color:'#e1306c'},
              {icon:CalendarDays,label:'Event Kalender',val:counts.events,color:'#ff4d8d'},
              {icon:Shield,label:'Share Token',val:counts.tokens,color:'#2dc653'},
            ].map(({icon:Icon,label,val,color})=>(
              <div key={label} style={{background:'#f5f0e8',border:'1.5px solid #c8c0b0',borderRadius:4,padding:'12px 14px',textAlign:'center'}}>
                <Icon size={18} color={color} style={{marginBottom:6}}/>
                <div style={{fontSize:22,fontFamily:"'Space Mono',monospace",fontWeight:700}}>{val}</div>
                <div style={{fontSize:10,color:'#8a847a',fontWeight:600,marginTop:3}}>{label}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:18}}>
          {/* Export */}
          <div style={nb}>
            <div style={{padding:'12px 18px',borderBottom:'2px solid #1a1a1a',background:'#2dc653'}}>
              <span style={{fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:13}}>⬇ Export Backup</span>
            </div>
            <div style={{padding:18}}>
              <p style={{fontSize:13,color:'#4a4542',lineHeight:1.7,marginBottom:18}}>
                Download semua data sebagai file <code style={{background:'#f5f0e8',padding:'1px 6px',borderRadius:2,fontSize:12}}>.json</code>. 
                Mencakup: anggota, catatan kerja, laporan sosmed, event kalender, share token, snapshot user.
              </p>
              <button onClick={handleExport} disabled={loading} style={{
                width:'100%',padding:'14px',background:loading?'#c8c0b0':'#1a1a1a',
                border:'2px solid #1a1a1a',borderRadius:4,fontFamily:"'Space Mono',monospace",
                fontWeight:700,fontSize:14,color:loading?'#8a847a':'#2dc653',
                boxShadow:loading?'none':'5px 5px 0px #2dc653',cursor:loading?'not-allowed':'pointer',
                display:'flex',alignItems:'center',justifyContent:'center',gap:10,transition:'transform 0.1s, box-shadow 0.1s',
              }}
                onMouseEnter={e=>{if(!loading)nbtnHover(e,true,'#2dc653');}}
                onMouseLeave={e=>{if(!loading)nbtnHover(e,false,'#2dc653');}}
              >
                <Download size={18}/> {loading?'Memproses...':'↓ DOWNLOAD BACKUP'}
              </button>
              <div style={{marginTop:14,padding:'10px 14px',background:'#f5f0e8',border:'1.5px solid #c8c0b0',borderRadius:4,fontSize:12,color:'#4a4542',lineHeight:1.8}}>
                ✓ Format JSON terstruktur · tersimpan lokal & didownload<br/>
                ✓ Nama file otomatis dengan timestamp<br/>
                ✓ Semua data termasuk user snapshot
              </div>
            </div>
          </div>

          {/* Import */}
          <div style={nb}>
            <div style={{padding:'12px 18px',borderBottom:'2px solid #1a1a1a',background:'#4361ee'}}>
              <span style={{fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:13,color:'#fffef9'}}>⬆ Import / Restore</span>
            </div>
            <div style={{padding:18,display:'flex',flexDirection:'column',gap:14}}>
              <div
                onDragOver={e=>{e.preventDefault();setDragOver(true);}}
                onDragLeave={()=>setDragOver(false)}
                onDrop={handleDrop}
                onClick={()=>fileRef.current?.click()}
                style={{
                  border:`2px dashed ${dragOver?'#4361ee':'#c8c0b0'}`,borderRadius:4,
                  padding:'28px 20px',textAlign:'center',cursor:'pointer',
                  background:dragOver?'#eef2ff':'#f5f0e8',transition:'all 0.15s',
                }}
              >
                <FileJson size={32} color={dragOver?'#4361ee':'#8a847a'} style={{marginBottom:10}}/>
                <div style={{fontSize:13,fontWeight:700,color:dragOver?'#4361ee':'#1a1a1a',marginBottom:5}}>
                  {dragOver?'Lepaskan file di sini!':'Drop file .json atau klik untuk pilih'}
                </div>
                <div style={{fontSize:11,color:'#8a847a'}}>Hanya file backup Tim Hore. CO (.json)</div>
              </div>
              <input ref={fileRef} type="file" accept=".json" onChange={handleFileInput} style={{display:'none'}}/>
              <button onClick={()=>fileRef.current?.click()} style={{
                width:'100%',padding:'11px',background:'#4361ee',border:'2px solid #1a1a1a',borderRadius:4,
                fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:13,color:'#fffef9',
                boxShadow:'4px 4px 0px #1a1a1a',cursor:'pointer',
                display:'flex',alignItems:'center',justifyContent:'center',gap:8,transition:'transform 0.1s, box-shadow 0.1s',
              }}
                onMouseEnter={e=>nbtnHover(e,true,'#1a1a1a')}
                onMouseLeave={e=>nbtnHover(e,false,'#1a1a1a')}
              >
                <Upload size={15}/> PILIH FILE BACKUP
              </button>
            </div>
          </div>
        </div>

        {/* Preview restore */}
        {previewBackup&&(
          <div style={{...nb,boxShadow:'4px 4px 0px #4361ee'}}>
            <div style={{padding:'12px 18px',borderBottom:'2px solid #1a1a1a',background:'#4361ee',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
              <span style={{fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:13,color:'#fffef9'}}>👁 Preview — {previewBackup.filename}</span>
              <button onClick={()=>setPreviewBackup(null)} style={{background:'transparent',border:'2px solid #fffef9',borderRadius:3,padding:'2px 8px',color:'#fffef9',fontWeight:700,cursor:'pointer',fontSize:12}}>✕</button>
            </div>
            <div style={{padding:'16px 18px'}}>
              <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:10,marginBottom:16}}>
                {[
                  {label:'Anggota',val:previewBackup.data.members?.length??0},
                  {label:'Catatan Kerja',val:previewBackup.data.worklogs?.length??0},
                  {label:'Laporan Sosmed',val:previewBackup.data.social?.length??0},
                  {label:'Event',val:previewBackup.data.events?.length??0},
                  {label:'Share Token',val:previewBackup.data.shareTokens?.length??0},
                ].map(({label,val})=>(
                  <div key={label} style={{background:'#eef2ff',border:'1.5px solid #4361ee',borderRadius:4,padding:'10px',textAlign:'center'}}>
                    <div style={{fontSize:20,fontFamily:"'Space Mono',monospace",fontWeight:700,color:'#4361ee'}}>{val}</div>
                    <div style={{fontSize:10,color:'#4a4542',fontWeight:600}}>{label}</div>
                  </div>
                ))}
              </div>
              <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:14,padding:'8px 12px',background:'#f5f0e8',border:'1.5px solid #c8c0b0',borderRadius:4}}>
                <Clock size={13} color="#8a847a"/>
                <span style={{fontSize:12}}><strong>Dibuat:</strong> {fmtDate(previewBackup.date)}</span>
                <span style={{marginLeft:'auto',fontSize:11,color:'#8a847a'}}>Ukuran: {previewBackup.size}</span>
              </div>
              <div style={{padding:'10px 14px',background:'#fff8e0',border:'2px solid #ffd60a',borderRadius:4,marginBottom:14,fontSize:12,color:'#4a4542',display:'flex',gap:8}}>
                <AlertTriangle size={14} color="#c8a800" style={{flexShrink:0,marginTop:1}}/>
                <span><strong>Perhatian:</strong> Restore akan mengganti semua data saat ini. Backup terlebih dahulu jika diperlukan.</span>
              </div>
              <div style={{display:'flex',gap:10}}>
                <button onClick={()=>handleRestore(previewBackup.data)} disabled={loading} style={{
                  flex:1,padding:'12px',background:'#ff6b35',border:'2px solid #1a1a1a',borderRadius:4,
                  fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:14,
                  boxShadow:'4px 4px 0px #1a1a1a',cursor:'pointer',
                  display:'flex',alignItems:'center',justifyContent:'center',gap:8,transition:'transform 0.1s, box-shadow 0.1s',
                }}
                  onMouseEnter={e=>nbtnHover(e,true,'#1a1a1a')}
                  onMouseLeave={e=>nbtnHover(e,false,'#1a1a1a')}
                >
                  <RefreshCw size={15}/> {loading?'Memproses...':'↺ RESTORE DATA INI'}
                </button>
                <button onClick={()=>setPreviewBackup(null)} style={{padding:'12px 18px',background:'#fffef9',border:'2px solid #1a1a1a',borderRadius:4,fontWeight:700,fontSize:13,cursor:'pointer'}}>Batal</button>
              </div>
            </div>
          </div>
        )}

        {/* Local backup history */}
        {localBackups.length>0&&(
          <div style={nb}>
            <div style={{padding:'12px 18px',borderBottom:'2px solid #1a1a1a',background:'#7b2fff',display:'flex',alignItems:'center',justifyContent:'space-between'}}>
              <span style={{fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:13,color:'#fffef9'}}>💾 Riwayat Backup Lokal ({localBackups.length})</span>
              <span style={{fontSize:10,color:'#c9b8ff',fontWeight:600}}>Tersimpan di browser</span>
            </div>
            <div style={{padding:'12px 16px',display:'flex',flexDirection:'column',gap:8}}>
              {localBackups.map(b=>(
                <div key={b.filename} style={{display:'flex',alignItems:'center',gap:12,padding:'10px 14px',background:'#f5f0e8',border:'1.5px solid #c8c0b0',borderRadius:4}}>
                  <FileJson size={20} color="#7b2fff" style={{flexShrink:0}}/>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:12,fontWeight:700,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{b.filename}</div>
                    <div style={{fontSize:11,color:'#8a847a',marginTop:2}}>{fmtDate(b.date)} · {b.size}</div>
                  </div>
                  <div style={{display:'flex',gap:6,flexShrink:0}}>
                    <button onClick={()=>setPreviewBackup(b)} style={{padding:'5px 12px',background:'#4361ee',border:'1.5px solid #1a1a1a',borderRadius:3,color:'#fffef9',fontSize:11,fontWeight:700,cursor:'pointer',display:'flex',alignItems:'center',gap:4}}>
                      <RefreshCw size={10}/> Preview & Restore
                    </button>
                    <button onClick={()=>{if(!confirm('Hapus backup lokal ini?'))return;localStorage.removeItem(`tt_backup_${b.filename}`);loadLocalBackups();flash('warn','Backup lokal dihapus.');}} style={{padding:'5px 10px',background:'#fff0ee',border:'1.5px solid #ff6b35',borderRadius:3,color:'#cc4420',fontSize:11,fontWeight:700,cursor:'pointer',display:'flex',alignItems:'center',gap:4}}>
                      <Trash2 size={10}/> Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Danger zone */}
        <div style={{...nb,boxShadow:'4px 4px 0px #ff6b35'}}>
          <div style={{padding:'12px 18px',borderBottom:'2px solid #1a1a1a',background:'#fff0ee'}}>
            <span style={{fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:13,color:'#cc4420'}}>⚠ Danger Zone</span>
          </div>
          <div style={{padding:'16px 18px',display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:12}}>
            <div>
              <div style={{fontSize:13,fontWeight:700,marginBottom:4}}>Hapus Semua Data</div>
              <div style={{fontSize:12,color:'#8a847a'}}>Reset platform ke kondisi awal. Pastikan sudah backup terlebih dahulu.</div>
            </div>
            <button onClick={clearAllData} style={{
              padding:'10px 18px',background:'#fff0ee',border:'2px solid #ff6b35',borderRadius:4,
              color:'#cc4420',fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:12,
              boxShadow:'3px 3px 0px #ff6b35',cursor:'pointer',
              display:'flex',alignItems:'center',gap:7,transition:'transform 0.1s, box-shadow 0.1s',
            }}
              onMouseEnter={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='translate(-1px,-1px)';el.style.boxShadow='5px 5px 0px #ff6b35';}}
              onMouseLeave={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='';el.style.boxShadow='3px 3px 0px #ff6b35';}}
            >
              <Trash2 size={14}/> HAPUS SEMUA DATA
            </button>
          </div>
        </div>

      </div>
    </Layout>
  );
}
