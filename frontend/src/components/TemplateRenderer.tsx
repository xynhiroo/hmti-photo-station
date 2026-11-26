import { forwardRef } from 'react';
import { ImagePlus, Scissors, X } from 'lucide-react';

export interface TemplateData {
  id: number;
  name: string;
  category: string;
  orientation: 'landscape' | 'portrait';
  photosRequired: number;
  description: string;
  printFormat: '4R Landscape' | '4R Grid Landscape' | '4R Dual Strip';
  badge: string;
}

export const SAMPLE_PREVIEW_IMAGES = [
  '/sample_poses/pose1.svg',
  '/sample_poses/pose2.svg',
  '/sample_poses/pose3.svg',
  '/sample_poses/pose4.svg',
];

export const TEMPLATES: Record<number, TemplateData> = {
  1: {
    id: 1,
    name: 'Grand Patriarch Landscape',
    category: 'Group Photo 4R',
    orientation: 'landscape',
    photosRequired: 1,
    description: '1 foto penuh rasio 3:2 DSLR dengan bingkai tepi kaca patri resmi. Ideal untuk foto rame-rame & frame fisik.',
    printFormat: '4R Landscape',
    badge: 'Rekomendasi Grup',
  },
  2: {
    id: 2,
    name: 'Gobi & Crystal Landscape',
    category: 'Mascot 4R',
    orientation: 'landscape',
    photosRequired: 1,
    description: '1 foto penuh rasio 3:2 DSLR dengan maskot Gobi The Guardian dan kristal elemen di tepian frame.',
    printFormat: '4R Landscape',
    badge: 'Edisi Maskot',
  },
  3: {
    id: 3,
    name: 'Royal Quad Landscape (2x2)',
    category: '4-Cut Landscape',
    orientation: 'landscape',
    photosRequired: 4,
    description: '4 foto rasio 3:2 dalam grid 2x2 landscape pada kertas 4R. Cocok untuk banyak pose tanpa memotong pinggir.',
    printFormat: '4R Grid Landscape',
    badge: '4 Pose Grup',
  },
  4: {
    id: 4,
    name: 'Twin Strips (2x6 Cut)',
    category: 'Dual Shareable',
    orientation: 'portrait',
    photosRequired: 3,
    description: 'Format 4R portrait berisi 2 strip 2x6 inci berdampingan dengan garis potong tengah untuk dibagi berdua.',
    printFormat: '4R Dual Strip',
    badge: 'Strip Berdua',
  },
};

interface TemplateRendererProps {
  templateId: number;
  images: (string | null | undefined)[];
  onSlotClick?: (index: number) => void;
}

const PhotoSlot = ({
  src,
  index,
  onSlotClick,
  borderClass = 'border-amber-400/45',
  roundedClass = 'rounded-xl',
  compact = false,
}: {
  src?: string | null;
  index: number;
  onSlotClick?: (index: number) => void;
  borderClass?: string;
  roundedClass?: string;
  compact?: boolean;
}) => (
  <div
    onClick={() => onSlotClick?.(index)}
    className={`relative w-full h-full min-h-0 bg-[#0c0f1c] ${roundedClass} overflow-hidden border ${borderClass} flex items-center justify-center group ${
      onSlotClick ? 'cursor-pointer' : ''
    }`}
  >
    {src ? (
      <>
        <img src={src} className="w-full h-full object-cover" alt={`Slot ${index + 1}`} />
        {onSlotClick && (
          <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-500/90 text-white text-xs font-bold shadow">
              <X className="w-3.5 h-3.5" /> Ganti / Hapus
            </span>
          </div>
        )}
      </>
    ) : (
      <div className="w-full h-full flex flex-col items-center justify-center text-slate-400/70 p-2 text-center">
        <ImagePlus className={`${compact ? 'w-5 h-5' : 'w-8 h-8'} mb-1.5 text-amber-400/60`} />
        <span className={`${compact ? 'text-[10px]' : 'text-xs'} font-semibold tracking-wider uppercase text-amber-200/70`}>
          Slot Foto {index + 1}
        </span>
      </div>
    )}
  </div>
);

