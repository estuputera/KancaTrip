import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  BasecampName,
  BookingRecord,
  BookingStatus,
  DepartureScheduleRecord,
  GalleryCategory,
  GalleryItemRecord,
  GuideRecord,
  PackageCategory,
  PackageRecord,
  PolicySlug,
  ProfileRecord,
  ScheduleStatus,
  SitePolicyRecord,
  TestimonialRecord,
} from '../types/database';
import { sanitizeExternalUrl } from '../utils/format';

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase belum dikonfigurasi pada environment aplikasi ini.');
  }
  return supabase;
}

export async function getAdminSession(): Promise<{
  email: string | null;
  profile: ProfileRecord | null;
  isAdmin: boolean;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { email: null, profile: null, isAdmin: false };
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.user) {
    return { email: null, profile: null, isAdmin: false };
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', session.user.id)
    .single();

  if (error || !profile) {
    return { email: session.user.email ?? null, profile: null, isAdmin: false };
  }

  return {
    email: session.user.email ?? profile.email,
    profile,
    isAdmin: profile.role === 'admin',
  };
}

export async function signInAdmin(email: string, password: string) {
  const client = requireClient();
  const { error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    throw new Error(error.message);
  }
  return getAdminSession();
}

export async function signOutAdmin() {
  if (!isSupabaseConfigured || !supabase) return;
  await supabase.auth.signOut();
}

// ============================================================================
// Bookings Management
// ============================================================================

export async function adminFetchBookings(): Promise<BookingRecord[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('bookings')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function adminUpdateBookingStatus(
  bookingId: string,
  newStatus: BookingStatus,
  adminNotes?: string
) {
  const client = requireClient();
  const { data, error } = await client.rpc('update_booking_status_admin', {
    p_booking_id: bookingId,
    p_new_status: newStatus,
    p_admin_notes: adminNotes ?? null,
  });
  if (error) throw new Error(error.message);
  return data;
}

// ============================================================================
// Packages Management
// ============================================================================

export async function adminFetchPackages(): Promise<PackageRecord[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('packages')
    .select('*')
    .order('sort_order', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    ...row,
    features: Array.isArray(row.features) ? row.features : [],
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
    itinerary: Array.isArray(row.itinerary) ? row.itinerary : [],
  }));
}

export async function adminSavePackage(payload: {
  id?: string;
  slug: string;
  name: string;
  category: PackageCategory;
  description: string;
  price: number;
  unit_label: string;
  duration_label: string | null;
  min_participants: number;
  max_participants: number;
  image_url: string | null;
  features: string[];
  is_active: boolean;
  sort_order: number;
}) {
  const client = requireClient();
  const cleanSlug = payload.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
  if (!cleanSlug) throw new Error('Slug paket harus menggunakan huruf/angka (contoh: open-trip-prau).');
  if (!payload.name.trim()) throw new Error('Nama paket wajib diisi.');
  if (!Number.isFinite(payload.price) || payload.price < 0) {
    throw new Error('Harga paket tidak boleh negatif.');
  }
  if (payload.min_participants < 1 || payload.max_participants < payload.min_participants) {
    throw new Error('Rentang jumlah peserta paket tidak valid.');
  }
  const safeImageUrl = payload.image_url ? sanitizeExternalUrl(payload.image_url) : null;
  if (payload.image_url && !safeImageUrl) {
    throw new Error('URL gambar paket tidak valid (gunakan https:// atau path relatif).');
  }

  if (payload.id) {
    const { error } = await client
      .from('packages')
      .update({
        slug: cleanSlug,
        name: payload.name.trim(),
        category: payload.category,
        description: payload.description.trim(),
        price: Math.round(payload.price),
        unit_label: payload.unit_label.trim() || 'trip',
        duration_label: payload.duration_label,
        min_participants: payload.min_participants,
        max_participants: payload.max_participants,
        image_url: safeImageUrl,
        features: payload.features,
        is_active: payload.is_active,
        sort_order: payload.sort_order,
      })
      .eq('id', payload.id);
    if (error) throw new Error(error.message);
    return;
  }

  const { error } = await client.from('packages').insert({
    slug: cleanSlug,
    name: payload.name.trim(),
    category: payload.category,
    description: payload.description.trim(),
    price: Math.round(payload.price),
    unit_label: payload.unit_label.trim() || 'trip',
    duration_label: payload.duration_label,
    min_participants: payload.min_participants,
    max_participants: payload.max_participants,
    image_url: safeImageUrl,
    features: payload.features,
    is_active: payload.is_active,
    sort_order: payload.sort_order,
  });
  if (error) throw new Error(error.message);
}

// ============================================================================
// Departure Schedules & Quotas Management
// ============================================================================

