import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import Head from 'next/head';
import { getMembers, saveMember, TeamMember } from '@/lib/store';
import { getUser } from '@/lib/auth';
import { Save, User, Image, ExternalLink, CheckCircle, Info } from 'lucide-react';

const nb: React.CSSProperties = { background:'#fffef9', border:'2px solid #1a1a1a', boxShadow:'4px 4px 0px #1a1a1a', borderRadius:4 };
const inp: React.CSSProperties = { background:'#fffef9', border:'2px solid #1a1a1a', borderRadius:4, padding:'10px 13px', color:'#1a1a1a', fontSize:13, fontFamily:"'Space Grotesk',sans-serif", width:'100%' };
const lbl: React.CSSProperties = { display:'block', fontSize:10, fontWeight:700, marginBottom:5, letterSpacing:'0.06em', textTransform:'uppercase' as const, color:'#4a4542' };

const MBCOLORS = ['#ff6b35','#4361ee','#2dc653','#ff4d8d','#7b2fff','#ffd60a'];

export default function ProfilePage() {
  const [user, setUser] = useState<{ name:string; role:string } | null>(null);
  const [member, setMember] = useState<TeamMember | null>(null);
  const [form, setForm] = useState({ bio:'', profileImage:'', email:'' });
  const [imgPreview, setImgPreview] = useState<'idle'|'ok'|'err'>('idle');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const u = getUser();
    setUser(u);
    if (!u) return;
    const members = getMembers();
    const m = members.find(x => x.name === u.name);
    if (m) {
      setMember(m);
      setForm({ bio: m.bio||'', profileImage: m.profileImage||'', email: m.email||'' });
      if (m.profileImage) setImgPreview('ok');
    }
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!member) return;
    const updated: TeamMember = { ...member, bio:form.bio, profileImage:form.profileImage, email:form.email };
    saveMember(updated); setMember(updated);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const color = member ? MBCOLORS[(getMembers().findIndex(m=>m.id===member.id))%MBCOLORS.length] : '#ff6b35';

  if (!user || !member) return (
    <Layout>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'60vh', color:'#8a847a' }}>Memuat profil...</div>
    </Layout>
  );

  const imgurSteps = [
    { n:'1', t:'Buka imgur.com',           d:'Kunjungi https://imgur.com — tidak perlu daftar akun.', c:'#ff6b35' },
    { n:'2', t:'Upload foto profil',        d:'Klik "New Post" atau drag foto kamu (JPG/PNG, maks 20MB). Bisa foto selfie atau avatar.', c:'#4361ee' },
    { n:'3', t:'Salin Direct Link',         d:'Klik kanan gambar → "Copy image address". URL harus diawali https://i.imgur.com/', c:'#2dc653' },
    { n:'4', t:'Paste ke kolom di bawah',  d:'Tempel di field "URL Foto Profil" dan klik Simpan.', c:'#ff4d8d' },
  ];

  return (
    <Layout>
      <Head><title>Profil Saya · Tim Hore. CO</title></Head>
      <div className="fadeIn" style={{ display:'flex', flexDirection:'column', gap:16, maxWidth:700 }}>
        {/* Header */}
        <div>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:5 }}>
            <div style={{ background:'#4361ee', border:'2px solid #1a1a1a', borderRadius:4, padding:'4px 10px' }}>
              <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:11, color:'#fffef9' }}>PROFIL SAYA</span>
            </div>
          </div>
          <h1 style={{ fontSize:24, fontWeight:700 }}>Edit Profil</h1>
          <p style={{ color:'#8a847a', fontSize:13, marginTop:3 }}>Perbarui bio dan foto profil kamu</p>
        </div>

        {saved && (
          <div style={{ display:'flex', alignItems:'center', gap:10, background:'#e8fdf0', border:'2px solid #2dc653', borderRadius:4, padding:'11px 16px', boxShadow:'3px 3px 0px #2dc653' }}>
            <CheckCircle size={15} color="#2dc653"/>
            <span style={{ fontWeight:700, fontSize:13, color:'#1a7a3a' }}>✓ Profil berhasil disimpan!</span>
          </div>
        )}

        {/* Profile card preview */}
        <div style={{ ...nb, padding:0, overflow:'hidden' }}>
          <div style={{ background:'#1a1a1a', padding:'24px', display:'flex', alignItems:'center', gap:18 }}>
            {form.profileImage && imgPreview==='ok' ? (
              <img src={form.profileImage} alt={member.name} style={{ width:72, height:72, borderRadius:4, border:`3px solid ${color}`, objectFit:'cover', flexShrink:0 }} onError={()=>setImgPreview('err')}/>
            ) : (
              <div style={{ width:72, height:72, background:color, border:`3px solid ${color}`, borderRadius:4, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:24, color:'#fffef9' }}>{member.avatar}</span>
              </div>
            )}
            <div>
              <div style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:18, color:'#fffef9', marginBottom:4 }}>{member.name}</div>
              <div style={{ fontSize:12, color:color, fontWeight:700, marginBottom:6 }}>{member.role}</div>
              {form.bio && <div style={{ fontSize:12, color:'#aaa', lineHeight:1.5, maxWidth:400 }}>{form.bio}</div>}
              {form.email && <div style={{ fontSize:11, color:'#666', marginTop:4 }}>📧 {form.email}</div>}
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSave} style={{ display:'flex', flexDirection:'column', gap:16 }}>
          <div style={nb}>
            <div style={{ padding:'12px 18px', borderBottom:'2px solid #1a1a1a', background:'#4361ee' }}>
              <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:13, color:'#fffef9', display:'flex', alignItems:'center', gap:7 }}>
                <User size={13}/> INFO PROFIL
              </span>
            </div>
            <div style={{ padding:'18px 20px', display:'flex', flexDirection:'column', gap:14 }}>
              <div>
                <label style={lbl}>Nama (tidak bisa diubah)</label>
                <input value={member.name} disabled style={{ ...inp, opacity:0.6, cursor:'not-allowed', background:'#f5f0e8' }}/>
              </div>
              <div>
                <label style={lbl}>Role (tidak bisa diubah)</label>
                <input value={member.role} disabled style={{ ...inp, opacity:0.6, cursor:'not-allowed', background:'#f5f0e8' }}/>
              </div>
              <div>
                <label style={lbl}>Email Kontak</label>
                <input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="email@contoh.com" style={inp}/>
              </div>
              <div>
                <label style={lbl}>Bio / Deskripsi Singkat</label>
                <textarea value={form.bio} onChange={e=>setForm({...form,bio:e.target.value})} placeholder="Ceritakan sedikit tentang kamu, keahlian, atau peran di tim..." rows={3} maxLength={300} style={{ ...inp, resize:'vertical' }}/>
                <div style={{ fontSize:10, color:'#8a847a', marginTop:3, textAlign:'right' }}>{form.bio.length}/300</div>
              </div>
            </div>
          </div>

          {/* Profile image section */}
          <div style={nb}>
            <div style={{ padding:'12px 18px', borderBottom:'2px solid #1a1a1a', background:'#ff6b35' }}>
              <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:13, display:'flex', alignItems:'center', gap:7 }}>
                <Image size={13}/> FOTO PROFIL (IMGUR)
              </span>
            </div>
            <div style={{ padding:'18px 20px', display:'flex', flexDirection:'column', gap:14 }}>
              {/* Imgur steps */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
                {imgurSteps.map(s=>(
                  <div key={s.n} style={{ background:'#f5f0e8', border:`2px solid ${s.c}`, borderRadius:4, padding:'10px 12px', boxShadow:`2px 2px 0px ${s.c}` }}>
                    <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:5 }}>
                      <div style={{ width:20, height:20, background:s.c, border:'2px solid #1a1a1a', borderRadius:3, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                        <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:10, color:'#fffef9' }}>{s.n}</span>
                      </div>
                      <span style={{ fontSize:11, fontWeight:700 }}>{s.t}</span>
                    </div>
                    <p style={{ fontSize:10, color:'#4a4542', lineHeight:1.5 }}>{s.d}</p>
                  </div>
                ))}
              </div>

              <div style={{ padding:'10px 14px', background:'#fff8e0', border:'1.5px solid #ffd60a', borderRadius:4, display:'flex', gap:8, alignItems:'flex-start' }}>
                <Info size={13} color="#c8a800" style={{flexShrink:0, marginTop:1}}/>
                <div style={{ fontSize:11, color:'#4a4542', lineHeight:1.6 }}>
                  URL harus diawali <code style={{background:'#f5f0e8',padding:'1px 5px',borderRadius:2}}>https://i.imgur.com/</code> — bukan <code style={{background:'#f5f0e8',padding:'1px 5px',borderRadius:2}}>imgur.com/a/</code> atau gallery link.
                  <a href="https://imgur.com" target="_blank" rel="noopener noreferrer" style={{display:'inline-flex',alignItems:'center',gap:4,marginLeft:8,color:'#4361ee',fontWeight:700}}>Buka Imgur <ExternalLink size={10}/></a>
                </div>
              </div>

              <div>
                <label style={lbl}>URL Foto Profil</label>
                <input value={form.profileImage} onChange={e=>{ setForm({...form,profileImage:e.target.value}); setImgPreview(e.target.value?'ok':'idle'); }}
                  placeholder="https://i.imgur.com/xxxxxxx.jpg"
                  style={{ ...inp, fontFamily:"'Space Mono',monospace", fontSize:12 }}/>
                {form.profileImage && (
                  <div style={{ marginTop:10, border:'2px solid #1a1a1a', borderRadius:4, overflow:'hidden', background:'#f5f0e8' }}>
                    <div style={{ padding:'5px 12px', background:'#1a1a1a', fontSize:10, fontWeight:700, color: form.profileImage.startsWith('https://i.imgur.com/')?'#2dc653':'#ffd60a', fontFamily:"'Space Mono',monospace" }}>
                      {form.profileImage.startsWith('https://i.imgur.com/')? '✓ IMGUR URL VALID': '⚠ BUKAN URL IMGUR LANGSUNG'}
                    </div>
                    <img src={form.profileImage} alt="Preview" style={{ width:'100%', maxHeight:200, objectFit:'contain', display:'block' }}
                      onLoad={()=>setImgPreview('ok')} onError={()=>setImgPreview('err')}/>
                    {imgPreview==='err'&&<div style={{padding:'12px',textAlign:'center',fontSize:12,color:'#cc4420'}}>⚠ Gambar tidak bisa dimuat. Cek URL.</div>}
                  </div>
                )}
              </div>
            </div>
          </div>

          <button type="submit" style={{
            padding:'13px', background:'#1a1a1a', border:'2px solid #1a1a1a', borderRadius:4,
            fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:14, color:'#2dc653',
            boxShadow:'5px 5px 0px #2dc653', cursor:'pointer',
            display:'flex', alignItems:'center', justifyContent:'center', gap:10,
            transition:'transform 0.1s,box-shadow 0.1s',
          }}
            onMouseEnter={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='translate(-2px,-2px)';el.style.boxShadow='7px 7px 0px #2dc653';}}
            onMouseLeave={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='';el.style.boxShadow='5px 5px 0px #2dc653';}}
          >
            <Save size={16}/> SIMPAN PROFIL
          </button>
        </form>
      </div>
    </Layout>
  );
}
