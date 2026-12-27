import { motion } from 'framer-motion';
import { ArrowRight, Star } from 'lucide-react';
import type { AppRoute, GuideRecord, TestimonialRecord } from '../types/database';
import { useState } from 'react';
import { formatDateID, sanitizeExternalUrl } from '../utils/format';
import { EASE_EDITORIAL, VIEWPORT_ONCE } from './MotionPrimitives';

function GuidePhoto({ url, name }: { url: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  const safePhoto = sanitizeExternalUrl(url);
  if (!safePhoto || failed) {
    return (
      <div className="w-full h-full flex items-center justify-center text-[13px] font-medium text-[#475569]">
        Foto guide belum diunggah
      </div>
    );
  }
  return (
    <img
      src={safePhoto}
      alt={`Profil guide ${name}`}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover"
    />
  );
}

interface TrustSectionProps {
  guides: GuideRecord[];
  testimonials: TestimonialRecord[];
  onNavigate: (route: AppRoute) => void;
}

export function TrustSection({
  guides,
  testimonials,
  onNavigate,
}: TrustSectionProps) {
  return (
    <section className="py-24 sm:py-28 bg-[#f8fafc] border-t border-slate-200">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 space-y-20">
        {/* Tim Guide Lokal */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-slate-200">
            <div>
              <p className="text-[13px] font-semibold text-[#0369a1] mb-2">
                Tim Lapangan & Pendampingan
              </p>
              <h2 className="font-editorial font-extrabold text-[32px] sm:text-[42px] leading-[1.06] tracking-[-0.035em] text-[#0f172a]">
                Profil Guide Kanca Trip
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/informasi')}
              className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#0f172a] hover:text-[#0369a1] cursor-pointer self-start sm:self-end"
            >
              <span>Lihat Panduan Jalur & Checklist</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {guides.length > 0 ? (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-7">
              {guides.map((guide, i) => (
                  <motion.article
                    key={guide.id}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={VIEWPORT_ONCE}
                    transition={{ duration: 0.4, delay: i * 0.05, ease: EASE_EDITORIAL }}
                    className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                      <GuidePhoto url={guide.photo_url} name={guide.name} />
                    </div>
                    <div className="p-6 space-y-2">
                      <p className="text-[12px] font-semibold text-[#0369a1]">
                        {guide.role_title}
                        {guide.experience_years !== null
                          ? ` · ${guide.experience_years} thn pengalaman`
                          : ''}
                      </p>
                      <h3 className="font-editorial font-bold text-[22px] text-[#0f172a]">
                        {guide.name}
                      </h3>
                      <p className="text-[13px] leading-[1.6] text-[#334155]">{guide.bio}</p>
                      {guide.qualifications && (
                        <p className="pt-2 border-t border-slate-100 text-[12px] font-medium text-[#475569]">
                          Kualifikasi: {guide.qualifications}
                        </p>
                      )}
                    </div>
                  </motion.article>
                ))}
            </div>
          ) : (
            <div className="mt-8 p-6 sm:p-8 rounded-2xl bg-white border border-dashed border-slate-300 text-center sm:text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-[12px] font-bold text-amber-800">
                  Placeholder — Menunggu Data Terverifikasi
                </p>
                <h3 className="mt-1 font-editorial font-bold text-[20px] text-[#0f172a]">
                  Profil Guide Lokal Siap Ditambahkan via Dashboard Admin
                </h3>
                <p className="mt-1 text-[13px] leading-[1.6] text-[#334155] max-w-[680px]">
                  Demi menjaga kejujuran informasi, kami tidak menampilkan nama atau sertifikasi
                  guide fiktif. Setelah Admin menambahkan profil terverifikasi beserta foto, bagian
                  ini akan tampil otomatis.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/admin')}
                className="px-5 py-2.5 rounded-full border border-slate-300 text-[12px] font-bold text-[#0f172a] hover:bg-slate-50 cursor-pointer shrink-0 self-center sm:self-auto"
              >
                Kelola di Admin
              </button>
            </div>
          )}
        </div>

        {/* Ulasan Pelanggan */}
        <div>
          <div className="pb-8 border-b border-slate-200">
            <p className="text-[13px] font-semibold text-[#0369a1] mb-2">
              Pengalaman Terverifikasi
            </p>
            <h2 className="font-editorial font-extrabold text-[32px] sm:text-[42px] leading-[1.06] tracking-[-0.035em] text-[#0f172a]">
              Testimoni Peserta
            </h2>
          </div>

          {testimonials.length > 0 ? (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-7">
              {testimonials.map((t, i) => (
                <motion.article
                  key={t.id}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={VIEWPORT_ONCE}
                  transition={{ duration: 0.4, delay: i * 0.05, ease: EASE_EDITORIAL }}
                  className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-5"
                >
                  <div>
                    <div
                      className="flex items-center gap-1 text-amber-500 mb-3"
                      aria-label={`Rating ${t.rating} dari 5`}
                    >
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`w-4 h-4 ${idx < t.rating ? 'fill-amber-400' : 'text-slate-300'}`}
                        />
                      ))}
                    </div>
                    <p className="text-[14px] leading-[1.7] text-[#1e293b]">
                      “{t.review_text}”
                    </p>
                  </div>
                  <div className="pt-4 border-t border-slate-100 text-[12px]">
                    <p className="font-bold text-[#0f172a]">{t.customer_name}</p>
                    <p className="text-[#475569] mt-0.5">
                      {[t.trip_type, t.trip_date ? formatDateID(t.trip_date) : null]
                        .filter(Boolean)
                        .join(' · ') || 'Peserta Terverifikasi'}
                    </p>
                  </div>
                </motion.article>
              ))}
            </div>
          ) : (
            <div className="mt-8 p-6 sm:p-8 rounded-2xl bg-white border border-dashed border-slate-300 text-center sm:text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-[12px] font-bold text-amber-800">
                  Placeholder — Hanya Ulasan Asli
                </p>
                <h3 className="mt-1 font-editorial font-bold text-[20px] text-[#0f172a]">
                  Belum Ada Testimoni Terverifikasi yang Dipublikasikan
                </h3>
                <p className="mt-1 text-[13px] leading-[1.6] text-[#334155] max-w-[680px]">
                  Kami tidak menampilkan ulasan atau rating buatan. Testimoni hanya muncul di sini
                  setelah Admin memverifikasi dan menerbitkan ulasan asli dari peserta pendakian.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/admin')}
                className="px-5 py-2.5 rounded-full border border-slate-300 text-[12px] font-bold text-[#0f172a] hover:bg-slate-50 cursor-pointer shrink-0 self-center sm:self-auto"
              >
                Kelola di Admin
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
