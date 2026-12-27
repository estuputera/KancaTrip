import type { AppRoute } from '../types/database';

const SEO_BY_ROUTE: Record<
  AppRoute,
  { title: string; description: string; robots?: string }
> = {
  '/': {
    title: 'Kanca Trip® — Open Trip, Private Trip & Guide Gunung Prau',
    description:
      'Pesan Open Trip Gunung Prau, Private Trip, Guide lokal, dan dokumentasi sinematik Kanca Visual di Dieng, Wonosobo. Cek jadwal resmi & persiapan pendakian.',
  },
  '/booking': {
    title: 'Pesan Trip Gunung Prau | Kanca Trip®',
    description:
      'Langkah pemesanan mudah Open Trip & Private Trip Gunung Prau, pilihan jadwal keberangkatan, kuota peserta, layanan tambahan, dan estimasi biaya transparan.',
  },
  '/cek-booking': {
    title: 'Cek Status Booking | Kanca Trip®',
    description:
      'Pantau status pemesanan pendakian Gunung Prau Anda secara aman menggunakan kode booking unik dan nomor WhatsApp pemesan.',
  },
  '/informasi': {
    title: 'Panduan Pendakian & Profil Guide Gunung Prau | Kanca Trip®',
    description:
      'Informasi jalur basecamp Patak Banteng, Dieng, Dwarawati, Kalilembu, estimasi durasi, checklist perlengkapan, serta profil tim guide Kanca Trip.',
  },
  '/kebijakan': {
    title: 'Syarat, Pembatalan, Refund & Privasi | Kanca Trip®',
    description:
      'Dokumen ketentuan pemesanan, pembatalan, pengembalian dana, instruksi pembayaran, keselamatan pendakian, dan kebijakan privasi Kanca Trip.',
  },
  '/admin': {
    title: 'Admin Console | Kanca Trip®',
    description: 'Panel manajemen internal Kanca Trip.',
    robots: 'noindex, nofollow',
  },
};

export function applyRouteSeo(route: AppRoute) {
  const meta = SEO_BY_ROUTE[route] ?? SEO_BY_ROUTE['/'];
  document.title = meta.title;

  setMetaTag('name', 'description', meta.description);
  setMetaTag('property', 'og:title', meta.title);
  setMetaTag('property', 'og:description', meta.description);
  setMetaTag('name', 'twitter:title', meta.title);
  setMetaTag('name', 'twitter:description', meta.description);
  setMetaTag('name', 'robots', meta.robots || 'index, follow');

  const canonicalUrl = `${window.location.origin}${route}`;
  let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.appendChild(canonical);
  }
  canonical.href = canonicalUrl;
  setMetaTag('property', 'og:url', canonicalUrl);
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let tag = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.content = content;
}
