import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { PackageRecord } from '../types/database';
import { formatRupiah, getCategoryLabel, sanitizeExternalUrl } from '../utils/format';
import { EASE_EDITORIAL } from './MotionPrimitives';
import { EditorialSvgVisual } from './PackageCard';

interface PackageDetailModalProps {
  pkg: PackageRecord | null;
  onClose: () => void;
  onBookPackage: (pkg: PackageRecord) => void;
}

export function PackageDetailModal({
  pkg,
  onClose,
  onBookPackage,
}: PackageDetailModalProps) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [pkg?.id]);

  useEffect(() => {
    if (!pkg) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [pkg, onClose]);

  const handleConfirm = () => {
    if (!pkg) return;
    onBookPackage(pkg);
    onClose();
  };

  const safeImageUrl = sanitizeExternalUrl(pkg?.image_url);

  return (
    <AnimatePresence>
      {pkg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Detail ${pkg.name}`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#071929]/65 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ duration: 0.36, ease: EASE_EDITORIAL }}
            className="relative z-10 w-full max-w-[780px] max-h-[90vh] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Top media */}
            <div className="relative h-52 sm:h-64 shrink-0 bg-slate-100">
              {safeImageUrl && !imageFailed ? (
                <img
                  src={safeImageUrl}
                  alt={pkg.name}
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <EditorialSvgVisual variant={pkg.svg_variant || 'gear'} title={pkg.name} />
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#071929]/75 via-[#071929]/20 to-transparent"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup detail paket"
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/95 text-[#0f172a] inline-flex items-center justify-center shadow-md hover:bg-white cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={2.4} />
              </button>
              <div className="absolute bottom-5 left-6 right-6 text-white">
                <p className="text-[12px] font-semibold text-[#38bdf8]">
                  {getCategoryLabel(pkg.category)}
                  {pkg.duration_label ? ` · ${pkg.duration_label}` : ''}
                </p>
                <h2 className="mt-1 font-editorial font-extrabold text-[24px] sm:text-[30px] leading-[1.12] tracking-[-0.03em]">
                  {pkg.name}
                </h2>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <p className="text-[15px] leading-[1.65] text-slate-600">
                {pkg.description}
              </p>

              {/* Highlights */}
              {pkg.highlights && pkg.highlights.length > 0 && (
                <div className="grid grid-cols-3 gap-4 py-4 border-y border-slate-200/80">
                  {pkg.highlights.map((h) => (
                    <div key={h.label}>
                      <p className="text-[11px] font-medium text-slate-500">{h.label}</p>
                      <p className="mt-0.5 text-[14px] sm:text-[15px] font-bold text-[#0f172a] tabular-nums">
                        {h.value}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Inclusions */}
              <div>
                <h3 className="font-sans text-[13px] font-bold text-[#0f172a] mb-3">
                  Fasilitas Termasuk
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[13px] text-slate-700">
                  {pkg.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check
                        className="w-4 h-4 mt-[1px] text-[#0284c7] shrink-0"
                        strokeWidth={2.5}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Itinerary */}
              {pkg.itinerary && pkg.itinerary.length > 0 && (
                <div className="pt-4 border-t border-slate-200/80">
                  <h3 className="font-sans text-[13px] font-bold text-[#0f172a] mb-3">
                    Ringkasan Itinerary
                  </h3>
                  <ol className="space-y-2.5">
                    {pkg.itinerary.map((step) => (
                      <li
                        key={step.time}
                        className="flex items-baseline gap-4 text-[13px]"
                      >
                        <span className="w-12 shrink-0 font-bold text-[#0284c7] tabular-nums">
                          {step.time}
                        </span>
                        <span className="text-slate-700 leading-[1.5]">
                          {step.activity}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>

            {/* Footer Action Bar */}
            <div className="px-6 py-4 bg-[#f8fafc] border-t border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
              <div>
                <p className="text-[11px] font-medium text-slate-500">
                  Harga satuan · Min. {pkg.min_participants} – Maks. {pkg.max_participants} {pkg.unit_label}
                </p>
                <p className="text-[20px] font-extrabold text-[#0f172a] tabular-nums leading-tight">
                  {formatRupiah(pkg.price)}
                  <span className="text-[13px] font-medium text-slate-500">
                    {' '}/ {pkg.unit_label}
                  </span>
                </p>
              </div>

              <motion.button
                type="button"
                onClick={handleConfirm}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#0f172a] text-white text-[14px] font-semibold hover:bg-black transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Lanjutkan Pemesanan</span>
                <ArrowRight className="w-4 h-4" strokeWidth={2.4} />
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