export const TemplateRenderer = forwardRef<HTMLDivElement, TemplateRendererProps>(
  ({ templateId, images, onSlotClick }, ref) => {
    // TEMPLATE 1: GRAND PATRIARCH LANDSCAPE (1 Full 3:2 Group Photo, 1800x1200 px @ 300 DPI)
    if (templateId === 1) {
      return (
        <div
          ref={ref}
          className="relative w-[900px] h-[600px] bg-[#080718] overflow-hidden flex flex-col justify-between text-white select-none shadow-2xl"
          style={{
            background: 'radial-gradient(circle at 50% 10%, #2a0852 0%, #0e0724 60%, #050410 100%)',
            padding: '24px 28px 20px 28px',
          }}
        >
          <div
            className="absolute inset-0 pointer-events-none opacity-30 mix-blend-screen bg-cover bg-center"
            style={{ backgroundImage: `url('/hmti_assets/4.  PATRI WINDOWS/Test4 (NO-BG).png')` }}
          />
          <div className="absolute inset-3 border-2 border-amber-400/40 rounded-2xl pointer-events-none z-10" />

          {/* Compact Header */}
          <div className="relative z-20 flex items-center justify-between pb-2 px-1">
            <div className="flex items-center gap-2.5">
              <img src="/hmti_assets/5. LOGO HMTI, POLIBATAM, FAIR/Polibatam Univ Logo (1).png" alt="Polibatam" className="h-6 object-contain" />
              <img src="/hmti_assets/5. LOGO HMTI, POLIBATAM, FAIR/Salinan HMTI.png" alt="HMTI" className="h-6 object-contain" />
              <img src="/hmti_assets/5. LOGO HMTI, POLIBATAM, FAIR/Logo PERMIKOMNAS.png" alt="Permikomnas" className="h-6 object-contain" />
            </div>
            <div className="text-right">
              <h1 className="text-lg font-bold tracking-[0.18em] text-amber-200 uppercase font-serif leading-none">
                HMTI FAIR 2026
              </h1>
              <p className="text-[8px] tracking-[0.22em] text-amber-300/85 font-medium uppercase mt-1">
                United Beyond Limits, Rise Beyond Infinity
              </p>
            </div>
          </div>

          {/* Main 3:2 Group Photo Area */}
          <div className="relative z-20 flex-1 min-h-0 my-1">
            <PhotoSlot src={images[0]} index={0} onSlotClick={onSlotClick} borderClass="border-2 border-amber-400/50" />
            <div className="absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-amber-400 pointer-events-none" />
            <div className="absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-amber-400 pointer-events-none" />
            <div className="absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-amber-400 pointer-events-none" />
            <div className="absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 border-amber-400 pointer-events-none" />
          </div>

          {/* Compact Footer */}
          <div className="relative z-20 pt-2 border-t border-amber-400/30 flex justify-between items-center text-[10px] text-amber-300 font-medium tracking-wider px-1">
            <span>POLLUX MALL BATAM CENTER</span>
            <div className="flex items-center gap-1.5">
              <img src="/hmti_assets/1. INFINITY STONE/Gemstone-03.png" alt="Gem" className="w-3.5 h-3.5 object-contain" />
              <span className="text-amber-200 font-bold">28–29 NOV 2026</span>
            </div>
            <span>#HMTIFAIR2026</span>
          </div>
        </div>
      );
    }

    // TEMPLATE 2: GOBI & CRYSTAL LANDSCAPE (1 Full 3:2 Group Photo, 1800x1200 px @ 300 DPI)
    if (templateId === 2) {
      return (
        <div
          ref={ref}
          className="relative w-[900px] h-[600px] bg-[#0c0618] overflow-hidden flex flex-col justify-between text-white select-none shadow-2xl"
          style={{
            background: 'linear-gradient(135deg, #22093d 0%, #110524 55%, #070312 100%)',
            padding: '24px 28px 20px 28px',
          }}
        >
          <div
            className="absolute inset-0 pointer-events-none opacity-25 mix-blend-screen bg-cover bg-center"
            style={{ backgroundImage: `url('/hmti_assets/4.  PATRI WINDOWS/Assekkk Patruy Glassuy 1-04.png')` }}
          />
          <div className="absolute inset-3 border-2 border-purple-400/40 rounded-2xl pointer-events-none z-10" />

          {/* Header with Gobi */}
          <div className="relative z-20 flex items-center justify-between pb-2 px-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-purple-900/60 border border-purple-400/60 flex items-center justify-center overflow-hidden">
                <img src="/hmti_assets/7. RANDOM STONE/gobi pose 2.png" alt="Mascot Gobi" className="w-9 h-9 object-contain" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white font-serif tracking-wide leading-none">
                  HMTI FAIR 2026
                </h1>
                <p className="text-[8.5px] text-amber-300 tracking-widest uppercase mt-1">
                  Gobi The Guardian • Pollux Mall Batam
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <img src="/hmti_assets/1. INFINITY STONE/Gemstone-03.png" alt="Amethyst" className="w-6 h-6 object-contain" />
              <img src="/hmti_assets/1. INFINITY STONE/gemstone green-03.png" alt="Emerald" className="w-6 h-6 object-contain" />
            </div>
          </div>

          {/* Main 3:2 Group Photo Area */}
          <div className="relative z-20 flex-1 min-h-0 my-1">
            <PhotoSlot src={images[0]} index={0} onSlotClick={onSlotClick} borderClass="border-2 border-purple-400/50" />
          </div>

          {/* Footer */}
          <div className="relative z-20 pt-2 border-t border-purple-400/30 flex justify-between items-center text-[10px] text-purple-200 font-medium px-1">
            <span>RISE BEYOND INFINITY</span>
            <div className="flex gap-2.5 items-center">
              <img src="/hmti_assets/5. LOGO HMTI, POLIBATAM, FAIR/Polibatam Univ Logo (1).png" alt="Polibatam" className="h-4 object-contain" />
              <img src="/hmti_assets/5. LOGO HMTI, POLIBATAM, FAIR/Salinan HMTI.png" alt="HMTI" className="h-4 object-contain" />
            </div>
            <span>28–29 NOVEMBER 2026</span>
          </div>
        </div>
      );
    }

    // TEMPLATE 3: ROYAL QUAD LANDSCAPE (2x2 Grid of 3:2 Shots, 1800x1200 px @ 300 DPI)
    if (templateId === 3) {
      return (
        <div
          ref={ref}
          className="relative w-[900px] h-[600px] bg-[#080718] overflow-hidden flex flex-col justify-between text-white select-none shadow-2xl"
          style={{
            background: 'radial-gradient(circle at 50% 10%, #2a0852 0%, #0e0724 60%, #050410 100%)',
            padding: '22px 28px 18px 28px',
          }}
        >
          <div
            className="absolute inset-0 pointer-events-none opacity-25 mix-blend-screen bg-cover bg-center"
            style={{ backgroundImage: `url('/hmti_assets/4.  PATRI WINDOWS/Test4 (NO-BG).png')` }}
          />
          <div className="absolute inset-3 border-2 border-amber-400/40 rounded-2xl pointer-events-none z-10" />

          {/* Compact Header */}
          <div className="relative z-20 flex items-center justify-between pb-1.5 px-1">
            <div className="flex items-center gap-2">
              <img src="/hmti_assets/5. LOGO HMTI, POLIBATAM, FAIR/Polibatam Univ Logo (1).png" alt="Polibatam" className="h-5 object-contain" />
              <img src="/hmti_assets/5. LOGO HMTI, POLIBATAM, FAIR/Salinan HMTI.png" alt="HMTI" className="h-5 object-contain" />
            </div>
            <h1 className="text-base font-bold tracking-[0.2em] text-amber-200 uppercase font-serif">
              HMTI FAIR 2026 • QUAD EDITION
            </h1>
            <span className="text-[9px] text-amber-300 font-semibold tracking-wider">POLLUX MALL BATAM</span>
          </div>

          {/* 2x2 Landscape Grid */}
          <div className="relative z-20 grid grid-cols-2 grid-rows-2 gap-2.5 flex-1 min-h-0 my-1">
            {[0, 1, 2, 3].map((i) => (
              <PhotoSlot key={i} src={images[i]} index={i} onSlotClick={onSlotClick} compact />
            ))}
          </div>

          {/* Footer */}
          <div className="relative z-20 pt-1.5 border-t border-amber-400/30 flex justify-between items-center text-[9.5px] text-amber-300 font-medium px-1">
            <span>UNITED BEYOND LIMITS, RISE BEYOND INFINITY</span>
            <span className="text-amber-200 font-bold">28–29 NOV 2026</span>
          </div>
        </div>
      );
    }

    // TEMPLATE 4: TWIN STRIPS (2x6 Cut Portrait 600x900 px)
    return (
      <div
        ref={ref}
        className="relative w-[600px] h-[900px] bg-[#070512] overflow-hidden flex text-white select-none shadow-2xl p-2.5"
      >
        {[0, 1].map((stripIndex) => (
          <div
            key={stripIndex}
            className={`relative w-1/2 h-full flex flex-col justify-between p-3.5 ${stripIndex === 0 ? 'border-r-2 border-dashed border-amber-400/50' : ''}`}
            style={{
              background: 'radial-gradient(circle at 50% 25%, #190e32 0%, #080614 85%)',
            }}
          >
            <div
              className="absolute inset-0 pointer-events-none opacity-20 mix-blend-screen bg-cover bg-center"
              style={{ backgroundImage: `url('/hmti_assets/4.  PATRI WINDOWS/Test3 (No-BG).png')` }}
            />

            <div className="relative z-10 text-center pt-1 pb-1">
              <div className="flex items-center justify-center gap-2 mb-1">
                <img src="/hmti_assets/5. LOGO HMTI, POLIBATAM, FAIR/Polibatam Univ Logo (1).png" alt="Polibatam" className="h-3.5 object-contain" />
                <img src="/hmti_assets/5. LOGO HMTI, POLIBATAM, FAIR/Salinan HMTI.png" alt="HMTI" className="h-3.5 object-contain" />
              </div>
              <h2 className="text-xs font-bold text-amber-200 font-serif tracking-wider">HMTI FAIR 2026</h2>
              <p className="text-[7px] text-slate-400 tracking-widest uppercase">POLLUX MALL BATAM</p>
            </div>

            <div className="relative z-10 flex flex-col gap-2.5 flex-1 min-h-0 my-1">
              {[0, 1, 2].map((i) => (
                <PhotoSlot
                  key={i}
                  src={images[i]}
                  index={i}
                  onSlotClick={stripIndex === 0 ? onSlotClick : undefined}
                  borderClass="border-amber-400/35"
                  roundedClass="rounded-lg"
                  compact
                />
              ))}
            </div>

            <div className="relative z-10 text-center text-[7.5px] text-amber-300 font-medium border-t border-amber-400/25 pt-1.5 flex justify-between items-center">
              <span>★ BEYOND LIMITS ★</span>
              <span>2026</span>
            </div>
          </div>
        ))}

        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-amber-400 text-slate-950 p-1 rounded-full shadow-lg pointer-events-none z-30">
          <Scissors className="w-3.5 h-3.5" />
        </div>
      </div>
    );
  }
);

TemplateRenderer.displayName = 'TemplateRenderer';
