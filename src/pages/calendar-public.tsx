import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { CalendarEvent, EventType } from '@/lib/store';
import { ChevronLeft, ChevronRight, Eye, Clock, User, Tag, AlertCircle } from 'lucide-react';

// Seed events untuk public view - akan digabung dengan localStorage jika ada
// Ini memastikan public viewer SELALU bisa melihat event walau beda browser
const SEED_PUBLIC_EVENTS: CalendarEvent[] = [
  { id: 'e1', date: '2026-05-05', title: 'Posting Instagram Campaign', type: 'content', time: '10:00', platform: 'Instagram', member: 'Dhiki Teguh', description: 'Rilis konten carousel promo bulanan', color: '#e1306c', createdAt: '2026-05-01T00:00:00' },
  { id: 'e2', date: '2026-05-07', title: 'Meeting Review Konten Q2', type: 'activity', time: '14:00', member: 'Semua Tim', description: 'Review performa konten kuartal 2', color: '#4361ee', createdAt: '2026-05-01T00:00:00' },
  { id: 'e3', date: '2026-05-10', title: 'Deadline Desain Feed', type: 'reminder', time: '17:00', member: 'Hernanda Ramon', description: 'Deadline revisi desain grid feed Instagram', color: '#ffd60a', createdAt: '2026-05-01T00:00:00' },
  { id: 'e4', date: '2026-05-12', title: 'Upload TikTok Batch', type: 'content', time: '19:00', platform: 'TikTok', member: 'Evan Helga', description: '3 video batch sekaligus', color: '#69c9d0', createdAt: '2026-05-01T00:00:00' },
  { id: 'e5', date: '2026-05-14', title: 'Review Laporan Sosmed April', type: 'activity', time: '10:00', member: 'Winadi', description: 'Presentasi laporan analitik ke klien', color: '#2dc653', createdAt: '2026-05-01T00:00:00' },
  { id: 'e6', date: '2026-05-16', title: 'Pengingat: Bayar Iklan Meta', type: 'reminder', time: '09:00', description: 'Perpanjang budget iklan Facebook/Instagram', color: '#ff6b35', createdAt: '2026-05-01T00:00:00' },
  { id: 'e7', date: '2026-05-19', title: 'Thread Twitter Campaign', type: 'content', time: '12:00', platform: 'Twitter', member: 'Aditya', description: 'Thread edukasi 10 tweet', color: '#1da1f2', createdAt: '2026-05-01T00:00:00' },
  { id: 'e8', date: '2026-05-21', title: 'Sprint Planning Tim', type: 'activity', time: '09:00', member: 'Semua Tim', description: 'Planning konten 2 minggu ke depan', color: '#7b2fff', createdAt: '2026-05-01T00:00:00' },
  { id: 'e9', date: '2026-05-23', title: 'Live Instagram', type: 'content', time: '20:00', platform: 'Instagram', member: 'Dhiki Teguh', description: 'Live Q&A produk baru', color: '#ff4d8d', createdAt: '2026-05-01T00:00:00' },
  { id: 'e10', date: '2026-05-26', title: 'Deadline Laporan Bulanan', type: 'reminder', time: '18:00', description: 'Submit laporan kinerja sosmed Mei', color: '#ff6b35', createdAt: '2026-05-01T00:00:00' },
  { id: 'e11', date: '2026-05-28', title: 'YouTube Video Upload', type: 'content', time: '15:00', platform: 'YouTube', member: 'Evan Helga', description: 'Tutorial konten marketing', color: '#ff0000', createdAt: '2026-05-01T00:00:00' },
  { id: 'e12', date: '2026-05-30', title: 'Koordinasi Konten Juni', type: 'activity', time: '11:00', member: 'Semua Tim', description: 'Briefing brief konten bulan Juni', color: '#4361ee', createdAt: '2026-05-01T00:00:00' },
];

const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const DAYS = ['Min','Sen','Sel','Rab','Kam','Jum','Sab'];

const EVENT_TYPES: { val: EventType; label: string; color: string; bg: string }[] = [
  { val: 'content',  label: 'Konten',    color: '#e1306c', bg: '#fce4ec' },
  { val: 'activity', label: 'Aktivitas', color: '#4361ee', bg: '#e8eafd' },
  { val: 'reminder', label: 'Pengingat', color: '#ff6b35', bg: '#fff3ef' },
];

const TOKEN_PREFIX = 'ttcal_v1_';

function validateTokenFormat(token: string): boolean {
  if (!token || !token.startsWith(TOKEN_PREFIX)) return false;
  try {
    const payload = token.slice(TOKEN_PREFIX.length)
      .replace(/-/g, '+').replace(/_/g, '/');
    const padded = payload + '=='.slice(0, (4 - payload.length % 4) % 4);
    const data = JSON.parse(atob(padded));
    return !!(data.v && data.ts && data.rand);
  } catch { return false; }
}

