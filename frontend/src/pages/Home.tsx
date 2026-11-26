import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Printer,
  QrCode,
  ArrowRight,
  Layers,
  FolderOpen,
  Zap,
  Calendar,
  MapPin,
  Sparkles,
  Check,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { TEMPLATES, TemplateRenderer, SAMPLE_PREVIEW_IMAGES } from '../components/TemplateRenderer';

const floatingAnimation = {
  y: [-8, 8, -8],
  transition: {
    duration: 4.5,
    repeat: Infinity,
    ease: 'easeInOut' as const,
  },
};

const floatingReverse = {
  y: [8, -8, 8],
  transition: {
    duration: 5.5,
    repeat: Infinity,
    ease: 'easeInOut' as const,
  },
};

const Home = () => {
  const [activePreviewId, setActivePreviewId] = useState<number>(1);
  const selectedTemplate = TEMPLATES[activePreviewId] || TEMPLATES[1];
  const isLandscape = selectedTemplate.orientation === 'landscape';

  return (
    <div className="flex flex-col gap-24 pb-16 select-none overflow-hidden">
      {/* HERO SECTION WITH COLORFUL STAINED GLASS WINDOW & ELEMENTAL CRYSTALS */}
      <section className="relative pt-6 sm:pt-12 pb-12 flex flex-col items-center text-center">
        <motion.div
          animate={floatingAnimation}
          className="absolute top-2 left-4 sm:left-8 w-16 sm:w-20 opacity-90 pointer-events-none drop-shadow-[0_0_20px_rgba(168,85,247,0.7)] hidden sm:block z-10"
        >
          <img src="/hmti_assets/1. INFINITY STONE/Gemstone-03.png" alt="Crystal Amethyst" />
        </motion.div>

        <motion.div
          animate={floatingReverse}
          className="absolute top-16 right-4 sm:right-12 w-14 sm:w-18 opacity-90 pointer-events-none drop-shadow-[0_0_20px_rgba(16,185,129,0.7)] hidden sm:block z-10"
        >
          <img src="/hmti_assets/1. INFINITY STONE/gemstone green-03.png" alt="Crystal Emerald" />
        </motion.div>

        {/* Stained Glass Patri Window Backdrop */}
        <div
          className="absolute inset-0 -z-20 bg-center bg-no-repeat bg-contain opacity-35 pointer-events-none"
          style={{
            backgroundImage: `url('/hmti_assets/4.  PATRI WINDOWS/Test4 (NO-BG).png')`,
            backgroundPosition: 'center 15%',
          }}
        />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -z-10 w-[650px] h-[550px] bg-purple-600/30 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute top-48 left-1/2 -translate-x-1/2 -z-10 w-[550px] h-[450px] bg-amber-500/20 rounded-full blur-[130px] pointer-events-none" />
        <div className="absolute top-24 left-1/4 -z-10 w-[400px] h-[400px] bg-blue-600/20 rounded-full blur-[120px] pointer-events-none" />

        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-950/85 border border-amber-400/40 text-slate-200 text-xs font-semibold mb-6 shadow-md backdrop-blur-md">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>HMTI Fair 2026 • Pollux Mall Batam Center</span>
        </div>

        <h1 className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-white font-serif max-w-4xl leading-[1.12] drop-shadow-md">
          HMTI Photo Station 2026
        </h1>

        <p className="text-base sm:text-lg text-slate-200 mt-6 max-w-2xl leading-relaxed px-4 drop-shadow">
          Stasiun cetak instan dari kamera <strong className="text-amber-300 font-semibold">DSLR / Mirrorless</strong> ke frame 4R Kaca Jendela Patri. Foto masuk otomatis dari kabel kamera, siap cetak 300 DPI, dan bagikan via QR Code.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-4 mt-8 w-full sm:w-auto px-4 z-20">
          <Link
            to="/booth"
            className="btn-tactile w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 px-8 py-4 rounded-full font-bold text-base shadow-xl shadow-amber-400/20 cursor-pointer"
          >
            <Printer className="w-5 h-5 text-slate-950" />
            <span>Buka Meja Operator</span>
            <ArrowRight className="w-4 h-4 ml-0.5" />
          </Link>
          <Link
            to="/templates"
            className="btn-tactile w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-slate-950/80 hover:bg-slate-900 text-slate-200 hover:text-white px-7 py-4 rounded-full font-semibold text-sm border border-amber-400/30 backdrop-blur-md"
          >
            <Layers className="w-4 h-4 text-amber-400" />
            <span>Lihat 4 Pilihan Frame</span>
          </Link>
        </div>

        {/* HERO SHOWCASE CARD (LCP Image optimized) */}
        <div className="mt-14 w-full max-w-4xl px-2">
          <div className="surface-card bg-slate-950/85 p-6 sm:p-8 rounded-3xl border border-amber-400/30 relative overflow-hidden flex flex-col md:flex-row items-center gap-8 text-left shadow-2xl backdrop-blur-md">
            <div className="relative w-36 h-36 sm:w-44 sm:h-44 shrink-0 rounded-2xl bg-purple-950/80 border border-purple-400/40 flex items-center justify-center p-3 shadow-lg">
              <img
                src="/hmti_assets/7. RANDOM STONE/gobi pose 2.png"
                alt="Maskot HMTI Gobi The Guardian"
                fetchPriority="high"
                width={176}
                height={176}
                className="w-full h-full object-contain"
              />
            </div>

            <div className="flex-1 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" /> Alur Kerja Stan Booth
              </div>
              <h2 className="text-2xl font-bold text-white font-serif">
                Dari Jepretan DSLR Langsung Jadi Cetak 4R
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Dirancang khusus untuk foto grup beramai-ramai menggunakan kamera DSLR/Mirrorless dan properti frame fisik. Hasil foto langsung masuk ke folder pantauan laptop, ditempatkan pada frame 4R Landscape 300 DPI tanpa terpotong, dan langsung tercetak.
              </p>

              <div className="pt-2 flex flex-wrap gap-4 text-xs text-slate-300">
                <span className="flex items-center gap-1.5 font-medium">
                  <Calendar className="w-4 h-4 text-amber-400" /> 28–29 November 2026
                </span>
                <span className="flex items-center gap-1.5 font-medium">
                  <MapPin className="w-4 h-4 text-amber-400" /> Pollux Mall Batam Center
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE FRAME EXPLORER */}
      <section className="container mx-auto px-4 max-w-5xl">
        <div className="text-center mb-10">
          <span className="text-xs font-bold text-amber-400 uppercase tracking-widest px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/30">
            Preview Frame 4R
          </span>
          <h2 className="text-2xl sm:text-4xl font-bold text-white font-serif mt-3">
            Eksplorasi Pilihan Frame Acara
          </h2>
          <p className="text-slate-300 text-sm mt-2 max-w-lg mx-auto">
            Klik pilihan frame di bawah untuk melihat proporsi landscape 3:2 untuk foto grup maupun format strip.
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-2.5 mb-8">
          {Object.values(TEMPLATES).map((tmpl) => (
            <button
              key={tmpl.id}
              type="button"
              onClick={() => setActivePreviewId(tmpl.id)}
              className={`btn-tactile px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activePreviewId === tmpl.id
                  ? 'bg-amber-400 text-slate-950 shadow-md border border-amber-300'
                  : 'bg-slate-900/80 text-slate-300 hover:text-white border border-white/10'
              }`}
            >
              <span>{tmpl.name}</span>
            </button>
          ))}
        </div>

        <div className="surface-card bg-slate-950/90 p-6 sm:p-8 rounded-3xl border border-amber-400/30 max-w-4xl mx-auto flex flex-col md:flex-row items-center gap-8 shadow-2xl">
          <div className="w-full md:w-1/2 space-y-4 text-left">
            <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30">
              {selectedTemplate.badge}
            </span>
            <h3 className="text-2xl font-bold text-white font-serif">{selectedTemplate.name}</h3>
            <p className="text-sm text-slate-300 leading-relaxed">{selectedTemplate.description}</p>

            <div className="pt-2 space-y-2.5 text-xs text-slate-300 border-t border-white/10">
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Dimensi Cetak 300 DPI:</span>
                <span className="text-white font-semibold">
                  {isLandscape ? '1800 × 1200 px (4R Landscape)' : '1200 × 1800 px (4R Portrait)'}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Kebutuhan Slot Foto:</span>
                <span className="text-amber-300 font-bold">{selectedTemplate.photosRequired} Foto DSLR</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Margin Aman Printer:</span>
                <span className="text-emerald-400 font-semibold flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Safe Bleed Area
                </span>
              </div>
            </div>

            <Link
              to={`/booth?template=${selectedTemplate.id}`}
              className="btn-tactile inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-950 px-6 py-3 rounded-full font-bold text-xs shadow-md mt-2"
            >
              <Printer className="w-4 h-4 text-slate-950" />
              <span>Buka Frame Ini di Meja Operator</span>
            </Link>
          </div>

          <div className="w-full md:w-1/2 flex justify-center">
            <div className="relative w-full max-w-[380px] h-[280px] rounded-2xl bg-[#030208] border-2 border-amber-400/40 shadow-2xl flex items-center justify-center overflow-hidden">
              <div
                className={`transform origin-center shrink-0 pointer-events-none select-none ${
                  isLandscape ? 'scale-[0.39]' : 'scale-[0.28]'
                }`}
              >
                <TemplateRenderer templateId={selectedTemplate.id} images={SAMPLE_PREVIEW_IMAGES} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORE CAPABILITIES GRID */}
      <section className="container mx-auto px-4 max-w-5xl">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-4xl font-bold text-white font-serif">
            Fitur Khusus Operator Lapangan
          </h2>
          <p className="text-slate-300 text-sm mt-2 max-w-lg mx-auto">
            Ringan, cepat, dan siap menghadapi antrean panjang di hari acara.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div className="surface-card surface-card-hover p-6 rounded-2xl border border-white/10">
            <FolderOpen className="w-6 h-6 text-amber-400 mb-4" />
            <h3 className="text-base font-bold text-white mb-2">Watch-Folder & Drag-Drop</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Foto dari kabel DSLR otomatis muncul di layar operator setiap 2 detik, atau tarik file manual kapan saja.
            </p>
          </div>

          <div className="surface-card surface-card-hover p-6 rounded-2xl border border-white/10">
            <Printer className="w-6 h-6 text-purple-400 mb-4" />
            <h3 className="text-base font-bold text-white mb-2">Silent Print 4R 300 DPI</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Cetak 1 atau 2 lembar langsung lewat bridge printer tanpa popup dialog browser, plus tombol Reprint Terakhir.
            </p>
          </div>

          <div className="surface-card surface-card-hover p-6 rounded-2xl border border-white/10">
            <QrCode className="w-6 h-6 text-cyan-400 mb-4" />
            <h3 className="text-base font-bold text-white mb-2">QR Code & Link Drive</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Tampilkan QR unduh cepat atau tempel link folder Google Drive sesi secara instan agar QR mengarah ke Drive.
            </p>
          </div>

          <div className="surface-card surface-card-hover p-6 rounded-2xl border border-white/10">
            <Zap className="w-6 h-6 text-pink-400 mb-4" />
            <h3 className="text-base font-bold text-white mb-2">Pintasan Cepat Operator</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Klik foto untuk isi slot, klik slot untuk ganti, Sesi Baru 1 klik, serta shortcut keyboard Ctrl+Enter untuk cetak.
            </p>
          </div>
        </div>
      </section>

      <footer className="text-center text-xs text-slate-400 pt-8 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-3 max-w-5xl mx-auto px-4 w-full">
        <p>© 2026 HMTI Fair • Jurusan Teknik Informatika Politeknik Negeri Batam</p>
        <p className="text-slate-300">Stan Acara: Pollux Mall Batam Center</p>
      </footer>
    </div>
  );
};

export default Home;
