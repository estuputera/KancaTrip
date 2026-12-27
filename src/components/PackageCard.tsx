import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react';
import { useState } from 'react';
import type { PackageRecord } from '../types/database';
import { formatRupiah, getCategoryLabel, sanitizeExternalUrl } from '../utils/format';
import { EASE_EDITORIAL } from './MotionPrimitives';

interface PackageCardProps {
  pkg: PackageRecord;
  index: number;
  onBookPackage: (pkg: PackageRecord) => void;
  onSelectDetail: (pkg: PackageRecord) => void;
}

export function EditorialSvgVisual({
  variant,
  title,
}: {
  variant: 'porter' | 'gear';
  title: string;
}) {
  return (
    <div
      role="img"
      aria-label={title}
      className="relative w-full h-full flex flex-col justify-between p-6 bg-gradient-to-br from-[#0f172a] via-[#132f4c] to-[#071929] text-white overflow-hidden"
    >
      <svg
        viewBox="0 0 400 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
      >
        <path
          d="M-20 220C60 185 130 245 215 190C300 135 350 175 430 120"
          stroke="#38bdf8"
          strokeWidth="1.5"
        />
        <path
          d="M-20 248C75 215 150 265 240 212C325 162 360 198 430 152"
          stroke="#94a3b8"
          strokeWidth="1"
        />
        <path
          d="M-20 190C55 155 120 215 205 158C285 104 345 142 430 90"
          stroke="#f59e0b"
          strokeOpacity="0.6"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        <circle cx="322" cy="64" r="24" stroke="#f59e0b" strokeWidth="1.4" strokeOpacity="0.65" />
        <circle cx="322" cy="64" r="8" fill="#f59e0b" fillOpacity="0.45" />
      </svg>

      <div className="relative z-10 flex items-center justify-between text-[12px] font-semibold text-slate-200">
        <span>{variant === 'porter' ? 'Layanan Logistik' : 'Sewa Perlengkapan'}</span>
        <span className="tabular-nums text-[#38bdf8]">
          {variant === 'porter' ? 'Max 20 kg' : 'Comfort 5°C'}
        </span>
      </div>

      <div className="relative z-10 flex items-center justify-center my-auto">
        {variant === 'porter' ? (
          <svg
            width="92"
            height="92"
            viewBox="0 0 96 96"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="text-white"
          >
            <path
              d="M35 28V20C35 16.6863 37.6863 14 41 14H55C58.3137 14 61 16.6863 61 20V28"
              stroke="#38bdf8"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <rect
              x="24"
              y="28"
              width="48"
              height="52"
              rx="10"
              stroke="currentColor"
              strokeWidth="2.2"
            />
            <path d="M24 44H72" stroke="currentColor" strokeWidth="1.8" strokeOpacity="0.7" />
            <rect x="36" y="54" width="24" height="16" rx="3" stroke="#f59e0b" strokeWidth="2.2" />
            <path d="M48 28V44" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.7" />
          </svg>
        ) : (
          <svg
            width="92"
            height="92"
            viewBox="0 0 96 96"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="text-white"
          >
            <rect
              x="16"
              y="34"
              width="64"
              height="30"
              rx="15"
              stroke="currentColor"
              strokeWidth="2.2"
            />
            <ellipse cx="64" cy="49" rx="10" ry="15" stroke="#38bdf8" strokeWidth="2.2" />
            <ellipse cx="64" cy="49" rx="4.5" ry="7" fill="#f59e0b" fillOpacity="0.65" />
            <path d="M30 34V64" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.6" />
            <path d="M44 34V64" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.6" />
            <path
              d="M24 72H72"
              stroke="#38bdf8"
              strokeWidth="2"
              strokeOpacity="0.7"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>

      <div className="relative z-10 text-[12px] font-medium text-slate-300 flex items-center justify-between">
        <span>Kanca Trip Basecamp</span>
        <span className="text-white">Dieng · Wonosobo</span>
      </div>
    </div>
  );
}

export function PackageCard({ pkg, index, onBookPackage, onSelectDetail }: PackageCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const safeImageUrl = sanitizeExternalUrl(pkg.image_url);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10, scale: 0.98 }}
      whileHover={{ y: -4 }}
      transition={{
        duration: 0.34,
        delay: Math.min(index * 0.04, 0.16),
        ease: EASE_EDITORIAL,
      }}
      className="group flex flex-col bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_22px_40px_-18px_rgba(15,23,42,0.16)] hover:border-slate-300 transition-[box-shadow,border-color] duration-250"
    >
      {/* Clickable Visual Slot */}
      <button
        type="button"
        onClick={() => onSelectDetail(pkg)}
        aria-label={`Lihat detail ${pkg.name}`}
        className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0369a1]"
      >
        {safeImageUrl && !imageFailed ? (
          <img
            src={safeImageUrl}
            alt={pkg.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <EditorialSvgVisual variant={pkg.svg_variant || 'gear'} title={pkg.name} />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0f172a]/55 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-250"
        />
        <span className="absolute bottom-3.5 right-3.5 inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white text-[#0f172a] text-[12px] font-bold shadow-sm opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-250">
          <span>Lihat Detail</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </span>
      </button>

      {/* Content */}
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center gap-2 text-[12px] font-semibold text-[#0369a1] mb-2">
          <span>{getCategoryLabel(pkg.category)}</span>
          {pkg.duration_label && (
            <>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-[#334155] font-medium">{pkg.duration_label}</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelectDetail(pkg)}
          className="text-left cursor-pointer group/title focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0369a1] rounded-sm"
        >
          <h3 className="font-editorial font-bold text-[21px] leading-[1.2] tracking-[-0.025em] text-[#0f172a] group-hover/title:text-[#0369a1] transition-colors [text-wrap:balance]">
            {pkg.name}
          </h3>
        </button>

        <p className="mt-2.5 text-[14px] leading-[1.6] text-[#334155] line-clamp-2">
          {pkg.description}
        </p>

        {/* Highlights strip */}
        <ul className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-[13px] text-[#1e293b]">
          {pkg.features.slice(0, 3).map((feat) => (
            <li key={feat} className="flex items-start gap-2.5">
              <Check className="w-3.5 h-3.5 mt-[3px] text-[#0369a1] shrink-0" strokeWidth={2.6} />
              <span>{feat}</span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={() => onSelectDetail(pkg)}
          className="mt-3.5 self-start text-[12px] font-bold text-[#0f172a] hover:text-[#0369a1] inline-flex items-center gap-1 transition-colors cursor-pointer"
        >
          <span>Detail & fasilitas lengkap</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>

        {/* Price & Action */}
        <div className="mt-auto pt-5 flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold text-[#475569]">Mulai dari</p>
            <p className="text-[20px] font-extrabold text-[#0f172a] tabular-nums tracking-[-0.02em] leading-tight">
              {formatRupiah(pkg.price)}
              <span className="text-[12px] font-medium text-[#475569]">
                {' '}/ {pkg.unit_label}
              </span>
            </p>
          </div>

          <motion.button
            type="button"
            onClick={() => onBookPackage(pkg)}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.95 }}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0f172a] text-white hover:bg-black text-[13px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0369a1]"
          >
            <span>Pesan</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.6} />
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}
