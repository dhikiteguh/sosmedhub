# TeamTrack — Social Studio

Platform pencatatan kerja tim & laporan insight sosial media.

## Fitur
- **Dashboard** — ringkasan statistik, chart reach & engagement
- **Catatan Kerja** — log aktivitas harian anggota tim dengan filter & pencarian
- **Insight Sosmed** — laporan performa konten per platform (IG, TikTok, Twitter, dll.)
- **Manajemen Tim** — tambah/edit/hapus anggota, lihat statistik per orang
- **Input Data (Admin)** — form lengkap untuk input catatan kerja & laporan sosmed

## Stack
- **Next.js 14** (Pages Router)
- **TypeScript**
- **Recharts** (chart)
- **Lucide React** (icons)
- **localStorage** (data persistence, tanpa backend)

## Cara Deploy ke Vercel

### 1. Push ke GitHub
```bash
git init
git add .
git commit -m "init: TeamTrack platform"
git branch -M main
git remote add origin https://github.com/USERNAME/teamtrack.git
git push -u origin main
```

### 2. Deploy di Vercel
1. Buka [vercel.com](https://vercel.com) → Sign in dengan GitHub
2. Klik **Add New → Project**
3. Pilih repo `teamtrack`
4. Framework: **Next.js** (auto-detected)
5. Klik **Deploy** — selesai!

### 3. Atau via Vercel CLI
```bash
npm i -g vercel
vercel login
vercel --prod
```

## Development Lokal
```bash
npm install
npm run dev
# buka http://localhost:3000
```

## Catatan
- Data disimpan di **localStorage** browser — tidak perlu database/backend
- Cocok untuk tim kecil (1-15 orang)
- Untuk tim lebih besar, pertimbangkan upgrade ke database (Supabase, PlanetScale)
