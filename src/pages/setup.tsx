import Head from 'next/head';
import { useState } from 'react';
import { hasSupabase } from '@/lib/supabase';
import { Database, Check, ExternalLink, Copy, AlertCircle, CheckCircle } from 'lucide-react';

const nb: React.CSSProperties = { background: '#fffef9', border: '2px solid #1a1a1a', boxShadow: '4px 4px 0px #1a1a1a', borderRadius: 4 };

const SQL_SETUP = `-- Jalankan di Supabase SQL Editor
CREATE TABLE IF NOT EXISTS timhore_data (
  key TEXT PRIMARY KEY,
  value JSONB,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE timhore_data ENABLE ROW LEVEL SECURITY;

-- Allow all operations (anon key)
CREATE POLICY "Allow all" ON timhore_data
  FOR ALL USING (true) WITH CHECK (true);

-- Enable real-time
ALTER PUBLICATION supabase_realtime ADD TABLE timhore_data;`;

export default function SetupPage() {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(SQL_SETUP);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const steps = [
    {
      n: '1', color: '#ff6b35', title: 'Buat Akun Supabase (Gratis)',
      content: (
        <div>
          <p style={{ fontSize: 13, lineHeight: 1.7, marginBottom: 10 }}>Daftar di <a href="https://supabase.com" target="_blank" style={{ color: '#4361ee', fontWeight: 700 }}>supabase.com</a> — 100% gratis, tidak perlu kartu kredit.</p>
          <a href="https://supabase.com" target="_blank" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', background: '#1a1a1a', border: '2px solid #1a1a1a', borderRadius: 4, color: '#2dc653', fontFamily: "'Space Mono',monospace", fontWeight: 700, fontSize: 12, boxShadow: '3px 3px 0px #2dc653', textDecoration: 'none' }}>
            <ExternalLink size={12} /> Buka Supabase
          </a>
        </div>
      )
    },
    {
      n: '2', color: '#4361ee', title: 'Buat Project Baru',
      content: <p style={{ fontSize: 13, lineHeight: 1.7 }}>Di dashboard Supabase, klik <strong>"New Project"</strong>. Beri nama (contoh: <code style={{ background: '#f5f0e8', padding: '1px 6px', borderRadius: 3 }}>timhore-co</code>), pilih region <strong>Singapore</strong> (terdekat), buat password database.</p>
    },
    {
      n: '3', color: '#2dc653', title: 'Buat Tabel Database',
      content: (
        <div>
          <p style={{ fontSize: 13, lineHeight: 1.7, marginBottom: 10 }}>Di Supabase, buka <strong>SQL Editor</strong> → klik <strong>"New Query"</strong> → paste SQL di bawah → klik <strong>Run</strong>:</p>
          <div style={{ background: '#1a1a1a', border: '2px solid #1a1a1a', borderRadius: 4, padding: '14px', position: 'relative' }}>
            <pre style={{ fontSize: 11, color: '#2dc653', fontFamily: "'Space Mono',monospace", overflow: 'auto', margin: 0, lineHeight: 1.6 }}>{SQL_SETUP}</pre>
            <button onClick={copy} style={{ position: 'absolute', top: 10, right: 10, padding: '5px 10px', background: copied ? '#2dc653' : '#333', border: '1.5px solid #555', borderRadius: 3, color: '#fffef9', fontSize: 10, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}>
              {copied ? <Check size={10} /> : <Copy size={10} />}{copied ? 'Disalin!' : 'Copy SQL'}
            </button>
          </div>
        </div>
      )
    },
    {
      n: '4', color: '#ff4d8d', title: 'Ambil API Keys',
      content: <p style={{ fontSize: 13, lineHeight: 1.7 }}>Di Supabase → <strong>Settings → API</strong>. Copy 2 nilai:<br />① <strong>Project URL</strong> (format: https://xxxxx.supabase.co)<br />② <strong>anon public key</strong> (string panjang dimulai eyJ...)</p>
    },
    {
      n: '5', color: '#7b2fff', title: 'Tambahkan ke Vercel',
      content: (
        <div>
          <p style={{ fontSize: 13, lineHeight: 1.7, marginBottom: 10 }}>Di Vercel Dashboard → Project → <strong>Settings → Environment Variables</strong>. Tambahkan:</p>
          {[
            { k: 'NEXT_PUBLIC_SUPABASE_URL', v: 'https://xxxxx.supabase.co' },
            { k: 'NEXT_PUBLIC_SUPABASE_ANON_KEY', v: 'eyJhbGci...' },
          ].map(({ k, v }) => (
            <div key={k} style={{ background: '#f5f0e8', border: '1.5px solid #c8c0b0', borderRadius: 4, padding: '10px 12px', marginBottom: 8, fontFamily: "'Space Mono',monospace", fontSize: 11 }}>
              <div style={{ fontWeight: 700, color: '#7b2fff', marginBottom: 3 }}>{k}</div>
              <div style={{ color: '#8a847a' }}>{v}</div>
            </div>
          ))}
          <p style={{ fontSize: 12, color: '#8a847a', marginTop: 8 }}>Setelah tambah env vars → <strong>Redeploy</strong> di Vercel (Deployments → titik tiga → Redeploy).</p>
        </div>
      )
    },
    {
      n: '6', color: '#ffd60a', title: 'Selesai! Test Real-time Sync',
      content: <p style={{ fontSize: 13, lineHeight: 1.7 }}>Buka platform di <strong>2 browser berbeda</strong>. Login dengan user berbeda. Input data di salah satu browser. Dalam <strong>{'<'} 1 detik</strong> data muncul di browser lain! 🎉</p>
    },
  ];

  return (
    <>
      <Head>
        <title>Setup Real-time Sync · Tim Hore. CO</title>
        <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet" />
        <style>{`body{background:#f5f0e8;margin:0;font-family:'Space Grotesk',sans-serif;color:#1a1a1a;}`}</style>
      </Head>
      <div style={{ maxWidth: 720, margin: '0 auto', padding: '32px 16px' }}>
        {/* Header */}
        <div style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
            <div style={{ width: 40, height: 40, background: '#2dc653', border: '2px solid #1a1a1a', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Database size={20} color="#1a1a1a" />
            </div>
            <div>
              <h1 style={{ fontFamily: "'Space Mono',monospace", fontSize: 22, fontWeight: 700, margin: 0 }}>Setup Real-time Sync</h1>
              <p style={{ fontSize: 13, color: '#8a847a', margin: 0 }}>Tim Hore. CO — Panduan integrasi Supabase</p>
            </div>
          </div>

          {/* Status indicator */}
          <div style={{ ...nb, padding: '12px 16px', borderLeft: `4px solid ${hasSupabase ? '#2dc653' : '#ff6b35'}`, background: hasSupabase ? '#e8fdf0' : '#fff0ee', boxShadow: '2px 2px 0px #1a1a1a' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {hasSupabase ? <CheckCircle size={16} color="#2dc653" /> : <AlertCircle size={16} color="#ff6b35" />}
              <span style={{ fontWeight: 700, fontSize: 13, color: hasSupabase ? '#2dc653' : '#cc4420' }}>
                {hasSupabase ? '✓ Supabase sudah terkonfigurasi! Real-time sync aktif.' : '⚠ Supabase belum dikonfigurasi. Data hanya tersimpan di localStorage browser.'}
              </span>
            </div>
            {!hasSupabase && (
              <p style={{ fontSize: 12, color: '#8a847a', marginTop: 6, marginLeft: 24 }}>
                Ikuti panduan di bawah untuk mengaktifkan sinkronisasi real-time antar semua browser/device anggota tim.
              </p>
            )}
          </div>
        </div>

        {/* Why Supabase */}
        <div style={{ ...nb, marginBottom: 20, overflow: 'hidden' }}>
          <div style={{ padding: '11px 16px', borderBottom: '2px solid #1a1a1a', background: '#1a1a1a' }}>
            <span style={{ fontFamily: "'Space Mono',monospace", fontWeight: 700, fontSize: 12, color: '#ffd60a' }}>KENAPA PERLU SUPABASE?</span>
          </div>
          <div style={{ padding: '16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {[
              { emoji: '❌', title: 'Tanpa Supabase', desc: 'Data tersimpan di browser masing-masing. Hernanda input di browsernya, Dhiki tidak bisa lihat karena beda localStorage.', bad: true },
              { emoji: '✅', title: 'Dengan Supabase', desc: 'Data tersimpan di cloud. Semua anggota tim melihat data yang sama secara real-time, kurang dari 1 detik!', bad: false },
            ].map(({ emoji, title, desc, bad }) => (
              <div key={title} style={{ background: bad ? '#fff0ee' : '#e8fdf0', border: `2px solid ${bad ? '#ff6b35' : '#2dc653'}`, borderRadius: 4, padding: '12px', boxShadow: `2px 2px 0px ${bad ? '#ff6b35' : '#2dc653'}` }}>
                <div style={{ fontSize: 20, marginBottom: 6 }}>{emoji}</div>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 5 }}>{title}</div>
                <p style={{ fontSize: 11, color: '#4a4542', lineHeight: 1.6, margin: 0 }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Steps */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {steps.map(({ n, color, title, content }) => (
            <div key={n} style={{ ...nb, overflow: 'hidden' }}>
              <div style={{ padding: '11px 16px', borderBottom: '2px solid #1a1a1a', background: color, display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 24, height: 24, background: '#1a1a1a', border: `2px solid #1a1a1a`, borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <span style={{ fontFamily: "'Space Mono',monospace", fontWeight: 700, fontSize: 12, color: color }}>{n}</span>
                </div>
                <span style={{ fontFamily: "'Space Mono',monospace", fontWeight: 700, fontSize: 13 }}>{title}</span>
              </div>
              <div style={{ padding: '14px 16px' }}>{content}</div>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 24, ...nb, padding: '14px 18px', background: '#fff8e0', border: '2px solid #ffd60a', boxShadow: '3px 3px 0px #c8a800' }}>
          <div style={{ fontSize: 12, color: '#4a4542', lineHeight: 1.7 }}>
            <strong>💡 Catatan:</strong> Supabase free tier sangat cukup untuk tim kecil (500MB database, 2GB bandwidth/bulan, unlimited API requests). Tidak perlu upgrade berbayar.
            <br />Link panduan ini: <code style={{ background: '#f5f0e8', padding: '1px 6px', borderRadius: 3, fontSize: 11 }}>yourapp.vercel.app/setup</code>
          </div>
        </div>
      </div>
    </>
  );
}
