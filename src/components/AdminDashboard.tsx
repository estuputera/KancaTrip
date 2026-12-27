import {
  AlertCircle,
  CalendarDays,
  ClipboardList,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  Loader2,
  LogOut,
  Package,
  RefreshCw,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  adminCreateSchedule,
  adminDeleteGalleryItem,
  adminDeleteGuide,
  adminFetchBookings,
  adminFetchGallery,
  adminFetchGuides,
  adminFetchPackages,
  adminFetchPolicies,
  adminFetchSchedules,
  adminFetchTestimonials,
  adminSaveGalleryItem,
  adminSaveGuide,
  adminSavePackage,
  adminSaveTestimonial,
  adminToggleTestimonial,
  adminUpdateBookingStatus,
  adminUpdatePolicy,
  adminUpdateSchedule,
  getAdminSession,
  signInAdmin,
  signOutAdmin,
} from '../services/adminService';
import type {
  AppRoute,
  BasecampName,
  BookingRecord,
  BookingStatus,
  DepartureScheduleRecord,
  GalleryCategory,
  GalleryItemRecord,
  GuideRecord,
  PackageCategory,
  PackageRecord,
  ScheduleStatus,
  SitePolicyRecord,
  TestimonialRecord,
} from '../types/database';
import {
  BOOKING_STATUS_META,
  formatDateID,
  formatRupiah,
  getCategoryLabel,
  getMinTripDateIso,
  getTodayJakartaIso,
  sanitizeExternalUrl,
} from '../utils/format';

type AdminTab =
  | 'overview'
  | 'bookings'
  | 'packages'
  | 'schedules'
  | 'trust'
  | 'gallery'
  | 'policies';

interface AdminDashboardProps {
  onNavigate: (route: AppRoute) => void;
}

const BOOKING_STATUSES: BookingStatus[] = [
  'pending',
  'waiting_payment',
  'paid',
  'confirmed',
  'completed',
  'cancelled',
];

const BASECAMPS: BasecampName[] = [
  'Patak Banteng',
  'Dieng',
  'Dwarawati',
  'Kalilembu',
];

