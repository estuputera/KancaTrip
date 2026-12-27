import editorialPrauImg from '../assets/images/editorial_prau_vertical_1798381433120.jpg';
import cinemaFeatureImg from '../assets/images/pkg_cinema_addon_1798381432461.jpg';
import guideLocalImg from '../assets/images/pkg_guide_local_1798381430017.jpg';
import openTripImg from '../assets/images/pkg_open_trip_1798381431505.jpg';
import privateTripImg from '../assets/images/pkg_private_trip_1798381431001.jpg';
import type {
  GalleryItemRecord,
  PackageRecord,
  SitePolicyRecord,
} from '../types/database';

export const HERO_IMAGE_URL =
  '/assets/aistudio/Hooded_Traveler_Over_Misty_Mountain_Valleys_c6414dbe.png';
export const EDITORIAL_PRAU_URL = editorialPrauImg;
export const CINEMA_FEATURE_URL = cinemaFeatureImg;
export const PRIVATE_TRIP_URL = privateTripImg;
export const OPEN_TRIP_URL = openTripImg;
export const GUIDE_LOCAL_URL = guideLocalImg;

/**
 * Preview-only catalog items displayed strictly so the storefront UI remains inspectable
 * when Supabase is not yet connected. Marked `is_preview_only: true` so live booking
 * submission is explicitly blocked until connected to the authoritative Supabase database.
 */
