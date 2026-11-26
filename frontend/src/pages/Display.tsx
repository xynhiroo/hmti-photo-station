import { useState, useEffect, useCallback } from 'react';
import { api } from '../context/AuthContext';

interface Photo {
  id: string;
  image_url: string;
  created_at: string;
}

const Display = () => {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [now, setNow] = useState(new Date());

  // Fetch photos every 5 seconds
  const fetchPhotos = useCallback(async () => {
    try {
      const res = await api.get('/photos');
      const incoming: Photo[] = res.data;
      if (incoming.length > 0) {
        setPhotos(incoming);
      }
    } catch {
      // silent — display harus tetap jalan walau backend sesaat mati
    }
  }, []);

  // Initial fetch + polling
  useEffect(() => {
    fetchPhotos();
    const pollId = setInterval(fetchPhotos, 5000);
    return () => clearInterval(pollId);
  }, [fetchPhotos]);

  // Slideshow: ganti foto setiap 6 detik dengan fade
  useEffect(() => {
    if (photos.length <= 1) return;
    const id = setInterval(() => {
      setIsVisible(false);
      setTimeout(() => {
        setCurrentIndex(prev => (prev + 1) % photos.length);
        setIsVisible(true);
      }, 500);
    }, 6000);
    return () => clearInterval(id);
  }, [photos.length]);

  // Reset index kalau foto baru masuk (index out of bounds)
  useEffect(() => {
    if (currentIndex >= photos.length && photos.length > 0) {
      setCurrentIndex(0);
    }
  }, [photos.length, currentIndex]);

  // Clock
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const currentPhoto = photos[currentIndex];

  const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div
      className="fixed inset-0 bg-[#07090e] flex flex-col overflow-hidden select-none"
      style={{ cursor: 'none' }}
    >
      {/* Background blur dari foto aktif */}
      {currentPhoto && (
        <div
          className="absolute inset-0 opacity-10 scale-110 blur-2xl transition-all duration-1000"
          style={{ backgroundImage: `url(${currentPhoto.image_url})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
        />
      )}

      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between px-10 pt-8 pb-4">
        {/* Logo + branding */}
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-slate-900 border border-white/10 flex items-center justify-center">
            <img
              src="/hmti_assets/5. LOGO HMTI, POLIBATAM, FAIR/Salinan HMTI.png"
              alt="HMTI Logo"
              className="w-8 h-8 object-contain"
            />
          </div>
          <div>
            <div className="text-white font-bold text-xl font-serif tracking-tight">HMTI FAIR 2026</div>
            <div className="text-amber-300 text-xs font-semibold uppercase tracking-widest">Photobooth · Pollux Mall Batam Center</div>
          </div>
        </div>

        {/* Clock */}
        <div className="text-right">
          <div className="text-white font-bold text-4xl font-serif tabular-nums">{timeStr}</div>
          <div className="text-slate-400 text-xs mt-0.5">{dateStr}</div>
        </div>
      </div>

      {/* Main content */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-10 pb-6 gap-10">

        {/* Foto slideshow */}
        <div className="flex-1 flex items-center justify-center max-w-3xl">
          {currentPhoto ? (
            <div
              className="rounded-2xl overflow-hidden shadow-2xl border border-white/10 transition-opacity duration-500"
              style={{ opacity: isVisible ? 1 : 0 }}
            >
              <img
                key={currentPhoto.id}
                src={currentPhoto.image_url}
                alt="Hasil Foto"
                className="max-h-[72vh] max-w-full object-contain"
              />
            </div>
          ) : (
            /* Waiting state — belum ada foto */
            <div className="text-center space-y-6">
              <div className="w-24 h-24 rounded-full bg-slate-900 border border-white/10 flex items-center justify-center mx-auto">
                <img
                  src="/hmti_assets/5. LOGO HMTI, POLIBATAM, FAIR/Salinan HMTI.png"
                  alt="HMTI"
                  className="w-14 h-14 object-contain opacity-60"
                />
              </div>
              <div>
                <div className="text-white font-bold text-3xl font-serif">Siap Mengabadikan Momen</div>
                <div className="text-slate-400 text-sm mt-2">Foto pertama akan muncul di sini setelah sesi foto dimulai</div>
              </div>
            </div>
          )}
        </div>

        {/* Panel kanan: info + thumbnail strip */}
        {photos.length > 0 && (
          <div className="flex flex-col items-center gap-6 w-56 shrink-0">

            {/* Info sesi */}
            <div className="w-full surface-card rounded-2xl border border-white/10 p-5 text-center">
              <div className="text-amber-300 text-xs font-semibold uppercase tracking-widest mb-1">Total Cetak Hari Ini</div>
              <div className="text-white font-bold text-5xl font-serif">{photos.length}</div>
              <div className="text-slate-400 text-xs mt-1">lembar foto</div>
            </div>

            {/* Thumbnail strip — 4 foto terbaru */}
            <div className="w-full space-y-2">
              <div className="text-slate-500 text-[10px] uppercase tracking-widest font-semibold text-center mb-2">Terbaru</div>
              {photos.slice(0, 4).map((photo, i) => (
                <div
                  key={photo.id}
                  onClick={() => { setIsVisible(false); setTimeout(() => { setCurrentIndex(i); setIsVisible(true); }, 300); }}
                  className={`rounded-xl overflow-hidden border cursor-pointer transition-all duration-200 ${
                    i === currentIndex ? 'border-amber-400 shadow-md shadow-amber-400/20 scale-105' : 'border-white/10 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={photo.image_url} alt="" className="w-full aspect-[3/2] object-cover" />
                </div>
              ))}
            </div>

            {/* Dot navigator */}
            {photos.length > 1 && (
              <div className="flex gap-1.5 flex-wrap justify-center">
                {photos.slice(0, 10).map((_, i) => (
                  <div
                    key={i}
                    className={`rounded-full transition-all duration-300 ${
                      i === currentIndex ? 'w-5 h-2 bg-amber-400' : 'w-2 h-2 bg-slate-600'
                    }`}
                  />
                ))}
                {photos.length > 10 && <div className="text-slate-500 text-[10px]">+{photos.length - 10}</div>}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom bar */}
      <div className="relative z-10 px-10 pb-6 flex items-center justify-between">
        <div className="text-slate-600 text-xs">
          📸 Foto dicetak ukuran <span className="text-slate-400 font-semibold">4R Landscape (10×15 cm)</span>
        </div>
        <div className="text-slate-600 text-xs">
          Stan HMTI · Pollux Mall · 28–29 Nov 2026
        </div>
      </div>
    </div>
  );
};

export default Display;
