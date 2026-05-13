import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import Head from 'next/head';
import Link from 'next/link';
import { getWorkLogs, getSocialReports, getMembers, getCalendarEvents, WorkLog, SocialReport, TeamMember } from '@/lib/store';
import { getUser } from '@/lib/auth';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import {
  Clock, Eye, TrendingUp, Users, Heart, MessageCircle, Share2,
  ArrowRight, BarChart3, ClipboardList, CalendarDays, FileDown,
  Database, PlusCircle, CheckSquare, AlertTriangle, Loader,
  Activity, Zap, Target, Flame
} from 'lucide-react';

const PLT: Record<string,string> = {
  Instagram:'#e1306c',TikTok:'#69c9d0',Twitter:'#1da1f2',
  LinkedIn:'#0a66c2',YouTube:'#ff0000',Facebook:'#1877f2',
};
const MBCOLORS = ['#ff6b35','#4361ee','#2dc653','#ff4d8d','#7b2fff','#ffd60a'];

const card = (ex?:React.CSSProperties):React.CSSProperties => ({
  background:'#fffef9',border:'2px solid #1a1a1a',boxShadow:'4px 4px 0px #1a1a1a',borderRadius:4,...ex
});
const secHead = (bg:string,tc='#fffef9'):React.CSSProperties => ({
  display:'flex',justifyContent:'space-between',alignItems:'center',
  padding:'10px 16px',borderBottom:'2px solid #1a1a1a',background:bg,
});

const ChartTip = ({ active, payload, label }: Record<string, unknown>) => {
  if (!active || !(payload as unknown[])?.length) return null;
  const p = payload as Array<{ value: number; color?: string }>;
  return (
    <div style={{background:'#1a1a1a',border:'2px solid #333',borderRadius:4,padding:'8px 12px',boxShadow:'3px 3px 0px #ff6b35'}}>
      <div style={{fontSize:10,color:'#aaa',marginBottom:3,fontWeight:700,letterSpacing:'0.06em'}}>{String(label)}</div>
      <div style={{fontSize:13,fontWeight:700,color:'#fffef9'}}>
        {p[0]?.value>=1000?`${(p[0].value/1000).toFixed(1)}K`:p[0]?.value}
      </div>
    </div>
  );
};

