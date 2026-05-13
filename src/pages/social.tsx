import { useEffect, useState, useCallback } from 'react';
import { useRealtimeSync } from '@/hooks/useRealtimeData';
import Layout from '@/components/Layout';
import Head from 'next/head';
import { getSocialReports, deleteSocialReport, SocialReport } from '@/lib/store';
import { can } from '@/lib/auth';
import { Eye, Heart, MessageCircle, Share2, Bookmark, MousePointerClick, Users, TrendingUp, PlusCircle, Trash2, Search, BarChart3, ArrowUpRight, ArrowDownRight, Minus, Image as ImageIcon } from 'lucide-react';
import Link from 'next/link';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis } from 'recharts';

const PLT: Record<string,string> = { Instagram:'#e1306c',TikTok:'#69c9d0',Twitter:'#1da1f2',LinkedIn:'#0a66c2',YouTube:'#ff0000',Facebook:'#1877f2' };
const PLATFORMS = ['Instagram','TikTok','Twitter','LinkedIn','YouTube','Facebook'];
const ER_BENCHMARKS: Record<string,number> = { Instagram:3, TikTok:5, Twitter:1, LinkedIn:2, YouTube:4, Facebook:1 };

const nb:React.CSSProperties = { background:'#fffef9', border:'2px solid #1a1a1a', boxShadow:'4px 4px 0px #1a1a1a', borderRadius:4 };
const inp:React.CSSProperties = { background:'#fffef9', border:'2px solid #1a1a1a', borderRadius:4, padding:'8px 12px', color:'#1a1a1a', fontSize:13, fontFamily:"'Space Grotesk',sans-serif" };

function Num({ v }: { v: number }) {
  if (v >= 1000000) return <>{(v/1000000).toFixed(1)}M</>;
  if (v >= 1000) return <>{(v/1000).toFixed(1)}K</>;
  return <>{v}</>;
}

function ERBadge({ er, platform }: { er: number; platform: string }) {
  const bench = ER_BENCHMARKS[platform] || 2;
  const good = er >= bench;
  const great = er >= bench * 1.5;
  const color = great ? '#2dc653' : good ? '#4361ee' : '#ff6b35';
  const bg = great ? '#e8fdf0' : good ? '#eef2ff' : '#fff0ee';
  const icon = great ? <ArrowUpRight size={10}/> : good ? <Minus size={10}/> : <ArrowDownRight size={10}/>;
  return (
    <span style={{ display:'inline-flex',alignItems:'center',gap:3,fontSize:11,fontWeight:700,padding:'2px 8px',borderRadius:20,background:bg,color,border:`1.5px solid ${color}40` }}>
      {icon}{er}% ER
    </span>
  );
}