export const PREVIEW_PACKAGES: PackageRecord[] = [
  {
    id: 'preview-private-prau',
    slug: 'private-trip-eksklusif-prau',
    name: 'Private Trip Eksklusif Prau',
    category: 'private_trip',
    duration_label: '2H1M',
    min_participants: 2,
    max_participants: 16,
    description:
      'Pendakian privat dengan ritme santai sesuai keinginan rombongan Anda. Termasuk tenda dome eksklusif, perlengkapan makan hangat, guide lokal, dan pilihan basecamp terbaik di Dieng.',
    price: 750000,
    unit_label: 'pax',
    image_url: PRIVATE_TRIP_URL,
    features: [
      'Tiket simaksi & asuransi pendakian',
      'Tenda dome eksklusif + matras foil',
      'Makan 3x menu hangat di camp',
      'Guide lokal & P3K standar gunung',
      'Dokumentasi foto dasar via ponsel/kamera',
    ],
    highlights: [
      { label: 'Min. Peserta', value: '2 Pax' },
      { label: 'Level Jalur', value: 'Pemula–Menengah' },
      { label: 'Jadwal', value: 'Bebas Pilih' },
    ],
    itinerary: [
      { time: '14.00', activity: 'Registrasi & briefing di basecamp pilihan Dieng/Wonosobo' },
      { time: '15.00', activity: 'Mulai pendakian santai menuju area camp puncak Prau' },
      { time: '18.00', activity: 'Tiba di camp, menikmati senja, makan malam hangat & istirahat' },
      { time: '05.00', activity: 'Sesi golden sunrise Sindoro–Sumbing & kopi pagi puncak' },
      { time: '09.30', activity: 'Turun kembali ke basecamp & selesai' },
    ],
    is_active: true,
    sort_order: 1,
    is_preview_only: true,
  },
  {
    id: 'preview-open-prau',
    slug: 'open-trip-sunrise-prau',
    name: 'Open Trip Sunrise Prau',
    category: 'open_trip',
    duration_label: '2H1M',
    min_participants: 1,
    max_participants: 12,
    description:
      'Perjalanan akhir pekan bersama pendaki baru dalam kuota kecil yang hangat dan tertata. Titik kumpul di Basecamp Patak Banteng atau Dieng dengan pendampingan penuh hingga puncak.',
    price: 285000,
    unit_label: 'pax',
    image_url: OPEN_TRIP_URL,
    features: [
      'Simaksi resmi & briefing keselamatan',
      'Tenda bersama kapasitas nyaman (isi 3)',
      'Kopi hangat, teh & sarapan pagi puncak',
      'Leader berpengalaman jalur Dieng',
      'Dokumentasi grup golden sunrise',
    ],
    highlights: [
      { label: 'Kuota Grup', value: 'Maks 12 Pax' },
      { label: 'Meeting Point', value: 'Patak Banteng' },
      { label: 'Keberangkatan', value: 'Sesuai Jadwal' },
    ],
    itinerary: [
      { time: '15.30', activity: 'Kumpul & perkenalan grup di Basecamp Patak Banteng' },
      { time: '16.30', activity: 'Pendakian bersama leader menuju sabana puncak' },
      { time: '19.30', activity: 'Check-in tenda, makan malam & sesi istirahat' },
      { time: '05.00', activity: 'Hunting sunrise & foto grup di atas lautan awan' },
      { time: '10.00', activity: 'Packing & perjalanan turun kembali ke basecamp' },
    ],
    is_active: true,
    sort_order: 2,
    is_preview_only: true,
  },
  {
    id: 'preview-guide-lokal',
    slug: 'paket-guide-lokal-bersertifikat',
    name: 'Paket Guide Lokal Bersertifikat',
    category: 'guide_addon',
    duration_label: '2H1M',
    min_participants: 1,
    max_participants: 6,
    description:
      'Pendampingan jalur oleh warga asli Dieng & Wonosobo yang menguasai navigasi cuaca, titik camp teduh, dan spot sunrise paling sepi untuk rombongan mandiri hingga 6 orang.',
    price: 450000,
    unit_label: 'trip',
    image_url: GUIDE_LOCAL_URL,
    features: [
      'Navigasi 4 pilihan jalur resmi Prau',
      'Rekomendasi titik tenda terbaik',
      'Komunikasi HT & standar P3K dasar',
      'Maksimal 6 pendaki per 1 guide',
    ],
    highlights: [
      { label: 'Rasio', value: '1 Guide : 6 Pax' },
      { label: 'Jalur', value: '4 Basecamp' },
      { label: 'Pendampingan', value: 'Guide Lokal' },
    ],
    itinerary: [],
    is_active: true,
    sort_order: 3,
    is_preview_only: true,
  },
  {
    id: 'preview-doc-kanca-visual',
    slug: 'addon-dokumentasi-cinematic-kanca-visual',
    name: 'Add-on: Dokumentasi Cinematic by Kanca Visual',
    category: 'guide_addon',
    duration_label: 'Foto + Video',
    min_participants: 1,
    max_participants: 10,
    description:
      'Kru visual khusus dari Kanca Visual mendampingi langkah Anda sejak pendakian senja hingga sunrise. Warna sinematik, grading editorial, dan siap dibagikan.',
    price: 350000,
    unit_label: 'trip',
    image_url: CINEMA_FEATURE_URL,
    features: [
      'Foto editorial high-resolution color-graded',
      '1 reel sinematik vertikal',
      'Pengambilan angle golden hour & blue hour',
      'Pengiriman rapi via tautan privat',
    ],
    highlights: [
      { label: 'Output Foto', value: 'Hi-Res Graded' },
      { label: 'Output Video', value: '1 Reel Vertikal' },
      { label: 'Tim', value: 'Kanca Visual' },
    ],
    itinerary: [],
    is_active: true,
    sort_order: 4,
    is_preview_only: true,
  },
  {
    id: 'preview-porter-pribadi',
    slug: 'addon-porter-pribadi',
    name: 'Add-on: Porter Pribadi (Max 20kg)',
    category: 'guide_addon',
    duration_label: 'Per hari',
    min_participants: 1,
    max_participants: 20,
    description:
      'Fokus menikmati perjalanan tanpa beban logistik berlebih. Porter lokal kami membawa perlengkapan camp dan beban pribadi hingga 20 kg dengan aman sampai area puncak.',
    price: 300000,
    unit_label: 'hari',
    image_url: null,
    svg_variant: 'porter',
    features: [
      'Kapasitas bawa maksimal 20 kg',
      'Bongkar & pasang tenda di lokasi camp',
      'Tersedia untuk naik–turun seluruh basecamp',
    ],
    highlights: [
      { label: 'Kapasitas', value: 'Max 20 kg' },
      { label: 'Cakupan', value: 'Naik & Turun' },
      { label: 'Bonus', value: 'Pasang Tenda' },
    ],
    itinerary: [],
    is_active: true,
    sort_order: 5,
    is_preview_only: true,
  },
  {
    id: 'preview-sewa-sb-matras',
    slug: 'addon-sewa-sleeping-bag-matras',
    name: 'Add-on: Sewa Sleeping Bag & Matras Hangat',
    category: 'guide_addon',
    duration_label: '1 Set',
    min_participants: 1,
    max_participants: 30,
    description:
      'Perlengkapan tidur bersih dan berinsulasi polar tebal untuk suhu malam Gunung Prau. Disiapkan langsung di basecamp sebelum pendakian.',
    price: 65000,
    unit_label: 'set',
    image_url: null,
    svg_variant: 'gear',
    features: [
      'Sleeping bag polar tebal',
      'Matras spon/alumunium foil',
      'Siap ambil langsung di basecamp',
    ],
    highlights: [
      { label: 'Isi Paket', value: 'SB + Matras' },
      { label: 'Lokasi Ambil', value: 'Basecamp' },
      { label: 'Kondisi', value: 'Siap Pakai' },
    ],
    itinerary: [],
    is_active: true,
    sort_order: 6,
    is_preview_only: true,
  },
];