export default function Dashboard() {
  const [logs, setLogs] = useState<WorkLog[]>([]);
  const [social, setSocial] = useState<SocialReport[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [upcomingEvents, setUpcomingEvents] = useState<ReturnType<typeof getCalendarEvents>>([]);
  const [user, setUser] = useState<{name:string;role:string}|null>(null);
  const today = new Date();

  useEffect(()=>{
    setLogs(getWorkLogs()); setSocial(getSocialReports());
    setMembers(getMembers()); setUser(getUser());
    const ts = today.toISOString().slice(0,10);
    setUpcomingEvents(getCalendarEvents().filter(e=>e.date>=ts).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,5));
  },[]);

  const totalHours = logs.reduce((s,l)=>s+l.hours,0);
  const doneTasks = logs.filter(l=>l.status==='done').length;
  const progressTasks = logs.filter(l=>l.status==='progress').length;
  const totalReach = social.reduce((s,r)=>s+r.reach,0);
  const avgEng = social.length>0?(social.reduce((s,r)=>s+r.engagement,0)/social.length).toFixed(1):'0';
  const totalLikes = social.reduce((s,r)=>s+r.likes,0);

  const reachChart = Object.entries(
    social.reduce<Record<string,number>>((a,r)=>{a[r.date.slice(5)]=(a[r.date.slice(5)]||0)+r.reach;return a;},{})
  ).sort(([a],[b])=>a.localeCompare(b)).slice(-8).map(([date,reach])=>({date,reach}));

  const engChart = Object.entries(
    social.reduce<Record<string,{t:number;c:number}>>((a,r)=>{
      if(!a[r.platform])a[r.platform]={t:0,c:0};
      a[r.platform].t+=r.engagement;a[r.platform].c++;return a;
    },{})
  ).map(([platform,v])=>({platform,eng:+(v.t/v.c).toFixed(1)})).sort((a,b)=>b.eng-a.eng);

  const memberStats = members.map((m,i)=>({
    ...m,color:MBCOLORS[i%MBCOLORS.length],
    hours:logs.filter(l=>l.member===m.name).reduce((s,l)=>s+l.hours,0),
    done:logs.filter(l=>l.member===m.name&&l.status==='done').length,
    tasks:logs.filter(l=>l.member===m.name).length,
  })).sort((a,b)=>b.hours-a.hours);

  const recentLogs=[...logs].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,5);
  const recentSocial=[...social].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,4);
  const dayName=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'][today.getDay()];
  const dateLabel=today.toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'});

  const EVENT_TYPE_COLORS: Record<string,string> = {content:'#e1306c',activity:'#4361ee',reminder:'#ff6b35'};
  const EVENT_TYPE_LABELS: Record<string,string> = {content:'Konten',activity:'Aktivitas',reminder:'Pengingat'};

  return (
    <Layout>
      <Head><title>Dashboard · Tim Hore. CO</title></Head>
      <div className="fadeIn" style={{display:'flex',flexDirection:'column',gap:16}}>

        {/* ── GREETING BAR ── */}
        <div style={card({
          padding:'18px 22px',display:'flex',alignItems:'center',justifyContent:'space-between',
          flexWrap:'wrap',gap:12,borderTop:'3px solid #ff6b35',
        })}>
          <div>
            <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}>
              <div style={{width:7,height:7,borderRadius:'50%',background:'#2dc653',border:'1.5px solid #1a1a1a'}}/>
              <span style={{fontSize:11,fontWeight:700,color:'#8a847a',letterSpacing:'0.08em',textTransform:'uppercase'}}>{dayName}, {dateLabel}</span>
            </div>
            <h1 style={{fontFamily:"'Space Mono',monospace",fontSize:20,fontWeight:700,lineHeight:1.2}}>
              {user?`Hei, ${user.name.split(' ')[0]}! 👋`:'Dashboard'}
            </h1>
            {user&&<span style={{marginTop:5,display:'inline-flex',alignItems:'center',gap:5,background:'#f5f0e8',border:'1.5px solid #1a1a1a',borderRadius:3,padding:'2px 10px',fontSize:11,fontWeight:700}}><Activity size={10}/>{user.role}</span>}
          </div>
          <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
            <Link href="/input">
              <button style={{display:'flex',alignItems:'center',gap:7,padding:'9px 16px',background:'#ff6b35',border:'2px solid #1a1a1a',borderRadius:4,fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:12,boxShadow:'3px 3px 0px #1a1a1a',transition:'transform 0.1s,box-shadow 0.1s',cursor:'pointer'}}
                onMouseEnter={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='translate(-2px,-2px)';el.style.boxShadow='5px 5px 0px #1a1a1a';}}
                onMouseLeave={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='';el.style.boxShadow='3px 3px 0px #1a1a1a';}}
              ><PlusCircle size={13}/> INPUT DATA</button>
            </Link>
            <Link href="/export">
              <button style={{display:'flex',alignItems:'center',gap:7,padding:'9px 16px',background:'#1a1a1a',border:'2px solid #1a1a1a',borderRadius:4,fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:12,color:'#ffd60a',boxShadow:'3px 3px 0px #ffd60a',transition:'transform 0.1s,box-shadow 0.1s',cursor:'pointer'}}
                onMouseEnter={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='translate(-2px,-2px)';el.style.boxShadow='5px 5px 0px #ffd60a';}}
                onMouseLeave={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='';el.style.boxShadow='3px 3px 0px #ffd60a';}}
              ><FileDown size={13}/> EXPORT PDF</button>
            </Link>
          </div>
        </div>

        {/* ── KPI STATS ── */}
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12}}>
          {/* Jam Kerja */}
          <div style={card({padding:'0',borderTop:'3px solid #4361ee',overflow:'hidden'})}>
            <div style={{padding:'14px 16px',background:'#eef2ff',borderBottom:'1.5px solid #c8c0b0',display:'flex',alignItems:'center',gap:8}}>
              <div style={{width:32,height:32,background:'#4361ee',border:'2px solid #1a1a1a',borderRadius:4,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}><Clock size={15} color="#fffef9"/></div>
              <div><div style={{fontSize:11,fontWeight:700,color:'#4361ee',textTransform:'uppercase',letterSpacing:'0.06em'}}>Jam Kerja</div><div style={{fontSize:10,color:'#8a847a'}}>Total jam dicatat</div></div>
            </div>
            <div style={{padding:'12px 16px'}}>
              <div style={{fontSize:32,fontFamily:"'Space Mono',monospace",fontWeight:700,color:'#1a1a1a',lineHeight:1}}>{totalHours}<span style={{fontSize:16,fontWeight:500,color:'#8a847a'}}> jam</span></div>
              <div style={{marginTop:8,display:'flex',gap:8}}>
                <span style={{fontSize:11,fontWeight:700,background:'#e8fdf0',color:'#2dc653',border:'1.5px solid #2dc65340',padding:'2px 8px',borderRadius:20}}>{doneTasks} selesai</span>
                <span style={{fontSize:11,fontWeight:700,background:'#eef2ff',color:'#4361ee',border:'1.5px solid #4361ee40',padding:'2px 8px',borderRadius:20}}>{progressTasks} on-going</span>
              </div>
            </div>
          </div>

          {/* Progress Task */}
          <div style={card({padding:'0',borderTop:'3px solid #2dc653',overflow:'hidden'})}>
            <div style={{padding:'14px 16px',background:'#e8fdf0',borderBottom:'1.5px solid #c8c0b0',display:'flex',alignItems:'center',gap:8}}>
              <div style={{width:32,height:32,background:'#2dc653',border:'2px solid #1a1a1a',borderRadius:4,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}><CheckSquare size={15} color="#fffef9"/></div>
              <div><div style={{fontSize:11,fontWeight:700,color:'#2dc653',textTransform:'uppercase',letterSpacing:'0.06em'}}>Progress Tim</div><div style={{fontSize:10,color:'#8a847a'}}>Status penyelesaian</div></div>
            </div>
            <div style={{padding:'12px 16px'}}>
              <div style={{fontSize:32,fontFamily:"'Space Mono',monospace",fontWeight:700,color:'#1a1a1a',lineHeight:1}}>{doneTasks}<span style={{fontSize:14,color:'#8a847a',fontWeight:500}}> / {logs.length}</span></div>
              <div style={{marginTop:8}}>
                <div style={{display:'flex',justifyContent:'space-between',marginBottom:4}}>
                  <span style={{fontSize:10,color:'#8a847a'}}>Completion rate</span>
                  <span style={{fontSize:11,fontWeight:700,color:'#2dc653'}}>{logs.length>0?Math.round((doneTasks/logs.length)*100):0}%</span>
                </div>
                <div style={{height:6,background:'#ede8de',borderRadius:3,border:'1px solid #c8c0b0',overflow:'hidden'}}>
                  <div style={{height:'100%',width:`${logs.length>0?(doneTasks/logs.length)*100:0}%`,background:'#2dc653',borderRadius:3,transition:'width 0.5s ease'}}/>
                </div>
              </div>
            </div>
          </div>

          {/* Total Reach */}
          <div style={card({padding:'0',borderTop:'3px solid #ff6b35',overflow:'hidden'})}>
            <div style={{padding:'14px 16px',background:'#fff3ef',borderBottom:'1.5px solid #c8c0b0',display:'flex',alignItems:'center',gap:8}}>
              <div style={{width:32,height:32,background:'#ff6b35',border:'2px solid #1a1a1a',borderRadius:4,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}><Eye size={15} color="#fffef9"/></div>
              <div><div style={{fontSize:11,fontWeight:700,color:'#ff6b35',textTransform:'uppercase',letterSpacing:'0.06em'}}>Total Reach</div><div style={{fontSize:10,color:'#8a847a'}}>{social.length} konten dirilis</div></div>
            </div>
            <div style={{padding:'12px 16px'}}>
              <div style={{fontSize:32,fontFamily:"'Space Mono',monospace",fontWeight:700,color:'#1a1a1a',lineHeight:1}}>
                {totalReach>=1000000?`${(totalReach/1000000).toFixed(1)}M`:totalReach>=1000?`${(totalReach/1000).toFixed(1)}K`:totalReach}
              </div>
              <div style={{marginTop:8,display:'flex',gap:8}}>
                <span style={{fontSize:11,fontWeight:700,background:'#fff0ee',color:'#ff6b35',border:'1.5px solid #ff6b3540',padding:'2px 8px',borderRadius:20}}>👁 {totalReach>=1000?`${(totalReach/1000).toFixed(0)}K`:totalReach} views</span>
              </div>
            </div>
          </div>

          {/* Engagement */}
          <div style={card({padding:'0',borderTop:'3px solid #e1306c',overflow:'hidden'})}>
            <div style={{padding:'14px 16px',background:'#fce4ec',borderBottom:'1.5px solid #c8c0b0',display:'flex',alignItems:'center',gap:8}}>
              <div style={{width:32,height:32,background:'#e1306c',border:'2px solid #1a1a1a',borderRadius:4,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}><Flame size={15} color="#fffef9"/></div>
              <div><div style={{fontSize:11,fontWeight:700,color:'#e1306c',textTransform:'uppercase',letterSpacing:'0.06em'}}>Engagement</div><div style={{fontSize:10,color:'#8a847a'}}>Rata-rata semua platform</div></div>
            </div>
            <div style={{padding:'12px 16px'}}>
              <div style={{fontSize:32,fontFamily:"'Space Mono',monospace",fontWeight:700,color:'#1a1a1a',lineHeight:1}}>{avgEng}<span style={{fontSize:16,fontWeight:500,color:'#8a847a'}}>%</span></div>
              <div style={{marginTop:8,display:'flex',gap:8}}>
                <span style={{fontSize:11,fontWeight:700,background:'#fce4ec',color:'#e1306c',border:'1.5px solid #e1306c40',padding:'2px 8px',borderRadius:20}}>❤️ {totalLikes>=1000?`${(totalLikes/1000).toFixed(1)}K`:totalLikes} likes</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── CHARTS ROW ── */}
        <div style={{display:'grid',gridTemplateColumns:'1fr 300px',gap:14}}>
          {/* Reach trend */}
          <div style={card()}>
            <div style={secHead('#1a1a1a')}>
              <div style={{display:'flex',alignItems:'center',gap:7}}>
                <TrendingUp size={13} color="#ff6b35"/>
                <span style={{fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:11,color:'#fffef9'}}>TREN REACH KONTEN</span>
              </div>
              <span style={{fontSize:10,color:'#555',fontWeight:600}}>Per tanggal rilis</span>
            </div>
            <div style={{padding:'16px 12px 8px'}}>
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={reachChart} margin={{top:4,right:8,left:0,bottom:0}}>
                  <defs>
                    <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ff6b35" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#ff6b35" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" tick={{fill:'#8a847a',fontSize:10,fontFamily:"'Space Mono',monospace"}} axisLine={false} tickLine={false}/>
                  <YAxis tick={{fill:'#8a847a',fontSize:10}} axisLine={false} tickLine={false} width={40}
                    tickFormatter={v=>v>=1000?`${(v/1000).toFixed(0)}K`:v}/>
                  <Tooltip content={<ChartTip active={undefined} payload={undefined} label={undefined}/>}/>
                  <Area type="monotone" dataKey="reach" stroke="#ff6b35" strokeWidth={2.5} fill="url(#rg)" dot={{r:3,fill:'#ff6b35',strokeWidth:2,stroke:'#fffef9'}}/>
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Engagement by platform */}
          <div style={card()}>
            <div style={secHead('#1a1a1a')}>
              <div style={{display:'flex',alignItems:'center',gap:7}}>
                <Target size={13} color="#ffd60a"/>
                <span style={{fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:11,color:'#fffef9'}}>ENGAGEMENT / PLATFORM</span>
              </div>
            </div>
            <div style={{padding:'14px 10px 8px'}}>
              {engChart.length===0
                ?<div style={{fontSize:12,color:'#8a847a',textAlign:'center',padding:'40px 0'}}>Belum ada data</div>
                :(
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={engChart} layout="vertical" margin={{top:0,right:20,left:0,bottom:0}}>
                      <XAxis type="number" tick={{fill:'#8a847a',fontSize:10}} axisLine={false} tickLine={false} tickFormatter={v=>`${v}%`}/>
                      <YAxis type="category" dataKey="platform" tick={{fill:'#8a847a',fontSize:9,fontFamily:"'Space Mono',monospace"}} axisLine={false} tickLine={false} width={56}/>
                      <Tooltip contentStyle={{background:'#1a1a1a',border:'1px solid #333',borderRadius:4,fontSize:12}} formatter={(v)=>[`${v}%`,'ER']}/>
                      <Bar dataKey="eng" radius={[0,3,3,0]} barSize={14}>
                        {engChart.map(e=><Cell key={e.platform} fill={PLT[e.platform]||'#ff6b35'}/>)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )
              }
            </div>
          </div>
        </div>

        {/* ── MAIN CONTENT ROW ── */}
        <div style={{display:'grid',gridTemplateColumns:'200px 1fr 1fr',gap:14}}>

          {/* Team leaderboard */}
          <div style={card()}>
            <div style={secHead('#7b2fff')}>
              <div style={{display:'flex',alignItems:'center',gap:6}}>
                <Users size={12} color="#fffef9"/>
                <span style={{fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:10,color:'#fffef9'}}>TIM</span>
              </div>
              <Link href="/team" style={{fontSize:9,fontWeight:700,color:'#c9b8ff',display:'flex',alignItems:'center',gap:2}}>Semua<ArrowRight size={8}/></Link>
            </div>
            <div style={{padding:'8px',display:'flex',flexDirection:'column',gap:6}}>
              {memberStats.length===0&&<div style={{fontSize:12,color:'#8a847a',textAlign:'center',padding:16}}>Belum ada tim</div>}
              {memberStats.map((m,i)=>{
                const pct=memberStats[0]?.hours>0?(m.hours/memberStats[0].hours)*100:0;
                return (
                  <div key={m.id} style={{padding:'8px 9px',background:i===0?'#f5f0e8':'#fffef9',border:'1.5px solid #c8c0b0',borderRadius:4,borderLeft:`3px solid ${m.color}`}}>
                    <div style={{display:'flex',alignItems:'center',gap:7,marginBottom:5}}>
                      <div style={{width:24,height:24,borderRadius:3,flexShrink:0,background:m.color,border:'1.5px solid #1a1a1a',display:'flex',alignItems:'center',justifyContent:'center',fontSize:8,fontWeight:700,color:m.color==='#ffd60a'?'#1a1a1a':'#fffef9'}}>
                        {m.avatar}
                      </div>
                      <div style={{minWidth:0,flex:1}}>
                        <div style={{fontSize:11,fontWeight:700,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{m.name.split(' ')[0]}</div>
                        <div style={{fontSize:8,color:'#8a847a',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{m.role}</div>
                      </div>
                      {i===0&&<span style={{fontSize:8,fontWeight:700,background:'#ffd60a',border:'1px solid #1a1a1a',borderRadius:2,padding:'1px 4px',flexShrink:0}}>🏆</span>}
                    </div>
                    <div style={{display:'flex',gap:6,fontSize:9,marginBottom:5,fontWeight:700}}>
                      <span style={{fontFamily:"'Space Mono',monospace"}}>{m.hours}h</span>
                      <span style={{color:'#2dc653'}}>{m.done}✓</span>
                      <span style={{color:'#8a847a'}}>{m.tasks}t</span>
                    </div>
                    <div style={{height:3,background:'#ede8de',borderRadius:2,overflow:'hidden',border:'1px solid #c8c0b0'}}>
                      <div style={{height:'100%',width:`${pct}%`,background:m.color,transition:'width 0.4s ease'}}/>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent work logs */}
          <div style={card()}>
            <div style={secHead('#4361ee')}>
              <div style={{display:'flex',alignItems:'center',gap:7}}>
                <ClipboardList size={12} color="#fffef9"/>
                <span style={{fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:10,color:'#fffef9'}}>CATATAN KERJA TERBARU</span>
              </div>
              <Link href="/worklogs" style={{fontSize:9,fontWeight:700,color:'#b5c3ff',display:'flex',alignItems:'center',gap:2}}>Semua<ArrowRight size={8}/></Link>
            </div>
            <div style={{padding:'8px 10px',display:'flex',flexDirection:'column',gap:6}}>
              {recentLogs.length===0&&<div style={{fontSize:12,color:'#8a847a',padding:16,textAlign:'center'}}>Belum ada data catatan kerja</div>}
              {recentLogs.map((log,idx)=>{
                const mIdx=members.findIndex(m=>m.name===log.member);
                const color=MBCOLORS[mIdx>=0?mIdx%MBCOLORS.length:0];
                const sc=log.status==='done'?'#2dc653':log.status==='progress'?'#4361ee':'#ff6b35';
                const sl=log.status==='done'?'Selesai':log.status==='progress'?'On-going':'Blocked';
                const SI=log.status==='done'?CheckSquare:log.status==='progress'?Loader:AlertTriangle;
                return (
                  <div key={log.id} style={{display:'flex',alignItems:'center',gap:8,padding:'9px 10px',background:idx%2===0?'#fffef9':'#faf7f2',border:'1.5px solid #c8c0b0',borderRadius:4,borderLeft:`3px solid ${color}`}}>
                    <SI size={12} color={sc} style={{flexShrink:0}}/>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontSize:12,fontWeight:700,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{log.task}</div>
                      <div style={{fontSize:10,color:'#8a847a',marginTop:1}}>{log.member} · {log.hours}h · {log.date}</div>
                    </div>
                    <span style={{fontSize:9,fontWeight:700,padding:'2px 7px',borderRadius:3,whiteSpace:'nowrap',background:sc+'18',color:sc,border:`1.5px solid ${sc}40`,flexShrink:0}}>{sl}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent social */}
          <div style={card()}>
            <div style={secHead('#e1306c')}>
              <div style={{display:'flex',alignItems:'center',gap:7}}>
                <BarChart3 size={12} color="#fffef9"/>
                <span style={{fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:10,color:'#fffef9'}}>KONTEN TERBARU</span>
              </div>
              <Link href="/social" style={{fontSize:9,fontWeight:700,color:'#ffb3c8',display:'flex',alignItems:'center',gap:2}}>Semua<ArrowRight size={8}/></Link>
            </div>
            <div style={{padding:'8px 10px',display:'flex',flexDirection:'column',gap:6}}>
              {recentSocial.length===0&&<div style={{fontSize:12,color:'#8a847a',padding:16,textAlign:'center'}}>Belum ada laporan konten</div>}
              {recentSocial.map((r,idx)=>{
                const pc=PLT[r.platform]||'#888';
                return (
                  <div key={r.id} style={{padding:'9px 10px',background:idx%2===0?'#fffef9':'#faf7f2',border:'1.5px solid #c8c0b0',borderRadius:4,borderLeft:`3px solid ${pc}`}}>
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:5}}>
                      <span style={{fontSize:9,fontWeight:700,color:pc,background:pc+'18',padding:'1px 7px',borderRadius:20,border:`1px solid ${pc}30`}}>{r.platform}</span>
                      <div style={{display:'flex',alignItems:'center',gap:7}}>
                        <span style={{fontSize:9,color:'#8a847a'}}>{r.date}</span>
                        <span style={{fontSize:9,fontWeight:700,color:r.engagement>=5?'#2dc653':'#ff6b35',background:r.engagement>=5?'#e8fdf0':'#fff0ee',padding:'1px 6px',borderRadius:20,border:`1px solid ${r.engagement>=5?'#2dc65340':'#ff6b3540'}`}}>{r.engagement}% ER</span>
                      </div>
                    </div>
                    <div style={{fontSize:12,fontWeight:700,marginBottom:5,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{r.contentTitle}</div>
                    <div style={{display:'flex',gap:10}}>
                      {[
                        {I:Eye,v:r.reach>=1000?`${(r.reach/1000).toFixed(1)}K`:r.reach},
                        {I:Heart,v:r.likes>=1000?`${(r.likes/1000).toFixed(1)}K`:r.likes},
                        {I:MessageCircle,v:r.comments},
                        {I:Share2,v:r.shares},
                      ].map(({I,v},i)=>(
                        <span key={i} style={{display:'flex',alignItems:'center',gap:3,fontSize:10,color:'#8a847a'}}><I size={9}/>{v}</span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── BOTTOM ROW: Upcoming + Quick nav ── */}
        <div style={{display:'grid',gridTemplateColumns:'1fr 260px',gap:14}}>

          {/* Quick nav */}
          <div style={card()}>
            <div style={secHead('#ffd60a','#1a1a1a')}>
              <div style={{display:'flex',alignItems:'center',gap:7}}>
                <Zap size={12} color="#1a1a1a"/>
                <span style={{fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:10}}>MENU CEPAT</span>
              </div>
            </div>
            <div style={{padding:12,display:'grid',gridTemplateColumns:'repeat(6,1fr)',gap:8}}>
              {[
                {href:'/worklogs',icon:ClipboardList,label:'Catatan\nKerja',bg:'#4361ee',tc:'#fffef9'},
                {href:'/social',icon:BarChart3,label:'Insight\nSosmed',bg:'#e1306c',tc:'#fffef9'},
                {href:'/calendar',icon:CalendarDays,label:'Kalender',bg:'#ff4d8d',tc:'#fffef9'},
                {href:'/team',icon:Users,label:'Tim',bg:'#7b2fff',tc:'#fffef9'},
                {href:'/export',icon:FileDown,label:'Export\nPDF',bg:'#ffd60a',tc:'#1a1a1a'},
                {href:'/backup',icon:Database,label:'Backup\nData',bg:'#2dc653',tc:'#fffef9'},
              ].map(({href,icon:Icon,label,bg,tc})=>(
                <Link key={href} href={href}>
                  <div style={{background:bg,border:'2px solid #1a1a1a',borderRadius:4,boxShadow:'3px 3px 0px #1a1a1a',padding:'12px 6px',display:'flex',flexDirection:'column',alignItems:'center',gap:6,cursor:'pointer',transition:'transform 0.1s,box-shadow 0.1s',minHeight:72}}
                    onMouseEnter={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='translate(-2px,-2px)';el.style.boxShadow='5px 5px 0px #1a1a1a';}}
                    onMouseLeave={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='';el.style.boxShadow='3px 3px 0px #1a1a1a';}}
                  >
                    <Icon size={16} color={tc} strokeWidth={2.5}/>
                    <span style={{fontSize:9,fontFamily:"'Space Mono',monospace",fontWeight:700,color:tc,textAlign:'center',lineHeight:1.3,whiteSpace:'pre-line'}}>{label}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Upcoming events */}
          <div style={card()}>
            <div style={secHead('#ff4d8d')}>
              <div style={{display:'flex',alignItems:'center',gap:6}}>
                <CalendarDays size={12} color="#fffef9"/>
                <span style={{fontFamily:"'Space Mono',monospace",fontWeight:700,fontSize:10,color:'#fffef9'}}>JADWAL MENDATANG</span>
              </div>
              <Link href="/calendar" style={{fontSize:9,fontWeight:700,color:'#ffb3c8',display:'flex',alignItems:'center',gap:2}}>Kalender<ArrowRight size={8}/></Link>
            </div>
            <div style={{padding:'8px 10px',display:'flex',flexDirection:'column',gap:6}}>
              {upcomingEvents.length===0&&<div style={{fontSize:12,color:'#8a847a',textAlign:'center',padding:'20px 0'}}>Tidak ada jadwal mendatang</div>}
              {upcomingEvents.map(ev=>{
                const c=EVENT_TYPE_COLORS[ev.type]||'#4361ee';
                const l=EVENT_TYPE_LABELS[ev.type]||ev.type;
                return (
                  <div key={ev.id} style={{display:'flex',gap:9,padding:'8px 10px',background:'#fffef9',border:'1.5px solid #c8c0b0',borderRadius:4,borderLeft:`3px solid ${ev.color||c}`}}>
                    <div style={{flexShrink:0,textAlign:'center',minWidth:28}}>
                      <div style={{fontSize:9,fontWeight:700,fontFamily:"'Space Mono',monospace",color:'#8a847a'}}>{ev.date.slice(5)}</div>
                      {ev.time&&<div style={{fontSize:8,color:'#c8c0b0',marginTop:1}}>{ev.time}</div>}
                    </div>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontSize:11,fontWeight:700,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{ev.title}</div>
                      <span style={{fontSize:8,fontWeight:700,padding:'1px 5px',borderRadius:20,background:c+'18',color:c,border:`1px solid ${c}30`}}>{l}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>
    </Layout>
  );
}
