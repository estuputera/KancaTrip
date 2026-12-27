import { ArrowLeft, Check } from 'lucide-react';
import { HIKING_INFO_CHECKLIST } from '../data/mockPackages';
import type { AppRoute, GuideRecord } from '../types/database';

interface HikingInfoPageProps {
  guides: GuideRecord[];
  onNavigate: (route: AppRoute) => void;
}

const ROUTES_TABLE = [
  {
    name: 'Patak Banteng',
    duration: '2,5 – 3 jam',
    difficulty: 'Sedang (banyak tangga batu)',
    note: 'Akses tercepat menuju area sunrise; sangat ramai pada akhir pekan dan libur panjang.',
  },
  {
    name: 'Dieng (Dieng Kulon)',
    duration: '3 – 3,5 jam',
    difficulty: 'Ringan – Sedang',
    note: 'Trek relatif landai melewati ladang warga dan hutan teduh; ramah bagi pemula.',
  },
  {
    name: 'Dwarawati',
    duration: '3 – 3,5 jam',
    difficulty: 'Sedang',
    note: 'Mulai dekat kawasan Candi Dwarawati dengan suasana jalur lebih tenang.',
  },
  {
    name: 'Kalilembu',
    duration: '3,5 – 4 jam',
    difficulty: 'Ringan – Sedang',
    note: 'Rute panjang yang nyaman dengan panorama bukit sabana luas.',
  },
];

export function HikingInfoPage({ guides, onNavigate }: HikingInfoPageProps) {
  return (
    <div className="min-h-screen bg-[#f8fafc] pt-28 pb-24">
      <div className="mx-auto max-w-[1040px] px-5 sm:px-8 space-y-12">
        <div>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#334155] hover:text-[#0f172a] mb-3 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </button>
          <p className="text-[13px] font-semibold text-[#0369a1]">
            Panduan Pendakian Gunung Prau · 2.590 MDPL
          </p>
          <h1 className="mt-1 font-editorial font-extrabold text-[34px] sm:text-[46px] leading-[1.06] tracking-[-0.035em] text-[#0f172a]">
            Informasi Jalur, Persiapan & Checklist
          </h1>
          <p className="mt-3 text-[15px] sm:text-[16px] leading-[1.65] text-[#334155] max-w-[68ch]">
            Rangkuman praktis jalur resmi basecamp Dieng–Wonosobo, perlengkapan wajib, dan tips
            persiapan fisik sebelum memulai pendakian Gunung Prau bersama Kanca Trip.
          </p>
        </div>

        {/* Route Comparison Table */}
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-200">
            <h2 className="font-editorial font-bold text-[22px] text-[#0f172a]">
              Perbandingan 4 Basecamp Resmi
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-slate-50 text-[#334155] border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3.5 font-bold whitespace-nowrap">Basecamp</th>
                  <th className="px-6 py-3.5 font-bold whitespace-nowrap">Estimasi Durasi</th>
                  <th className="px-6 py-3.5 font-bold whitespace-nowrap">Tingkat Kesulitan</th>
                  <th className="px-6 py-3.5 font-bold">Karakter Jalur</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {ROUTES_TABLE.map((row) => (
                  <tr key={row.name} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-bold text-[#0f172a] whitespace-nowrap">
                      {row.name}
                    </td>
                    <td className="px-6 py-4 text-[#334155] tabular-nums whitespace-nowrap">
                      {row.duration}
                    </td>
                    <td className="px-6 py-4 text-[#334155] whitespace-nowrap">
                      {row.difficulty}
                    </td>
                    <td className="px-6 py-4 text-[#334155] leading-[1.5]">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Checklist Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {HIKING_INFO_CHECKLIST.map((group) => (
            <div
              key={group.group}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
            >
              <h2 className="font-editorial font-bold text-[22px] text-[#0f172a]">
                {group.group}
              </h2>
              <ul className="space-y-3 text-[14px] text-[#1e293b]">
                {group.items.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check
                      className="w-4 h-4 mt-[3px] text-[#0369a1] shrink-0"
                      strokeWidth={2.6}
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        {/* Weather & Safety Reminder */}
        <section className="bg-[#071929] text-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="max-w-[640px]">
            <h2 className="font-editorial font-bold text-[24px]">
              Cuaca & Keselamatan Pendakian
            </h2>
            <p className="mt-2 text-[14px] leading-[1.65] text-slate-300">
              Cuaca dataran tinggi Dieng dapat berubah cepat—suhu malam kerap turun di bawah 10°C
              dan kabut tebal dapat datang sore hari. Jadwal keberangkatan dapat menyesuaikan
              arahan resmi pengelola basecamp demi keselamatan bersama.
              {guides.length === 0
                ? ' Profil guide terverifikasi dapat diperbarui melalui Dashboard Admin.'
                : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/booking')}
            className="px-7 py-3.5 rounded-full bg-white text-[#0f172a] text-[14px] font-bold hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Mulai Pemesanan
          </button>
        </section>
      </div>
    </div>
  );
}