export default function AdminDashboard({ onNavigate }: AdminDashboardProps) {
  const [authChecking, setAuthChecking] = useState(true);
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Workspace state
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loadingData, setLoadingData] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [packages, setPackages] = useState<PackageRecord[]>([]);
  const [schedules, setSchedules] = useState<DepartureScheduleRecord[]>([]);
  const [guides, setGuides] = useState<GuideRecord[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialRecord[]>([]);
  const [gallery, setGallery] = useState<GalleryItemRecord[]>([]);
  const [policies, setPolicies] = useState<SitePolicyRecord[]>([]);

  // Filters
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<'all' | BookingStatus>('all');

  // Schedule create form
  const [newSchPkgId, setNewSchPkgId] = useState('');
  const [newSchDate, setNewSchDate] = useState(getMinTripDateIso());
  const [newSchBasecamp, setNewSchBasecamp] = useState<BasecampName>('Patak Banteng');
  const [newSchQuota, setNewSchQuota] = useState(12);

  // Guide create form
  const [guideName, setGuideName] = useState('');
  const [guideRole, setGuideRole] = useState('Guide Lokal Gunung Prau');
  const [guideExp, setGuideExp] = useState('');
  const [guideQual, setGuideQual] = useState('');
  const [guideBio, setGuideBio] = useState('');
  const [guidePhoto, setGuidePhoto] = useState('');

  // Testimonial create form
  const [testiName, setTestiName] = useState('');
  const [testiTripType, setTestiTripType] = useState('Open Trip Gunung Prau');
  const [testiDate, setTestiDate] = useState('');
  const [testiRating, setTestiRating] = useState(5);
  const [testiReview, setTestiReview] = useState('');

  // Gallery create form
  const [galTitle, setGalTitle] = useState('');
  const [galCaption, setGalCaption] = useState('');
  const [galCategory, setGalCategory] = useState<GalleryCategory>('sunrise');
  const [galImageUrl, setGalImageUrl] = useState('');

  // Policy editing draft
  const [policyEdits, setPolicyEdits] = useState<Record<string, SitePolicyRecord>>({});

  // Package quick price editing
  const [newPkgName, setNewPkgName] = useState('');
  const [newPkgSlug, setNewPkgSlug] = useState('');
  const [newPkgCategory, setNewPkgCategory] = useState<PackageCategory>('guide_addon');
  const [newPkgPrice, setNewPkgPrice] = useState('');
  const [newPkgUnit, setNewPkgUnit] = useState('trip');
  const [newPkgDesc, setNewPkgDesc] = useState('');

  const flashTimerRef = useRef<number | null>(null);
  const flash = useCallback((type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => setFeedback(null), 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  const loadAllAdminData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [b, p, s, g, t, gal, pol] = await Promise.all([
        adminFetchBookings(),
        adminFetchPackages(),
        adminFetchSchedules(),
        adminFetchGuides(),
        adminFetchTestimonials(),
        adminFetchGallery(),
        adminFetchPolicies(),
      ]);
      setBookings(b);
      setPackages(p);
      setSchedules(s);
      setGuides(g);
      setTestimonials(t);
      setGallery(gal);
      setPolicies(pol);
      setNewSchPkgId((prev) => prev || p[0]?.id || '');
      const draft: Record<string, SitePolicyRecord> = {};
      pol.forEach((row) => {
        draft[row.slug] = { ...row };
      });
      setPolicyEdits(draft);
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Gagal memuat data admin.');
    } finally {
      setLoadingData(false);
    }
  }, [flash]);

  useEffect(() => {
    let active = true;
    getAdminSession()
      .then((res) => {
        if (!active) return;
        setSessionEmail(res.email);
        setIsAdmin(res.isAdmin);
        if (res.isAdmin) {
          void loadAllAdminData();
        }
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });
    return () => {
      active = false;
    };
  }, [loadAllAdminData]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await signInAdmin(loginEmail, loginPassword);
      setSessionEmail(res.email);
      setIsAdmin(res.isAdmin);
      if (res.isAdmin) {
        await loadAllAdminData();
      } else {
        setLoginError('Akun ini berhasil masuk namun tidak memiliki hak akses admin.');
      }
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Login gagal. Periksa email dan kata sandi.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await signOutAdmin();
    setSessionEmail(null);
    setIsAdmin(false);
    setBookings([]);
    setPackages([]);
    setSchedules([]);
    setGuides([]);
    setTestimonials([]);
    setGallery([]);
    setPolicies([]);
    setPolicyEdits({});
    setBookingSearch('');
    setBookingStatusFilter('all');
  };

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (bookingStatusFilter !== 'all' && b.status !== bookingStatusFilter) return false;
      if (!q) return true;
      return (
        b.booking_code.toLowerCase().includes(q) ||
        b.customer_name.toLowerCase().includes(q) ||
        b.customer_phone.toLowerCase().includes(q)
      );
    });
  }, [bookings, bookingSearch, bookingStatusFilter]);

  const stats = useMemo(() => {
    const pendingCount = bookings.filter(
      (b) => b.status === 'pending' || b.status === 'waiting_payment'
    ).length;
    const confirmedCount = bookings.filter(
      (b) => b.status === 'paid' || b.status === 'confirmed' || b.status === 'completed'
    ).length;
    const revenue = bookings
      .filter((b) => b.status === 'paid' || b.status === 'confirmed' || b.status === 'completed')
      .reduce((sum, b) => sum + b.total_price, 0);
    return { total: bookings.length, pendingCount, confirmedCount, revenue };
  }, [bookings]);

  const packageNameById = useMemo(() => {
    const map = new Map<string, string>();
    packages.forEach((p) => map.set(p.id, p.name));
    return map;
  }, [packages]);

  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen bg-[#f8fafc] pt-28 pb-24 px-5 sm:px-8">
        <div className="mx-auto max-w-[560px] bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
          <div className="flex items-center gap-2.5 text-amber-800 font-bold text-[14px]">
            <AlertCircle className="w-5 h-5" />
            <span>Supabase Belum Dikonfigurasi</span>
          </div>
          <h1 className="font-editorial font-extrabold text-[28px] text-[#0f172a]">
            Dashboard Admin Memerlukan Supabase
          </h1>
          <p className="text-[14px] leading-[1.65] text-[#334155]">
            Autentikasi admin dan manajemen database dilindungi oleh Supabase Auth serta Row Level
            Security (RBAC). Tambahkan <code className="bg-slate-100 px-1.5 py-0.5 rounded">VITE_SUPABASE_URL</code> dan{' '}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded">VITE_SUPABASE_ANON_KEY</code> lalu jalankan{' '}
            <code className="bg-slate-100 px-1.5 py-0.5 rounded">supabase/schema.sql</code>.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="px-6 py-2.5 rounded-full bg-[#0f172a] text-white text-[13px] font-semibold cursor-pointer"
          >
            Kembali ke Beranda
          </button>
        </div>
      </div>
    );
  }

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center gap-2 text-[14px] text-[#334155]">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span>Memverifikasi sesi admin...</span>
      </div>
    );
  }

  if (!sessionEmail || !isAdmin) {
    return (
      <div className="min-h-screen bg-[#f8fafc] pt-28 pb-24 px-5 sm:px-8">
        <div className="mx-auto max-w-[440px] bg-white border border-slate-200 rounded-2xl p-8 space-y-6">
          <div>
            <p className="text-[12px] font-semibold text-[#0369a1]">Akses Terbatas · RBAC</p>
            <h1 className="mt-1 font-editorial font-extrabold text-[28px] text-[#0f172a]">
              Login Admin Kanca Trip
            </h1>
            <p className="mt-1.5 text-[13px] text-[#334155]">
              Masuk menggunakan akun Supabase Auth yang memiliki peran <strong>admin</strong> di
              tabel <code className="bg-slate-100 px-1 rounded">profiles</code>.
            </p>
          </div>

          {sessionEmail && !isAdmin && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-[13px] flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-red-700" />
              <div>
                <p className="font-bold">Akses Ditolak</p>
                <p className="mt-0.5">
                  Akun {sessionEmail} bukan administrator. Silakan keluar atau gunakan akun admin.
                </p>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2 font-bold underline cursor-pointer"
                >
                  Keluar dari akun ini
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin_email" className="block text-[12px] font-semibold mb-1.5">
                Email Admin
              </label>
              <input
                id="admin_email"
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@domainanda.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-[14px] focus:outline-2 focus:outline-[#0369a1]"
              />
            </div>
            <div>
              <label htmlFor="admin_password" className="block text-[12px] font-semibold mb-1.5">
                Kata Sandi
              </label>
              <input
                id="admin_password"
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-[14px] focus:outline-2 focus:outline-[#0369a1]"
              />
            </div>
            {loginError && (
              <p role="alert" className="text-[13px] font-semibold text-red-700">
                {loginError}
              </p>
            )}
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#0f172a] text-white text-[14px] font-bold hover:bg-black disabled:opacity-60 cursor-pointer"
            >
              {loggingIn && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Masuk ke Console Admin</span>
            </button>
          </form>

          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="w-full text-[13px] font-semibold text-[#475569] hover:text-[#0f172a] cursor-pointer"
          >
            ← Kembali ke Halaman Utama
          </button>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
    { id: 'bookings', label: 'Pesanan', icon: ClipboardList },
    { id: 'packages', label: 'Paket & Harga', icon: Package },
    { id: 'schedules', label: 'Jadwal & Kuota', icon: CalendarDays },
    { id: 'trust', label: 'Guide & Testimoni', icon: Users },
    { id: 'gallery', label: 'Galeri', icon: ImageIcon },
    { id: 'policies', label: 'Kebijakan', icon: FileText },
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-[250px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 p-4 lg:p-5 flex flex-col justify-between">
        <div>
          <p className="px-3 text-[11px] font-bold text-[#475569] mb-2">
            Admin Console
          </p>
          <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#0f172a] text-white'
                      : 'text-[#334155] hover:bg-slate-100 hover:text-[#0f172a]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block pt-5 mt-5 border-t border-slate-200 space-y-2">
          <p className="text-[12px] font-medium text-[#475569] truncate" title={sessionEmail}>
            {sessionEmail}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="w-full inline-flex items-center justify-center px-3 py-2 rounded-lg bg-slate-100 text-[12px] font-semibold text-[#0f172a] hover:bg-slate-200 cursor-pointer"
          >
            ← Kembali ke Situs
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-300 text-[12px] font-semibold text-[#0f172a] hover:bg-slate-50 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 p-5 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-editorial font-extrabold text-[26px] text-[#0f172a]">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
            <p className="text-[13px] text-[#475569]">
              Data real-time dari Supabase · Dilindungi RLS & verifikasi peran admin
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadAllAdminData}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white text-[12px] font-semibold text-[#0f172a] hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span>Muat Ulang</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 text-[12px] font-semibold text-[#0f172a] cursor-pointer"
            >
              ← Situs
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="lg:hidden inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white text-[12px] font-semibold text-[#0f172a] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className={`px-4 py-3 rounded-xl border text-[13px] font-medium ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-red-50 border-red-300 text-red-900'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* TAB: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Pesanan', value: String(stats.total) },
                { label: 'Pending / Menunggu Bayar', value: String(stats.pendingCount) },
                { label: 'Dibayar / Konfirmasi / Selesai', value: String(stats.confirmedCount) },
                { label: 'Transaksi Terverifikasi', value: formatRupiah(stats.revenue) },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="bg-white border border-slate-200 rounded-xl p-5"
                >
                  <p className="text-[12px] font-medium text-[#475569]">{kpi.label}</p>
                  <p className="mt-2 font-editorial font-extrabold text-[26px] text-[#0f172a] tabular-nums">
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-[13px] text-[#334155]">
              Seluruh angka di atas dihitung langsung dari tabel <code className="bg-slate-100 px-1 rounded">bookings</code>.
              Buka tab <strong>Pesanan</strong> untuk memperbarui status pembayaran atau membatalkan
              pesanan (kuota jadwal akan dikembalikan otomatis saat status diubah menjadi Dibatalkan).
            </div>
          </div>
        )}

        {/* TAB: BOOKINGS */}
        {activeTab === 'bookings' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="search"
                value={bookingSearch}
                onChange={(e) => setBookingSearch(e.target.value)}
                placeholder="Cari kode booking, nama, atau WhatsApp..."
                className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-[13px]"
              />
              <select
                value={bookingStatusFilter}
                onChange={(e) =>
                  setBookingStatusFilter(e.target.value as 'all' | BookingStatus)
                }
                className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-[13px]"
              >
                <option value="all">Semua Status</option>
                {BOOKING_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {BOOKING_STATUS_META[st].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[#334155]">
                    <tr>
                      <th className="px-4 py-3 font-bold">Kode</th>
                      <th className="px-4 py-3 font-bold">Pemesan</th>
                      <th className="px-4 py-3 font-bold">Tanggal</th>
                      <th className="px-4 py-3 font-bold">Basecamp</th>
                      <th className="px-4 py-3 font-bold text-right">Pax</th>
                      <th className="px-4 py-3 font-bold text-right">Total</th>
                      <th className="px-4 py-3 font-bold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredBookings.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-10 text-center text-[#475569]">
                          Belum ada data pemesanan yang sesuai filter.
                        </td>
                      </tr>
                    ) : (
                      filteredBookings.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-bold tabular-nums whitespace-nowrap">
                            {b.booking_code}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#0f172a]">{b.customer_name}</p>
                            <p className="text-[12px] text-[#475569] tabular-nums">
                              {b.customer_phone}
                            </p>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {formatDateID(b.trip_date)}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">{b.basecamp}</td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            {b.participant_count}
                          </td>
                          <td className="px-4 py-3 text-right font-bold tabular-nums whitespace-nowrap">
                            {formatRupiah(b.total_price)}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <select
                              aria-label={`Ubah status ${b.booking_code}`}
                              value={b.status}
                              onChange={async (e) => {
                                const nextStatus = e.target.value as BookingStatus;
                                try {
                                  await adminUpdateBookingStatus(b.id, nextStatus);
                                  flash(
                                    'ok',
                                    `Status ${b.booking_code} diperbarui menjadi ${BOOKING_STATUS_META[nextStatus].label}.`
                                  );
                                  await loadAllAdminData();
                                } catch (err) {
                                  flash(
                                    'err',
                                    err instanceof Error ? err.message : 'Gagal mengubah status.'
                                  );
                                }
                              }}
                              className={`px-2.5 py-1.5 rounded-lg border text-[12px] font-semibold cursor-pointer ${BOOKING_STATUS_META[b.status].badgeClass}`}
                            >
                              {BOOKING_STATUSES.map((st) => (
                                <option key={st} value={st} className="bg-white text-[#0f172a]">
                                  {BOOKING_STATUS_META[st].label}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB: PACKAGES */}
        {activeTab === 'packages' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[#334155]">
                    <tr>
                      <th className="px-4 py-3 font-bold">Nama Paket</th>
                      <th className="px-4 py-3 font-bold">Kategori</th>
                      <th className="px-4 py-3 font-bold text-right">Harga</th>
                      <th className="px-4 py-3 font-bold">Satuan</th>
                      <th className="px-4 py-3 font-bold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {packages.map((pkg) => (
                      <tr key={pkg.id}>
                        <td className="px-4 py-3 font-semibold text-[#0f172a]">{pkg.name}</td>
                        <td className="px-4 py-3 text-[#334155]">
                          {getCategoryLabel(pkg.category)}
                        </td>
                        <td className="px-4 py-3 text-right font-bold tabular-nums">
                          {formatRupiah(pkg.price)}
                        </td>
                        <td className="px-4 py-3">{pkg.unit_label}</td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await adminSavePackage({
                                  id: pkg.id,
                                  slug: pkg.slug,
                                  name: pkg.name,
                                  category: pkg.category,
                                  description: pkg.description,
                                  price: pkg.price,
                                  unit_label: pkg.unit_label,
                                  duration_label: pkg.duration_label ?? null,
                                  min_participants: pkg.min_participants,
                                  max_participants: pkg.max_participants,
                                  image_url: pkg.image_url,
                                  features: pkg.features,
                                  is_active: !pkg.is_active,
                                  sort_order: pkg.sort_order,
                                });
                                flash('ok', `Status paket "${pkg.name}" diperbarui.`);
                                await loadAllAdminData();
                              } catch (err) {
                                flash('err', err instanceof Error ? err.message : 'Gagal update.');
                              }
                            }}
                            className={`px-3 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                              pkg.is_active
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                : 'bg-slate-100 text-slate-600 border-slate-300'
                            }`}
                          >
                            {pkg.is_active ? 'Aktif' : 'Nonaktif'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const parsedPrice = Number(newPkgPrice);
                  if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
                    flash('err', 'Masukkan harga paket yang valid (>= 0).');
                    return;
                  }
                  const cleanSlug = newPkgSlug
                    .trim()
                    .toLowerCase()
                    .replace(/[^a-z0-9-]+/g, '-')
                    .replace(/^-+|-+$/g, '');
                  if (!cleanSlug) {
                    flash('err', 'Slug paket hanya boleh berisi huruf, angka, dan tanda hubung.');
                    return;
                  }
                  await adminSavePackage({
                    slug: cleanSlug,
                    name: newPkgName.trim(),
                    category: newPkgCategory,
                    description: newPkgDesc.trim(),
                    price: Math.round(parsedPrice),
                    unit_label: newPkgUnit.trim() || 'trip',
                    duration_label: '2H1M',
                    min_participants: 1,
                    max_participants: 20,
                    image_url: null,
                    features: [],
                    is_active: true,
                    sort_order: packages.length + 1,
                  });
                  setNewPkgName('');
                  setNewPkgSlug('');
                  setNewPkgPrice('');
                  setNewPkgDesc('');
                  flash('ok', 'Paket baru berhasil ditambahkan.');
                  await loadAllAdminData();
                } catch (err) {
                  flash('err', err instanceof Error ? err.message : 'Gagal menambah paket.');
                }
              }}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <h2 className="font-editorial font-bold text-[19px]">Tambah Paket Baru</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <input
                  required
                  value={newPkgName}
                  onChange={(e) => setNewPkgName(e.target.value)}
                  placeholder="Nama Paket"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                />
                <input
                  required
                  value={newPkgSlug}
                  onChange={(e) => setNewPkgSlug(e.target.value)}
                  placeholder="slug-paket-unik"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                />
                <select
                  value={newPkgCategory}
                  onChange={(e) => setNewPkgCategory(e.target.value as PackageCategory)}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                >
                  <option value="open_trip">Open Trip</option>
                  <option value="private_trip">Private Trip</option>
                  <option value="guide_addon">Guide & Add-ons</option>
                </select>
                <input
                  required
                  type="number"
                  min={0}
                  value={newPkgPrice}
                  onChange={(e) => setNewPkgPrice(e.target.value)}
                  placeholder="Harga (Rp)"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                />
                <input
                  required
                  value={newPkgUnit}
                  onChange={(e) => setNewPkgUnit(e.target.value)}
                  placeholder="Satuan (pax / trip / set)"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                />
              </div>
              <textarea
                required
                rows={2}
                value={newPkgDesc}
                onChange={(e) => setNewPkgDesc(e.target.value)}
                placeholder="Deskripsi singkat paket..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full bg-[#0f172a] text-white text-[13px] font-bold cursor-pointer"
              >
                Simpan Paket
              </button>
            </form>
          </div>
        )}

        {/* TAB: SCHEDULES & QUOTAS */}
        {activeTab === 'schedules' && (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newSchPkgId) return;
                try {
                  if (!Number.isInteger(newSchQuota) || newSchQuota < 1 || newSchQuota > 100) {
                    flash('err', 'Kuota total harus bilangan bulat antara 1 sampai 100.');
                    return;
                  }
                  await adminCreateSchedule({
                    package_id: newSchPkgId,
                    departure_date: newSchDate,
                    basecamp: newSchBasecamp,
                    total_quota: newSchQuota,
                  });
                  flash('ok', 'Jadwal keberangkatan berhasil dibuat.');
                  await loadAllAdminData();
                } catch (err) {
                  flash('err', err instanceof Error ? err.message : 'Gagal membuat jadwal.');
                }
              }}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <h2 className="font-editorial font-bold text-[19px]">
                Tambah Jadwal Keberangkatan Baru
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <select
                  value={newSchPkgId}
                  onChange={(e) => setNewSchPkgId(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                >
                  {packages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  required
                  min={getTodayJakartaIso()}
                  value={newSchDate}
                  onChange={(e) => setNewSchDate(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                />
                <select
                  value={newSchBasecamp}
                  onChange={(e) => setNewSchBasecamp(e.target.value as BasecampName)}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                >
                  {BASECAMPS.map((bc) => (
                    <option key={bc} value={bc}>
                      {bc}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={newSchQuota}
                  onChange={(e) => setNewSchQuota(Number(e.target.value))}
                  placeholder="Kuota total"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full bg-[#0f172a] text-white text-[13px] font-bold cursor-pointer"
              >
                Tambah Jadwal
              </button>
            </form>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[#334155]">
                    <tr>
                      <th className="px-4 py-3 font-bold">Paket</th>
                      <th className="px-4 py-3 font-bold">Tanggal</th>
                      <th className="px-4 py-3 font-bold">Basecamp</th>
                      <th className="px-4 py-3 font-bold text-right">Sisa / Total Kuota</th>
                      <th className="px-4 py-3 font-bold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {schedules.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-[#475569]">
                          Belum ada jadwal keberangkatan yang terdaftar.
                        </td>
                      </tr>
                    ) : (
                      schedules.map((sch) => (
                        <tr key={sch.id}>
                          <td className="px-4 py-3 font-semibold text-[#0f172a]">
                            {packageNameById.get(sch.package_id) ?? sch.package_id}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {formatDateID(sch.departure_date)}
                          </td>
                          <td className="px-4 py-3">{sch.basecamp}</td>
                          <td className="px-4 py-3 text-right font-bold tabular-nums">
                            {sch.remaining_quota} / {sch.total_quota}
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={sch.status}
                              onChange={async (e) => {
                                try {
                                  await adminUpdateSchedule(sch.id, {
                                    status: e.target.value as ScheduleStatus,
                                  });
                                  flash('ok', 'Status jadwal diperbarui.');
                                  await loadAllAdminData();
                                } catch (err) {
                                  flash('err', err instanceof Error ? err.message : 'Gagal update.');
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg border border-slate-300 text-[12px] font-semibold"
                            >
                              <option value="open">Terbuka</option>
                              <option value="full">Penuh</option>
                              <option value="closed">Ditutup</option>
                            </select>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB: GUIDES & TESTIMONIALS */}
        {activeTab === 'trust' && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Guides */}
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const safeUrl = sanitizeExternalUrl(guidePhoto);
                  try {
                    await adminSaveGuide({
                      name: guideName.trim(),
                      role_title: guideRole.trim(),
                      experience_years: guideExp ? Number(guideExp) : null,
                      qualifications: guideQual.trim() || null,
                      bio: guideBio.trim(),
                      photo_url: safeUrl,
                      is_verified: true,
                      is_published: true,
                    });
                    setGuideName('');
                    setGuideExp('');
                    setGuideQual('');
                    setGuideBio('');
                    setGuidePhoto('');
                    flash('ok', 'Profil guide terverifikasi ditambahkan.');
                    await loadAllAdminData();
                  } catch (err) {
                    flash('err', err instanceof Error ? err.message : 'Gagal menyimpan guide.');
                  }
                }}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
              >
                <h2 className="font-editorial font-bold text-[19px]">Tambah Profil Guide</h2>
                <input
                  required
                  value={guideName}
                  onChange={(e) => setGuideName(e.target.value)}
                  placeholder="Nama Lengkap Guide"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    value={guideRole}
                    onChange={(e) => setGuideRole(e.target.value)}
                    placeholder="Peran"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                  />
                  <input
                    type="number"
                    min={0}
                    value={guideExp}
                    onChange={(e) => setGuideExp(e.target.value)}
                    placeholder="Pengalaman (thn)"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                  />
                </div>
                <input
                  value={guideQual}
                  onChange={(e) => setGuideQual(e.target.value)}
                  placeholder="Kualifikasi / Sertifikasi terverifikasi"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                />
                <input
                  value={guidePhoto}
                  onChange={(e) => setGuidePhoto(e.target.value)}
                  placeholder="URL Foto (https://...)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                />
                <textarea
                  required
                  rows={2}
                  value={guideBio}
                  onChange={(e) => setGuideBio(e.target.value)}
                  placeholder="Bio singkat terverifikasi..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-[#0f172a] text-white text-[13px] font-bold cursor-pointer"
                >
                  Simpan Guide
                </button>
              </form>

              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
                {guides.length === 0 ? (
                  <p className="p-6 text-[13px] text-[#475569]">Belum ada profil guide.</p>
                ) : (
                  guides.map((g) => (
                    <div key={g.id} className="p-4 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-[14px]">{g.name}</p>
                        <p className="text-[12px] text-[#475569]">{g.role_title}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await adminDeleteGuide(g.id);
                            flash('ok', 'Profil guide dihapus.');
                            await loadAllAdminData();
                          } catch (err) {
                            flash('err', err instanceof Error ? err.message : 'Gagal menghapus guide.');
                          }
                        }}
                        className="text-[12px] font-semibold text-red-700 hover:underline cursor-pointer"
                      >
                        Hapus
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Testimonials */}
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await adminSaveTestimonial({
                      customer_name: testiName.trim(),
                      trip_type: testiTripType.trim() || null,
                      trip_date: testiDate || null,
                      rating: testiRating,
                      review_text: testiReview.trim(),
                      photo_url: null,
                      is_verified: true,
                      is_published: true,
                    });
                    setTestiName('');
                    setTestiDate('');
                    setTestiReview('');
                    flash('ok', 'Testimoni terverifikasi disimpan.');
                    await loadAllAdminData();
                  } catch (err) {
                    flash('err', err instanceof Error ? err.message : 'Gagal menyimpan.');
                  }
                }}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
              >
                <h2 className="font-editorial font-bold text-[19px]">
                  Tambah Testimoni Terverifikasi
                </h2>
                <input
                  required
                  value={testiName}
                  onChange={(e) => setTestiName(e.target.value)}
                  placeholder="Nama Peserta Asli"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                />
                <div className="grid grid-cols-3 gap-3">
                  <input
                    value={testiTripType}
                    onChange={(e) => setTestiTripType(e.target.value)}
                    placeholder="Jenis Trip"
                    className="col-span-2 px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                  />
                  <select
                    value={testiRating}
                    onChange={(e) => setTestiRating(Number(e.target.value))}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} / 5
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="date"
                  value={testiDate}
                  onChange={(e) => setTestiDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                />
                <textarea
                  required
                  rows={2}
                  value={testiReview}
                  onChange={(e) => setTestiReview(e.target.value)}
                  placeholder="Isi ulasan asli dari pelanggan..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-[#0f172a] text-white text-[13px] font-bold cursor-pointer"
                >
                  Simpan & Publikasikan
                </button>
              </form>

              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
                {testimonials.length === 0 ? (
                  <p className="p-6 text-[13px] text-[#475569]">Belum ada testimoni.</p>
                ) : (
                  testimonials.map((t) => (
                    <div key={t.id} className="p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-bold text-[14px]">
                          {t.customer_name} ({t.rating}/5)
                        </p>
                        <p className="text-[12px] text-[#475569] truncate">{t.review_text}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await adminToggleTestimonial(t.id, !t.is_published, true);
                            flash('ok', 'Visibilitas testimoni diperbarui.');
                            await loadAllAdminData();
                          } catch (err) {
                            flash('err', err instanceof Error ? err.message : 'Gagal memperbarui testimoni.');
                          }
                        }}
                        className="text-[12px] font-semibold text-[#0369a1] hover:underline shrink-0 cursor-pointer"
                      >
                        {t.is_published ? 'Sembunyikan' : 'Terbitkan'}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB: GALLERY */}
        {activeTab === 'gallery' && (
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const safeUrl = sanitizeExternalUrl(galImageUrl);
                if (!safeUrl) {
                  flash('err', 'URL gambar tidak valid (gunakan https:// atau path relatif).');
                  return;
                }
                try {
                  await adminSaveGalleryItem({
                    title: galTitle.trim(),
                    caption: galCaption.trim() || null,
                    category: galCategory,
                    image_url: safeUrl,
                    photographer_credit: 'Kanca Visual',
                    is_published: true,
                  });
                  setGalTitle('');
                  setGalCaption('');
                  setGalImageUrl('');
                  flash('ok', 'Item galeri berhasil ditambahkan.');
                  await loadAllAdminData();
                } catch (err) {
                  flash('err', err instanceof Error ? err.message : 'Gagal menambah galeri.');
                }
              }}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
            >
              <h2 className="font-editorial font-bold text-[19px]">Tambah Foto Galeri</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  required
                  value={galTitle}
                  onChange={(e) => setGalTitle(e.target.value)}
                  placeholder="Judul Foto"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                />
                <select
                  value={galCategory}
                  onChange={(e) => setGalCategory(e.target.value as GalleryCategory)}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                >
                  <option value="sunrise">Sunrise</option>
                  <option value="camp">Camp</option>
                  <option value="guide">Guide</option>
                  <option value="documentation">Dokumentasi</option>
                </select>
                <input
                  required
                  value={galImageUrl}
                  onChange={(e) => setGalImageUrl(e.target.value)}
                  placeholder="URL Gambar (https://...)"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                />
              </div>
              <input
                value={galCaption}
                onChange={(e) => setGalCaption(e.target.value)}
                placeholder="Caption singkat (opsional)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full bg-[#0f172a] text-white text-[13px] font-bold cursor-pointer"
              >
                Simpan ke Galeri
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {gallery.length === 0 ? (
                <p className="text-[13px] text-[#475569]">Belum ada foto di tabel gallery_items.</p>
              ) : (
                gallery.map((item) => {
                  const safeUrl = sanitizeExternalUrl(item.image_url);
                  return (
                    <div
                      key={item.id}
                      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                    >
                      <div className="aspect-[16/10] bg-slate-100 flex items-center justify-center">
                        {safeUrl ? (
                          <img
                            src={safeUrl}
                            alt={item.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[12px] text-[#475569]">URL gambar tidak valid</span>
                        )}
                      </div>
                      <div className="p-4 flex items-center justify-between gap-2">
                        <p className="font-semibold text-[13px] truncate">{item.title}</p>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await adminDeleteGalleryItem(item.id);
                              flash('ok', 'Item galeri dihapus.');
                              await loadAllAdminData();
                            } catch (err) {
                              flash('err', err instanceof Error ? err.message : 'Gagal menghapus foto.');
                            }
                          }}
                          className="text-[12px] font-semibold text-red-700 hover:underline cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB: POLICIES */}
        {activeTab === 'policies' && (
          <div className="space-y-4">
            {policies.map((pol) => {
              const draft = policyEdits[pol.slug] ?? pol;
              return (
                <div
                  key={pol.slug}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-editorial font-bold text-[19px] text-[#0f172a]">
                      {pol.title}
                    </h2>
                    <label className="inline-flex items-center gap-2 text-[12px] font-semibold text-[#334155]">
                      <input
                        type="checkbox"
                        checked={draft.is_placeholder}
                        onChange={(e) =>
                          setPolicyEdits((prev) => ({
                            ...prev,
                            [pol.slug]: { ...draft, is_placeholder: e.target.checked },
                          }))
                        }
                      />
                      <span>Tandai sebagai draft / placeholder</span>
                    </label>
                  </div>
                  <input
                    value={draft.summary ?? ''}
                    onChange={(e) =>
                      setPolicyEdits((prev) => ({
                        ...prev,
                        [pol.slug]: { ...draft, summary: e.target.value },
                      }))
                    }
                    placeholder="Ringkasan kebijakan"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px]"
                  />
                  <textarea
                    rows={4}
                    value={draft.content}
                    onChange={(e) =>
                      setPolicyEdits((prev) => ({
                        ...prev,
                        [pol.slug]: { ...draft, content: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-[13px] leading-[1.6]"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await adminUpdatePolicy(pol.slug, {
                          title: draft.title,
                          summary: draft.summary,
                          content: draft.content,
                          is_placeholder: draft.is_placeholder,
                        });
                        flash('ok', `Kebijakan "${pol.title}" berhasil diperbarui.`);
                        await loadAllAdminData();
                      } catch (err) {
                        flash('err', err instanceof Error ? err.message : 'Gagal menyimpan kebijakan.');
                      }
                    }}
                    className="px-5 py-2 rounded-full bg-[#0f172a] text-white text-[13px] font-bold cursor-pointer"
                  >
                    Simpan Kebijakan
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
