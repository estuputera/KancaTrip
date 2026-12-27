import { motion } from 'framer-motion';
import { ArrowUpRight, ImageIcon } from 'lucide-react';
import { useState } from 'react';
import { DEFAULT_GALLERY_ITEMS } from '../data/mockPackages';
import type { GalleryItemRecord, PackageRecord } from '../types/database';
import { sanitizeExternalUrl } from '../utils/format';
import { EASE_EDITORIAL, VIEWPORT_ONCE } from './MotionPrimitives';

interface DocumentaryShowcaseProps {
  galleryItems?: GalleryItemRecord[];
  docPackage?: PackageRecord;
  onBookPackage?: (pkg: PackageRecord) => void;
}

function SafeGalleryImage({
  url,
  alt,
  className,
}: {
  url: string | null | undefined;
  alt: string;
  className: string;
}) {
  const [failed, setFailed] = useState(false);
  const safeUrl = sanitizeExternalUrl(url);

  if (!safeUrl || failed) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-200/70 text-slate-500 p-6 text-center">
        <ImageIcon className="w-7 h-7 mb-2 opacity-60" />
        <p className="text-[12px] font-medium">Gambar dokumentasi belum tersedia</p>
      </div>
    );
  }

  return (
    <img
      src={safeUrl}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function DocumentaryShowcase({
  galleryItems,
  docPackage,
  onBookPackage,
}: DocumentaryShowcaseProps) {
  const items =
    galleryItems && galleryItems.length >= 3 ? galleryItems.slice(0, 3) : DEFAULT_GALLERY_ITEMS.slice(0, 3);
  const [primary, second, third] = items;

  return (
    <section id="dokumentasi" className="py-24 sm:py-28 bg-white">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end pb-10 border-b border-slate-200">
          <div className="lg:col-span-7">
            <p className="text-[13px] font-semibold text-[#0284c7] mb-2.5">
              Oleh Kanca Visual · Dokumentasi Sinematik
            </p>
            <div className="overflow-hidden">
              <motion.h2
                initial={{ y: '100%' }}
                whileInView={{ y: '0%' }}
                viewport={VIEWPORT_ONCE}
                transition={{ duration: 0.75, ease: EASE_EDITORIAL }}
                className="font-editorial font-extrabold text-[34px] sm:text-[46px] leading-[1.06] tracking-[-0.035em] text-[#0f172a] [text-wrap:balance]"
              >
                Setiap Langkah Dirangkai Menjadi Cerita Visual
              </motion.h2>
            </div>
          </div>

          <div className="lg:col-span-5 lg:pl-4">
            <p className="text-[15px] sm:text-[16px] leading-[1.65] text-slate-600">
              Lahir dari ekosistem kreatif Kanca Visual, setiap frame di Gunung Prau kami kurasi
              dengan warna natural-sinematik—memadukan kabut biru pagi, cahaya keemasan, dan momen
              jujur selama pendakian.
            </p>
            {docPackage && onBookPackage && (
              <motion.button
                type="button"
                onClick={() => onBookPackage(docPackage)}
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.96 }}
                className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0f172a] text-white text-[14px] font-semibold cursor-pointer hover:bg-black transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
              >
                <span>Pesan Add-on Dokumentasi</span>
                <ArrowUpRight className="w-4 h-4" strokeWidth={2.2} />
              </motion.button>
            )}
          </div>
        </div>

        {/* Asymmetric Bento Gallery */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <motion.figure
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: 0.75, ease: EASE_EDITORIAL }}
            className="lg:col-span-7 flex flex-col group"
          >
            <div className="relative aspect-[4/3] lg:h-full lg:min-h-[440px] rounded-2xl overflow-hidden bg-slate-100">
              <SafeGalleryImage
                url={primary.image_url}
                alt={primary.caption || primary.title}
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
            </div>
            <figcaption className="mt-3.5 flex items-center justify-between text-[13px] font-medium text-slate-600">
              <span className="text-[#0f172a] font-semibold">01. {primary.title}</span>
              <span className="tabular-nums text-[#0284c7] font-semibold">
                {primary.photographer_credit || 'Kanca Visual'}
              </span>
            </figcaption>
          </motion.figure>

          <div className="lg:col-span-5 flex flex-col gap-6">
            <motion.figure
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: 0.75, delay: 0.08, ease: EASE_EDITORIAL }}
              className="flex flex-col flex-1 group"
            >
              <div className="relative aspect-[16/10] flex-1 rounded-2xl overflow-hidden bg-slate-100">
                <SafeGalleryImage
                  url={second.image_url}
                  alt={second.caption || second.title}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
              </div>
              <figcaption className="mt-3 flex items-center justify-between text-[13px] font-medium text-slate-600">
                <span className="text-[#0f172a] font-semibold">02. {second.title}</span>
                <span className="tabular-nums text-slate-500">
                  {second.photographer_credit || 'Kanca Visual'}
                </span>
              </figcaption>
            </motion.figure>

            <motion.figure
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: 0.75, delay: 0.14, ease: EASE_EDITORIAL }}
              className="flex flex-col flex-1 group"
            >
              <div className="relative aspect-[16/10] flex-1 rounded-2xl overflow-hidden bg-slate-100">
                <SafeGalleryImage
                  url={third.image_url}
                  alt={third.caption || third.title}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
              </div>
              <figcaption className="mt-3 flex items-center justify-between text-[13px] font-medium text-slate-600">
                <span className="text-[#0f172a] font-semibold">03. {third.title}</span>
                <span className="tabular-nums text-slate-500">
                  {third.photographer_credit || 'Kanca Visual'}
                </span>
              </figcaption>
            </motion.figure>
          </div>
        </div>
      </div>
    </section>
  );
}
