import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ExternalLink,
  Loader2,
  MessageCircle,
  Search,
} from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { lookupBookingStatus } from '../services/bookingService';
import type { AppRoute, BookingReceipt } from '../types/database';
import {
  BOOKING_STATUS_META,
  buildWhatsAppInvoiceUrl,
  formatDateID,
  formatRupiah,
} from '../utils/format';
import { EASE_EDITORIAL } from './MotionPrimitives';

interface BookingStatusPageProps {
  onNavigate: (route: AppRoute) => void;
}

const PROGRESS_STEPS = [
  'Pending',
  'Menunggu Bayar',
  'Dibayar',
  'Terkonfirmasi',
  'Selesai',
];

export function BookingStatusPage({ onNavigate }: BookingStatusPageProps) {
  const [bookingCode, setBookingCode] = useState('');
  const [phone, setPhone] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<BookingReceipt | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setReceipt(null);
    setIsLoading(true);
    try {
      const res = await lookupBookingStatus(bookingCode, phone);
      if (res.error) {
        setError(res.error);
      } else {
        setReceipt(res.receipt);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const activeIdx = receipt ? BOOKING_STATUS_META[receipt.status].stepIndex : -1;

  return (
    <div className="min-h-screen bg-[#f8fafc] pt-28 pb-24">
      <div className="mx-auto max-w-[760px] px-5 sm:px-8">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#334155] hover:text-[#0f172a] mb-3 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Beranda</span>
        </button>

        <h1 className="font-editorial font-extrabold text-[32px] sm:text-[42px] leading-[1.06] tracking-[-0.035em] text-[#0f172a]">
          Cek Status Booking
        </h1>
        <p className="mt-2 text-[15px] text-[#334155]">
          Masukkan kode booking beserta nomor WhatsApp yang digunakan saat pemesanan. Kedua data
          wajib cocok demi menjaga privasi pelanggan.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="lookup_code"
                className="block text-[12px] font-semibold text-[#0f172a] mb-1.5"
              >
                Kode Booking
              </label>
              <input
                id="lookup_code"
                type="text"
                required
                value={bookingCode}
                onChange={(e) => setBookingCode(e.target.value.toUpperCase())}
                placeholder="Contoh: KCT-2026-A1B2C3"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-[14px] tabular-nums focus:outline-2 focus:outline-[#0369a1]"
              />
            </div>
            <div>
              <label
                htmlFor="lookup_phone"
                className="block text-[12px] font-semibold text-[#0f172a] mb-1.5"
              >
                Nomor WhatsApp Pemesan
              </label>
              <input
                id="lookup_phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="08xxxxxxxxxx"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-[14px] focus:outline-2 focus:outline-[#0369a1]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#0f172a] text-white text-[14px] font-bold hover:bg-black disabled:opacity-60 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Mencari...</span>
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                <span>Cari Pesanan</span>
              </>
            )}
          </button>

          {error && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 flex items-start gap-2.5 text-[13px]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
              <span>{error}</span>
            </div>
          )}
        </form>

        {receipt && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_EDITORIAL }}
            className="mt-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
              <div>
                <p className="text-[12px] font-medium text-[#475569]">Kode Booking</p>
                <p className="text-[24px] font-extrabold text-[#0f172a] tabular-nums">
                  {receipt.booking_code}
                </p>
              </div>
              <span
                className={`px-3.5 py-1.5 rounded-full text-[12px] font-bold border ${BOOKING_STATUS_META[receipt.status].badgeClass}`}
              >
                {BOOKING_STATUS_META[receipt.status].label}
              </span>
            </div>

            {receipt.status === 'cancelled' ? (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-[13px]">
                Pesanan ini telah <strong>dibatalkan</strong>. Apabila terdapat jadwal keberangkatan
                terkait, kuota kursi telah dilepaskan kembali ke sistem.
              </div>
            ) : (
              <ol className="grid grid-cols-5 gap-2">
                {PROGRESS_STEPS.map((label, idx) => {
                  const completed = idx <= activeIdx;
                  return (
                    <li key={label} className="text-center">
                      <span
                        className={`mx-auto w-7 h-7 rounded-full inline-flex items-center justify-center text-[11px] font-bold ${
                          completed
                            ? 'bg-[#0369a1] text-white'
                            : 'bg-slate-200 text-[#475569]'
                        }`}
                      >
                        {completed ? <Check className="w-3.5 h-3.5" strokeWidth={2.8} /> : idx + 1}
                      </span>
                      <p className="mt-1.5 text-[10px] sm:text-[11px] font-semibold text-[#334155]">
                        {label}
                      </p>
                    </li>
                  );
                })}
              </ol>
            )}

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px] pt-2">
              <div>
                <dt className="text-[#475569]">Pemesan</dt>
                <dd className="font-bold text-[#0f172a]">{receipt.customer_name}</dd>
              </div>
              <div>
                <dt className="text-[#475569]">Tanggal & Basecamp</dt>
                <dd className="font-bold text-[#0f172a]">
                  {formatDateID(receipt.trip_date)} · {receipt.basecamp}
                </dd>
              </div>
              <div>
                <dt className="text-[#475569]">Peserta</dt>
                <dd className="font-bold text-[#0f172a] tabular-nums">
                  {receipt.participant_count} orang
                </dd>
              </div>
              <div>
                <dt className="text-[#475569]">Total / Estimasi DP</dt>
                <dd className="font-bold text-[#0f172a] tabular-nums">
                  {formatRupiah(receipt.total_price)} / {formatRupiah(receipt.dp_amount)}
                </dd>
              </div>
            </dl>

            {Array.isArray(receipt.items) && receipt.items.length > 0 && (
              <div className="pt-4 border-t border-slate-200">
                <h2 className="text-[12px] font-bold text-[#0f172a] mb-2.5">
                  Rincian Paket & Tambahan
                </h2>
                <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden text-[13px]">
                  {receipt.items.map((item, idx) => (
                    <li
                      key={`${item.package_name}-${idx}`}
                      className="px-4 py-3 flex items-center justify-between gap-4 bg-slate-50/50"
                    >
                      <div>
                        <p className="font-semibold text-[#0f172a]">{item.package_name}</p>
                        <p className="text-[12px] text-[#475569] tabular-nums">
                          {item.quantity} {item.unit_label} × {formatRupiah(item.unit_price)}
                        </p>
                      </div>
                      <span className="font-bold text-[#0f172a] tabular-nums shrink-0">
                        {formatRupiah(item.subtotal)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {(receipt.status === 'pending' || receipt.status === 'waiting_payment') &&
              (() => {
                const waUrl = buildWhatsAppInvoiceUrl(receipt);
                if (!waUrl) return null;
                return (
                  <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-[13px] text-[#334155]">
                      Belum menyelesaikan pembayaran? Lanjutkan konfirmasi pesanan langsung ke Admin
                      resmi via WhatsApp.
                    </p>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white text-[13px] font-bold shrink-0 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Konfirmasi & Bayar via WA</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                );
              })()}
          </motion.div>
        )}
      </div>
    </div>
  );
}
