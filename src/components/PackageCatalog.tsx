import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { FilterCategory, PackageRecord } from '../types/database';
import { EASE_EDITORIAL, VIEWPORT_ONCE } from './MotionPrimitives';
import { PackageCard } from './PackageCard';

interface PackageCatalogProps {
  packages: PackageRecord[];
  packagesSource: 'supabase' | 'preview';
  packagesError?: string | null;
  isLoading: boolean;
  onBookPackage: (pkg: PackageRecord) => void;
  onSelectDetail: (pkg: PackageRecord) => void;
}

const FILTER_TABS: Array<{ id: FilterCategory; label: string }> = [
  { id: 'semua', label: 'Semua' },
  { id: 'private_trip', label: 'Private Trip' },
  { id: 'open_trip', label: 'Open Trip' },
  { id: 'guide_addon', label: 'Guide & Add-ons' },
];

export function PackageCatalog({
  packages,
  packagesSource,
  packagesError,
  isLoading,
  onBookPackage,
  onSelectDetail,
}: PackageCatalogProps) {
  const [activeFilter, setActiveFilter] = useState<FilterCategory>('semua');

  const filteredPackages = useMemo(() => {
    if (activeFilter === 'semua') return packages;
    return packages.filter((pkg) => pkg.category === activeFilter);
  }, [packages, activeFilter]);

  return (
    <section id="paket" className="py-24 sm:py-28 bg-[#f8fafc] border-b border-slate-200/80">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        {/* Header & Animated Filter Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10 border-b border-slate-200">
          <div className="max-w-[640px]">
            <p className="text-[13px] font-semibold text-[#0284c7] mb-2.5">
              Katalog Layanan · Gunung Prau 2026
            </p>
            <div className="overflow-hidden">
              <motion.h2
                initial={{ y: '100%' }}
                whileInView={{ y: '0%' }}
                viewport={VIEWPORT_ONCE}
                transition={{ duration: 0.75, ease: EASE_EDITORIAL }}
                className="font-editorial font-extrabold text-[34px] sm:text-[46px] leading-[1.06] tracking-[-0.035em] text-[#0f172a] [text-wrap:balance]"
              >
                Pilih Paket Pendakian Terbaik Anda
              </motion.h2>
            </div>
            <p className="mt-4 text-[15px] sm:text-[16px] leading-[1.65] text-slate-600">
              Klik setiap kartu untuk melihat fasilitas lengkap dan itinerary, lalu lanjutkan ke
              formulir pemesanan untuk memilih jadwal serta add-on dokumentasi Kanca Visual.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter kategori paket"
            className="inline-flex flex-wrap items-center gap-1 p-1.5 rounded-full bg-white border border-slate-200 shadow-sm self-start lg:self-end"
          >
            {FILTER_TABS.map((tab) => {
              const isActive = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveFilter(tab.id)}
                  className={`relative px-4 sm:px-5 py-2 rounded-full text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] ${
                    isActive
                      ? 'text-white'
                      : 'text-slate-600 hover:text-[#0f172a]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activePackageFilter"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#0f172a] z-0"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Honest Preview-Mode Banner when Supabase is unconfigured or unreachable */}
        {!isLoading && packagesSource !== 'supabase' && (
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-amber-700" />
            <p>
              <strong>Mode Pratinjau Katalog:</strong>{' '}
              {packagesError ||
                'Katalog sementara menggunakan data pratinjau. Ketersediaan jadwal dan pemesanan langsung akan aktif setelah database Supabase terhubung.'}
            </p>
          </div>
        )}

        {/* Grid */}
        {isLoading ? (
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[0, 1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-slate-200/70" />
                <div className="p-6 space-y-3">
                  <div className="h-3 w-24 bg-slate-200 rounded" />
                  <div className="h-6 w-3/4 bg-slate-200 rounded" />
                  <div className="h-4 w-full bg-slate-100 rounded" />
                  <div className="h-4 w-5/6 bg-slate-100 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredPackages.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <p className="text-[15px] font-semibold text-[#0f172a]">
              Belum ada paket aktif untuk kategori ini.
            </p>
            <p className="mt-1.5 text-[13px] text-slate-600">
              Coba pilih kategori lain atau periksa kembali setelah Admin menambahkan paket baru.
            </p>
          </div>
        ) : (
          <motion.div
            layout
            className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
          >
            <AnimatePresence mode="popLayout">
              {filteredPackages.map((pkg, idx) => (
                <PackageCard
                  key={pkg.id}
                  pkg={pkg}
                  index={idx}
                  onBookPackage={onBookPackage}
                  onSelectDetail={onSelectDetail}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </section>
  );
}
