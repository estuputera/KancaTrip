import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { useRef, useState } from 'react';
import { EDITORIAL_PRAU_URL } from '../data/mockPackages';
import type { BasecampName } from '../types/database';
import { EASE_EDITORIAL, VIEWPORT_ONCE } from './MotionPrimitives';

interface BasecampInfo {
  name: BasecampName;
  duration: string;
  difficulty: string;
  character: string;
  desc: string;
}

const BASECAMPS: BasecampInfo[] = [
  {
    name: 'Patak Banteng',
    duration: '2,5 – 3 Jam',
    difficulty: 'Sedang (Tanjakan Tangga)',
    character: 'Tercepat & Paling Populer',
    desc: 'Rute favorit bagi pendaki yang ingin cepat sampai sabana sunrise. Fasilitas parkir dan warung sangat lengkap dengan akses langsung menghadap siluet Gunung Sindoro.',
  },
  {
    name: 'Dieng',
    duration: '3 – 3,5 Jam',
    difficulty: 'Ringan – Sedang',
    character: 'Landai & Ramah Pemula',
    desc: 'Jalur nyaman melewati area pertanian dataran tinggi Dieng dan hutan cemara yang sejuk. Pilihan ideal untuk perjalanan santai bersama keluarga atau rombongan kreatif.',
  },
  {
    name: 'Dwarawati',
    duration: '3 – 3,5 Jam',
    difficulty: 'Sedang',
    character: 'Tenang & Dekat Candi',
    desc: 'Berawal dekat kompleks Candi Dwarawati dengan suasana yang relatif lebih lengang. Cocok bagi pencinta ketenangan yang menginginkan dokumentasi bebas keramaian.',
  },
  {
    name: 'Kalilembu',
    duration: '3,5 – 4 Jam',
    difficulty: 'Ringan – Sedang',
    character: 'Sabana Luas & Asri',
    desc: 'Alternatif jalur barat yang teduh dengan hamparan bukit luas sebelum tiba di punggungan utama. Memberikan pengalaman mendaki yang hangat dan minim antrean jalur.',
  },
];

export function AboutPrau() {
  const [activeBasecamp, setActiveBasecamp] = useState<BasecampName>('Patak Banteng');
  const [imageFailed, setImageFailed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });
  const photoY = useTransform(scrollYProgress, [0, 1], ['-4%', '5%']);

  const selected =
    BASECAMPS.find((b) => b.name === activeBasecamp) ?? BASECAMPS[0];

  return (
    <section
      id="tentang"
      ref={containerRef}
      className="py-24 sm:py-28 bg-[#f8fafc] border-y border-slate-200/80 overflow-hidden"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
          {/* Kolom Kiri: Foto Vertikal dengan Image Reveal & Scroll Parallax */}
          <motion.div
            initial={{ opacity: 0, clipPath: 'inset(8% 0% 0% 0% round 16px)' }}
            whileInView={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 16px)' }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: 0.9, ease: EASE_EDITORIAL }}
            className="lg:col-span-5"
          >
            <div className="relative aspect-[3/4] lg:h-full w-full rounded-2xl overflow-hidden bg-slate-200 shadow-lg shadow-slate-900/5">
              {!imageFailed ? (
                <motion.img
                  style={{ y: photoY, scale: 1.08 }}
                  src={EDITORIAL_PRAU_URL}
                  alt="Pemandangan vertikal sabana Gunung Prau 2.590 MDPL menghadap Gunung Sindoro"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0f172a] to-[#1e3a5f] text-slate-200 text-[13px] font-medium p-6 text-center">
                  Foto Gunung Prau belum dapat dimuat
                </div>
              )}
            </div>
          </motion.div>

          {/* Kolom Kanan: Teks Tegas & Interactive Basecamp Explorer */}
          <div className="lg:col-span-7 flex flex-col justify-between py-1">
            <div>
              <p className="text-[13px] font-semibold text-[#0284c7] mb-2.5">
                Mengenal Destinasi · Jawa Tengah
              </p>
              <div className="overflow-hidden">
                <motion.h2
                  initial={{ y: '100%' }}
                  whileInView={{ y: '0%' }}
                  viewport={VIEWPORT_ONCE}
                  transition={{ duration: 0.75, ease: EASE_EDITORIAL }}
                  className="font-editorial font-extrabold text-[34px] sm:text-[48px] leading-[1.04] tracking-[-0.035em] text-[#0f172a] [text-wrap:balance]"
                >
                  Tentang Gunung Prau <span className="text-[#0284c7] tabular-nums">2.590 MDPL</span>
                </motion.h2>
              </div>

              <p className="mt-6 text-[15px] sm:text-[16px] leading-[1.7] text-slate-600 max-w-[62ch]">
                Terletak di dataran tinggi Dieng, Wonosobo, Gunung Prau dikenal sebagai salah satu
                panggung matahari terbit terbaik di Pulau Jawa. Lautan awan membentang berdampingan
                dengan siluet Sindoro, Sumbing, Merbabu, dan Merapi dalam satu pandangan.
              </p>
            </div>

            {/* Key Facts */}
            <div className="mt-8 pt-7 border-t border-slate-200 grid grid-cols-3 gap-6">
              <div>
                <p className="font-editorial font-extrabold text-[28px] sm:text-[34px] leading-none text-[#0f172a] tabular-nums">
                  2.590
                </p>
                <p className="mt-2 text-[12px] font-medium text-slate-500">Meter di atas laut</p>
              </div>
              <div>
                <p className="font-editorial font-extrabold text-[28px] sm:text-[34px] leading-none text-[#0f172a] tabular-nums">
                  2,5–4
                </p>
                <p className="mt-2 text-[12px] font-medium text-slate-500">Jam pendakian</p>
              </div>
              <div>
                <p className="font-editorial font-extrabold text-[28px] sm:text-[34px] leading-none text-[#0f172a] tabular-nums">
                  5°–12°C
                </p>
                <p className="mt-2 text-[12px] font-medium text-slate-500">Suhu malam puncak</p>
              </div>
            </div>

            {/* Interactive Basecamp Switcher */}
            <div className="mt-9 pt-7 border-t border-slate-200">
              <p className="text-[13px] font-bold text-[#0f172a] mb-4">
                Jelajahi 4 Basecamp Resmi Prau
              </p>

              <div
                role="tablist"
                aria-label="Pilih basecamp Gunung Prau"
                className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl sm:rounded-full bg-white border border-slate-200 w-fit"
              >
                {BASECAMPS.map((bc) => {
                  const isActive = bc.name === activeBasecamp;
                  return (
                    <button
                      key={bc.name}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveBasecamp(bc.name)}
                      className={`relative px-4 py-2 rounded-full text-[13px] font-semibold whitespace-nowrap cursor-pointer transition-colors duration-200 ${
                        isActive ? 'text-white' : 'text-slate-600 hover:text-[#0f172a]'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="activeBasecampTab"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-full bg-[#0f172a] z-0"
                        />
                      )}
                      <span className="relative z-10">{bc.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 min-h-[126px] rounded-2xl bg-white border border-slate-200 p-5 sm:p-6">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={selected.name}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.28, ease: EASE_EDITORIAL }}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-editorial font-bold text-[22px] text-[#0f172a]">
                        Basecamp {selected.name}
                      </h3>
                      <span className="text-[12px] font-semibold text-[#0284c7] tabular-nums">
                        {selected.duration} · {selected.difficulty}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] font-semibold text-slate-500">
                      {selected.character}
                    </p>
                    <p className="mt-2.5 text-[14px] leading-[1.6] text-slate-600">
                      {selected.desc}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
