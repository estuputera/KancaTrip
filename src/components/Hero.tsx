import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { useRef, useState } from 'react';
import { HERO_IMAGE_URL } from '../data/mockPackages';
import type { AppRoute } from '../types/database';
import { EASE_EDITORIAL } from './MotionPrimitives';

interface HeroProps {
  onNavigate?: (route: AppRoute, hash?: string) => void;
}

const QUICK_HIGHLIGHTS = [
  { label: 'Ketinggian', value: '2.590 MDPL' },
  { label: 'Jalur Resmi', value: '4 Basecamp' },
  { label: 'Visual Partner', value: 'Kanca Visual' },
  { label: 'Keberangkatan', value: 'Sesuai Jadwal' },
];

export function Hero({ onNavigate }: HeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [imageFailed, setImageFailed] = useState(false);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  const parallaxY = useTransform(scrollYProgress, [0, 1], ['0%', '12%']);
  const imageScale = useTransform(scrollYProgress, [0, 1], [1, 1.05]);

  return (
    <section
      id="top"
      ref={sectionRef}
      className="relative min-h-[100svh] w-full overflow-hidden flex flex-col justify-between bg-[#071929] text-white"
    >
      {/* Background layer only: smooth scroll parallax + gentle Ken Burns */}
      <motion.div
        style={{ y: parallaxY, scale: imageScale }}
        className="absolute inset-0 w-full h-full pointer-events-none will-change-transform"
      >
        {!imageFailed ? (
          <img
            src={HERO_IMAGE_URL}
            alt="Pendaki memandang lautan awan dan siluet puncak kembar saat golden sunrise di Gunung Prau"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="w-full h-full object-cover object-[center_72%] sm:object-[center_68%] animate-ken-burns"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-b from-[#072638] via-[#0f172a] to-[#081724]" />
        )}
      </motion.div>

      {/* Balanced dark scrim ensuring >= 4.5:1 text contrast while keeping traveler clear */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#071929]/75 via-[#071929]/30 to-[#071929]/62 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_28%,rgba(7,25,41,0.52)_0%,rgba(7,25,41,0.1)_60%,rgba(7,25,41,0.22)_100%)] pointer-events-none"
      />

      {/* Top spacer for fixed navbar */}
      <div className="h-20 sm:h-24 shrink-0" aria-hidden="true" />

      {/* Upper-Center Editorial Copy (stationary on scroll for optimal reading comfort) */}
      <div className="relative z-10 mx-auto max-w-[960px] px-6 sm:px-8 pt-6 sm:pt-10 pb-36 sm:pb-44 lg:pb-52 text-center">
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
          className="text-[13px] sm:text-[14px] font-semibold tracking-[0.04em] text-[#fde68a] drop-shadow-[0_1px_10px_rgba(0,0,0,0.75)] mb-5"
        >
          Gunung Prau · Dieng, Wonosobo
        </motion.p>

        <div className="overflow-hidden py-1">
          <motion.h1
            initial={{ y: '108%' }}
            animate={{ y: '0%' }}
            transition={{ duration: 0.8, delay: 0.04, ease: EASE_EDITORIAL }}
            className="font-editorial font-extrabold text-[40px] sm:text-[60px] lg:text-[74px] leading-[1.0] tracking-[-0.04em] text-white drop-shadow-[0_4px_24px_rgba(7,25,41,0.65)] [text-wrap:balance]"
          >
            Menjemput <span className="text-[#fde68a]">Sunrise</span> di Atas Awan Prau
          </motion.h1>
        </div>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.16, ease: EASE_EDITORIAL }}
          className="mx-auto mt-6 max-w-[620px] text-[15px] sm:text-[18px] leading-[1.6] font-medium text-white/95 drop-shadow-[0_2px_14px_rgba(7,25,41,0.75)]"
        >
          Private Trip, Open Trip, dan Guide lokal berpengalaman—lengkap dengan dokumentasi visual
          sinematik Kanca Visual di setiap langkah perjalanan Anda.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.28, ease: EASE_EDITORIAL }}
          className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5"
        >
          <motion.a
            href="/booking"
            onClick={(e) => {
              if (onNavigate) {
                e.preventDefault();
                onNavigate('/booking');
              }
            }}
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.97 }}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-9 py-4 rounded-full bg-white text-[#0f172a] text-[15px] font-bold shadow-[0_12px_32px_rgba(7,25,41,0.45)] hover:bg-[#f1f5f9] transition-colors duration-200 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc]"
          >
            <span>Pesan Paket Trip</span>
            <ArrowRight className="w-4 h-4" strokeWidth={2.4} />
          </motion.a>

          <motion.a
            href="#dokumentasi"
            onClick={(e) => {
              if (onNavigate) {
                e.preventDefault();
                onNavigate('/', 'dokumentasi');
              }
            }}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full bg-[#0f172a]/60 backdrop-blur-md border border-white/30 text-white text-[14px] font-semibold hover:bg-[#0f172a]/80 transition-colors duration-200 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc]"
          >
            <span>Lihat Dokumentasi</span>
            <ArrowDown className="w-4 h-4" strokeWidth={2} />
          </motion.a>
        </motion.div>
      </div>

      {/* Bottom Translucent Quick-Facts Strip (clean unboxed columns) */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.85, delay: 0.52, ease: EASE_EDITORIAL }}
        className="relative z-10 w-full bg-[#071929]/55 backdrop-blur-md border-t border-white/15"
      >
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8 py-4 grid grid-cols-2 md:grid-cols-4 gap-4 divide-x-0 md:divide-x divide-white/15">
          {QUICK_HIGHLIGHTS.map((item, idx) => (
            <div key={item.label} className={idx > 0 ? 'md:pl-6' : ''}>
              <p className="text-[11px] font-medium text-white/65">{item.label}</p>
              <p className="mt-0.5 text-[14px] sm:text-[15px] font-bold text-white tabular-nums">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
