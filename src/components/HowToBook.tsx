import { motion } from 'framer-motion';
import { EASE_EDITORIAL, VIEWPORT_ONCE } from './MotionPrimitives';

const STEPS = [
  {
    num: '01',
    title: 'Pilih Paket & Jadwal',
    desc: 'Tentukan Private Trip, Open Trip, atau Guide lokal, lalu pilih tanggal keberangkatan serta basecamp resmi yang tersedia.',
  },
  {
    num: '02',
    title: 'Atur Peserta & Tambahan',
    desc: 'Sesuaikan jumlah pendaki serta tambahkan dokumentasi sinematik Kanca Visual, porter, atau sewa sleeping bag.',
  },
  {
    num: '03',
    title: 'Validasi & Kode Booking',
    desc: 'Sistem memvalidasi harga dan kuota langsung di server sebelum menerbitkan kode booking resmi yang unik.',
  },
  {
    num: '04',
    title: 'Konfirmasi & Bayar via WA',
    desc: 'Setelah booking tersimpan, Anda langsung diarahkan ke WhatsApp Admin resmi untuk konfirmasi dan instruksi pembayaran.',
  },
];

export function HowToBook() {
  return (
    <section id="cara-pesan" className="py-24 sm:py-28 bg-white">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="max-w-[600px] pb-10 border-b border-slate-200">
          <p className="text-[13px] font-semibold text-[#0284c7] mb-2.5">
            Alur Pemesanan · Ringkas & Transparan
          </p>
          <div className="overflow-hidden">
            <motion.h2
              initial={{ y: '100%' }}
              whileInView={{ y: '0%' }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: 0.75, ease: EASE_EDITORIAL }}
              className="font-editorial font-extrabold text-[34px] sm:text-[46px] leading-[1.06] tracking-[-0.035em] text-[#0f172a]"
            >
              Cara Pesan di Kanca Trip
            </motion.h2>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
          {STEPS.map((step, index) => (
            <motion.div
              key={step.num}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_ONCE}
              transition={{
                duration: 0.45,
                delay: index * 0.05,
                ease: EASE_EDITORIAL,
              }}
              className="relative pt-6 group"
            >
              <span
                aria-hidden="true"
                className="block absolute top-0 left-0 right-0 h-[2px] bg-slate-200"
              />
              <motion.span
                aria-hidden="true"
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={VIEWPORT_ONCE}
                transition={{
                  duration: 0.55,
                  delay: 0.1 + index * 0.06,
                  ease: EASE_EDITORIAL,
                }}
                className="block origin-left absolute top-0 left-0 w-14 h-[2px] bg-[#0369a1] group-hover:w-full transition-all duration-300"
              />
              <span className="font-editorial font-extrabold text-[34px] text-[#0369a1] tabular-nums leading-none">
                {step.num}
              </span>
              <h3 className="mt-3.5 font-editorial font-bold text-[21px] leading-[1.2] text-[#0f172a]">
                {step.title}
              </h3>
              <p className="mt-2.5 text-[14px] leading-[1.65] text-[#334155]">
                {step.desc}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
