import {
  DEFAULT_GALLERY_ITEMS,
  PLACEHOLDER_POLICIES,
  PREVIEW_PACKAGES,
} from '../data/mockPackages';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  BookingReceipt,
  CreateBookingInput,
  DepartureScheduleRecord,
  GalleryItemRecord,
  GuideRecord,
  PackageHighlight,
  PackageItineraryStep,
  PackageRecord,
  SitePolicyRecord,
  TestimonialRecord,
} from '../types/database';
import { getTodayJakartaIso, isValidEmail, normalizePhoneDigits } from '../utils/format';

export class BookingServiceError extends Error {
  code: 'UNCONFIGURED' | 'VALIDATION' | 'DATABASE' | 'NETWORK';

  constructor(
    message: string,
    code: 'UNCONFIGURED' | 'VALIDATION' | 'DATABASE' | 'NETWORK'
  ) {
    super(message);
    this.name = 'BookingServiceError';
    this.code = code;
  }
}

const PREVIEW_VISUALS_BY_SLUG = new Map(
  PREVIEW_PACKAGES.map((pkg) => [
    pkg.slug,
    { image_url: pkg.image_url, svg_variant: pkg.svg_variant },
  ])
);

function mapPackageRow(row: {
  id: string;
  slug: string;
  name: string;
  category: PackageRecord['category'];
  description: string;
  price: number;
  unit_label: string;
  duration_label: string | null;
  min_participants: number;
  max_participants: number;
  image_url: string | null;
  features: unknown;
  highlights: unknown;
  itinerary: unknown;
  is_active: boolean;
  sort_order: number;
}): PackageRecord {
  const localVisual = PREVIEW_VISUALS_BY_SLUG.get(row.slug);
  return {
    ...row,
    image_url: row.image_url || localVisual?.image_url || null,
    svg_variant: localVisual?.svg_variant,
    features: Array.isArray(row.features) ? (row.features as string[]) : [],
    highlights: Array.isArray(row.highlights)
      ? (row.highlights as PackageHighlight[])
      : [],
    itinerary: Array.isArray(row.itinerary)
      ? (row.itinerary as PackageItineraryStep[])
      : [],
    is_preview_only: false,
  };
}

export async function fetchPackages(): Promise<{
  packages: PackageRecord[];
  source: 'supabase' | 'preview';
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      packages: PREVIEW_PACKAGES,
      source: 'preview',
      error:
        'Database Supabase belum dikonfigurasi. Katalog ditampilkan dalam mode pratinjau dan pemesanan langsung dinonaktifkan hingga terhubung.',
    };
  }

  try {
    const { data, error } = await supabase
      .from('packages')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (error) {
      return {
        packages: PREVIEW_PACKAGES,
        source: 'preview',
        error: `Gagal memuat paket dari database (${error.message}). Pemesanan sementara tidak dapat diproses.`,
      };
    }

    if (!data || data.length === 0) {
      return {
        packages: [],
        source: 'supabase',
        error: null,
      };
    }

    return {
      packages: data.map(mapPackageRow),
      source: 'supabase',
      error: null,
    };
  } catch {
    return {
      packages: PREVIEW_PACKAGES,
      source: 'preview',
      error:
        'Tidak dapat terhubung ke server Supabase. Periksa koneksi jaringan Anda lalu muat ulang halaman.',
    };
  }
}

export async function fetchOpenSchedules(packageId?: string): Promise<{
  schedules: DepartureScheduleRecord[];
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      schedules: [],
      error: 'Jadwal keberangkatan & kuota real-time hanya tersedia setelah Supabase terhubung.',
    };
  }

  try {
    const todayIso = getTodayJakartaIso();
    let query = supabase
      .from('departure_schedules')
      .select('*')
      .eq('status', 'open')
      .gte('departure_date', todayIso)
      .gt('remaining_quota', 0)
      .order('departure_date', { ascending: true });

    if (packageId) {
      query = query.eq('package_id', packageId);
    }

    const { data, error } = await query;
    if (error) {
      return { schedules: [], error: `Gagal memuat jadwal keberangkatan: ${error.message}` };
    }
    return { schedules: data ?? [], error: null };
  } catch {
    return { schedules: [], error: 'Gagal terhubung ke server jadwal.' };
  }
}

