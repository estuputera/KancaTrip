import { motion } from 'framer-motion';
import { ArrowRight, MessageCircle, Search } from 'lucide-react';
import type { AppRoute } from '../types/database';
import { buildWhatsAppGeneralUrl } from '../utils/format';
import { EASE_EDITORIAL, VIEWPORT_ONCE } from './MotionPrimitives';

interface FinalCtaProps {
  onNavigate?: (route: AppRoute) => void;
}

export function FinalCta({ onNavigate }: FinalCtaProps) {
  const waHref = buildWhatsAppGeneralUrl(
    'Halo Admin Kanca Trip, saya ingin konsultasi jadwal & paket pendakian Gunung Prau.'
  );

  return (
    <section className="relative bg-[#071929] text-white overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_20%,rgba(56,189,248,0.18)_0%,transparent_55%),radial-gradient(ellipse_at_15%_90%,rgba(245,158,11,0.14)_0%,transparent_50%)] pointer-events-none"
      />
      <div className="relative z-10 mx-auto max-w-[1280px] px-5 sm:px-8 py-20 sm:py-24">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-10">
          <div className="max-w-[650px]">
            <p className="text-[13px] font-semibold text-[#7dd3fc] mb-3">
              Jadwal Pendakian Terbuka · 2026
            </p>
            <div className="overflow-hidden">
              <motion.h2
                initial={{ y: '100%' }}
                whileInView={{ y: '0%' }}
                viewport={VIEWPORT_ONCE}
                transition={{ duration: 0.75, ease: EASE_EDITORIAL }}
                className="font-editorial font-extrabold text-[32px] sm:text-[44px] leading-[1.06] tracking-[-0.035em] text-white [text-wrap:balance]"
              >
                Siap Menjemput Sunrise Berikutnya di Gunung Prau?
              </motion.h2>
            </div>
            <p className="mt-4 text-[15px] sm:text-[16px] leading-[1.65] text-slate-300">
              Pilih paket perjalanan, tentukan jadwal keberangkatan, atau pantau status pemesanan
              Anda langsung melalui sistem Kanca Trip.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-stretch sm:items-center gap-3.5 shrink-0 pb-4">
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
              className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-white text-[#0f172a] text-[14px] font-bold hover:bg-slate-100 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc]"
            >
              <span>Mulai Pemesanan</span>
              <ArrowRight className="w-4 h-4" strokeWidth={2.4} />
            </motion.a>
            {waHref ? (
              <motion.a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full border border-white/25 bg-white/5 text-white text-[14px] font-semibold hover:bg-white/15 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc]"
              >
                <MessageCircle className="w-4 h-4" strokeWidth={2} />
                <span>Tanya Jadwal via WA</span>
              </motion.a>
            ) : (
              <motion.a
                href="/cek-booking"
                onClick={(e) => {
                  if (onNavigate) {
                    e.preventDefault();
                    onNavigate('/cek-booking');
                  }
                }}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full border border-white/25 bg-white/5 text-white text-[14px] font-semibold hover:bg-white/15 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc]"
              >
                <Search className="w-4 h-4" strokeWidth={2} />
                <span>Cek Status Booking</span>
              </motion.a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
