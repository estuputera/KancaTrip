import type { BookingReceipt, BookingStatus, PackageCategory } from '../types/database';

const rawAdminWa = (import.meta.env.VITE_ADMIN_WHATSAPP as string | undefined) ?? '';
const cleanedWa = normalizePhoneDigits(rawAdminWa);
/**
 * Returns null if VITE_ADMIN_WHATSAPP is unset or looks like a placeholder.
 * Never silently routes customer messages to a fabricated number.
 */
export const ADMIN_WHATSAPP_NUMBER: string | null =
  cleanedWa.length >= 10 && cleanedWa !== '6281234567890' ? cleanedWa : null;

export const OFFICIAL_INSTAGRAM_URL: string | null = (() => {
  const raw = (import.meta.env.VITE_INSTAGRAM_URL as string | undefined)?.trim() || '';
  return sanitizeExternalUrl(raw);
})();

export function sanitizeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Allow same-origin relative asset paths, block protocol-relative URLs (//...)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateID(isoDate: string): string {
  if (!isoDate) return '-';
  const parsed = new Date(`${isoDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function formatDateTimeID(isoTimestamp: string): string {
  if (!isoTimestamp) return '-';
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return isoTimestamp;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}

export function normalizePhoneDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

export function isValidEmail(value: string): boolean {
  if (!value.trim()) return true; // optional field
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function getCategoryLabel(category: PackageCategory): string {
  switch (category) {
    case 'private_trip':
      return 'Private Trip';
    case 'open_trip':
      return 'Open Trip';
    case 'guide_addon':
      return 'Guide & Add-ons';
  }
}

export const BOOKING_STATUS_META: Record<
  BookingStatus,
  { label: string; badgeClass: string; stepIndex: number }
> = {
  pending: {
    label: 'Pending',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
    stepIndex: 0,
  },
  waiting_payment: {
    label: 'Menunggu Pembayaran',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
    stepIndex: 1,
  },
  paid: {
    label: 'Sudah Dibayar',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-300',
    stepIndex: 2,
  },
  confirmed: {
    label: 'Terkonfirmasi',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    stepIndex: 3,
  },
  completed: {
    label: 'Selesai',
    badgeClass: 'bg-[#0f172a] text-white border-[#0f172a]',
    stepIndex: 4,
  },
  cancelled: {
    label: 'Dibatalkan',
    badgeClass: 'bg-red-50 text-red-800 border-red-300',
    stepIndex: -1,
  },
};

export function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `kct-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getTodayJakartaIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function getMinTripDateIso(): string {
  const [y, m, d] = getTodayJakartaIso().split('-').map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + 1));
  return next.toISOString().split('T')[0];
}

export function buildWhatsAppInvoiceText(receipt: BookingReceipt): string {
  const safeItems = Array.isArray(receipt.items) ? receipt.items : [];
  const lines = [
    `Halo Admin Kanca Trip, saya ingin konfirmasi pesanan & pembayaran pendakian Gunung Prau.`,
    ``,
    `Kode Booking: ${receipt.booking_code}`,
    `Nama: ${receipt.customer_name}`,
    receipt.customer_phone ? `WhatsApp: ${receipt.customer_phone}` : null,
    `Tanggal: ${formatDateID(receipt.trip_date)}`,
    `Basecamp: ${receipt.basecamp}`,
    `Peserta: ${receipt.participant_count} orang`,
    safeItems.length > 0 ? `` : null,
    safeItems.length > 0 ? `Rincian Paket:` : null,
    ...safeItems.map(
      (item) =>
        `- ${item.package_name} (${item.quantity} ${item.unit_label}) = ${formatRupiah(item.subtotal)}`
    ),
    ``,
    `Total: ${formatRupiah(receipt.total_price)}`,
    `Estimasi DP (50%): ${formatRupiah(receipt.dp_amount)}`,
    receipt.notes && receipt.notes.trim() ? `\nCatatan: ${receipt.notes.trim()}` : null,
    ``,
    `Mohon informasi nomor rekening / QRIS resmi untuk pembayaran. Terima kasih.`,
  ].filter((line): line is string => line !== null);

  return lines.join('\n');
}

export function buildWhatsAppInvoiceUrl(receipt: BookingReceipt): string | null {
  if (!ADMIN_WHATSAPP_NUMBER) return null;
  return `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    buildWhatsAppInvoiceText(receipt)
  )}`;
}

export function buildWhatsAppGeneralUrl(message: string): string | null {
  if (!ADMIN_WHATSAPP_NUMBER) return null;
  return `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
