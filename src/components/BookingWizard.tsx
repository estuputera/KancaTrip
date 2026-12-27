import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  MessageCircle,
  Minus,
  PauseCircle,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookingServiceError,
  fetchOpenSchedules,
  submitBookingAtomic,
} from '../services/bookingService';
import type {
  AppRoute,
  BasecampName,
  BookingAddonSelection,
  BookingReceipt,
  DepartureScheduleRecord,
  PackageRecord,
  SitePolicyRecord,
} from '../types/database';
import {
  BOOKING_STATUS_META,
  buildWhatsAppInvoiceText,
  buildWhatsAppInvoiceUrl,
  createIdempotencyKey,
  formatDateID,
  formatRupiah,
  getCategoryLabel,
  getMinTripDateIso,
  isValidEmail,
  normalizePhoneDigits,
} from '../utils/format';
import { EASE_EDITORIAL } from './MotionPrimitives';

interface BookingWizardProps {
  packages: PackageRecord[];
  packagesSource: 'supabase' | 'preview';
  packagesError: string | null;
  policies?: SitePolicyRecord[];
  initialPackageId?: string | null;
  onNavigate: (route: AppRoute) => void;
}

const STEP_LABELS = [
  'Pilih Paket',
  'Jadwal',
  'Peserta',
  'Tambahan',
  'Data Diri',
  'Tinjauan',
  'Selesai',
];

const BASECAMPS: BasecampName[] = [
  'Patak Banteng',
  'Dieng',
  'Dwarawati',
  'Kalilembu',
];

