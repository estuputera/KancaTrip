import { AlertCircle, ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import type { AppRoute, PolicySlug, SitePolicyRecord } from '../types/database';
import { formatDateID } from '../utils/format';

interface PoliciesPageProps {
  policies: SitePolicyRecord[];
  onNavigate: (route: AppRoute) => void;
}

export function PoliciesPage({ policies, onNavigate }: PoliciesPageProps) {
  const [activeSlug, setActiveSlug] = useState<PolicySlug>(
    policies[0]?.slug ?? 'booking_terms'
  );

  const selected = policies.find((p) => p.slug === activeSlug) ?? policies[0];

  return (
    <div className="min-h-screen bg-[#f8fafc] pt-28 pb-24">
      <div className="mx-auto max-w-[1040px] px-5 sm:px-8">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#334155] hover:text-[#0f172a] mb-3 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Beranda</span>
        </button>

        <h1 className="font-editorial font-extrabold text-[34px] sm:text-[46px] leading-[1.06] tracking-[-0.035em] text-[#0f172a]">
          Kebijakan & Ketentuan Layanan
        </h1>
        <p className="mt-2 text-[15px] text-[#334155]">
          Dokumen syarat pemesanan, pembatalan, pengembalian dana, pembayaran, keselamatan, dan
          privasi Kanca Trip.
        </p>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sidebar Tabs */}
          <nav
            aria-label="Daftar kebijakan"
            className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-2 space-y-1"
          >
            {policies.map((pol) => {
              const active = pol.slug === activeSlug;
              return (
                <button
                  key={pol.slug}
                  type="button"
                  onClick={() => setActiveSlug(pol.slug)}
                  className={`w-full text-left px-4 py-3 rounded-xl text-[13px] font-semibold transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-[#0f172a] text-white'
                      : 'text-[#334155] hover:bg-slate-100 hover:text-[#0f172a]'
                  }`}
                >
                  <span>{pol.title}</span>
                  {pol.is_placeholder && (
                    <span
                      className={`text-[10px] font-bold shrink-0 ${
                        active ? 'text-[#fde68a]' : 'text-amber-700'
                      }`}
                    >
                      Draft
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Policy Document Body */}
          {selected && (
            <article className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
              {selected.is_placeholder && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-2.5 text-[13px]">
                  <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>
                    Dokumen ini masih berstatus <strong>placeholder</strong> dan wajib dilengkapi
                    serta disahkan melalui Dashboard Admin sebelum digunakan sebagai ketentuan resmi.
                  </span>
                </div>
              )}

              <div>
                <h2 className="font-editorial font-bold text-[26px] text-[#0f172a]">
                  {selected.title}
                </h2>
                {selected.summary && (
                  <p className="mt-1.5 text-[14px] text-[#475569]">{selected.summary}</p>
                )}
              </div>

              <div className="pt-5 border-t border-slate-200 text-[14px] leading-[1.8] text-[#1e293b] whitespace-pre-line">
                {selected.content}
              </div>

              {selected.updated_at && (
                <p className="pt-4 border-t border-slate-100 text-[12px] text-[#475569]">
                  Terakhir diperbarui: {formatDateID(selected.updated_at)}
                </p>
              )}
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