export const DEFAULT_GALLERY_ITEMS: GalleryItemRecord[] = [
  {
    id: 'gal-1',
    title: 'Golden Hour & Blue Hour Framing',
    caption: 'Sesi dokumentasi matahari terbit di atas lautan awan Gunung Prau.',
    category: 'documentation',
    image_url: CINEMA_FEATURE_URL,
    photographer_credit: 'Kanca Visual',
    is_published: true,
    sort_order: 1,
  },
  {
    id: 'gal-2',
    title: 'Estetika Camp Pribadi',
    caption: 'Area camp privat menghadap siluet puncak Sindoro saat fajar.',
    category: 'camp',
    image_url: PRIVATE_TRIP_URL,
    photographer_credit: 'Kanca Visual',
    is_published: true,
    sort_order: 2,
  },
  {
    id: 'gal-3',
    title: 'Momen Grup di Punggungan Sabana',
    caption: 'Perjalanan kelompok kecil menyaksikan sunrise bersama.',
    category: 'sunrise',
    image_url: OPEN_TRIP_URL,
    photographer_credit: 'Kanca Visual',
    is_published: true,
    sort_order: 3,
  },
  {
    id: 'gal-4',
    title: 'Pendampingan Jalur Lokal',
    caption: 'Pengarahan jalur dan informasi puncak bersama guide lapangan.',
    category: 'guide',
    image_url: GUIDE_LOCAL_URL,
    photographer_credit: 'Kanca Visual',
    is_published: true,
    sort_order: 4,
  },
];