export function BookingWizard({
  packages,
  packagesSource,
  packagesError,
  policies = [],
  initialPackageId,
  onNavigate,
}: BookingWizardProps) {
  const tripPackages = useMemo(
    () =>
      packages.filter(
        (pkg) =>
          pkg.category === 'open_trip' ||
          pkg.category === 'private_trip' ||
          pkg.slug.includes('guide')
      ),
    [packages]
  );

  const addonPackages = useMemo(
    () =>
      packages.filter(
        (pkg) => pkg.category === 'guide_addon' && !pkg.slug.includes('guide')
      ),
    [packages]
  );

  const [step, setStep] = useState(0);
  const [selectedPackageId, setSelectedPackageId] = useState<string>(
    initialPackageId || tripPackages[0]?.id || ''
  );
  const [schedules, setSchedules] = useState<DepartureScheduleRecord[]>([]);
  const [schedulesLoading, setSchedulesLoading] = useState(false);
  const [schedulesError, setSchedulesError] = useState<string | null>(null);
  const [selectedScheduleId, setSelectedScheduleId] = useState<string | null>(null);
  const [customDate, setCustomDate] = useState<string>(getMinTripDateIso());
  const [basecamp, setBasecamp] = useState<BasecampName>('Patak Banteng');
  const [participantCount, setParticipantCount] = useState<number>(2);
  const [addons, setAddons] = useState<Record<string, number>>({});
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<BookingReceipt | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedWaMsg, setCopiedWaMsg] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() => createIdempotencyKey());
  const [preselectedAddonName, setPreselectedAddonName] = useState<string | null>(null);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [waCountdown, setWaCountdown] = useState<number | null>(null);
  const [waRedirectPaused, setWaRedirectPaused] = useState(false);
  const [waRedirectAttempted, setWaRedirectAttempted] = useState(false);
  const waLinkRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    if (initialPackageId && tripPackages.some((p) => p.id === initialPackageId)) {
      setSelectedPackageId(initialPackageId);
      setPreselectedAddonName(null);
    } else if (initialPackageId) {
      const matchedAddon = addonPackages.find((p) => p.id === initialPackageId);
      if (matchedAddon) {
        setAddons((prev) => ({
          ...prev,
          [matchedAddon.id]: Math.max(1, prev[matchedAddon.id] ?? 0),
        }));
        setPreselectedAddonName(matchedAddon.name);
        if (!selectedPackageId && tripPackages.length > 0) {
          setSelectedPackageId(tripPackages[0].id);
        }
      }
    } else if (!selectedPackageId && tripPackages.length > 0) {
      setSelectedPackageId(tripPackages[0].id);
    }
  }, [initialPackageId, tripPackages, addonPackages, selectedPackageId]);

  const primaryPkg = useMemo(
    () => tripPackages.find((p) => p.id === selectedPackageId) ?? null,
    [tripPackages, selectedPackageId]
  );

  useEffect(() => {
    if (!primaryPkg) return;
    setParticipantCount((prev) => {
      if (prev < primaryPkg.min_participants) return primaryPkg.min_participants;
      if (prev > primaryPkg.max_participants) return primaryPkg.max_participants;
      return prev;
    });
    setSelectedScheduleId(null);

    if (packagesSource !== 'supabase' || primaryPkg.is_preview_only) {
      setSchedules([]);
      setSchedulesError(
        'Jadwal keberangkatan & kuota real-time hanya muncul setelah Supabase terhubung.'
      );
      return;
    }

    let active = true;
    setSchedulesLoading(true);
    setSchedulesError(null);
    fetchOpenSchedules(primaryPkg.id)
      .then((res) => {
        if (!active) return;
        setSchedules(res.schedules);
        setSchedulesError(res.error);
      })
      .finally(() => {
        if (active) setSchedulesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [primaryPkg, packagesSource]);

  const selectedSchedule = useMemo(
    () => schedules.find((s) => s.id === selectedScheduleId) ?? null,
    [schedules, selectedScheduleId]
  );

  const maxAllowedParticipants = useMemo(() => {
    if (!primaryPkg) return 10;
    if (selectedSchedule) {
      return Math.min(primaryPkg.max_participants, selectedSchedule.remaining_quota);
    }
    return primaryPkg.max_participants;
  }, [primaryPkg, selectedSchedule]);

  // Keep participantCount clamped whenever the selected schedule quota shrinks
  useEffect(() => {
    if (!primaryPkg || !selectedSchedule) return;
    setParticipantCount((prev) => {
      const maxCap = Math.min(primaryPkg.max_participants, selectedSchedule.remaining_quota);
      if (prev > maxCap) return Math.max(primaryPkg.min_participants, maxCap);
      if (prev < primaryPkg.min_participants) return primaryPkg.min_participants;
      return prev;
    });
  }, [primaryPkg, selectedSchedule]);

  const activeAddons: BookingAddonSelection[] = useMemo(
    () =>
      Object.entries(addons)
        .filter(([, qty]) => qty > 0)
        .map(([package_id, quantity]) => ({ package_id, quantity })),
    [addons]
  );

  const estimatedTotal = useMemo(() => {
    if (!primaryPkg) return 0;
    const base =
      primaryPkg.unit_label === 'pax'
        ? primaryPkg.price * participantCount
        : primaryPkg.price;
    const addonTotal = activeAddons.reduce((sum, sel) => {
      const addonPkg = addonPackages.find((p) => p.id === sel.package_id);
      return sum + (addonPkg ? addonPkg.price * sel.quantity : 0);
    }, 0);
    return base + addonTotal;
  }, [primaryPkg, participantCount, activeAddons, addonPackages]);

  const estimatedDp = Math.round(estimatedTotal * 0.5);

  const effectiveDate = selectedSchedule ? selectedSchedule.departure_date : customDate;
  const effectiveBasecamp = selectedSchedule ? selectedSchedule.basecamp : basecamp;

  const adjustAddon = (id: string, delta: number) => {
    const addonPkg = addonPackages.find((p) => p.id === id);
    const maxQty = Math.min(50, addonPkg?.max_participants ?? 50);
    setAddons((prev) => {
      const nextVal = Math.max(0, Math.min(maxQty, (prev[id] ?? 0) + delta));
      return { ...prev, [id]: nextVal };
    });
  };

  const validateCurrentStep = (): boolean => {
    setValidationError(null);
    if (step === 0) {
      if (!primaryPkg) {
        setValidationError('Silakan pilih salah satu paket trip.');
        return false;
      }
      return true;
    }
    if (step === 1) {
      if (primaryPkg?.category === 'open_trip' && !selectedSchedule) {
        setValidationError(
          packagesSource === 'supabase'
            ? 'Pilih salah satu jadwal Open Trip yang masih memiliki kuota.'
            : 'Jadwal Open Trip belum dapat dipilih karena database Supabase belum terhubung.'
        );
        return false;
      }
      if (!selectedSchedule && (!customDate || customDate < getMinTripDateIso())) {
        setValidationError('Pilih tanggal keberangkatan minimal H+1 dari hari ini.');
        return false;
      }
      return true;
    }
    if (step === 2) {
      if (!primaryPkg) return false;
      if (participantCount < primaryPkg.min_participants) {
        setValidationError(
          `Jumlah peserta minimum untuk paket ini adalah ${primaryPkg.min_participants} orang.`
        );
        return false;
      }
      if (participantCount > maxAllowedParticipants) {
        setValidationError(
          `Jumlah peserta melebihi batas kuota yang tersedia (${maxAllowedParticipants} orang).`
        );
        return false;
      }
      return true;
    }
    if (step === 4) {
      if (customerName.trim().length < 2) {
        setValidationError('Nama lengkap minimal 2 karakter.');
        return false;
      }
      const digits = normalizePhoneDigits(customerPhone);
      if (digits.length < 9 || digits.length > 15) {
        setValidationError('Masukkan nomor WhatsApp aktif yang valid (9–15 digit).');
        return false;
      }
      if (!isValidEmail(customerEmail)) {
        setValidationError('Format email tidak valid.');
        return false;
      }
      return true;
    }
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setStep((prev) => Math.min(prev + 1, 5));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setValidationError(null);
    setSubmitError(null);
    setStep((prev) => Math.max(prev - 1, 0));
  };

  const handleSubmit = async () => {
    if (!primaryPkg || isSubmitting) return;
    setSubmitError(null);
    setValidationError(null);

    if (!acceptedTerms) {
      setValidationError(
        'Centang persetujuan Syarat & Ketentuan serta Kebijakan Pembatalan untuk melanjutkan.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const savedReceipt = await submitBookingAtomic({
        idempotency_key: idempotencyKey,
        primary_package_id: primaryPkg.id,
        schedule_id: selectedSchedule?.id ?? null,
        trip_date: effectiveDate,
        basecamp: effectiveBasecamp,
        participant_count: participantCount,
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_email: customerEmail,
        notes,
        addons: activeAddons,
        accepted_terms: acceptedTerms,
      });
      setReceipt(savedReceipt);
      setWaRedirectPaused(false);
      setWaRedirectAttempted(false);
      setWaCountdown(buildWhatsAppInvoiceUrl(savedReceipt) ? 3 : null);
      setStep(6);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof BookingServiceError) {
        setSubmitError(err.message);
      } else {
        setSubmitError(
          'Pemesanan gagal dikirim dan BELUM tersimpan. Silakan coba lagi.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!receipt) return;
    try {
      await navigator.clipboard.writeText(receipt.booking_code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Clipboard may be blocked inside restricted frames
    }
  };

  const handleCopyWaMessage = async () => {
    if (!receipt) return;
    try {
      await navigator.clipboard.writeText(buildWhatsAppInvoiceText(receipt));
      setCopiedWaMsg(true);
      window.setTimeout(() => setCopiedWaMsg(false), 2000);
    } catch {
      // Clipboard may be blocked inside restricted frames
    }
  };

  const handleStartFresh = () => {
    setReceipt(null);
    setSubmitError(null);
    setValidationError(null);
    setAcceptedTerms(false);
    setWaCountdown(null);
    setWaRedirectPaused(false);
    setWaRedirectAttempted(false);
    setCopiedCode(false);
    setCopiedWaMsg(false);
    setIdempotencyKey(createIdempotencyKey());
    setStep(0);
  };

  const waInvoiceUrl = useMemo(
    () => (receipt ? buildWhatsAppInvoiceUrl(receipt) : null),
    [receipt]
  );

  // Smooth 3-second countdown to WhatsApp after booking is persisted on the server
  useEffect(() => {
    if (
      step !== 6 ||
      !waInvoiceUrl ||
      waRedirectPaused ||
      waRedirectAttempted ||
      waCountdown === null
    ) {
      return;
    }

    if (waCountdown <= 0) {
      setWaRedirectAttempted(true);
      try {
        // Navigate top-level window directly (reliable on mobile & desktop, avoids popup blockers);
        // inside an embedded iframe, open via anchor target="_blank" because WhatsApp blocks framing.
        if (window.self === window.top) {
          window.location.assign(waInvoiceUrl);
        } else {
          waLinkRef.current?.click();
        }
      } catch {
        waLinkRef.current?.click();
      }
      return;
    }

    const timer = window.setTimeout(() => {
      setWaCountdown((prev) => (prev === null ? null : prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [step, waInvoiceUrl, waRedirectPaused, waRedirectAttempted, waCountdown]);

  return (
    <div className="min-h-screen bg-[#f8fafc] pt-28 pb-24">
      <div className="mx-auto max-w-[1120px] px-5 sm:px-8">
        {/* Top Heading */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#334155] hover:text-[#0f172a] mb-3 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Beranda</span>
            </button>
            <h1 className="font-editorial font-extrabold text-[32px] sm:text-[42px] leading-[1.06] tracking-[-0.035em] text-[#0f172a]">
              Pemesanan Trip Gunung Prau
            </h1>
            <p className="mt-2 text-[14px] sm:text-[15px] text-[#334155]">
              Harga akhir, ketersediaan kuota, dan kode booking diverifikasi langsung di server
              database.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/cek-booking')}
            className="self-start sm:self-end text-[13px] font-semibold text-[#0369a1] hover:underline cursor-pointer"
          >
            Sudah punya kode booking? Cek status →
          </button>
        </div>

        {/* Honest Database Status Banner */}
        {(packagesSource !== 'supabase' || packagesError) && (
          <div
            role="alert"
            className="mb-8 p-4 sm:p-5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-[13px] leading-[1.6]">
              <p className="font-bold">Mode Pratinjau — Database Belum Terhubung</p>
              <p className="mt-0.5">
                {packagesError ||
                  'Konfigurasi Supabase diperlukan agar pemesanan dan kuota jadwal tersimpan secara sah. Sistem tidak akan membuat konfirmasi palsu.'}
              </p>
            </div>
          </div>
        )}

        {/* Step Progress Strip */}
        <ol
          aria-label="Tahapan pemesanan"
          className="mb-8 flex items-center gap-2 overflow-x-auto pb-2"
        >
          {STEP_LABELS.map((label, idx) => {
            const done = idx < step;
            const current = idx === step;
            return (
              <li key={label} className="flex items-center gap-2 shrink-0">
                <span
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[12px] font-semibold border whitespace-nowrap ${
                    current
                      ? 'bg-[#0f172a] border-[#0f172a] text-white'
                      : done
                      ? 'bg-[#0369a1] border-[#0369a1] text-white'
                      : 'bg-white border-slate-200 text-[#475569]'
                  }`}
                >
                  <span className="tabular-nums">
                    {done ? <Check className="w-3.5 h-3.5" strokeWidth={2.8} /> : idx + 1}
                  </span>
                  <span>{label}</span>
                </span>
                {idx < STEP_LABELS.length - 1 && (
                  <span aria-hidden="true" className="w-4 h-px bg-slate-300 shrink-0" />
                )}
              </li>
            );
          })}
        </ol>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Step Panel */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
            <AnimatePresence mode="wait">
              {step === 0 && (
                <motion.div
                  key="step-0"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: EASE_EDITORIAL }}
                  className="space-y-4"
                >
                  <h2 className="font-editorial font-bold text-[24px] text-[#0f172a]">
                    1. Pilih Paket Utama
                  </h2>
                  <p className="text-[14px] text-[#334155]">
                    Tentukan jenis perjalanan Anda sebelum memilih tanggal dan jumlah peserta.
                  </p>
                  {preselectedAddonName && (
                    <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-[13px] text-sky-900">
                      Layanan tambahan <strong>{preselectedAddonName}</strong> sudah otomatis
                      dimasukkan ke pesanan Anda. Silakan pilih paket trip utama terlebih dahulu.
                    </div>
                  )}
                  <div className="space-y-3 pt-2">
                    {tripPackages.map((pkg) => {
                      const active = pkg.id === selectedPackageId;
                      return (
                        <button
                          key={pkg.id}
                          type="button"
                          onClick={() => setSelectedPackageId(pkg.id)}
                          className={`w-full text-left p-5 rounded-xl border transition-colors cursor-pointer ${
                            active
                              ? 'border-[#0f172a] bg-slate-50 ring-1 ring-[#0f172a]'
                              : 'border-slate-200 bg-white hover:border-slate-400'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="text-[12px] font-semibold text-[#0369a1]">
                                {getCategoryLabel(pkg.category)}
                                {pkg.duration_label ? ` · ${pkg.duration_label}` : ''}
                              </p>
                              <h3 className="mt-1 font-editorial font-bold text-[20px] text-[#0f172a]">
                                {pkg.name}
                              </h3>
                            </div>
                            <p className="text-[18px] font-extrabold text-[#0f172a] tabular-nums">
                              {formatRupiah(pkg.price)}
                              <span className="text-[12px] font-medium text-[#475569]">
                                {' '}/ {pkg.unit_label}
                              </span>
                            </p>
                          </div>
                          <p className="mt-2 text-[13px] leading-[1.6] text-[#334155]">
                            {pkg.description}
                          </p>
                          <p className="mt-3 text-[12px] font-medium text-[#475569] tabular-nums">
                            Kapasitas: {pkg.min_participants}–{pkg.max_participants} peserta
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {step === 1 && (
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: EASE_EDITORIAL }}
                  className="space-y-6"
                >
                  <div>
                    <h2 className="font-editorial font-bold text-[24px] text-[#0f172a]">
                      2. Pilih Tanggal Keberangkatan & Basecamp
                    </h2>
                    <p className="mt-1 text-[14px] text-[#334155]">
                      Kuota kursi ditampilkan langsung dari database — kami tidak menampilkan angka
                      ketersediaan buatan.
                    </p>
                  </div>

                  {schedulesLoading ? (
                    <div className="py-10 flex items-center justify-center gap-2 text-[14px] text-[#334155]">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Memuat jadwal tersedia...</span>
                    </div>
                  ) : schedules.length > 0 ? (
                    <div className="space-y-3">
                      <p className="text-[12px] font-bold text-[#0f172a]">
                        Jadwal Resmi Tersedia
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {schedules.map((sch) => {
                          const active = sch.id === selectedScheduleId;
                          const insufficient =
                            primaryPkg ? sch.remaining_quota < primaryPkg.min_participants : false;
                          return (
                            <button
                              key={sch.id}
                              type="button"
                              disabled={insufficient}
                              onClick={() => setSelectedScheduleId(sch.id)}
                              className={`text-left p-4 rounded-xl border transition-colors ${
                                insufficient
                                  ? 'border-slate-200 bg-slate-50 opacity-65 cursor-not-allowed'
                                  : active
                                    ? 'border-[#0f172a] bg-slate-50 ring-1 ring-[#0f172a] cursor-pointer'
                                    : 'border-slate-200 hover:border-slate-400 cursor-pointer'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#0f172a]">
                                  <Calendar className="w-4 h-4 text-[#0369a1]" />
                                  {formatDateID(sch.departure_date)}
                                </span>
                              </div>
                              <p className="mt-1.5 text-[12px] font-medium text-[#334155]">
                                Basecamp {sch.basecamp} ·{' '}
                                {insufficient ? (
                                  <span className="font-bold text-red-700 tabular-nums">
                                    Sisa {sch.remaining_quota} kursi (min {primaryPkg?.min_participants})
                                  </span>
                                ) : (
                                  <span className="font-bold text-[#0369a1] tabular-nums">
                                    Sisa {sch.remaining_quota} / {sch.total_quota} kursi
                                  </span>
                                )}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-[13px] text-[#334155]">
                      {schedulesError ||
                        'Belum ada jadwal Open Trip terbuka untuk paket ini. Silakan periksa kembali atau pilih Private Trip.'}
                    </div>
                  )}

                  {primaryPkg?.category !== 'open_trip' && (
                    <div className="pt-4 border-t border-slate-200 space-y-4">
                      <p className="text-[12px] font-bold text-[#0f172a]">
                        Atau Pilih Tanggal & Basecamp Kustom ({getCategoryLabel(primaryPkg!.category)})
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="wiz_date"
                            className="block text-[12px] font-semibold text-[#0f172a] mb-1.5"
                          >
                            Tanggal Rencana
                          </label>
                          <input
                            id="wiz_date"
                            type="date"
                            min={getMinTripDateIso()}
                            value={customDate}
                            onChange={(e) => {
                              setSelectedScheduleId(null);
                              setCustomDate(e.target.value);
                            }}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-[14px] text-[#0f172a] focus:outline-2 focus:outline-[#0369a1]"
                          />
                        </div>
                        <div>
                          <span className="block text-[12px] font-semibold text-[#0f172a] mb-1.5">
                            Basecamp
                          </span>
                          <div className="grid grid-cols-2 gap-2">
                            {BASECAMPS.map((bc) => (
                              <button
                                key={bc}
                                type="button"
                                onClick={() => {
                                  setSelectedScheduleId(null);
                                  setBasecamp(bc);
                                }}
                                className={`px-3 py-2 rounded-lg text-[12px] font-semibold border cursor-pointer ${
                                  !selectedScheduleId && basecamp === bc
                                    ? 'bg-[#0f172a] border-[#0f172a] text-white'
                                    : 'bg-white border-slate-200 text-[#334155] hover:border-slate-400'
                                }`}
                              >
                                {bc}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {step === 2 && primaryPkg && (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: EASE_EDITORIAL }}
                  className="space-y-6"
                >
                  <div>
                    <h2 className="font-editorial font-bold text-[24px] text-[#0f172a]">
                      3. Jumlah Peserta
                    </h2>
                    <p className="mt-1 text-[14px] text-[#334155]">
                      Rentang yang diizinkan: {primaryPkg.min_participants} sampai{' '}
                      {maxAllowedParticipants} orang
                      {selectedSchedule
                        ? ` (sisa kuota jadwal: ${selectedSchedule.remaining_quota})`
                        : ''}.
                    </p>
                  </div>

                  <div className="p-6 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                    <div>
                      <p className="text-[14px] font-bold text-[#0f172a]">{primaryPkg.name}</p>
                      <p className="text-[13px] text-[#334155] tabular-nums">
                        {formatRupiah(primaryPkg.price)} / {primaryPkg.unit_label}
                      </p>
                    </div>
                    <div className="inline-flex items-center bg-white border border-slate-300 rounded-full self-start">
                      <button
                        type="button"
                        aria-label="Kurangi jumlah peserta"
                        onClick={() =>
                          setParticipantCount((prev) =>
                            Math.max(primaryPkg.min_participants, prev - 1)
                          )
                        }
                        className="w-11 h-11 inline-flex items-center justify-center rounded-l-full text-[#0f172a] hover:bg-slate-100 cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="min-w-[56px] text-center text-[18px] font-extrabold tabular-nums">
                        {participantCount}
                      </span>
                      <button
                        type="button"
                        aria-label="Tambah jumlah peserta"
                        onClick={() =>
                          setParticipantCount((prev) =>
                            Math.min(maxAllowedParticipants, prev + 1)
                          )
                        }
                        className="w-11 h-11 inline-flex items-center justify-center rounded-r-full text-[#0f172a] hover:bg-slate-100 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div
                  key="step-3"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: EASE_EDITORIAL }}
                  className="space-y-5"
                >
                  <div>
                    <h2 className="font-editorial font-bold text-[24px] text-[#0f172a]">
                      4. Layanan Tambahan (Opsional)
                    </h2>
                    <p className="mt-1 text-[14px] text-[#334155]">
                      Tambahkan dokumentasi sinematik Kanca Visual, porter pribadi, atau sewa
                      perlengkapan tidur sesuai kebutuhan rombongan.
                    </p>
                  </div>

                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                    {addonPackages.map((addon) => {
                      const qty = addons[addon.id] ?? 0;
                      return (
                        <div
                          key={addon.id}
                          className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white"
                        >
                          <div>
                            <h3 className="font-editorial font-bold text-[18px] text-[#0f172a]">
                              {addon.name}
                            </h3>
                            <p className="mt-1 text-[13px] text-[#334155] max-w-[460px]">
                              {addon.description}
                            </p>
                            <p className="mt-1.5 text-[14px] font-bold text-[#0369a1] tabular-nums">
                              {formatRupiah(addon.price)} / {addon.unit_label}
                            </p>
                          </div>
                          <div className="inline-flex items-center border border-slate-300 rounded-full self-start sm:self-center shrink-0">
                            <button
                              type="button"
                              aria-label={`Kurangi ${addon.name}`}
                              onClick={() => adjustAddon(addon.id, -1)}
                              className="w-9 h-9 inline-flex items-center justify-center rounded-l-full hover:bg-slate-100 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="min-w-[36px] text-center text-[14px] font-bold tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              aria-label={`Tambah ${addon.name}`}
                              onClick={() => adjustAddon(addon.id, 1)}
                              className="w-9 h-9 inline-flex items-center justify-center rounded-r-full hover:bg-slate-100 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {step === 4 && (
                <motion.div
                  key="step-4"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: EASE_EDITORIAL }}
                  className="space-y-4"
                >
                  <div>
                    <h2 className="font-editorial font-bold text-[24px] text-[#0f172a]">
                      5. Data Pemesan
                    </h2>
                    <p className="mt-1 text-[14px] text-[#334155]">
                      Informasi pribadi hanya digunakan untuk koordinasi pendakian dan registrasi
                      simaksi resmi.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="wiz_name"
                        className="block text-[12px] font-semibold text-[#0f172a] mb-1.5"
                      >
                        Nama Lengkap *
                      </label>
                      <input
                        id="wiz_name"
                        type="text"
                        required
                        maxLength={120}
                        autoComplete="name"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Sesuai kartu identitas"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-[14px] focus:outline-2 focus:outline-[#0369a1]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="wiz_phone"
                        className="block text-[12px] font-semibold text-[#0f172a] mb-1.5"
                      >
                        Nomor WhatsApp Aktif *
                      </label>
                      <input
                        id="wiz_phone"
                        type="tel"
                        required
                        maxLength={20}
                        autoComplete="tel"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="08xxxxxxxxxx"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-[14px] focus:outline-2 focus:outline-[#0369a1]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="wiz_email"
                        className="block text-[12px] font-semibold text-[#0f172a] mb-1.5"
                      >
                        Alamat Email (opsional)
                      </label>
                      <input
                        id="wiz_email"
                        type="email"
                        maxLength={254}
                        autoComplete="email"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="nama@email.com"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-[14px] focus:outline-2 focus:outline-[#0369a1]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="wiz_notes"
                        className="block text-[12px] font-semibold text-[#0f172a] mb-1.5"
                      >
                        Catatan Khusus (opsional)
                      </label>
                      <textarea
                        id="wiz_notes"
                        rows={3}
                        maxLength={1000}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Kebutuhan diet khusus, permintaan titik jemput Wonosobo, atau preferensi dokumentasi."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-[14px] focus:outline-2 focus:outline-[#0369a1] resize-none"
                      />
                      <p className="mt-1 text-right text-[11px] text-[#475569] tabular-nums">
                        {notes.length} / 1000 karakter
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              {step === 5 && primaryPkg && (
                <motion.div
                  key="step-5"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: EASE_EDITORIAL }}
                  className="space-y-6"
                >
                  <div>
                    <h2 className="font-editorial font-bold text-[24px] text-[#0f172a]">
                      6. Tinjau Detail & Konfirmasi
                    </h2>
                    <p className="mt-1 text-[14px] text-[#334155]">
                      Total akhir akan dihitung ulang secara otomatis oleh server Supabase saat
                      pesanan dikirim.
                    </p>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6 p-5 rounded-xl bg-slate-50 border border-slate-200 text-[13px]">
                    <div>
                      <dt className="text-[#475569]">Paket Utama</dt>
                      <dd className="font-bold text-[#0f172a] mt-0.5">{primaryPkg.name}</dd>
                    </div>
                    <div>
                      <dt className="text-[#475569]">Tanggal & Basecamp</dt>
                      <dd className="font-bold text-[#0f172a] mt-0.5">
                        {formatDateID(effectiveDate)} · {effectiveBasecamp}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#475569]">Jumlah Peserta</dt>
                      <dd className="font-bold text-[#0f172a] mt-0.5 tabular-nums">
                        {participantCount} orang
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#475569]">Pemesan</dt>
                      <dd className="font-bold text-[#0f172a] mt-0.5">
                        {customerName} · {customerPhone}
                      </dd>
                    </div>
                  </dl>

                  <label className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-1 w-4 h-4 accent-[#0f172a]"
                    />
                    <span className="text-[13px] leading-[1.6] text-[#334155]">
                      Saya telah membaca dan menyetujui{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setShowTermsModal(true);
                        }}
                        className="font-semibold text-[#0369a1] underline cursor-pointer"
                      >
                        Syarat & Ketentuan, Kebijakan Pembatalan, dan Privasi
                      </button>{' '}
                      Kanca Trip.
                    </span>
                  </label>

                  {submitError && (
                    <div
                      role="alert"
                      className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-900 space-y-2"
                    >
                      <div className="flex items-start gap-2.5">
                        <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                        <div className="text-[13px] leading-[1.6]">
                          <p className="font-bold">Pemesanan Belum Tersimpan</p>
                          <p className="mt-0.5">{submitError}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={isSubmitting}
                        className="inline-flex items-center gap-1.5 text-[12px] font-bold text-red-800 underline cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Coba Kirim Ulang</span>
                      </button>
                    </div>
                  )}
                </motion.div>
              )}

              {step === 6 && receipt && (
                <motion.div
                  key="step-6"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
                  className="space-y-6"
                >
                  <div className="p-6 rounded-2xl bg-[#071929] text-white">
                    <p className="text-[12px] font-semibold text-[#7dd3fc]">
                      Tersimpan di Database · {BOOKING_STATUS_META[receipt.status].label}
                    </p>
                    <h2 className="mt-2 font-editorial font-extrabold text-[28px] sm:text-[32px] leading-tight">
                      Pesanan Berhasil Diterima
                    </h2>
                    <div className="mt-5 pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="text-[12px] text-slate-300">Kode Booking Resmi</p>
                        <p className="text-[26px] font-extrabold tabular-nums tracking-[0.02em]">
                          {receipt.booking_code}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 text-[12px] font-semibold cursor-pointer"
                      >
                        {copiedCode ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#7dd3fc]" />
                            <span>Disalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Salin Kode</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Direct WhatsApp Confirmation & Payment Card */}
                  {waInvoiceUrl ? (
                    <div className="p-5 sm:p-6 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-4">
                      <div className="flex items-start gap-3">
                        <span className="w-10 h-10 rounded-full bg-[#16a34a] text-white inline-flex items-center justify-center shrink-0">
                          <MessageCircle className="w-5 h-5" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-editorial font-bold text-[19px] text-emerald-950">
                            Konfirmasi & Pembayaran via WhatsApp
                          </h3>
                          <p className="mt-1 text-[13px] leading-[1.6] text-emerald-900">
                            {!waRedirectPaused && !waRedirectAttempted && waCountdown !== null ? (
                              <>
                                Mengarahkan otomatis ke WhatsApp Admin dalam{' '}
                                <strong className="tabular-nums">{waCountdown} detik</strong>{' '}
                                lengkap dengan kode booking &amp; rincian biaya Anda.
                              </>
                            ) : waRedirectAttempted ? (
                              <>
                                WhatsApp telah dibuka. Jika halaman belum muncul otomatis, tekan
                                tombol hijau di bawah untuk konfirmasi &amp; instruksi pembayaran.
                              </>
                            ) : (
                              <>
                                Pengalihan otomatis dijeda. Tekan tombol hijau kapan saja setelah
                                Anda selesai menyimpan kode booking.
                              </>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <a
                          ref={waLinkRef}
                          href={waInvoiceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white text-[14px] font-bold transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>Lanjut ke WhatsApp Sekarang</span>
                          <ExternalLink className="w-4 h-4" />
                        </a>

                        {!waRedirectPaused && !waRedirectAttempted && waCountdown !== null && (
                          <button
                            type="button"
                            onClick={() => setWaRedirectPaused(true)}
                            className="inline-flex items-center gap-1.5 px-4 py-3 rounded-full border border-emerald-300 bg-white text-[13px] font-semibold text-emerald-950 hover:bg-emerald-100 cursor-pointer"
                          >
                            <PauseCircle className="w-4 h-4" />
                            <span>Tunggu Dulu</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={handleCopyWaMessage}
                          className="inline-flex items-center gap-1.5 px-4 py-3 rounded-full border border-emerald-300 bg-white text-[13px] font-semibold text-emerald-950 hover:bg-emerald-100 cursor-pointer"
                        >
                          {copiedWaMsg ? (
                            <>
                              <Check className="w-4 h-4 text-[#16a34a]" />
                              <span>Pesan Disalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-4 h-4" />
                              <span>Salin Pesan</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 space-y-3">
                      <div className="flex items-start gap-2.5">
                        <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                        <div className="text-[13px] leading-[1.6]">
                          <p className="font-bold">Nomor WhatsApp Admin Belum Diatur</p>
                          <p className="mt-0.5">
                            Tambahkan <span className="font-mono text-[12px]">VITE_ADMIN_WHATSAPP</span>{' '}
                            pada konfigurasi environment agar pelanggan otomatis diarahkan ke
                            WhatsApp resmi. Sementara itu, salin pesan konfirmasi di bawah.
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          onClick={handleCopyWaMessage}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0f172a] text-white text-[13px] font-bold hover:bg-black cursor-pointer"
                        >
                          {copiedWaMsg ? (
                            <>
                              <Check className="w-4 h-4 text-[#7dd3fc]" />
                              <span>Pesan Disalin</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-4 h-4" />
                              <span>Salin Pesan Konfirmasi</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate('/kebijakan')}
                          className="inline-flex items-center justify-center px-4 py-2.5 rounded-full border border-amber-400 bg-white text-[13px] font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer"
                        >
                          Lihat Instruksi Pembayaran
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-3 text-[13px]">
                    <h3 className="font-bold text-[#0f172a]">Rincian Server Terverifikasi</h3>
                    <ul className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
                      {receipt.items.map((item, idx) => (
                        <li
                          key={`${item.package_name}-${idx}`}
                          className="p-4 flex items-center justify-between gap-4"
                        >
                          <div>
                            <p className="font-semibold text-[#0f172a]">{item.package_name}</p>
                            <p className="text-[#475569] tabular-nums">
                              {item.quantity} {item.unit_label} × {formatRupiah(item.unit_price)}
                            </p>
                          </div>
                          <span className="font-bold text-[#0f172a] tabular-nums">
                            {formatRupiah(item.subtotal)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="flex items-center justify-between pt-2 text-[15px]">
                      <span className="text-[#334155] font-medium">Total Terhitung Server</span>
                      <span className="font-extrabold text-[#0f172a] text-[20px] tabular-nums">
                        {formatRupiah(receipt.total_price)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-[#475569]">Estimasi DP (50%)</span>
                      <span className="font-bold text-[#0369a1] tabular-nums">
                        {formatRupiah(receipt.dp_amount)}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-[13px] leading-[1.6] text-[#334155]">
                    Simpan kode booking <strong>{receipt.booking_code}</strong> untuk memantau
                    status pembayaran dan konfirmasi keberangkatan melalui halaman{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('/cek-booking')}
                      className="font-bold text-[#0369a1] underline cursor-pointer"
                    >
                      Cek Status Booking
                    </button>
                    .
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={() => onNavigate('/cek-booking')}
                      className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-[#0f172a] text-white text-[14px] font-bold hover:bg-black cursor-pointer"
                    >
                      Cek Status Booking
                    </button>
                    <button
                      type="button"
                      onClick={handleStartFresh}
                      className="inline-flex items-center justify-center px-6 py-3 rounded-full border border-slate-300 text-[14px] font-semibold text-[#0f172a] hover:bg-slate-50 cursor-pointer"
                    >
                      Buat Pemesanan Lain
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {validationError && step < 6 && (
              <p role="alert" className="mt-5 text-[13px] font-semibold text-red-700">
                {validationError}
              </p>
            )}

            {/* Step Controls */}
            {step < 6 && (
              <div className="mt-8 pt-6 border-t border-slate-200 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={step === 0 || isSubmitting}
                  className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full border border-slate-300 text-[13px] font-semibold text-[#0f172a] hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Sebelumnya</span>
                </button>

                {step < 5 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-1.5 px-7 py-3 rounded-full bg-[#0f172a] text-white text-[13px] font-bold hover:bg-black cursor-pointer"
                  >
                    <span>Lanjutkan</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="flex flex-col items-end gap-1.5">
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={isSubmitting || packagesSource !== 'supabase'}
                      className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#0f172a] text-white text-[13px] font-bold hover:bg-black disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Memproses di Server...</span>
                        </>
                      ) : (
                        <>
                          <MessageCircle className="w-4 h-4" />
                          <span>Kirim &amp; Lanjut ke WhatsApp</span>
                        </>
                      )}
                    </button>
                    <p className="text-[11px] font-medium text-right text-[#475569]">
                      {packagesSource !== 'supabase' ? (
                        <span className="text-amber-800">
                          Pengiriman dinonaktifkan hingga Supabase terhubung.
                        </span>
                      ) : (
                        'Setelah tersimpan, Anda otomatis diarahkan ke WA untuk konfirmasi & pembayaran.'
                      )}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sticky Summary Card */}
          <aside className="lg:col-span-4 lg:sticky lg:top-28 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-editorial font-bold text-[20px] text-[#0f172a]">
              Ringkasan Biaya
            </h3>
            <div className="space-y-3 text-[13px] pb-4 border-b border-slate-200">
              {primaryPkg ? (
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#0f172a]">{primaryPkg.name}</p>
                    <p className="text-[#475569] tabular-nums">
                      {primaryPkg.unit_label === 'pax'
                        ? `${participantCount} pax × ${formatRupiah(primaryPkg.price)}`
                        : `1 ${primaryPkg.unit_label}`}
                    </p>
                  </div>
                  <span className="font-bold text-[#0f172a] tabular-nums shrink-0">
                    {formatRupiah(
                      primaryPkg.unit_label === 'pax'
                        ? primaryPkg.price * participantCount
                        : primaryPkg.price
                    )}
                  </span>
                </div>
              ) : (
                <p className="text-[#475569]">Belum ada paket dipilih.</p>
              )}

              {activeAddons.map((sel) => {
                const pkg = addonPackages.find((p) => p.id === sel.package_id);
                if (!pkg) return null;
                return (
                  <div key={sel.package_id} className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-[#0f172a]">{pkg.name}</p>
                      <p className="text-[#475569] tabular-nums">
                        {sel.quantity} {pkg.unit_label}
                      </p>
                    </div>
                    <span className="font-semibold text-[#0f172a] tabular-nums shrink-0">
                      {formatRupiah(pkg.price * sel.quantity)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex items-end justify-between">
              <span className="text-[13px] font-medium text-[#334155]">Estimasi Total</span>
              <span className="text-[22px] font-extrabold text-[#0f172a] tabular-nums">
                {formatRupiah(estimatedTotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[12px] text-[#475569]">
              <span>Estimasi DP (50%)</span>
              <span className="font-bold text-[#0369a1] tabular-nums">
                {formatRupiah(estimatedDp)}
              </span>
            </div>
            <p className="text-[11px] leading-[1.55] text-[#475569] pt-2 border-t border-slate-100">
              Nilai akhir diverifikasi dan dikunci oleh server database saat pemesanan dikirim
              untuk mencegah selisih harga atau kelebihan kuota.
            </p>
          </aside>
        </div>
      </div>

      {/* Inline Policy Summary Modal (keeps wizard form state intact) */}
      <AnimatePresence>
        {showTermsModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Ringkasan Kebijakan Layanan"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowTermsModal(false)}
              className="absolute inset-0 bg-[#071929]/65 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.97 }}
              className="relative z-10 w-full max-w-[680px] max-h-[85vh] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col"
            >
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-editorial font-bold text-[22px] text-[#0f172a]">
                  Syarat, Pembatalan & Privasi
                </h2>
                <button
                  type="button"
                  onClick={() => setShowTermsModal(false)}
                  className="text-[13px] font-bold text-[#334155] hover:text-[#0f172a] cursor-pointer"
                >
                  Tutup
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-5 text-[13px] leading-[1.7] text-[#334155]">
                {policies.map((pol) => (
                  <section key={pol.slug} className="space-y-1.5 pb-4 border-b border-slate-100 last:border-b-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-[15px] text-[#0f172a]">{pol.title}</h3>
                      {pol.is_placeholder && (
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                          Draft
                        </span>
                      )}
                    </div>
                    <p className="whitespace-pre-line">{pol.content}</p>
                  </section>
                ))}
              </div>
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setAcceptedTerms(true);
                    setShowTermsModal(false);
                  }}
                  className="px-5 py-2.5 rounded-full bg-[#0f172a] text-white text-[13px] font-bold cursor-pointer"
                >
                  Setuju & Tutup
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
