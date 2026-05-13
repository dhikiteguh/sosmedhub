import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { login, isLoggedIn } from '@/lib/auth';

// Sanitize input: hapus karakter berbahaya (XSS prevention)
function sanitize(str: string): string {
  return str.replace(/[<>'"`;]/g, '').trim().slice(0, 128);
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [lockUntil, setLockUntil] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isLoggedIn()) router.replace('/');
    // Cek lockout dari localStorage
    const lockRaw = localStorage.getItem('tt_lockout');
    if (lockRaw) {
      const lock = JSON.parse(lockRaw);
      if (Date.now() < lock.until) {
        setLockUntil(lock.until);
        setAttempts(lock.attempts);
      } else {
        localStorage.removeItem('tt_lockout');
      }
    }
  }, [router]);

  // Countdown timer
  useEffect(() => {
    if (lockUntil <= 0) return;
    const tick = () => {
      const left = Math.ceil((lockUntil - Date.now()) / 1000);
      if (left <= 0) { setLockUntil(0); setAttempts(0); if (timerRef.current) clearInterval(timerRef.current); }
      else setTimeLeft(left);
    };
    tick();
    timerRef.current = setInterval(tick, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [lockUntil]);

  const isLocked = lockUntil > 0 && Date.now() < lockUntil;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked) return;

    // Sanitize input
    const cleanEmail = sanitize(email).toLowerCase();
    const cleanPass = sanitize(password);

    if (!cleanEmail || !cleanPass) return;

    setError('');
    setLoading(true);

    // Tambahkan delay acak kecil (anti-timing-attack)
    await new Promise(r => setTimeout(r, 300 + Math.random() * 400));

    const user = login(cleanEmail, cleanPass);
    setLoading(false);

    if (user) {
      localStorage.removeItem('tt_lockout');
      setAttempts(0);
      router.push('/');
    } else {
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);

      // Progressive lockout: 3 fail = 30 detik, 5 fail = 5 menit, 10 fail = 30 menit
      let lockDuration = 0;
      if (newAttempts >= 10) lockDuration = 30 * 60 * 1000;
      else if (newAttempts >= 5) lockDuration = 5 * 60 * 1000;
      else if (newAttempts >= 3) lockDuration = 30 * 1000;

      if (lockDuration > 0) {
        const until = Date.now() + lockDuration;
        setLockUntil(until);
        localStorage.setItem('tt_lockout', JSON.stringify({ until, attempts: newAttempts }));
        setError(`Terlalu banyak percobaan. Coba lagi dalam ${lockDuration / 1000 >= 60 ? Math.round(lockDuration / 60000) + ' menit' : lockDuration / 1000 + ' detik'}.`);
      } else {
        // Pesan error yang tidak spesifik (tidak kasih hint username/password mana yang salah)
        const remaining = 3 - newAttempts;
        setError(remaining > 0
          ? `Email atau password tidak valid. ${remaining} percobaan tersisa sebelum akun dikunci.`
          : 'Email atau password tidak valid.');
      }
    }
  };

  const inp: React.CSSProperties = {
    background:'#fffef9', border:'2px solid #1a1a1a', borderRadius:4,
    padding:'11px 14px', color:'#1a1a1a', fontSize:14,
    fontFamily:"'Space Grotesk',sans-serif", width:'100%',
  };

  const formatTime = (secs: number) => {
    if (secs >= 60) return `${Math.ceil(secs / 60)} menit ${secs % 60}s`;
    return `${secs} detik`;
  };

  return (
    <>
      <Head>
        <title>Login · Tim Hore. CO</title>
        <meta name="robots" content="noindex,nofollow" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet" />
      </Head>

      <div style={{
        minHeight:'100vh', background:'#f5f0e8',
        display:'flex', alignItems:'center', justifyContent:'center',
        fontFamily:"'Space Grotesk',sans-serif", padding:'24px',
        position:'relative', overflow:'hidden',
      }}>
        {/* Grid bg */}
        <div style={{ position:'absolute', inset:0, backgroundImage:'linear-gradient(#c8c0b055 1px, transparent 1px), linear-gradient(90deg, #c8c0b055 1px, transparent 1px)', backgroundSize:'32px 32px', zIndex:0 }}/>
        {/* Deco shapes */}
        <div style={{ position:'absolute', top:48, right:80, width:130, height:130, background:'#ffd60a', border:'2px solid #1a1a1a', borderRadius:4, transform:'rotate(14deg)', zIndex:0, opacity:0.8 }}/>
        <div style={{ position:'absolute', bottom:60, left:60, width:80, height:80, background:'#4361ee', border:'2px solid #1a1a1a', borderRadius:4, transform:'rotate(-10deg)', zIndex:0, opacity:0.7 }}/>
        <div style={{ position:'absolute', top:'35%', left:40, width:48, height:48, background:'#ff4d8d', border:'2px solid #1a1a1a', borderRadius:'50%', zIndex:0, opacity:0.6 }}/>
        <div style={{ position:'absolute', bottom:130, right:100, width:32, height:32, background:'#2dc653', border:'2px solid #1a1a1a', borderRadius:4, transform:'rotate(20deg)', zIndex:0, opacity:0.7 }}/>

        {/* Login card */}
        <div className="fadeIn" style={{
          position:'relative', zIndex:1, width:'100%', maxWidth:420,
          background:'#fffef9', border:'2px solid #1a1a1a',
          boxShadow:'8px 8px 0px #1a1a1a', borderRadius:4, overflow:'hidden',
        }}>
          {/* Header */}
          <div style={{ background:'#ff6b35', borderBottom:'2px solid #1a1a1a', padding:'18px 24px', display:'flex', alignItems:'center', gap:12 }}>
            <div style={{ width:40, height:40, background:'#1a1a1a', borderRadius:4, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
              <span style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:18, color:'#ff6b35' }}>T</span>
            </div>
            <div>
              <div style={{ fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:18, color:'#1a1a1a' }}>Tim Hore. CO</div>
              <div style={{ fontSize:10, color:'#3a2a20', fontWeight:700, letterSpacing:'0.06em' }}>SOCIAL STUDIO PLATFORM</div>
            </div>
          </div>

          <div style={{ padding:'28px 24px' }}>
            <h2 style={{ fontFamily:"'Space Mono',monospace", fontSize:19, fontWeight:700, marginBottom:4 }}>
              {isLocked ? '🔒 Akun Dikunci' : 'Masuk ke Dashboard'}
            </h2>
            <p style={{ fontSize:13, color:'#8a847a', marginBottom:24 }}>
              {isLocked
                ? `Terlalu banyak percobaan login. Tunggu ${formatTime(timeLeft)}.`
                : 'Masukkan email dan password untuk melanjutkan.'}
            </p>

            {/* Lockout progress indicator */}
            {isLocked && (
              <div style={{ marginBottom:20, padding:'12px 16px', background:'#fff0ee', border:'2px solid #ff6b35', borderRadius:4, boxShadow:'3px 3px 0px #ff6b35' }}>
                <div style={{ fontSize:13, fontWeight:700, color:'#cc4420', marginBottom:8 }}>⏱ Cooldown: {formatTime(timeLeft)}</div>
                <div style={{ height:6, background:'#ede8de', borderRadius:3, overflow:'hidden', border:'1px solid #c8c0b0' }}>
                  <div style={{ height:'100%', background:'#ff6b35', borderRadius:3, transition:'width 1s linear', width: `${Math.min(100, (timeLeft / (attempts >= 10 ? 1800 : attempts >= 5 ? 300 : 30)) * 100)}%` }}/>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:14 }}
              autoComplete="on"
            >
              <div>
                <label style={{ display:'block', fontSize:11, fontWeight:700, marginBottom:5, letterSpacing:'0.06em', textTransform:'uppercase' }}>
                  Email
                </label>
                <input
                  type="email" value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="email@timhore.id"
                  required disabled={isLocked || loading}
                  autoComplete="email"
                  maxLength={128}
                  style={{ ...inp, opacity: isLocked ? 0.5 : 1 }}
                />
              </div>

              <div>
                <label style={{ display:'block', fontSize:11, fontWeight:700, marginBottom:5, letterSpacing:'0.06em', textTransform:'uppercase' }}>
                  Password
                </label>
                <div style={{ position:'relative' }}>
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required disabled={isLocked || loading}
                    autoComplete="current-password"
                    maxLength={128}
                    style={{ ...inp, paddingRight:52, opacity: isLocked ? 0.5 : 1 }}
                  />
                  {!isLocked && (
                    <button type="button" onClick={() => setShowPass(!showPass)} style={{
                      position:'absolute', right:10, top:'50%', transform:'translateY(-50%)',
                      background:'#f5f0e8', border:'1.5px solid #1a1a1a', borderRadius:3,
                      fontSize:10, fontWeight:700, padding:'3px 7px', color:'#4a4542', cursor:'pointer',
                    }}>{showPass ? 'HIDE' : 'SHOW'}</button>
                  )}
                </div>
              </div>

              {error && !isLocked && (
                <div style={{
                  background:'#fff0ee', border:'2px solid #ff6b35', borderRadius:4,
                  padding:'10px 14px', fontSize:12, fontWeight:600, color:'#cc4420',
                  display:'flex', alignItems:'flex-start', gap:8,
                }}>
                  <span style={{ flexShrink:0, marginTop:1 }}>⚠</span>
                  <span>{error}</span>
                </div>
              )}

              {/* Attempt counter visual */}
              {attempts > 0 && attempts < 10 && !isLocked && (
                <div style={{ display:'flex', gap:4 }}>
                  {Array.from({length:10}).map((_,i) => (
                    <div key={i} style={{ flex:1, height:3, borderRadius:2, background: i < attempts ? '#ff6b35' : '#ede8de', border:'1px solid #c8c0b0' }}/>
                  ))}
                </div>
              )}

              <button type="submit" disabled={loading || isLocked} style={{
                marginTop:6, padding:'12px',
                background: isLocked ? '#c8c0b0' : loading ? '#2a2a2a' : '#1a1a1a',
                color: isLocked ? '#8a847a' : '#ff6b35',
                border:'2px solid #1a1a1a', borderRadius:4,
                fontFamily:"'Space Mono',monospace", fontWeight:700, fontSize:14,
                boxShadow: (loading || isLocked) ? 'none' : '4px 4px 0px #ff6b35',
                transition:'transform 0.1s, box-shadow 0.1s',
                cursor: (loading || isLocked) ? 'not-allowed' : 'pointer',
              }}
                onMouseEnter={e=>{if(!loading&&!isLocked){const el=e.currentTarget as HTMLElement;el.style.transform='translate(-2px,-2px)';el.style.boxShadow='6px 6px 0px #ff6b35';}}}
                onMouseLeave={e=>{const el=e.currentTarget as HTMLElement;el.style.transform='';el.style.boxShadow=(loading||isLocked)?'none':'4px 4px 0px #ff6b35';}}
              >
                {isLocked ? `🔒 DIKUNCI (${formatTime(timeLeft)})` : loading ? '⏳ Memverifikasi...' : '→ MASUK'}
              </button>
            </form>

            {/* Security note */}
            <div style={{ marginTop:20, padding:'10px 14px', background:'#f5f0e8', border:'1.5px solid #c8c0b0', borderRadius:4 }}>
              <div style={{ fontSize:11, color:'#8a847a', lineHeight:1.6, display:'flex', alignItems:'flex-start', gap:6 }}>
                <span style={{ flexShrink:0 }}>🔐</span>
                <span>Platform ini dilindungi dengan rate limiting dan proteksi brute-force. Akses tidak sah akan diblokir secara otomatis.</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .fadeIn{animation:fadeIn 0.35s ease}
        @keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
      `}</style>
    </>
  );
}