export async function fetchPublicGuides(): Promise<GuideRecord[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  try {
    const { data, error } = await supabase
      .from('guides')
      .select('*')
      .eq('is_published', true)
      .order('sort_order', { ascending: true });
    if (error || !data) return [];
    return data;
  } catch {
    return [];
  }
}

export async function fetchPublicTestimonials(): Promise<TestimonialRecord[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  try {
    const { data, error } = await supabase
      .from('testimonials')
      .select('*')
      .eq('is_published', true)
      .eq('is_verified', true)
      .order('trip_date', { ascending: false });
    if (error || !data) return [];
    return data;
  } catch {
    return [];
  }
}

export async function fetchPublicGallery(): Promise<GalleryItemRecord[]> {
  if (!isSupabaseConfigured || !supabase) return DEFAULT_GALLERY_ITEMS;
  try {
    const { data, error } = await supabase
      .from('gallery_items')
      .select('*')
      .eq('is_published', true)
      .order('sort_order', { ascending: true });
    if (error || !data || data.length === 0) return DEFAULT_GALLERY_ITEMS;
    return data;
  } catch {
    return DEFAULT_GALLERY_ITEMS;
  }
}

export async function fetchSitePolicies(): Promise<SitePolicyRecord[]> {
  if (!isSupabaseConfigured || !supabase) return PLACEHOLDER_POLICIES;
  try {
    const { data, error } = await supabase
      .from('site_policies')
      .select('*')
      .order('slug', { ascending: true });
    if (error || !data || data.length === 0) return PLACEHOLDER_POLICIES;
    return data;
  } catch {
    return PLACEHOLDER_POLICIES;
  }
}

/**
 * STRICT atomic booking submission via PostgreSQL RPC `create_booking_atomic`.
 * NEVER fabricates a local booking confirmation when Supabase is unavailable or rejects.
 */
