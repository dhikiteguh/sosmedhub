import { useEffect, useState, useRef } from 'react';
import Layout from '@/components/Layout';
import Head from 'next/head';
import { getWorkLogs, getSocialReports, getCalendarEvents, WorkLog, SocialReport, CalendarEvent } from '@/lib/store';
import { FileDown, Eye, CheckSquare, Clock, TrendingUp, Users, Calendar, BarChart3 } from 'lucide-react';

type ReportType = 'worklogs' | 'social' | 'calendar' | 'full';

const nb: React.CSSProperties = {
  background: '#fffef9', border: '2px solid #1a1a1a',
  boxShadow: '4px 4px 0px #1a1a1a', borderRadius: 4,
};

function Num({ v }: { v: number }) {
  return <>{v >= 1000 ? `${(v / 1000).toFixed(1)}K` : v}</>;
}

const PLATFORM_COLORS: Record<string, string> = {
  Instagram: '#e1306c', TikTok: '#69c9d0', Twitter: '#1da1f2',
  LinkedIn: '#0a66c2', YouTube: '#ff0000', Facebook: '#1877f2',
};

export default function ExportPage() {
  const [logs, setLogs] = useState<WorkLog[]>([]);
  const [social, setSocial] = useState<SocialReport[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [reportType, setReportType] = useState<ReportType>('full');
  const [exporting, setExporting] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLogs(getWorkLogs());
    setSocial(getSocialReports());
    setEvents(getCalendarEvents());
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    setDateFrom(`${y}-${m}-01`);
    setDateTo(`${y}-${m}-${String(new Date(y, now.getMonth() + 1, 0).getDate()).padStart(2, '0')}`);
  }, []);

  const filteredLogs = logs.filter(l => (!dateFrom || l.date >= dateFrom) && (!dateTo || l.date <= dateTo));
  const filteredSocial = social.filter(r => (!dateFrom || r.date >= dateFrom) && (!dateTo || r.date <= dateTo));
  const filteredEvents = events.filter(e => (!dateFrom || e.date >= dateFrom) && (!dateTo || e.date <= dateTo));

  const totalHours = filteredLogs.reduce((s, l) => s + l.hours, 0);
  const doneTasks = filteredLogs.filter(l => l.status === 'done').length;
  const totalReach = filteredSocial.reduce((s, r) => s + r.reach, 0);
  const avgEng = filteredSocial.length > 0
    ? (filteredSocial.reduce((s, r) => s + r.engagement, 0) / filteredSocial.length).toFixed(1)
    : '0';

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

      const pageW = 210;
      const margin = 15;
      const contentW = pageW - margin * 2;
      let y = 15;

      const newPage = () => { doc.addPage(); y = 15; };
      const checkPage = (needed: number) => { if (y + needed > 270) newPage(); };

      // Header
      doc.setFillColor(255, 107, 53);
      doc.rect(0, 0, 210, 28, 'F');
      doc.setTextColor(255, 255, 249);
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text('TIM HORE. CO — LAPORAN', margin, 12);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text('Social Studio Platform', margin, 19);
      doc.text(`Periode: ${dateFrom || 'Semua'} s/d ${dateTo || 'Semua'}`, margin, 25);
      doc.text(`Diekspor: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`, pageW - margin - 60, 25);
      y = 38;

      // Summary stats
      doc.setTextColor(26, 26, 26);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('RINGKASAN EKSEKUTIF', margin, y);
      y += 6;

      const stats = [
        { label: 'Total Jam Kerja', val: `${totalHours} jam`, color: [67, 97, 238] as [number, number, number] },
        { label: 'Task Selesai', val: `${doneTasks}/${filteredLogs.length}`, color: [45, 198, 83] as [number, number, number] },
        { label: 'Total Reach', val: totalReach >= 1000 ? `${(totalReach/1000).toFixed(1)}K` : `${totalReach}`, color: [255, 107, 53] as [number, number, number] },
        { label: 'Avg Engagement', val: `${avgEng}%`, color: [255, 77, 141] as [number, number, number] },
      ];
      const boxW = (contentW - 9) / 4;
      stats.forEach((s, i) => {
        const bx = margin + i * (boxW + 3);
        doc.setFillColor(245, 240, 232);
        doc.rect(bx, y, boxW, 18, 'F');
        doc.setDrawColor(...s.color);
        doc.setLineWidth(0.8);
        doc.rect(bx, y, boxW, 18, 'S');
        doc.setFillColor(...s.color);
        doc.rect(bx, y, 2.5, 18, 'F');
        doc.setTextColor(26, 26, 26);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text(s.val, bx + 6, y + 10);
        doc.setFontSize(7);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 100, 100);
        doc.text(s.label.toUpperCase(), bx + 6, y + 16);
      });
      y += 26;

      // ---- WORK LOGS ----
      if (reportType === 'worklogs' || reportType === 'full') {
        checkPage(20);
        doc.setTextColor(26, 26, 26);
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.setFillColor(67, 97, 238);
        doc.rect(margin, y, contentW, 7, 'F');
        doc.setTextColor(255, 255, 255);
        doc.text('CATATAN KERJA TIM', margin + 3, y + 5);
        y += 11;

        // Table header
        const cols = [22, 40, 55, 35, 18, 10];
        const headers = ['Tanggal', 'Anggota', 'Task', 'Proyek', 'Jam', 'Status'];
        doc.setFillColor(245, 240, 232);
        doc.rect(margin, y, contentW, 6, 'F');
        doc.setTextColor(74, 69, 66);
        doc.setFontSize(7);
        doc.setFont('helvetica', 'bold');
        let cx = margin + 2;
        headers.forEach((h, i) => { doc.text(h, cx, y + 4); cx += cols[i]; });
        y += 7;

        doc.setFont('helvetica', 'normal');
        filteredLogs.slice(0, 60).forEach((l, idx) => {
          checkPage(7);
          if (idx % 2 === 0) { doc.setFillColor(252, 250, 248); doc.rect(margin, y, contentW, 6, 'F'); }
          doc.setTextColor(26, 26, 26);
          doc.setFontSize(7);
          const row = [l.date, l.member, l.task.substring(0, 32) + (l.task.length > 32 ? '…' : ''), l.project.substring(0, 22), `${l.hours}h`, l.status === 'done' ? '✓' : l.status === 'progress' ? '…' : '!'];
          cx = margin + 2;
          row.forEach((v, i) => { doc.text(String(v), cx, y + 4); cx += cols[i]; });
          y += 6;
        });
        if (filteredLogs.length > 60) { doc.setFontSize(7); doc.setTextColor(140,140,140); doc.text(`+ ${filteredLogs.length - 60} entri lainnya (tidak ditampilkan)`, margin, y + 4); y += 8; }
        y += 8;
      }

      // ---- SOCIAL REPORTS ----
      if (reportType === 'social' || reportType === 'full') {
        checkPage(20);
        doc.setFillColor(225, 48, 108);
        doc.rect(margin, y, contentW, 7, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text('LAPORAN INSIGHT SOSIAL MEDIA', margin + 3, y + 5);
        y += 11;

        const sCols = [22, 25, 50, 20, 18, 18, 15];
        const sHeaders = ['Tanggal', 'Platform', 'Judul Konten', 'Reach', 'Likes', 'Komentar', 'ER%'];
        doc.setFillColor(245, 240, 232);
        doc.rect(margin, y, contentW, 6, 'F');
        doc.setTextColor(74, 69, 66);
        doc.setFontSize(7);
        doc.setFont('helvetica', 'bold');
        let scx = margin + 2;
        sHeaders.forEach((h, i) => { doc.text(h, scx, y + 4); scx += sCols[i]; });
        y += 7;

        doc.setFont('helvetica', 'normal');
        filteredSocial.slice(0, 40).forEach((r, idx) => {
          checkPage(7);
          if (idx % 2 === 0) { doc.setFillColor(252, 250, 248); doc.rect(margin, y, contentW, 6, 'F'); }
          doc.setTextColor(26, 26, 26);
          doc.setFontSize(7);
          const reach = r.reach >= 1000 ? `${(r.reach/1000).toFixed(1)}K` : `${r.reach}`;
          const likes = r.likes >= 1000 ? `${(r.likes/1000).toFixed(1)}K` : `${r.likes}`;
          const row = [r.date, r.platform, r.contentTitle.substring(0, 28) + (r.contentTitle.length > 28 ? '…' : ''), reach, likes, `${r.comments}`, `${r.engagement}%`];
          scx = margin + 2;
          row.forEach((v, i) => { doc.text(String(v), scx, y + 4); scx += sCols[i]; });
          y += 6;
        });
        y += 8;
      }

      // ---- CALENDAR ----
      if (reportType === 'calendar' || reportType === 'full') {
        checkPage(20);
        doc.setFillColor(255, 77, 141);
        doc.rect(margin, y, contentW, 7, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text('JADWAL & KALENDER TIM', margin + 3, y + 5);
        y += 11;

        const eCols = [22, 15, 50, 25, 38];
        const eHeaders = ['Tanggal', 'Waktu', 'Event', 'Tipe', 'Anggota'];
        doc.setFillColor(245, 240, 232);
        doc.rect(margin, y, contentW, 6, 'F');
        doc.setTextColor(74, 69, 66);
        doc.setFontSize(7);
        doc.setFont('helvetica', 'bold');
        let ecx = margin + 2;
        eHeaders.forEach((h, i) => { doc.text(h, ecx, y + 4); ecx += eCols[i]; });
        y += 7;

        doc.setFont('helvetica', 'normal');
        const sortedEvents = [...filteredEvents].sort((a,b) => a.date.localeCompare(b.date));
        sortedEvents.slice(0, 50).forEach((e, idx) => {
          checkPage(7);
          if (idx % 2 === 0) { doc.setFillColor(252, 250, 248); doc.rect(margin, y, contentW, 6, 'F'); }
          doc.setTextColor(26, 26, 26);
          doc.setFontSize(7);
          const typeLabel = e.type === 'content' ? 'Konten' : e.type === 'activity' ? 'Aktivitas' : 'Pengingat';
          const row = [e.date, e.time || '—', e.title.substring(0, 30) + (e.title.length > 30 ? '…' : ''), typeLabel, (e.member || '—').substring(0, 20)];
          ecx = margin + 2;
          row.forEach((v, i) => { doc.text(String(v), ecx, y + 4); ecx += eCols[i]; });
          y += 6;
        });
        y += 8;
      }

      // Footer
      const pageCount = doc.getNumberOfPages();
      for (let p = 1; p <= pageCount; p++) {
        doc.setPage(p);
        doc.setFillColor(245, 240, 232);
        doc.rect(0, 285, 210, 12, 'F');
        doc.setTextColor(140, 140, 140);
        doc.setFontSize(7);
        doc.setFont('helvetica', 'normal');
        doc.text('Tim Hore. CO Social Studio — Laporan Rahasia', margin, 291);
        doc.text(`Halaman ${p} dari ${pageCount}`, pageW - margin - 20, 291);
      }

      const filename = `timhore-laporan-${dateFrom||'all'}-${dateTo||'all'}.pdf`;
      doc.save(filename);
    } catch (err) {
      console.error(err);
      alert('Gagal export PDF. Coba lagi.');
    }
    setExporting(false);
  };

  const inp: React.CSSProperties = {
    background: '#fffef9', border: '2px solid #1a1a1a', borderRadius: 4,
    padding: '9px 12px', fontSize: 13, fontFamily: "'Space Grotesk', sans-serif", color: '#1a1a1a',
  };
  const labelSt: React.CSSProperties = {
    display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 5,
    letterSpacing: '0.06em', textTransform: 'uppercase', color: '#4a4542',
  };

  const reportOptions: { val: ReportType; label: string; desc: string; icon: React.ElementType; color: string }[] = [
    { val: 'full',     label: 'Laporan Lengkap', desc: 'Semua data: kerja, sosmed, kalender', icon: FileDown, color: '#ff6b35' },
    { val: 'worklogs', label: 'Catatan Kerja',   desc: 'Task & jam kerja tim saja',           icon: CheckSquare, color: '#4361ee' },
    { val: 'social',   label: 'Insight Sosmed',  desc: 'Performa konten & metrik platform',   icon: TrendingUp, color: '#e1306c' },
    { val: 'calendar', label: 'Jadwal Kalender', desc: 'Event, konten, dan pengingat',        icon: Calendar, color: '#ff4d8d' },
  ];

  return (
    <Layout>
      <Head><title>Export Laporan · Tim Hore. CO</title></Head>
      <div className="fadeIn">
        {/* Header */}
        <div style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <div style={{ background: '#ff6b35', border: '2px solid #1a1a1a', borderRadius: 4, padding: '4px 10px' }}>
              <span style={{ fontFamily: "'Space Mono', monospace", fontWeight: 700, fontSize: 11 }}>PDF EXPORT</span>
            </div>
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 700 }}>Export Laporan</h1>
          <p style={{ color: '#8a847a', marginTop: 4 }}>Unduh laporan tim dalam format PDF siap cetak & presentasi</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 20, alignItems: 'start' }}>
          {/* Config panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Report type */}
            <div style={nb}>
              <div style={{ padding: '12px 18px', borderBottom: '2px solid #1a1a1a', background: '#ffd60a' }}>
                <span style={{ fontFamily: "'Space Mono', monospace", fontWeight: 700, fontSize: 13 }}>1. Pilih Jenis Laporan</span>
              </div>
              <div style={{ padding: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {reportOptions.map(o => {
                  const Icon = o.icon;
                  const active = reportType === o.val;
                  return (
                    <button key={o.val} onClick={() => setReportType(o.val)} style={{
                      padding: '14px', textAlign: 'left', borderRadius: 4, cursor: 'pointer',
                      background: active ? o.color + '15' : '#fffef9',
                      border: `2px solid ${active ? o.color : '#c8c0b0'}`,
                      boxShadow: active ? `3px 3px 0px ${o.color}` : 'none',
                      transition: 'all 0.12s',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                        <Icon size={16} color={active ? o.color : '#8a847a'} />
                        <span style={{ fontSize: 13, fontWeight: 700, color: active ? o.color : '#1a1a1a' }}>{o.label}</span>
                      </div>
                      <div style={{ fontSize: 11, color: '#8a847a' }}>{o.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Date range */}
            <div style={nb}>
              <div style={{ padding: '12px 18px', borderBottom: '2px solid #1a1a1a', background: '#f5f0e8' }}>
                <span style={{ fontFamily: "'Space Mono', monospace", fontWeight: 700, fontSize: 13 }}>2. Rentang Tanggal</span>
              </div>
              <div style={{ padding: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div>
                  <label style={labelSt}>Dari Tanggal</label>
                  <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} style={{ ...inp, width: '100%' }} />
                </div>
                <div>
                  <label style={labelSt}>Sampai Tanggal</label>
                  <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} style={{ ...inp, width: '100%' }} />
                </div>
              </div>
              <div style={{ padding: '0 16px 16px', display: 'flex', gap: 8 }}>
                {[
                  { label: 'Bulan ini', action: () => {
                    const n = new Date(); const y = n.getFullYear(); const m = String(n.getMonth()+1).padStart(2,'0');
                    setDateFrom(`${y}-${m}-01`); setDateTo(`${y}-${m}-${String(new Date(y, n.getMonth()+1, 0).getDate()).padStart(2,'0')}`);
                  }},
                  { label: '3 bulan', action: () => {
                    const n = new Date(); const e = n.toISOString().slice(0,10);
                    n.setMonth(n.getMonth()-3); setDateFrom(n.toISOString().slice(0,10)); setDateTo(e);
                  }},
                  { label: 'Semua', action: () => { setDateFrom(''); setDateTo(''); }},
                ].map(q => (
                  <button key={q.label} onClick={q.action} style={{
                    fontSize: 11, fontWeight: 700, padding: '5px 12px',
                    background: '#f5f0e8', border: '1.5px solid #1a1a1a', borderRadius: 3,
                    cursor: 'pointer', boxShadow: '1px 1px 0px #1a1a1a',
                  }}>{q.label}</button>
                ))}
              </div>
            </div>

            {/* Preview counts */}
            <div style={nb}>
              <div style={{ padding: '12px 18px', borderBottom: '2px solid #1a1a1a', background: '#f5f0e8' }}>
                <span style={{ fontFamily: "'Space Mono', monospace", fontWeight: 700, fontSize: 13 }}>3. Preview Data</span>
              </div>
              <div style={{ padding: '12px 16px', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                {[
                  { icon: Clock, label: 'Jam Kerja', val: `${totalHours}h`, color: '#4361ee' },
                  { icon: CheckSquare, label: 'Task', val: `${filteredLogs.length}`, color: '#2dc653' },
                  { icon: BarChart3, label: 'Konten', val: `${filteredSocial.length}`, color: '#e1306c' },
                  { icon: Calendar, label: 'Event', val: `${filteredEvents.length}`, color: '#ff4d8d' },
                ].map(({ icon: Icon, label, val, color }) => (
                  <div key={label} style={{ background: '#f5f0e8', border: '1.5px solid #c8c0b0', borderRadius: 4, padding: '10px 12px', textAlign: 'center' }}>
                    <Icon size={16} color={color} style={{ marginBottom: 4 }} />
                    <div style={{ fontSize: 18, fontFamily: "'Space Mono', monospace", fontWeight: 700 }}>{val}</div>
                    <div style={{ fontSize: 10, color: '#8a847a', fontWeight: 600 }}>{label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Export panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Export button */}
            <div style={nb}>
              <div style={{ padding: '12px 18px', borderBottom: '2px solid #1a1a1a', background: '#ff6b35' }}>
                <span style={{ fontFamily: "'Space Mono', monospace", fontWeight: 700, fontSize: 13 }}>Export PDF</span>
              </div>
              <div style={{ padding: 18 }}>
                <button onClick={handleExportPDF} disabled={exporting} style={{
                  width: '100%', padding: '16px',
                  background: exporting ? '#c8c0b0' : '#1a1a1a',
                  border: '2px solid #1a1a1a', borderRadius: 4,
                  fontFamily: "'Space Mono', monospace", fontWeight: 700, fontSize: 14,
                  color: exporting ? '#8a847a' : '#ff6b35',
                  boxShadow: exporting ? 'none' : '5px 5px 0px #ff6b35',
                  cursor: exporting ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                  transition: 'transform 0.1s, box-shadow 0.1s',
                }}
                  onMouseEnter={e => { if(!exporting){const el=e.currentTarget as HTMLElement; el.style.transform='translate(-2px,-2px)'; el.style.boxShadow='7px 7px 0px #ff6b35';} }}
                  onMouseLeave={e => { const el=e.currentTarget as HTMLElement; el.style.transform=''; el.style.boxShadow=exporting?'none':'5px 5px 0px #ff6b35'; }}
                >
                  <FileDown size={18} />
                  {exporting ? 'Membuat PDF...' : '↓ DOWNLOAD PDF'}
                </button>

                <div style={{ marginTop: 14, padding: 12, background: '#f5f0e8', border: '1.5px solid #c8c0b0', borderRadius: 4 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#4a4542', marginBottom: 8, letterSpacing: '0.04em', textTransform: 'uppercase' }}>Isi Laporan:</div>
                  {[
                    { show: reportType === 'worklogs' || reportType === 'full', text: `✓ ${filteredLogs.length} catatan kerja tim` },
                    { show: reportType === 'social' || reportType === 'full', text: `✓ ${filteredSocial.length} laporan insight sosmed` },
                    { show: reportType === 'calendar' || reportType === 'full', text: `✓ ${filteredEvents.length} event kalender` },
                  ].filter(i => i.show).map((item, i) => (
                    <div key={i} style={{ fontSize: 12, color: '#4a4542', marginBottom: 4, fontWeight: 500 }}>{item.text}</div>
                  ))}
                  <div style={{ fontSize: 11, color: '#8a847a', marginTop: 8, paddingTop: 8, borderTop: '1px solid #c8c0b0' }}>
                    Format: PDF A4 portrait<br />
                    Termasuk: ringkasan, tabel detail, footer halaman
                  </div>
                </div>
              </div>
            </div>

            {/* Info card */}
            <div style={{ ...nb, boxShadow: '4px 4px 0px #4361ee' }}>
              <div style={{ padding: '10px 16px', borderBottom: '2px solid #1a1a1a', background: '#4361ee' }}>
                <span style={{ fontFamily: "'Space Mono', monospace", fontWeight: 700, fontSize: 11, color: '#fffef9' }}>ℹ️ Tentang Export</span>
              </div>
              <div style={{ padding: '12px 16px', fontSize: 12, color: '#4a4542', lineHeight: 1.7 }}>
                <p>PDF dibuat langsung di browser tanpa upload ke server.</p>
                <br />
                <p>File tersimpan otomatis ke folder <strong>Downloads</strong> kamu dengan nama:<br />
                <code style={{ background: '#f5f0e8', padding: '2px 6px', borderRadius: 2, fontSize: 11 }}>timhore-laporan-[tanggal].pdf</code></p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