function isRevoked(token: string): boolean {
  try {
    const revoked: string[] = JSON.parse(localStorage.getItem('tt_revoked_tokens') || '[]');
    return revoked.includes(token);
  } catch { return false; }
}

function getDaysInMonth(y: number, m: number) { return new Date(y, m+1, 0).getDate(); }
function getFirstDay(y: number, m: number) { return new Date(y, m, 1).getDay(); }

export default function PublicCalendar() {
  const router = useRouter();
  const { token } = router.query;
  const [valid, setValid] = useState<boolean | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selected, setSelected] = useState<CalendarEvent | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!token || !mounted) return;
    const tokenStr = token as string;
    const formatOk = validateTokenFormat(tokenStr);
    if (!formatOk) { setValid(false); return; }
    const revoked = isRevoked(tokenStr);
    if (revoked) { setValid(false); return; }
    setValid(true);
    // Gabung seed events + localStorage events (jika ada dari admin yg sama browser)
    try {
      const stored = localStorage.getItem('tt_events');
      const localEvents: CalendarEvent[] = stored ? JSON.parse(stored) : [];
      // Merge: gunakan localStorage jika ada (lebih update), fallback ke seed
      const merged = localEvents.length > 0 ? localEvents : SEED_PUBLIC_EVENTS;
      setEvents(merged);
    } catch {
      setEvents(SEED_PUBLIC_EVENTS);
    }
  }, [token, mounted]);

  const prevMonth = () => { if (month===0){setMonth(11);setYear(y=>y-1);}else setMonth(m=>m-1); };
  const nextMonth = () => { if (month===11){setMonth(0);setYear(y=>y+1);}else setMonth(m=>m+1); };

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDay(year, month);
  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;
  const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
  const eventsOn = (d: string) => events.filter(e => e.date === d);
  const upcoming = events.filter(e=>e.date>=todayStr).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,8);

  const nb: React.CSSProperties = {
    background: '#fffef9', border: '2px solid #1a1a1a',
    boxShadow: '4px 4px 0px #1a1a1a', borderRadius: 4,
  };

  // Loading
  if (!mounted || (token && valid === null)) {
    return (
      <div style={{ minHeight:'100vh', background:'#f5f0e8', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:"'Space Grotesk',sans-serif" }}>
        <div style={{ fontSize:14, color:'#8a847a', display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:20, height:20, border:'2px solid #ff6b35', borderTopColor:'transparent', borderRadius:'50%', animation:'spin 0.8s linear infinite' }}/>
          Memverifikasi akses…
        </div>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  // No token in URL
  if (mounted && !token) {
    return (
      <>
        <Head><title>Kalender Tim · Tim Hore. CO</title></Head>
        <div style={{ minHeight:'100vh', background:'#f5f0e8', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:"'Space Grotesk',sans-serif", padding:24 }}>
          <div style={{ ...nb, maxWidth:380, width:'100%', overflow:'hidden' }}>
            <div style={{ background:'#ff6b35', borderBottom:'2px solid #1a1a1a', padding:'16px 24px' }}>
              <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:14 }}>Tim Hore. CO Kalender</span>
            </div>
            <div style={{ padding:'32px 24px', textAlign:'center' }}>
              <AlertCircle size={40} color="#ff6b35" style={{ marginBottom:16 }} />
              <h2 style={{ fontFamily:"'Space Mono',monospace", fontSize:18, fontWeight:700, marginBottom:8 }}>Link Tidak Valid</h2>
              <p style={{ fontSize:13, color:'#8a847a', lineHeight:1.6 }}>
                Token tidak ditemukan di URL. Gunakan link lengkap yang dibagikan admin.
              </p>
            </div>
          </div>
        </div>
      </>
    );
  }

  // Invalid / revoked token
  if (valid === false) {
    return (
      <>
        <Head><title>Akses Ditolak · Tim Hore. CO</title></Head>
        <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet" />
        <div style={{ minHeight:'100vh', background:'#f5f0e8', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:"'Space Grotesk',sans-serif", padding:24 }}>
          <div style={{ ...nb, maxWidth:380, width:'100%', overflow:'hidden', boxShadow:'6px 6px 0px #ff6b35' }}>
            <div style={{ background:'#ff6b35', borderBottom:'2px solid #1a1a1a', padding:'16px 24px' }}>
              <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:14 }}>Tim Hore. CO Kalender</span>
            </div>
            <div style={{ padding:'32px 24px', textAlign:'center' }}>
              <div style={{ fontSize:48, marginBottom:16 }}>🔒</div>
              <h2 style={{ fontFamily:"'Space Mono',monospace", fontSize:18, fontWeight:700, marginBottom:8 }}>Akses Dicabut</h2>
              <p style={{ fontSize:13, color:'#8a847a', lineHeight:1.6 }}>
                Link berbagi ini tidak valid atau telah dicabut oleh admin.<br/>
                Hubungi tim untuk mendapatkan link yang masih aktif.
              </p>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Head>
        <title>Kalender Tim · Tim Hore. CO</title>
        <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet" />
        <style>{`body{background:#f5f0e8;margin:0;padding:0;font-family:'Space Grotesk',sans-serif;color:#1a1a1a;-webkit-font-smoothing:antialiased;} @keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </Head>

      <div style={{ maxWidth:1000, margin:'0 auto', padding:'20px 16px' }}>
        {/* Top bar */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:18, padding:'11px 16px', background:'#1a1a1a', border:'2px solid #1a1a1a', borderRadius:4, boxShadow:'4px 4px 0px #ff6b35' }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ width:28, height:28, background:'#ff6b35', borderRadius:3, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
              <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:14, color:'#1a1a1a' }}>T</span>
            </div>
            <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:13, color:'#fffef9' }}>Tim Hore. CO · Kalender Publik</span>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:6, background:'#1f2a1f', border:'1.5px solid #2dc653', borderRadius:4, padding:'4px 12px' }}>
            <Eye size={11} color="#2dc653" />
            <span style={{ fontSize:10, fontWeight:700, color:'#2dc653', letterSpacing:'0.06em' }}>VIEW ONLY</span>
          </div>
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'1fr 260px', gap:14, alignItems:'start' }}>
          {/* Calendar */}
          <div style={nb}>
            {/* Nav */}
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'13px 16px', borderBottom:'2px solid #1a1a1a', background:'#ffd60a' }}>
              <button onClick={prevMonth} style={{ background:'#fffef9', border:'2px solid #1a1a1a', borderRadius:4, padding:'5px 9px', boxShadow:'2px 2px 0px #1a1a1a', cursor:'pointer' }}><ChevronLeft size={14}/></button>
              <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:14 }}>{MONTHS[month]} {year}</span>
              <button onClick={nextMonth} style={{ background:'#fffef9', border:'2px solid #1a1a1a', borderRadius:4, padding:'5px 9px', boxShadow:'2px 2px 0px #1a1a1a', cursor:'pointer' }}><ChevronRight size={14}/></button>
            </div>

            {/* Day headers */}
            <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', borderBottom:'2px solid #1a1a1a' }}>
              {DAYS.map((d,i)=>(
                <div key={d} style={{ padding:'8px 4px', textAlign:'center', fontSize:10, fontWeight:700, letterSpacing:'0.06em', background:i===0?'#fff0ee':i===6?'#eef2ff':'#f5f0e8', color:i===0?'#cc4420':i===6?'#4361ee':'#4a4542', borderRight:i<6?'1px solid #c8c0b0':'none' }}>{d}</div>
              ))}
            </div>

            {/* Grid */}
            <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)' }}>
              {Array.from({length:totalCells},(_,idx)=>{
                const dayNum=idx-firstDay+1;
                const isV=dayNum>=1&&dayNum<=daysInMonth;
                const dateStr=isV?`${year}-${String(month+1).padStart(2,'0')}-${String(dayNum).padStart(2,'0')}`:'';
                const dayEvs=dateStr?eventsOn(dateStr):[];
                const isToday=dateStr===todayStr;
                const isWknd=idx%7===0||idx%7===6;
                return (
                  <div key={idx} style={{ minHeight:76, padding:'4px 3px', borderRight:idx%7<6?'1px solid #c8c0b0':'none', borderBottom:idx<totalCells-7?'1px solid #c8c0b0':'none', background:!isV?'#ede8de':isToday?'#fff8e7':isWknd?'#faf7f2':'#fffef9' }}>
                    {isV&&(
                      <>
                        <div style={{ fontSize:11, fontWeight:isToday?700:500, color:isToday?'#fffef9':'#1a1a1a', background:isToday?'#ff6b35':'transparent', width:isToday?20:'auto', height:isToday?20:'auto', borderRadius:isToday?3:0, display:'flex', alignItems:'center', justifyContent:'center', marginBottom:3, marginLeft:2 }}>{dayNum}</div>
                        {dayEvs.slice(0,3).map(ev=>(
                          <div key={ev.id} onClick={()=>setSelected(selected?.id===ev.id?null:ev)}
                            style={{ fontSize:9, fontWeight:700, padding:'1px 4px', background:ev.color||'#4361ee', color:'#fffef9', borderRadius:2, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', border:'1px solid rgba(0,0,0,0.15)', cursor:'pointer', marginBottom:2 }}>
                            {ev.time&&<span style={{opacity:0.8}}>{ev.time} </span>}{ev.title}
                          </div>
                        ))}
                        {dayEvs.length>3&&<div style={{fontSize:8,fontWeight:700,color:'#8a847a',paddingLeft:3}}>+{dayEvs.length-3}</div>}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right panel */}
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            {/* Selected event detail */}
            {selected&&(
              <div style={{ ...nb, overflow:'hidden' }}>
                <div style={{ background:selected.color||'#4361ee', borderBottom:'2px solid #1a1a1a', padding:'10px 14px' }}>
                  <div style={{ fontSize:12, fontWeight:700, color:'#fffef9', lineHeight:1.3 }}>{selected.title}</div>
                </div>
                <div style={{ padding:'12px 14px', display:'flex', flexDirection:'column', gap:9 }}>
                  {[
                    {icon:Clock, val:selected.time||'Tidak ada waktu'},
                    {icon:Tag, val:selected.platform||EVENT_TYPES.find(t=>t.val===selected.type)?.label||selected.type},
                    {icon:User, val:selected.member||'—'},
                  ].map(({icon:I,val},i)=>(
                    <div key={i} style={{ display:'flex', alignItems:'center', gap:8 }}>
                      <div style={{ width:22, height:22, background:'#f5f0e8', border:'1.5px solid #c8c0b0', borderRadius:3, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                        <I size={10} color="#4a4542"/>
                      </div>
                      <span style={{ fontSize:12, fontWeight:600 }}>{val}</span>
                    </div>
                  ))}
                  {selected.description&&<p style={{ fontSize:12, color:'#4a4542', lineHeight:1.5, margin:0, paddingTop:6, borderTop:'1px solid #ede8de' }}>{selected.description}</p>}
                </div>
              </div>
            )}

            {/* Upcoming */}
            <div style={nb}>
              <div style={{ background:'#4361ee', borderBottom:'2px solid #1a1a1a', padding:'10px 14px' }}>
                <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:11, color:'#fffef9' }}>Jadwal Mendatang</span>
              </div>
              <div style={{ padding:10, display:'flex', flexDirection:'column', gap:7, maxHeight:320, overflowY:'auto' }}>
                {upcoming.length===0&&<div style={{ fontSize:12, color:'#8a847a', textAlign:'center', padding:'16px 0' }}>Tidak ada jadwal mendatang</div>}
                {upcoming.map(ev=>{
                  const t=EVENT_TYPES.find(x=>x.val===ev.type)!;
                  return (
                    <div key={ev.id} onClick={()=>setSelected(selected?.id===ev.id?null:ev)} style={{ padding:'9px 11px', background:'#fffef9', border:'1.5px solid #c8c0b0', borderRadius:4, borderLeft:`4px solid ${ev.color||t?.color||'#4361ee'}`, cursor:'pointer' }}>
                      <div style={{ fontSize:11, fontWeight:700, marginBottom:3, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{ev.title}</div>
                      <div style={{ display:'flex', gap:6 }}>
                        <span style={{ fontSize:10, color:'#8a847a', fontWeight:600 }}>{ev.date}</span>
                        {ev.time&&<span style={{ fontSize:10, color:'#8a847a' }}>{ev.time}</span>}
                        {t&&<span style={{ fontSize:9, fontWeight:700, color:t.color, background:t.bg, padding:'0 5px', borderRadius:2 }}>{t.label}</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Legend */}
            <div style={nb}>
              <div style={{ padding:'8px 14px', borderBottom:'2px solid #1a1a1a', background:'#f5f0e8' }}>
                <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:11 }}>Keterangan</span>
              </div>
              <div style={{ padding:'10px 14px', display:'flex', flexDirection:'column', gap:7 }}>
                {EVENT_TYPES.map(t=>(
                  <div key={t.val} style={{ display:'flex', alignItems:'center', gap:8 }}>
                    <div style={{ width:14, height:14, background:t.color, border:'1.5px solid #1a1a1a', borderRadius:2, flexShrink:0 }}/>
                    <span style={{ fontSize:11, fontWeight:600 }}>{t.label}</span>
                  </div>
                ))}
                <p style={{ fontSize:10, color:'#8a847a', lineHeight:1.5, margin:0, paddingTop:6, borderTop:'1px solid #ede8de' }}>
                  Klik event untuk lihat detail. Kalender ini hanya untuk melihat.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