export const PLACEHOLDER_POLICIES: SitePolicyRecord[] = [
  {
    id: 'pol-booking-terms',
    slug: 'booking_terms',
    title: 'Syarat & Ketentuan Pemesanan',
    summary: 'Placeholder — Wajib ditinjau dan dilengkapi melalui Dashboard Admin.',
    content:
      '[PLACEHOLDER — Belum diverifikasi] Silakan perbarui ketentuan usia minimum peserta, batas waktu konfirmasi pemesanan, aturan perubahan jadwal, dan dokumen identitas resmi yang diperlukan untuk registrasi simaksi Gunung Prau melalui Dashboard Admin.',
    is_placeholder: true,
  },
  {
    id: 'pol-cancellation',
    slug: 'cancellation',
    title: 'Kebijakan Pembatalan',
    summary: 'Placeholder — Sesuaikan tenggat waktu dan ketentuan cuaca ekstrem.',
    content:
      '[PLACEHOLDER — Belum diverifikasi] Cantumkan ketentuan pembatalan oleh peserta (misalnya H-7, H-3, H-1) serta prosedur penjadwalan ulang apabila jalur pendakian ditutup karena cuaca buruk atau kondisi force majeure oleh pengelola basecamp.',
    is_placeholder: true,
  },
  {
    id: 'pol-refund',
    slug: 'refund',
    title: 'Kebijakan Pengembalian Dana (Refund)',
    summary: 'Placeholder — Belum berlaku sebelum disahkan manajemen Kanca Trip.',
    content:
      '[PLACEHOLDER — Belum diverifikasi] Jelaskan persentase pengembalian dana, estimasi waktu pemrosesan transfer balik, biaya administrasi bila berlaku, dan alternatif reschedule.',
    is_placeholder: true,
  },
  {
    id: 'pol-payment',
    slug: 'payment',
    title: 'Instruksi Pembayaran',
    summary: 'Placeholder — Tambahkan nomor rekening resmi atau QRIS melalui Admin.',
    content:
      '[PLACEHOLDER — Belum diverifikasi] Cantumkan nama bank resmi, nomor rekening atas nama pemilik/badan usaha sah Kanca Trip, persentase DP, batas waktu pelunasan, serta prosedur pengiriman bukti transfer.',
    is_placeholder: true,
  },
  {
    id: 'pol-safety',
    slug: 'safety',
    title: 'Pedoman Keselamatan Pendakian',
    summary: 'Panduan umum — lengkapi SOP resmi lapangan di Dashboard Admin.',
    content:
      '[PLACEHOLDER — Belum diverifikasi] Lengkapi SOP keselamatan resmi Kanca Trip, protokol evakuasi darurat basecamp, kontak darurat resmi, serta aturan wajib membawa turun sampah pribadi dan menjaga ekosistem sabana.',
    is_placeholder: true,
  },
  {
    id: 'pol-privacy',
    slug: 'privacy',
    title: 'Kebijakan Privasi',
    summary: 'Placeholder — Sesuaikan kebijakan pengelolaan data pribadi pelanggan.',
    content:
      '[PLACEHOLDER — Belum diverifikasi] Jelaskan bagaimana data nama, nomor WhatsApp, alamat email, dan catatan pendakian pelanggan disimpan secara aman, hanya diakses administrator berwenang untuk keperluan simaksi dan koordinasi trip, dan tidak dibagikan kepada pihak ketiga.',
    is_placeholder: true,
  },
];

export const HIKING_INFO_CHECKLIST = [
  {
    group: 'Perlengkapan Wajib',
    items: [
      'Sepatu trekking atau sandal gunung dengan sol berdaya cengkeram baik',
      'Jaket tahan angin & dingin (suhu malam Prau dapat turun signifikan)',
      'Raincoat / jas hujan model ponco atau setelan',
      'Headlamp / senter beserta baterai cadangan',
      'Air minum minimal 1,5–2 liter per peserta & camilan energi',
      'Pakaian ganti kering dalam kantong kedap air (drybag/plastik)',
    ],
  },
  {
    group: 'Persiapan Fisik & Dokumen',
    items: [
      'Istirahat cukup malam sebelum keberangkatan ke Dieng/Wonosobo',
      'Latihan jalan cepat atau naik-turun tangga ringan 1–2 minggu sebelumnya',
      'Identitas asli (KTP/SIM/Kartu Pelajar) untuk registrasi simaksi resmi',
      'Obat-obatan pribadi (terutama jika memiliki asma, maag, atau alergi dingin)',
      'Pahami jadwal cuaca terbaru dari pengelola basecamp sebelum mulai mendaki',
    ],
  },
];