export async function adminFetchSchedules(): Promise<DepartureScheduleRecord[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('departure_schedules')
    .select('*')
    .order('departure_date', { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function adminCreateSchedule(payload: {
  package_id: string;
  departure_date: string;
  basecamp: BasecampName;
  total_quota: number;
  notes?: string;
}) {
  const client = requireClient();
  if (!Number.isInteger(payload.total_quota) || payload.total_quota < 1 || payload.total_quota > 100) {
    throw new Error('Kuota total harus bilangan bulat antara 1–100.');
  }
  const { error } = await client.from('departure_schedules').insert({
    package_id: payload.package_id,
    departure_date: payload.departure_date,
    basecamp: payload.basecamp,
    total_quota: payload.total_quota,
    remaining_quota: payload.total_quota,
    status: 'open',
    notes: payload.notes?.trim() || null,
  });
  if (error) throw new Error(error.message);
}

export async function adminUpdateSchedule(
  scheduleId: string,
  updates: { total_quota?: number; remaining_quota?: number; status?: ScheduleStatus; notes?: string | null }
) {
  const client = requireClient();
  const { error } = await client
    .from('departure_schedules')
    .update(updates)
    .eq('id', scheduleId);
  if (error) throw new Error(error.message);
}

// ============================================================================
// Guides, Testimonials, Gallery & Policies Management
// ============================================================================

export async function adminFetchGuides(): Promise<GuideRecord[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('guides')
    .select('*')
    .order('sort_order', { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function adminSaveGuide(payload: {
  name: string;
  role_title: string;
  experience_years: number | null;
  qualifications: string | null;
  bio: string;
  photo_url: string | null;
  is_verified: boolean;
  is_published: boolean;
}) {
  const client = requireClient();
  const safePhoto = payload.photo_url ? sanitizeExternalUrl(payload.photo_url) : null;
  if (payload.photo_url && !safePhoto) {
    throw new Error('URL foto guide tidak valid (gunakan https:// atau path relatif).');
  }
  const { error } = await client.from('guides').insert({
    ...payload,
    photo_url: safePhoto,
  });
  if (error) throw new Error(error.message);
}

export async function adminDeleteGuide(id: string) {
  const client = requireClient();
  const { error } = await client.from('guides').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function adminFetchTestimonials(): Promise<TestimonialRecord[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('testimonials')
    .select('*')
    .order('trip_date', { ascending: false });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function adminSaveTestimonial(payload: {
  customer_name: string;
  trip_type: string | null;
  trip_date: string | null;
  rating: number;
  review_text: string;
  photo_url: string | null;
  is_verified: boolean;
  is_published: boolean;
}) {
  const client = requireClient();
  if (!Number.isInteger(payload.rating) || payload.rating < 1 || payload.rating > 5) {
    throw new Error('Rating testimoni harus antara 1 sampai 5.');
  }
  const safePhoto = payload.photo_url ? sanitizeExternalUrl(payload.photo_url) : null;
  const { error } = await client.from('testimonials').insert({
    ...payload,
    photo_url: safePhoto,
  });
  if (error) throw new Error(error.message);
}

export async function adminToggleTestimonial(id: string, is_published: boolean, is_verified: boolean) {
  const client = requireClient();
  const { error } = await client
    .from('testimonials')
    .update({ is_published, is_verified })
    .eq('id', id);
  if (error) throw new Error(error.message);
}

export async function adminFetchGallery(): Promise<GalleryItemRecord[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('gallery_items')
    .select('*')
    .order('sort_order', { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function adminSaveGalleryItem(payload: {
  title: string;
  caption: string | null;
  category: GalleryCategory;
  image_url: string;
  photographer_credit: string | null;
  is_published: boolean;
}) {
  const client = requireClient();
  const safeImageUrl = sanitizeExternalUrl(payload.image_url);
  if (!safeImageUrl) {
    throw new Error('URL gambar galeri tidak valid (gunakan https:// atau path relatif).');
  }
  const { error } = await client.from('gallery_items').insert({
    ...payload,
    image_url: safeImageUrl,
  });
  if (error) throw new Error(error.message);
}

export async function adminDeleteGalleryItem(id: string) {
  const client = requireClient();
  const { error } = await client.from('gallery_items').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function adminFetchPolicies(): Promise<SitePolicyRecord[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('site_policies')
    .select('*')
    .order('slug', { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function adminUpdatePolicy(
  slug: PolicySlug,
  payload: { title: string; summary: string | null; content: string; is_placeholder: boolean }
) {
  const client = requireClient();
  const { error } = await client
    .from('site_policies')
    .update(payload)
    .eq('slug', slug);
  if (error) throw new Error(error.message);
}
