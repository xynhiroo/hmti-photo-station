import { useState, useRef, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../context/AuthContext';
import {
  Download,
  X,
  Layout,
  QrCode,
  Copy,
  Check,
  ExternalLink,
  Printer,
  Maximize,
  Minimize,
  RotateCcw,
  RefreshCw,
  FolderOpen,
  Upload,
  Sparkles,
  Share2,
  Trash2,
  Cloud,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { TemplateRenderer, TEMPLATES } from '../components/TemplateRenderer';
import * as htmlToImage from 'html-to-image';
import { QRCodeSVG } from 'qrcode.react';

interface IncomingFile {
  name: string;
  url: string;
  modified_at: number;
}

interface SavedShareData {
  photoId: number | string;
  driveUrl: string | null;
  sessionName: string | null;
  driveError: string | null;
  imageUrl: string;
  copies: number;
}

interface DriveStatus {
  configured: boolean;
  connected: boolean;
  email: string | null;
  next_session: string;
  shared_day?: number;
  shared_folder_url?: string | null;
}

const Photobooth = () => {
  const [searchParams] = useSearchParams();
  const initialTemplateId = parseInt(searchParams.get('template') || '1');
  const [selectedTemplateId, setSelectedTemplateId] = useState(
    TEMPLATES[initialTemplateId] ? initialTemplateId : 1
  );
  const currentTemplate = TEMPLATES[selectedTemplateId] || TEMPLATES[1];
  const requiredPhotos = currentTemplate.photosRequired;

  // Slots state: fixed length matching requiredPhotos
  const [slotImages, setSlotImages] = useState<(string | null)[]>(
    Array(requiredPhotos).fill(null)
  );

  // Watch-folder & Manual Dropped files
  const [incomingFiles, setIncomingFiles] = useState<IncomingFile[]>([]);
  const [watchFolderPath, setWatchFolderPath] = useState('C:\\Photobooth_Incoming');
  const [watchConnected, setWatchConnected] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [manualFiles, setManualFiles] = useState<{ name: string; url: string }[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  // Operator Print & Kiosk State
  const [copies, setCopies] = useState<number>(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // QR Code & Google Drive Auto-Upload State
  const [savedShareData, setSavedShareData] = useState<SavedShareData | null>(null);
  const [driveOverrideUrl, setDriveOverrideUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [driveStatus, setDriveStatus] = useState<DriveStatus>({
    configured: false,
    connected: false,
    email: null,
    next_session: 'HMTI_Fair_0001',
    shared_day: 1,
    shared_folder_url: null,
  });
  const [copiedSharedLink, setCopiedSharedLink] = useState(false);

  const fetchDriveStatus = useCallback(async () => {
    try {
      const res = await api.get('/drive/status');
      if (res.data) setDriveStatus(res.data);
    } catch {
      // silent if backend offline
    }
  }, []);

  useEffect(() => {
    fetchDriveStatus();
    window.addEventListener('focus', fetchDriveStatus);
    return () => window.removeEventListener('focus', fetchDriveStatus);
  }, [fetchDriveStatus]);

  const templateRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const manualUrlsRef = useRef<string[]>([]);

  // Reset slots cleanly when template changes
  const handleSelectTemplate = (id: number) => {
    const nextRequired = TEMPLATES[id]?.photosRequired || 1;
    setSelectedTemplateId(id);
    setSlotImages((prev) => {
      const next = Array(nextRequired).fill(null);
      for (let i = 0; i < Math.min(prev.length, nextRequired); i++) {
        next[i] = prev[i];
      }
      return next;
    });
  };

  // Fetch watch-folder images
  const fetchIncoming = useCallback(async (manual = false) => {
    if (manual) setIsRefreshing(true);
    try {
      const res = await api.get('/incoming-photos');
      if (res.data?.folder) setWatchFolderPath(res.data.folder);
      setIncomingFiles(res.data?.files || []);
      setWatchConnected(true);
    } catch {
      setWatchConnected(false);
    } finally {
      if (manual) setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchIncoming();
    const timer = setInterval(() => {
      if (!savedShareData) {
        fetchIncoming(false);
      }
    }, 2000);
    return () => clearInterval(timer);
  }, [fetchIncoming, savedShareData]);

  // Revoke manual object URLs on unmount
  useEffect(() => {
    return () => {
      manualUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  // Assign a photo into the next empty slot (or replace slot 0 if 1-photo frame)
  const assignPhotoToSlot = useCallback(
    (url: string) => {
      setSlotImages((prev) => {
        const next = [...prev];
        const emptyIdx = next.findIndex((item) => !item);
        if (emptyIdx !== -1) {
          next[emptyIdx] = url;
        } else {
          // If all slots full, replace the last slot (or slot 0 for 1-photo frame)
          next[next.length === 1 ? 0 : next.length - 1] = url;
        }
        return next;
      });
    },
    []
  );

  const handleSlotClick = (index: number) => {
    setSlotImages((prev) => {
      if (!prev[index]) return prev;
      const next = [...prev];
      next[index] = null;
      return next;
    });
  };

  const handleClearSession = () => {
    setSlotImages(Array(requiredPhotos).fill(null));
    setSavedShareData(null);
    setDriveOverrideUrl('');
  };

  // Drag & Drop / File Input Handler
  const handleFilesAdded = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const validFiles = Array.from(fileList).filter((f) =>
      /\.(jpe?g|png|webp)$/i.test(f.name) || f.type.startsWith('image/')
    );
    if (validFiles.length === 0) return;

    const created = validFiles.map((file) => {
      const url = URL.createObjectURL(file);
      manualUrlsRef.current.push(url);
      return { name: file.name, url };
    });

    setManualFiles((prev) => [...created, ...prev].slice(0, 24));
    created.forEach((item) => assignPhotoToSlot(item.url));
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const filledCount = slotImages.filter(Boolean).length;
  const isReadyToPrint = filledCount === requiredPhotos;

  const generateFinalImage = async (): Promise<string | null> => {
    if (!templateRef.current) return null;
    try {
      await new Promise((resolve) => setTimeout(resolve, 250));
      return await htmlToImage.toJpeg(templateRef.current, {
        quality: 0.95,
        pixelRatio: 2,
      });
    } catch (error) {
      console.error('Error generating 300 DPI composite', error);
      return null;
    }
  };

  const downloadLocal = async (preRendered?: string | null) => {
    if (!isReadyToPrint) return;
    setIsProcessing(true);
    const compositeImage = preRendered || (await generateFinalImage());
    setIsProcessing(false);

    if (compositeImage) {
      const link = document.createElement('a');
      link.href = compositeImage;
      const fileName = currentTemplate.name.replace(/\s+/g, '-').toLowerCase();
      link.download = `hmti-fair-${fileName}-${Date.now()}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handlePrintAndSave = useCallback(async () => {
    if (!isReadyToPrint || isProcessing) {
      if (!isReadyToPrint) {
        alert(`Lengkapi ${requiredPhotos} slot foto terlebih dahulu.`);
      }
      return;
    }

    setIsProcessing(true);
    try {
      const compositeImage = await generateFinalImage();
      if (!compositeImage) throw new Error('Gagal merender kanvas 300 DPI');

      const rawFiles = slotImages
        .map((url) => incomingFiles.find((f) => f.url === url)?.name)
        .filter((name): name is string => Boolean(name));

      const response = await api.post('/photos/print-queue', {
        image: compositeImage,
        copies,
        filters: [`Template:${currentTemplate.name}`],
        raw_files: rawFiles,
      });

      const photo = response.data?.photo;

      setSavedShareData({
        photoId: photo?.id || Date.now(),
        driveUrl: response.data?.drive_url || null,
        sessionName: response.data?.session_name || null,
        driveError: response.data?.drive_error || null,
        imageUrl: compositeImage,
        copies,
      });
      setDriveOverrideUrl('');
      fetchDriveStatus();
    } catch (error) {
      console.error('Gagal mengirim ke antrean printer', error);
      const fallbackImage = await generateFinalImage();
      await downloadLocal(fallbackImage);
      alert('Backend/Printer tidak terhubung. Foto otomatis diunduh ke laptop sebagai cadangan!');
    } finally {
      setIsProcessing(false);
    }
  }, [copies, currentTemplate.name, fetchDriveStatus, incomingFiles, isProcessing, isReadyToPrint, requiredPhotos, slotImages]);

  const handleReprintLast = async () => {
    if (!confirm('Kirim ulang foto terakhir ke printer?')) return;
    try {
      const res = await api.post('/photos/reprint-last');
      alert(res.data.message || 'Foto terakhir berhasil dikirim ulang ke antrean printer!');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      alert(msg || 'Gagal mengirim ulang foto terakhir.');
    }
  };

  // Operator Keyboard Shortcuts: Ctrl+Enter to Print, Esc to Close Modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && savedShareData) {
        setSavedShareData(null);
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !savedShareData && isReadyToPrint && !isProcessing) {
        e.preventDefault();
        handlePrintAndSave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePrintAndSave, isProcessing, isReadyToPrint, savedShareData]);

  const activeQrUrl = driveOverrideUrl.trim() || savedShareData?.driveUrl || '';
  const isLandscape = currentTemplate.orientation === 'landscape';

  return (
    <div className="max-w-7xl mx-auto pb-10 select-none">
      {/* Top Operator Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-white/[0.08]">
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                watchConnected ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">
              {watchConnected
                ? `Watch-Folder Aktif: ${watchFolderPath}`
                : 'Mode Manual (Backend Watch-Folder Belum Terhubung)'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white font-serif mt-0.5">
            Meja Operator • {currentTemplate.name}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {driveStatus.connected ? (
            <>
              <span
                className="px-3 py-2 rounded-xl bg-emerald-400/15 border border-emerald-400/30 text-emerald-300 text-xs font-semibold flex items-center gap-1.5"
                title={`Terhubung ke ${driveStatus.email || 'Google Drive'}`}
              >
                <Cloud className="w-3.5 h-3.5" />
                <span>Drive: {driveStatus.next_session}</span>
              </span>

              {driveStatus.shared_folder_url && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(driveStatus.shared_folder_url || '');
                    setCopiedSharedLink(true);
                    setTimeout(() => setCopiedSharedLink(false), 2500);
                  }}
                  className="btn-tactile px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-400/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  title="Salin link Google Drive Foto Bersama (mentah) untuk dibagikan ke grup WA"
                >
                  {copiedSharedLink ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedSharedLink
                      ? 'Link Foto Bersama Disalin!'
                      : `Link Foto Bersama Day ${driveStatus.shared_day || 1}`}
                  </span>
                </button>
              )}
            </>
          ) : driveStatus.configured ? (
            <button
              type="button"
              onClick={() => window.open('http://127.0.0.1:8000/api/drive/auth', '_blank')}
              className="btn-tactile px-3.5 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border border-amber-400/40 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              title="Login 1 kali dengan akun Google HMTI Fair untuk auto-upload Drive"
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>Hubungkan Google Drive</span>
            </button>
          ) : (
            <span
              className="px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-slate-400 text-xs font-medium flex items-center gap-1.5"
              title="Isi GOOGLE_DRIVE_CLIENT_ID & SECRET di backend/.env"
            >
              <Cloud className="w-3.5 h-3.5 text-slate-500" />
              <span>Drive Belum Diatur</span>
            </span>
          )}

          <button
            type="button"
            onClick={handleClearSession}
            className="btn-tactile px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-white/10 text-xs font-semibold flex items-center gap-1.5"
            title="Kosongkan semua slot foto untuk pengunjung berikutnya"
          >
            <Trash2 className="w-3.5 h-3.5 text-slate-400" />
            <span>Sesi Baru</span>
          </button>

          <button
            type="button"
            onClick={handleReprintLast}
            className="btn-tactile px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-white/10 text-xs font-semibold flex items-center gap-1.5"
            title="Cetak ulang foto sesi terakhir"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
            <span>Reprint Terakhir</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="btn-tactile px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-white/10 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Keluar Kiosk' : 'Mode Kiosk'}</span>
          </button>
        </div>
      </div>

      {/* Split-Screen Operator Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT: Live 4R Frame Canvas & Print Controls (7 Cols) */}
        <div className="xl:col-span-7 space-y-4">
          <div className="surface-card p-4 sm:p-6 rounded-3xl border border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-white/10">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>
                  Kanvas 4R ({isLandscape ? '1800×1200 px' : '1200×1800 px'} • 300 DPI)
                </span>
              </div>
              <span className="text-xs font-bold text-amber-300">
                {filledCount} / {requiredPhotos} Slot Terisi
              </span>
            </div>

            {/* Responsive Scaled Canvas Container */}
            <div className="w-full bg-[#05060b] rounded-2xl border border-white/5 flex items-center justify-center overflow-hidden p-4 min-h-[340px] sm:min-h-[430px]">
              <div
                className={`transform origin-center shadow-2xl shrink-0 ${
                  isLandscape
                    ? 'scale-[0.34] sm:scale-[0.52] md:scale-[0.62] lg:scale-[0.68]'
                    : 'scale-[0.36] sm:scale-[0.46]'
                }`}
                style={{
                  width: isLandscape ? '900px' : '600px',
                  height: isLandscape ? '600px' : '900px',
                  margin: isLandscape ? '-140px -220px' : '-220px -150px',
                }}
              >
                <TemplateRenderer
                  ref={templateRef}
                  templateId={selectedTemplateId}
                  images={slotImages}
                  onSlotClick={handleSlotClick}
                />
              </div>
            </div>

            {/* Action & Print Bar */}
            <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
              {/* Copies Counter */}
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-semibold text-slate-300">Cetak:</span>
                <div className="flex bg-slate-900 border border-white/15 p-1 rounded-xl">
                  {[1, 2].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setCopies(num)}
                      className={`btn-tactile px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        copies === num
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {num} Lembar
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => downloadLocal()}
                  disabled={!isReadyToPrint || isProcessing}
                  className="btn-tactile px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-white/10 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40"
                >
                  <Download className="w-4 h-4" />
                  <span>Simpan JPG</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintAndSave}
                  disabled={!isReadyToPrint || isProcessing}
                  className="btn-tactile px-6 py-3 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm shadow-lg flex items-center gap-2 cursor-pointer disabled:opacity-40"
                  title="Pintasan keyboard: Ctrl + Enter"
                >
                  <Printer className="w-4 h-4 text-slate-950" />
                  <span>
                    {isProcessing
                      ? 'Memproses Cetak...'
                      : `Cetak (${copies} Lbr) & Tampilkan QR`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Frame Picker + Incoming DSLR Watch-Folder + Drag & Drop (5 Cols) */}
        <div className="xl:col-span-5 space-y-5">
          {/* 1. Template Selector */}
          <div className="surface-card p-4 sm:p-5 rounded-3xl border border-white/10">
            <div className="flex items-center gap-2 mb-3 text-xs font-bold uppercase tracking-wider text-slate-300">
              <Layout className="w-4 h-4 text-amber-400" />
              <span>1. Pilih Frame 4R</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {Object.values(TEMPLATES).map((tmpl) => (
                <button
                  key={tmpl.id}
                  type="button"
                  onClick={() => handleSelectTemplate(tmpl.id)}
                  className={`btn-tactile p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    selectedTemplateId === tmpl.id
                      ? 'bg-amber-400/15 border-amber-400 text-white'
                      : 'bg-slate-900/60 border-white/10 text-slate-300 hover:bg-slate-900'
                  }`}
                >
                  <div className="text-xs font-bold font-serif truncate">{tmpl.name}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {tmpl.photosRequired} Foto • {tmpl.orientation === 'landscape' ? 'Landscape' : 'Portrait'}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* 2. Drag & Drop / File Picker Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFilesAdded(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`surface-card p-5 rounded-3xl border-2 border-dashed transition-colors cursor-pointer text-center ${
              isDragging
                ? 'border-amber-400 bg-amber-400/10'
                : 'border-white/15 hover:border-amber-400/50 bg-slate-900/40'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => handleFilesAdded(e.target.files)}
            />
            <Upload className="w-6 h-6 text-amber-400 mx-auto mb-2" />
            <div className="text-xs font-bold text-white">
              Tarik & Lepas Foto DSLR ke Sini (atau Klik)
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Cadangan cepat jika tidak memakai folder tethering otomatis
            </p>
          </div>

          {/* 3. Incoming Photos Feed (Watch-Folder + Manual Drops) */}
          <div className="surface-card p-4 sm:p-5 rounded-3xl border border-white/10">
            <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-white/10">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                <FolderOpen className="w-4 h-4 text-amber-400" />
                <span>2. Foto Masuk Kamera</span>
              </div>
              <button
                type="button"
                onClick={() => fetchIncoming(true)}
                className="btn-tactile px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/10 text-[11px] text-slate-300 flex items-center gap-1"
              >
                <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>Segarkan</span>
              </button>
            </div>

            {incomingFiles.length === 0 && manualFiles.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400 space-y-1">
                <p className="font-medium text-slate-300">Belum ada foto masuk.</p>
                <p>
                  Arahkan <strong>Sony Imaging Edge (Remote)</strong> / software tethering ke{' '}
                  <code className="text-amber-300 bg-slate-900 px-1.5 py-0.5 rounded">
                    {watchFolderPath}
                  </code>{' '}
                  atau tarik foto di kotak atas.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2 max-h-[340px] overflow-y-auto pr-1">
                {[...manualFiles, ...incomingFiles].map((item, idx) => {
                  const isUsed = slotImages.includes(item.url);
                  return (
                    <button
                      key={`${item.url}-${idx}`}
                      type="button"
                      onClick={() => assignPhotoToSlot(item.url)}
                      className={`relative aspect-[3/2] rounded-xl overflow-hidden border transition-all cursor-pointer group ${
                        isUsed
                          ? 'border-amber-400 ring-2 ring-amber-400/40'
                          : 'border-white/10 hover:border-amber-400/60'
                      }`}
                      title={`Klik untuk masukkan ${item.name} ke frame`}
                    >
                      <img
                        src={item.url}
                        alt={item.name}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-150"
                      />
                      {isUsed && (
                        <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modular QR Code & Print Success Dialog */}
      <AnimatePresence>
        {savedShareData && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
            style={{ overscrollBehavior: 'contain' }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.18 }}
              className="surface-card p-6 sm:p-8 rounded-3xl max-w-xl w-full border border-amber-400/40 shadow-2xl relative"
              aria-labelledby="modal-title"
            >
              <button
                type="button"
                onClick={() => setSavedShareData(null)}
                className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                title="Tutup (Esc)"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="text-center mb-5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/20 text-emerald-300 text-xs font-bold mb-2">
                  <Printer className="w-3.5 h-3.5" />
                  <span>Dikirim ke Antrean Cetak ({savedShareData.copies} Lembar)</span>
                </div>
                <h3 id="modal-title" className="text-2xl font-bold text-white font-serif">
                  Scan QR untuk Unduh Foto
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
                <div className="flex flex-col items-center">
                  {activeQrUrl ? (
                    <>
                      <div className="p-3.5 bg-white rounded-2xl shadow-xl border-2 border-amber-400/60">
                        <QRCodeSVG value={activeQrUrl} size={180} level="H" includeMargin={false} />
                      </div>
                      <span className="text-[11px] font-semibold text-amber-300 mt-2.5 flex items-center gap-1 text-center">
                        <QrCode className="w-3.5 h-3.5 shrink-0" />
                        {savedShareData.sessionName && !driveOverrideUrl.trim()
                          ? `Folder Drive: ${savedShareData.sessionName}`
                          : 'Scan QR Google Drive'}
                      </span>
                    </>
                  ) : (
                    <div className="w-48 h-48 rounded-2xl bg-slate-900 border border-dashed border-white/20 flex flex-col items-center justify-center p-4 text-center gap-2">
                      <Cloud className="w-8 h-8 text-slate-500" />
                      <span className="text-xs font-semibold text-slate-300">QR Drive Belum Tersedia</span>
                      <span className="text-[11px] text-slate-400 leading-snug">
                        {savedShareData.driveError
                          ? `Upload gagal: ${savedShareData.driveError}`
                          : 'Hubungkan Google Drive atau tempel link folder Drive di samping.'}
                      </span>
                    </div>
                  )}
                </div>

                <div className="space-y-3.5">
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">
                      Link Google Drive Sesi {savedShareData.driveUrl ? '(Opsional Ganti)' : ''}
                    </label>
                    <input
                      type="url"
                      value={driveOverrideUrl}
                      onChange={(e) => setDriveOverrideUrl(e.target.value)}
                      placeholder="https://drive.google.com/drive/folders/..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">
                      {savedShareData.driveUrl
                        ? `Otomatis terupload ke ${savedShareData.sessionName} (foto mentah + frame).`
                        : 'Tempel link folder Drive manual jika belum terhubung ke Google Drive API.'}
                    </p>
                  </div>

                  {activeQrUrl && (
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1">
                        Tautan Google Drive Aktif
                      </label>
                      <div className="flex items-center gap-2 bg-slate-900 border border-white/15 rounded-xl p-1.5 pl-3">
                        <span className="text-xs text-slate-300 truncate select-all">{activeQrUrl}</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(activeQrUrl);
                            setCopied(true);
                            setTimeout(() => setCopied(false), 2000);
                          }}
                          className="btn-tactile px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-lg text-xs font-bold flex items-center gap-1 shrink-0"
                        >
                          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          {copied ? 'Disalin' : 'Salin'}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col gap-2 pt-1">
                    {activeQrUrl && typeof navigator !== 'undefined' && 'share' in navigator && (
                      <button
                        type="button"
                        onClick={() =>
                          navigator
                            .share({ title: 'Foto HMTI Fair 2026', url: activeQrUrl })
                            .catch(() => {})
                        }
                        className="btn-tactile w-full py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 border border-white/10"
                      >
                        <Share2 className="w-3.5 h-3.5 text-amber-400" /> Bagikan Langsung
                      </button>
                    )}

                    {activeQrUrl && (
                      <a
                        href={activeQrUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full py-2 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 border border-white/10"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Buka Folder Drive
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={handleClearSession}
                      className="btn-tactile w-full py-3 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer mt-1"
                    >
                      Selesai & Mulai Sesi Berikutnya
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Photobooth;
