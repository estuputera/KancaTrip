import type { AppRoute } from '../types/database';
import {
  ADMIN_WHATSAPP_NUMBER,
  OFFICIAL_INSTAGRAM_URL,
  buildWhatsAppGeneralUrl,
} from '../utils/format';
import { KancaLogo } from './KancaLogo';

interface FooterProps {
  onNavigate?: (route: AppRoute, hash?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const waHref = buildWhatsAppGeneralUrl(
    'Halo Admin Kanca Trip, saya ingin bertanya tentang jadwal pendakian Gunung Prau.'
  );

  const handleNav = (route: AppRoute, hash?: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!onNavigate) return;
    e.preventDefault();
    onNavigate(route, hash);
  };

  return (
    <footer className="bg-[#071929] text-white border-t border-white/10">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-14 border-b border-white/10">
          <div className="md:col-span-5">
            <a href="/" onClick={handleNav('/', 'top')} className="inline-flex">
              <KancaLogo tone="light" size="lg" />
            </a>
            <p className="mt-5 max-w-[390px] text-[14px] leading-[1.7] text-slate-300">
              Layanan pendakian privat, open trip, jasa guide lokal, dan dokumentasi visual
              sinematik di Gunung Prau, Dieng, Wonosobo. Bagian dari ekosistem kreatif Kanca Visual.
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-sans text-[13px] font-bold text-white mb-4">
              Navigasi
            </h3>
            <ul className="space-y-3 text-[14px] font-medium text-slate-300">
              <li>
                <a
                  href="/#paket"
                  onClick={handleNav('/', 'paket')}
                  className="hover:text-[#38bdf8] transition-colors"
                >
                  Paket Trip
                </a>
              </li>
              <li>
                <a
                  href="/booking"
                  onClick={handleNav('/booking')}
                  className="hover:text-[#38bdf8] transition-colors"
                >
                  Pemesanan
                </a>
              </li>
              <li>
                <a
                  href="/cek-booking"
                  onClick={handleNav('/cek-booking')}
                  className="hover:text-[#38bdf8] transition-colors"
                >
                  Cek Status Booking
                </a>
              </li>
              <li>
                <a
                  href="/informasi"
                  onClick={handleNav('/informasi')}
                  className="hover:text-[#38bdf8] transition-colors"
                >
                  Panduan & Checklist
                </a>
              </li>
              <li>
                <a
                  href="/kebijakan"
                  onClick={handleNav('/kebijakan')}
                  className="hover:text-[#38bdf8] transition-colors"
                >
                  Kebijakan & Ketentuan
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="font-sans text-[13px] font-bold text-white mb-4">
              Basecamp & Kontak
            </h3>
            <p className="text-[14px] leading-[1.65] text-slate-300">
              Kawasan Basecamp Gunung Prau, Dieng, Wonosobo, Jawa Tengah.
              <span className="block text-[12px] text-slate-400 mt-1">
                Alamat titik temu detail dikirim setelah pemesanan terkonfirmasi.
              </span>
            </p>
            <div className="mt-4 space-y-2 text-[14px] font-medium">
              <div>
                {waHref && ADMIN_WHATSAPP_NUMBER ? (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white hover:text-[#38bdf8] transition-colors"
                  >
                    WhatsApp: +{ADMIN_WHATSAPP_NUMBER}
                  </a>
                ) : (
                  <p className="text-[13px] text-slate-400">
                    WhatsApp resmi belum dikonfigurasi (set{' '}
                    <span className="font-mono text-slate-300">VITE_ADMIN_WHATSAPP</span>).
                  </p>
                )}
              </div>
              <div>
                {OFFICIAL_INSTAGRAM_URL ? (
                  <a
                    href={OFFICIAL_INSTAGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-300 hover:text-[#38bdf8] transition-colors"
                  >
                    Instagram Resmi Kanca Trip
                  </a>
                ) : (
                  <p className="text-[13px] text-slate-400">
                    Instagram resmi belum dikonfigurasi (set{' '}
                    <span className="font-mono text-slate-300">VITE_INSTAGRAM_URL</span>).
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[13px] text-slate-400">
          <p>© 2026 Kanca Trip. Seluruh hak cipta dilindungi.</p>
          <div className="flex items-center gap-5">
            <span>Gunung Prau · Dieng, Wonosobo</span>
            <a
              href="/admin"
              onClick={handleNav('/admin')}
              className="text-slate-400 hover:text-white transition-colors"
            >
              Admin Console
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