export default function SocialPage() {
  const [reports, setReports] = useState<SocialReport[]>([]);
  const [search, setSearch] = useState('');
  const [filterPlatform, setFilterPlatform] = useState('');
  const [filterType, setFilterType] = useState('');
  const [expandedId, setExpandedId] = useState<string|null>(null);

  const reload = useCallback(() => setReports(getSocialReports()), []);
  useRealtimeSync(reload, 2000);

  const filtered = reports
    .filter(r => !search || r.contentTitle.toLowerCase().includes(search.toLowerCase()))
    .filter(r => !filterPlatform || r.platform === filterPlatform)
    .filter(r => !filterType || r.contentType === filterType)
    .sort((a,b) => b.date.localeCompare(a.date));

  // Aggregated metrics
  const totalReach    = filtered.reduce((s,r)=>s+r.reach,0);
  const totalLikes    = filtered.reduce((s,r)=>s+r.likes,0);
  const totalComments = filtered.reduce((s,r)=>s+r.comments,0);
  const totalShares   = filtered.reduce((s,r)=>s+r.shares,0);
  const totalImpressions = filtered.reduce((s,r)=>s+r.impressions,0);
  const totalClicks   = filtered.reduce((s,r)=>s+r.clicks,0);
  const totalSaves    = filtered.reduce((s,r)=>s+r.saves,0);
  const avgEng        = filtered.length>0?(filtered.reduce((s,r)=>s+r.engagement,0)/filtered.length).toFixed(1):'0';
  const bestContent   = filtered.length>0?filtered.reduce((a,b)=>a.engagement>b.engagement?a:b):null;

  // Platform breakdown
  const platformStats = PLATFORMS.map(p => {
    const pr = filtered.filter(r=>r.platform===p);
    if (!pr.length) return null;
    return { platform:p, count:pr.length, reach:pr.reduce((s,r)=>s+r.reach,0), avgEng:+(pr.reduce((s,r)=>s+r.engagement,0)/pr.length).toFixed(1) };
  }).filter(Boolean) as {platform:string;count:number;reach:number;avgEng:number}[];

  // Trend chart
  const trend = [...reports].sort((a,b)=>a.date.localeCompare(b.date)).slice(-10).map(r=>({ date:r.date.slice(5), reach:r.reach, eng:r.engagement, likes:r.likes }));

  // Content type breakdown
  const ctypes = ['Post','Story','Reel','Video','Thread','Article'].map(t=>{
    const items = filtered.filter(r=>r.contentType===t);
    return { type:t, count:items.length, avgEng:items.length>0?+(items.reduce((s,r)=>s+r.engagement,0)/items.length).toFixed(1):0 };
  }).filter(x=>x.count>0);

  const handleDelete = (id: string) => {
    if (!can('delete_social') && !can('create_social')) return;
    if (confirm('Hapus laporan ini?')) { deleteSocialReport(id); reload(); }
  };

  return (
    <Layout>
      <Head><title>Insight Sosmed · Tim Hore. CO</title></Head>
      <div className="fadeIn" style={{ display:'flex',flexDirection:'column',gap:16 }}>

        {/* Header */}
        <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start',flexWrap:'wrap',gap:12 }}>
          <div>
            <div style={{ display:'flex',alignItems:'center',gap:10,marginBottom:5 }}>
              <div style={{ background:'#e1306c',border:'2px solid #1a1a1a',borderRadius:4,padding:'4px 10px' }}>
                <span style={{ fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:11,color:'#fffef9' }}>INSIGHT SOSMED</span>
              </div>
            </div>
            <h1 style={{ fontSize:24,fontWeight:700 }}>Performa Sosial Media</h1>
            <p style={{ color:'#8a847a',fontSize:13,marginTop:3 }}>{filtered.length} konten · Avg ER {avgEng}% · {platformStats.length} platform aktif</p>
          </div>
          {can('create_social') && (
            <Link href="/input?tab=social">
              <button style={{ display:'flex',alignItems:'center',gap:8,padding:'10px 18px',background:'#e1306c',border:'2px solid #1a1a1a',borderRadius:4,color:'#fffef9',fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:12,boxShadow:'4px 4px 0px #1a1a1a',cursor:'pointer',transition:'transform 0.1s' }}
                onMouseEnter={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='translate(-2px,-2px)';}}
                onMouseLeave={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='';}}
              ><PlusCircle size={13}/> TAMBAH LAPORAN</button>
            </Link>
          )}
        </div>

        {/* Big 8 metrics */}
        <div style={{ display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:10 }}>
          {[
            { label:'Total Reach',      val:totalReach,       icon:Eye,              color:'#4361ee', bg:'#eef2ff',   hint:'Akun unik yang melihat' },
            { label:'Total Impresi',    val:totalImpressions, icon:BarChart3,        color:'#7b2fff', bg:'#f3eeff',   hint:'Total tayangan konten' },
            { label:'Total Likes',      val:totalLikes,       icon:Heart,            color:'#e1306c', bg:'#fce4ec',   hint:'Semua like/reaction' },
            { label:'Total Komentar',   val:totalComments,    icon:MessageCircle,    color:'#ff6b35', bg:'#fff0ee',   hint:'Total komentar masuk' },
            { label:'Total Share',      val:totalShares,      icon:Share2,           color:'#2dc653', bg:'#e8fdf0',   hint:'Dibagikan/repost' },
            { label:'Total Klik',       val:totalClicks,      icon:MousePointerClick,color:'#ff4d8d', bg:'#fce4ec',   hint:'Klik link/bio/sticker' },
            { label:'Total Simpan',     val:totalSaves,       icon:Bookmark,         color:'#69c9d0', bg:'#e8faf9',   hint:'Disimpan ke koleksi' },
            { label:'Avg Engagement',   val:null,rawVal:`${avgEng}%`, icon:TrendingUp, color:'#ffd60a', bg:'#fffbe6', hint:'Rata-rata semua konten',tc:'#1a1a1a' },
          ].map(({ label,val,rawVal,icon:I,color,bg,hint,tc })=>(
            <div key={label} style={{ ...nb,padding:0,overflow:'hidden',borderTop:`3px solid ${color}`,boxShadow:'2px 2px 0px #1a1a1a' }}>
              <div style={{ padding:'10px 12px',background:bg,borderBottom:'1px solid #c8c0b080',display:'flex',alignItems:'center',gap:7 }}>
                <div style={{ width:28,height:28,background:color,border:'1.5px solid #1a1a1a',borderRadius:4,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0 }}><I size={13} color={tc||'#fffef9'}/></div>
                <div style={{ fontSize:10,fontWeight:700,color,textTransform:'uppercase' as const,letterSpacing:'0.06em',lineHeight:1.2 }}>{label}</div>
              </div>
              <div style={{ padding:'10px 12px' }}>
                <div style={{ fontSize:24,fontFamily:"'Space Mono',monospace",fontWeight:700,color:'#1a1a1a',lineHeight:1 }}>
                  {rawVal || (val!==null&&val!==undefined?<Num v={val}/>:'0')}
                </div>
                <div style={{ fontSize:10,color:'#8a847a',marginTop:4 }}>{hint}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Charts row */}
        <div style={{ display:'grid',gridTemplateColumns:'1fr 280px',gap:14 }}>
          {/* Trend chart */}
          <div style={nb}>
            <div style={{ padding:'10px 16px',borderBottom:'2px solid #1a1a1a',background:'#1a1a1a',display:'flex',alignItems:'center',gap:8 }}>
              <TrendingUp size={13} color="#e1306c"/>
              <span style={{ fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:11,color:'#fffef9' }}>TREN REACH & ENGAGEMENT</span>
            </div>
            <div style={{ padding:'14px 10px 8px' }}>
              {trend.length===0?<div style={{ textAlign:'center',padding:'40px',color:'#8a847a',fontSize:13 }}>Belum ada data</div>:(
                <ResponsiveContainer width="100%" height={180}>
                  <AreaChart data={trend} margin={{top:4,right:8,left:0,bottom:0}}>
                    <defs>
                      <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#e1306c" stopOpacity={0.25}/><stop offset="95%" stopColor="#e1306c" stopOpacity={0}/></linearGradient>
                    </defs>
                    <XAxis dataKey="date" tick={{fill:'#8a847a',fontSize:10,fontFamily:"'Space Mono',monospace"}} axisLine={false} tickLine={false}/>
                    <YAxis tick={{fill:'#8a847a',fontSize:10}} axisLine={false} tickLine={false} width={38} tickFormatter={v=>v>=1000?`${(v/1000).toFixed(0)}K`:v}/>
                    <Tooltip contentStyle={{background:'#1a1a1a',border:'1px solid #333',borderRadius:4,fontSize:12}} labelStyle={{color:'#aaa'}}/>
                    <Area type="monotone" dataKey="reach" stroke="#e1306c" strokeWidth={2.5} fill="url(#rg)" dot={{r:3,fill:'#e1306c',strokeWidth:2,stroke:'#fffef9'}} name="Reach"/>
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Platform breakdown */}
          <div style={nb}>
            <div style={{ padding:'10px 14px',borderBottom:'2px solid #1a1a1a',background:'#1a1a1a' }}>
              <span style={{ fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:11,color:'#fffef9' }}>PER PLATFORM</span>
            </div>
            <div style={{ padding:'12px 14px',display:'flex',flexDirection:'column',gap:8 }}>
              {platformStats.length===0?<div style={{ textAlign:'center',padding:'20px 0',color:'#8a847a',fontSize:13 }}>Belum ada data</div>:
              platformStats.sort((a,b)=>b.reach-a.reach).map(p=>{
                const maxReach = Math.max(...platformStats.map(x=>x.reach));
                const pct = maxReach>0?(p.reach/maxReach)*100:0;
                const bench = ER_BENCHMARKS[p.platform]||2;
                const good = p.avgEng>=bench;
                return (
                  <div key={p.platform} style={{ padding:'9px 11px',background:'#f5f0e8',border:`2px solid ${PLT[p.platform]||'#888'}`,borderRadius:4,boxShadow:`2px 2px 0px ${PLT[p.platform]||'#888'}` }}>
                    <div style={{ display:'flex',justifyContent:'space-between',marginBottom:6 }}>
                      <div style={{ display:'flex',alignItems:'center',gap:7 }}>
                        <div style={{ width:10,height:10,borderRadius:'50%',background:PLT[p.platform],border:'1.5px solid #1a1a1a',flexShrink:0 }}/>
                        <span style={{ fontSize:12,fontWeight:700 }}>{p.platform}</span>
                        <span style={{ fontSize:10,color:'#8a847a' }}>{p.count} konten</span>
                      </div>
                      <span style={{ fontSize:11,fontWeight:700,color:good?'#2dc653':'#ff6b35' }}>{p.avgEng}% ER</span>
                    </div>
                    <div style={{ display:'flex',alignItems:'center',gap:8 }}>
                      <div style={{ flex:1,height:6,background:'#ede8de',borderRadius:3,overflow:'hidden',border:'1px solid #c8c0b0' }}>
                        <div style={{ height:'100%',width:`${pct}%`,background:PLT[p.platform],borderRadius:3 }}/>
                      </div>
                      <span style={{ fontSize:10,fontFamily:"'Space Mono',monospace",fontWeight:700,color:'#4a4542',minWidth:36,textAlign:'right' }}><Num v={p.reach}/></span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Best content + content type */}
        <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:14 }}>
          {/* Best performer */}
          {bestContent && (
            <div style={{ ...nb,borderTop:'3px solid #ffd60a',boxShadow:'3px 3px 0px #c8a800' }}>
              <div style={{ padding:'10px 16px',borderBottom:'2px solid #1a1a1a',background:'#ffd60a',display:'flex',alignItems:'center',gap:7 }}>
                <span style={{ fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:11 }}>🏆 KONTEN TERBAIK</span>
              </div>
              <div style={{ padding:'14px 16px' }}>
                <div style={{ display:'flex',gap:8,marginBottom:9 }}>
                  <span style={{ fontSize:10,fontWeight:700,padding:'2px 8px',borderRadius:20,background:PLT[bestContent.platform]+'20',color:PLT[bestContent.platform],border:`1.5px solid ${PLT[bestContent.platform]}40` }}>{bestContent.platform}</span>
                  <span style={{ fontSize:10,fontWeight:700,padding:'2px 8px',borderRadius:20,background:'#e8fdf0',color:'#2dc653',border:'1.5px solid #2dc65340' }}>{bestContent.engagement}% ER 🔥</span>
                </div>
                <div style={{ fontSize:14,fontWeight:700,marginBottom:6,lineHeight:1.4 }}>{bestContent.contentTitle}</div>
                <div style={{ fontSize:12,color:'#8a847a',marginBottom:12 }}>{bestContent.contentType} · {bestContent.date}</div>
                <div style={{ display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:8 }}>
                  {[
                    {icon:Eye,label:'Reach',val:bestContent.reach},
                    {icon:Heart,label:'Likes',val:bestContent.likes},
                    {icon:MessageCircle,label:'Komentar',val:bestContent.comments},
                    {icon:Share2,label:'Share',val:bestContent.shares},
                    {icon:MousePointerClick,label:'Klik',val:bestContent.clicks},
                    {icon:Users,label:'Followers',val:bestContent.followers},
                  ].map(({icon:I,label,val})=>(
                    <div key={label} style={{ background:'#f5f0e8',border:'1.5px solid #c8c0b0',borderRadius:4,padding:'7px 9px',textAlign:'center' }}>
                      <I size={12} color="#8a847a" style={{marginBottom:3}}/>
                      <div style={{ fontSize:13,fontWeight:700,fontFamily:"'Space Mono',monospace" }}><Num v={val}/></div>
                      <div style={{ fontSize:9,color:'#8a847a' }}>{label}</div>
                    </div>
                  ))}
                </div>
                {bestContent.imageUrl && <img src={bestContent.imageUrl} alt="Preview" style={{ width:'100%',marginTop:12,borderRadius:4,border:'2px solid #1a1a1a',maxHeight:120,objectFit:'cover' }} onError={e=>{(e.target as HTMLImageElement).style.display='none';}}/>}
              </div>
            </div>
          )}
          {/* Content type breakdown */}
          <div style={nb}>
            <div style={{ padding:'10px 16px',borderBottom:'2px solid #1a1a1a',background:'#7b2fff' }}>
              <span style={{ fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:11,color:'#fffef9' }}>BREAKDOWN TIPE KONTEN</span>
            </div>
            <div style={{ padding:'14px 16px',display:'flex',flexDirection:'column',gap:8 }}>
              {ctypes.length===0?<div style={{ textAlign:'center',padding:'20px 0',color:'#8a847a' }}>Belum ada data</div>:
              ctypes.sort((a,b)=>b.count-a.count).map((ct,i)=>{
                const maxCt=Math.max(...ctypes.map(x=>x.count));
                const pct=maxCt>0?(ct.count/maxCt)*100:0;
                const cols=['#ff6b35','#4361ee','#2dc653','#e1306c','#7b2fff','#ffd60a'];
                const c=cols[i%cols.length];
                return (
                  <div key={ct.type} style={{ display:'flex',alignItems:'center',gap:10 }}>
                    <span style={{ fontSize:11,fontWeight:700,minWidth:52,color:c }}>{ct.type}</span>
                    <div style={{ flex:1,height:16,background:'#f5f0e8',borderRadius:3,overflow:'hidden',border:`1.5px solid ${c}40`,position:'relative' }}>
                      <div style={{ height:'100%',width:`${pct}%`,background:c,borderRadius:3,display:'flex',alignItems:'center',justifyContent:'flex-end',paddingRight:4 }}>
                        {pct>30&&<span style={{ fontSize:9,fontWeight:700,color:'#fffef9' }}>{ct.count}</span>}
                      </div>
                    </div>
                    <div style={{ minWidth:60,textAlign:'right' }}>
                      <span style={{ fontSize:10,fontWeight:700,color:'#4a4542' }}>{ct.count}× · </span>
                      <span style={{ fontSize:10,fontWeight:700,color:ct.avgEng>=3?'#2dc653':'#ff6b35' }}>{ct.avgEng}%</span>
                    </div>
                  </div>
                );
              })}
              <div style={{ marginTop:4,padding:'8px 10px',background:'#f5f0e8',border:'1.5px solid #c8c0b0',borderRadius:4,fontSize:11,color:'#8a847a' }}>
                Benchmark ER: IG≥3% · TikTok≥5% · Twitter≥1% · YT≥4%
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div style={{ ...nb,padding:'11px 14px',display:'flex',gap:8,flexWrap:'wrap',alignItems:'center',boxShadow:'2px 2px 0px #1a1a1a' }}>
          <div style={{ position:'relative',flex:'1 1 180px' }}>
            <Search size={13} style={{ position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',color:'#8a847a' }}/>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari judul konten..." style={{ ...inp,paddingLeft:30,width:'100%' }}/>
          </div>
          <select value={filterPlatform} onChange={e=>setFilterPlatform(e.target.value)} style={inp}>
            <option value="">Semua Platform</option>
            {PLATFORMS.map(p=><option key={p} value={p}>{p}</option>)}
          </select>
          <select value={filterType} onChange={e=>setFilterType(e.target.value)} style={inp}>
            <option value="">Semua Tipe</option>
            {['Post','Story','Reel','Video','Thread','Article'].map(t=><option key={t} value={t}>{t}</option>)}
          </select>
          <span style={{ fontSize:11,color:'#8a847a',fontWeight:600,marginLeft:'auto' }}>{filtered.length} konten ditampilkan</span>
        </div>

        {/* Content cards */}
        <div style={{ display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(320px,1fr))',gap:14 }}>
          {filtered.length===0&&<div style={{ gridColumn:'1/-1',...nb,padding:'40px',textAlign:'center',color:'#8a847a' }}>Tidak ada laporan ditemukan</div>}
          {filtered.map(r=>{
            const pc = PLT[r.platform]||'#888';
            const expanded = expandedId===r.id;
            return (
              <div key={r.id} style={{ ...nb,padding:0,overflow:'hidden',borderTop:`3px solid ${pc}`,boxShadow:'3px 3px 0px #1a1a1a' }}>
                {/* Card header */}
                <div style={{ padding:'11px 14px',borderBottom:'1.5px solid #ede8de',background:'#faf7f2',display:'flex',justifyContent:'space-between',alignItems:'center' }}>
                  <div style={{ display:'flex',gap:7,alignItems:'center',flexWrap:'wrap' }}>
                    <span style={{ fontSize:10,fontWeight:700,padding:'2px 8px',borderRadius:20,background:pc+'18',color:pc,border:`1px solid ${pc}30` }}>{r.platform}</span>
                    <span style={{ fontSize:10,fontWeight:700,padding:'2px 7px',borderRadius:20,background:'#f5f0e8',color:'#4a4542',border:'1px solid #c8c0b0' }}>{r.contentType}</span>
                    <ERBadge er={r.engagement} platform={r.platform}/>
                  </div>
                  <div style={{ display:'flex',gap:5,alignItems:'center' }}>
                    <span style={{ fontSize:10,color:'#8a847a',fontWeight:600 }}>{r.date}</span>
                    {can('delete_social') && <button onClick={()=>handleDelete(r.id)} style={{ background:'#fff0ee',border:'1.5px solid #ff6b35',borderRadius:3,padding:'3px 6px',cursor:'pointer',display:'flex' }}><Trash2 size={10} color="#cc4420"/></button>}
                  </div>
                </div>
                {/* Title */}
                <div style={{ padding:'11px 14px',borderBottom:'1px solid #ede8de' }}>
                  <div style={{ fontSize:13,fontWeight:700,lineHeight:1.4,marginBottom:r.notes?4:0 }}>{r.contentTitle}</div>
                  {r.notes&&<div style={{ fontSize:11,color:'#8a847a',lineHeight:1.5 }}>{r.notes}</div>}
                </div>
                {/* Main metrics */}
                <div style={{ padding:'11px 14px' }}>
                  <div style={{ display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:7,marginBottom:10 }}>
                    {[
                      {icon:Eye,         label:'Reach',  val:r.reach,  color:pc},
                      {icon:BarChart3,   label:'Impresi',val:r.impressions,color:'#7b2fff'},
                      {icon:Heart,       label:'Likes',  val:r.likes,  color:'#e1306c'},
                      {icon:MessageCircle,label:'Komen', val:r.comments,color:'#ff6b35'},
                    ].map(({icon:I,label,val,color})=>(
                      <div key={label} style={{ background:'#f5f0e8',border:'1.5px solid #c8c0b0',borderRadius:4,padding:'7px',textAlign:'center' }}>
                        <I size={11} color={color} style={{marginBottom:2}}/>
                        <div style={{ fontSize:13,fontFamily:"'Space Mono',monospace",fontWeight:700 }}><Num v={val}/></div>
                        <div style={{ fontSize:9,color:'#8a847a' }}>{label}</div>
                      </div>
                    ))}
                  </div>
                  {/* Secondary metrics row */}
                  <div style={{ display:'flex',gap:8,flexWrap:'wrap',marginBottom:10 }}>
                    {[
                      {icon:Share2,label:'Share',val:r.shares},
                      {icon:MousePointerClick,label:'Klik',val:r.clicks},
                      {icon:Bookmark,label:'Simpan',val:r.saves},
                      {icon:Users,label:'Followers',val:r.followers},
                    ].map(({icon:I,label,val})=>(
                      <div key={label} style={{ display:'flex',alignItems:'center',gap:4,fontSize:11,color:'#4a4542',background:'#f5f0e8',border:'1px solid #c8c0b0',borderRadius:3,padding:'3px 8px' }}>
                        <I size={10} color="#8a847a"/><Num v={val}/> <span style={{color:'#8a847a',fontSize:10}}>{label}</span>
                      </div>
                    ))}
                  </div>
                  {/* ER progress bar */}
                  <div>
                    <div style={{ display:'flex',justifyContent:'space-between',marginBottom:4 }}>
                      <span style={{ fontSize:10,color:'#8a847a',fontWeight:600 }}>Engagement Rate</span>
                      <span style={{ fontSize:10,fontWeight:700,color:r.engagement>=(ER_BENCHMARKS[r.platform]||2)?'#2dc653':'#ff6b35' }}>
                        {r.engagement}% (benchmark: {ER_BENCHMARKS[r.platform]||2}%)
                      </span>
                    </div>
                    <div style={{ height:6,background:'#ede8de',borderRadius:3,border:'1px solid #c8c0b0',overflow:'hidden' }}>
                      <div style={{ height:'100%',width:`${Math.min(100,(r.engagement/(ER_BENCHMARKS[r.platform]||2))*50)}%`,background:r.engagement>=(ER_BENCHMARKS[r.platform]||2)?'#2dc653':'#ff6b35',borderRadius:3 }}/>
                    </div>
                  </div>
                  {/* Image preview toggle */}
                  {r.imageUrl && (
                    <div style={{ marginTop:10 }}>
                      <button onClick={()=>setExpandedId(expanded?null:r.id)} style={{ display:'flex',alignItems:'center',gap:5,fontSize:11,fontWeight:700,color:'#4361ee',background:'transparent',border:'none',cursor:'pointer',padding:0 }}>
                        <ImageIcon size={12}/> {expanded?'Sembunyikan Screenshot':'Lihat Screenshot Insight'}
                      </button>
                      {expanded && <img src={r.imageUrl} alt="Screenshot" style={{ width:'100%',marginTop:8,borderRadius:4,border:'2px solid #1a1a1a',maxHeight:180,objectFit:'contain' }} onError={e=>{(e.target as HTMLImageElement).style.display='none';}}/>}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Layout>
  );
}