export async function submitBookingAtomic(
  input: CreateBookingInput
): Promise<BookingReceipt> {
  if (!isSupabaseConfigured || !supabase) {
    throw new BookingServiceError(
      'Pemesanan belum dapat dikirim karena database Supabase belum terhubung. Tidak ada pesanan yang tersimpan. Silakan hubungi tim Kanca Trip atau lengkapi konfigurasi Supabase terlebih dahulu.',
      'UNCONFIGURED'
    );
  }

  if (!input.primary_package_id || !isValidUuid(input.primary_package_id)) {
    throw new BookingServiceError(
      'Paket yang dipilih masih berupa data pratinjau dan belum terdaftar di database.',
      'VALIDATION'
    );
  }

  if (input.customer_name.trim().length < 2 || input.customer_name.trim().length > 120) {
    throw new BookingServiceError('Nama lengkap harus antara 2–120 karakter.', 'VALIDATION');
  }

  const normalizedPhone = normalizePhoneDigits(input.customer_phone);
  if (normalizedPhone.length < 9 || normalizedPhone.length > 15) {
    throw new BookingServiceError(
      'Nomor WhatsApp harus terdiri dari 9–15 digit angka.',
      'VALIDATION'
    );
  }

  if (input.customer_email.trim().length > 254 || !isValidEmail(input.customer_email)) {
    throw new BookingServiceError('Format alamat email tidak valid.', 'VALIDATION');
  }

  if (input.notes.length > 1000) {
    throw new BookingServiceError('Catatan khusus maksimal 1000 karakter.', 'VALIDATION');
  }

  if (!Number.isInteger(input.participant_count) || input.participant_count < 1 || input.participant_count > 50) {
    throw new BookingServiceError('Jumlah peserta harus bilangan bulat antara 1–50 orang.', 'VALIDATION');
  }

  if (!input.schedule_id) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.trip_date) || input.trip_date < getTodayJakartaIso()) {
      throw new BookingServiceError(
        'Tanggal rencana pendakian harus hari ini atau setelahnya.',
        'VALIDATION'
      );
    }
  }

  if (!input.accepted_terms) {
    throw new BookingServiceError(
      'Mohon setujui Syarat & Ketentuan serta Kebijakan Pembatalan terlebih dahulu.',
      'VALIDATION'
    );
  }

  // Deduplicate & validate add-ons before sending to RPC
  const seenAddons = new Set<string>();
  const sanitizedAddons = input.addons
    .filter((a) => a.quantity > 0)
    .map((a) => {
      if (!isValidUuid(a.package_id)) {
        throw new BookingServiceError(
          'Salah satu layanan tambahan masih berstatus data pratinjau.',
          'VALIDATION'
        );
      }
      if (!Number.isInteger(a.quantity) || a.quantity > 50) {
        throw new BookingServiceError('Kuantitas layanan tambahan tidak valid (1–50).', 'VALIDATION');
      }
      if (seenAddons.has(a.package_id)) {
        throw new BookingServiceError('Duplikasi layanan tambahan terdeteksi.', 'VALIDATION');
      }
      seenAddons.add(a.package_id);
      return { package_id: a.package_id, quantity: a.quantity };
    });

  try {
    const { data, error } = await supabase.rpc('create_booking_atomic', {
      p_idempotency_key: input.idempotency_key,
      p_primary_package_id: input.primary_package_id,
      p_schedule_id: input.schedule_id,
      p_trip_date: input.trip_date,
      p_basecamp: input.basecamp,
      p_participant_count: input.participant_count,
      p_customer_name: input.customer_name.trim(),
      p_customer_phone: input.customer_phone.trim(),
      p_customer_email: input.customer_email.trim() || null,
      p_notes: input.notes.trim() || null,
      p_addons: sanitizedAddons,
    });

    if (error) {
      throw new BookingServiceError(
        error.message || 'Database menolak pemesanan. Tidak ada data yang tersimpan.',
        'DATABASE'
      );
    }

    if (!data || !data.booking_code) {
      throw new BookingServiceError(
        'Server tidak mengembalikan bukti booking yang valid. Pesanan Anda belum dikonfirmasi.',
        'DATABASE'
      );
    }

    return {
      ...data,
      items: Array.isArray(data.items) ? data.items : [],
    };
  } catch (err) {
    if (err instanceof BookingServiceError) throw err;
    throw new BookingServiceError(
      'Terjadi gangguan jaringan saat mengirim pesanan. Pesanan Anda BELUM tersimpan—silakan periksa koneksi dan tekan Coba Lagi.',
      'NETWORK'
    );
  }
}

export async function lookupBookingStatus(
  bookingCode: string,
  customerPhone: string
): Promise<{
  receipt: BookingReceipt | null;
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      receipt: null,
      error:
        'Pencarian status booking memerlukan koneksi database Supabase yang aktif.',
    };
  }

  const trimmedCode = bookingCode.trim().toUpperCase();
  const digits = normalizePhoneDigits(customerPhone);

  if (trimmedCode.length < 5) {
    return { receipt: null, error: 'Masukkan kode booking yang valid (contoh: KCT-2026-XXXXXX).' };
  }
  if (digits.length < 9) {
    return { receipt: null, error: 'Masukkan nomor WhatsApp yang digunakan saat memesan.' };
  }

  try {
    const { data, error } = await supabase.rpc('lookup_booking_status', {
      p_booking_code: trimmedCode,
      p_customer_phone: customerPhone.trim(),
    });

    if (error) {
      return { receipt: null, error: `Gagal mencari pesanan: ${error.message}` };
    }
    if (!data) {
      return {
        receipt: null,
        error: 'Pesanan tidak ditemukan. Pastikan kode booking dan nomor WhatsApp sesuai.',
      };
    }

    return { receipt: data, error: null };
  } catch {
    return { receipt: null, error: 'Tidak dapat terhubung ke server. Silakan coba lagi.' };
  }
}

function isValidUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
