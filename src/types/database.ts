export type PackageCategory = 'private_trip' | 'open_trip' | 'guide_addon';

export type FilterCategory = 'semua' | PackageCategory;

export type BasecampName = 'Patak Banteng' | 'Dieng' | 'Dwarawati' | 'Kalilembu';

export type BookingStatus =
  | 'pending'
  | 'waiting_payment'
  | 'paid'
  | 'confirmed'
  | 'completed'
  | 'cancelled';

export type ScheduleStatus = 'open' | 'full' | 'closed';

export type PolicySlug =
  | 'booking_terms'
  | 'cancellation'
  | 'refund'
  | 'payment'
  | 'safety'
  | 'privacy';

export type GalleryCategory = 'sunrise' | 'camp' | 'guide' | 'documentation';

export type AppRoute =
  | '/'
  | '/booking'
  | '/cek-booking'
  | '/informasi'
  | '/kebijakan'
  | '/admin';

export interface PackageHighlight {
  label: string;
  value: string;
}

export interface PackageItineraryStep {
  time: string;
  activity: string;
}

export interface ProfileRecord {
  id: string;
  email: string;
  full_name: string | null;
  role: 'customer' | 'admin';
  created_at: string;
  updated_at: string;
}

export interface PackageRecord {
  id: string;
  slug: string;
  name: string;
  category: PackageCategory;
  description: string;
  price: number;
  unit_label: string;
  duration_label?: string | null;
  min_participants: number;
  max_participants: number;
  image_url: string | null;
  svg_variant?: 'porter' | 'gear';
  features: string[];
  highlights: PackageHighlight[];
  itinerary: PackageItineraryStep[];
  is_active: boolean;
  sort_order: number;
  is_preview_only?: boolean;
}

export interface DepartureScheduleRecord {
  id: string;
  package_id: string;
  departure_date: string;
  basecamp: BasecampName;
  total_quota: number;
  remaining_quota: number;
  status: ScheduleStatus;
  notes: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface BookingRecord {
  id: string;
  booking_code: string;
  idempotency_key: string | null;
  schedule_id: string | null;
  primary_package_id: string | null;
  customer_name: string;
  customer_phone: string;
  customer_phone_normalized: string;
  customer_email: string | null;
  trip_date: string;
  basecamp: BasecampName;
  participant_count: number;
  notes: string | null;
  total_price: number;
  dp_amount: number;
  status: BookingStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookingItemSnapshot {
  package_name: string;
  unit_label: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface BookingReceipt {
  booking_code: string;
  customer_name: string;
  customer_phone?: string;
  trip_date: string;
  basecamp: BasecampName;
  participant_count: number;
  notes?: string | null;
  total_price: number;
  dp_amount: number;
  status: BookingStatus;
  created_at: string;
  updated_at?: string;
  items: BookingItemSnapshot[];
}

export interface GuideRecord {
  id: string;
  name: string;
  role_title: string;
  experience_years: number | null;
  qualifications: string | null;
  bio: string;
  photo_url: string | null;
  is_verified: boolean;
  is_published: boolean;
  sort_order: number;
}

export interface TestimonialRecord {
  id: string;
  customer_name: string;
  trip_type: string | null;
  trip_date: string | null;
  rating: number;
  review_text: string;
  photo_url: string | null;
  is_verified: boolean;
  is_published: boolean;
}

export interface GalleryItemRecord {
  id: string;
  title: string;
  caption: string | null;
  category: GalleryCategory;
  image_url: string;
  photographer_credit: string | null;
  is_published: boolean;
  sort_order: number;
}

export interface SitePolicyRecord {
  id: string;
  slug: PolicySlug;
  title: string;
  summary: string | null;
  content: string;
  is_placeholder: boolean;
  updated_at?: string;
}

export interface BookingAddonSelection {
  package_id: string;
  quantity: number;
}

export interface CreateBookingInput {
  idempotency_key: string;
  primary_package_id: string;
  schedule_id: string | null;
  trip_date: string;
  basecamp: BasecampName;
  participant_count: number;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  notes: string;
  addons: BookingAddonSelection[];
  accepted_terms: boolean;
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          role: 'customer' | 'admin';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          role?: 'customer' | 'admin';
        };
        Update: {
          full_name?: string | null;
        };
        Relationships: [];
      };
      packages: {
        Row: {
          id: string;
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
          highlights: PackageHighlight[];
          itinerary: PackageItineraryStep[];
          is_active: boolean;
          sort_order: number;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          category: PackageCategory;
          description: string;
          price: number;
          unit_label?: string;
          duration_label?: string | null;
          min_participants?: number;
          max_participants?: number;
          image_url?: string | null;
          features?: string[];
          highlights?: PackageHighlight[];
          itinerary?: PackageItineraryStep[];
          is_active?: boolean;
          sort_order?: number;
        };
        Update: {
          slug?: string;
          name?: string;
          category?: PackageCategory;
          description?: string;
          price?: number;
          unit_label?: string;
          duration_label?: string | null;
          min_participants?: number;
          max_participants?: number;
          image_url?: string | null;
          features?: string[];
          highlights?: PackageHighlight[];
          itinerary?: PackageItineraryStep[];
          is_active?: boolean;
          sort_order?: number;
        };
        Relationships: [];
      };
      departure_schedules: {
        Row: {
          id: string;
          package_id: string;
          departure_date: string;
          basecamp: BasecampName;
          total_quota: number;
          remaining_quota: number;
          status: ScheduleStatus;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          package_id: string;
          departure_date: string;
          basecamp: BasecampName;
          total_quota: number;
          remaining_quota: number;
          status?: ScheduleStatus;
          notes?: string | null;
        };
        Update: {
          departure_date?: string;
          basecamp?: BasecampName;
          total_quota?: number;
          remaining_quota?: number;
          status?: ScheduleStatus;
          notes?: string | null;
        };
        Relationships: [];
      };
      bookings: {
        Row: {
          id: string;
          booking_code: string;
          idempotency_key: string | null;
          schedule_id: string | null;
          primary_package_id: string | null;
          customer_name: string;
          customer_phone: string;
          customer_phone_normalized: string;
          customer_email: string | null;
          trip_date: string;
          basecamp: BasecampName;
          participant_count: number;
          notes: string | null;
          total_price: number;
          dp_amount: number;
          status: BookingStatus;
          admin_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          booking_code: string;
          customer_name: string;
          customer_phone: string;
          customer_phone_normalized: string;
          trip_date: string;
          basecamp: BasecampName;
          total_price: number;
        };
        Update: {
          status?: BookingStatus;
          admin_notes?: string | null;
        };
        Relationships: [];
      };
      booking_items: {
        Row: {
          id: string;
          booking_id: string;
          package_id: string | null;
          package_name: string;
          unit_label: string;
          quantity: number;
          unit_price: number;
          subtotal: number;
        };
        Insert: {
          booking_id: string;
          package_id?: string | null;
          package_name: string;
          unit_label: string;
          quantity: number;
          unit_price: number;
          subtotal: number;
        };
        Update: {
          quantity?: number;
        };
        Relationships: [];
      };
      guides: {
        Row: {
          id: string;
          name: string;
          role_title: string;
          experience_years: number | null;
          qualifications: string | null;
          bio: string;
          photo_url: string | null;
          is_verified: boolean;
          is_published: boolean;
          sort_order: number;
        };
        Insert: {
          name: string;
          role_title: string;
          experience_years?: number | null;
          qualifications?: string | null;
          bio: string;
          photo_url?: string | null;
          is_verified?: boolean;
          is_published?: boolean;
          sort_order?: number;
        };
        Update: {
          name?: string;
          role_title?: string;
          experience_years?: number | null;
          qualifications?: string | null;
          bio?: string;
          photo_url?: string | null;
          is_verified?: boolean;
          is_published?: boolean;
          sort_order?: number;
        };
        Relationships: [];
      };
      testimonials: {
        Row: {
          id: string;
          customer_name: string;
          trip_type: string | null;
          trip_date: string | null;
          rating: number;
          review_text: string;
          photo_url: string | null;
          is_verified: boolean;
          is_published: boolean;
        };
        Insert: {
          customer_name: string;
          trip_type?: string | null;
          trip_date?: string | null;
          rating: number;
          review_text: string;
          photo_url?: string | null;
          is_verified?: boolean;
          is_published?: boolean;
        };
        Update: {
          customer_name?: string;
          trip_type?: string | null;
          trip_date?: string | null;
          rating?: number;
          review_text?: string;
          photo_url?: string | null;
          is_verified?: boolean;
          is_published?: boolean;
        };
        Relationships: [];
      };
      gallery_items: {
        Row: {
          id: string;
          title: string;
          caption: string | null;
          category: GalleryCategory;
          image_url: string;
          photographer_credit: string | null;
          is_published: boolean;
          sort_order: number;
        };
        Insert: {
          title: string;
          caption?: string | null;
          category?: GalleryCategory;
          image_url: string;
          photographer_credit?: string | null;
          is_published?: boolean;
          sort_order?: number;
        };
        Update: {
          title?: string;
          caption?: string | null;
          category?: GalleryCategory;
          image_url?: string;
          photographer_credit?: string | null;
          is_published?: boolean;
          sort_order?: number;
        };
        Relationships: [];
      };
      site_policies: {
        Row: {
          id: string;
          slug: PolicySlug;
          title: string;
          summary: string | null;
          content: string;
          is_placeholder: boolean;
          updated_at: string;
        };
        Insert: {
          slug: PolicySlug;
          title: string;
          summary?: string | null;
          content: string;
          is_placeholder?: boolean;
        };
        Update: {
          title?: string;
          summary?: string | null;
          content?: string;
          is_placeholder?: boolean;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      create_booking_atomic: {
        Args: {
          p_idempotency_key: string;
          p_primary_package_id: string;
          p_schedule_id: string | null;
          p_trip_date: string;
          p_basecamp: string;
          p_participant_count: number;
          p_customer_name: string;
          p_customer_phone: string;
          p_customer_email: string | null;
          p_notes: string | null;
          p_addons: BookingAddonSelection[];
        };
        Returns: BookingReceipt;
      };
      lookup_booking_status: {
        Args: {
          p_booking_code: string;
          p_customer_phone: string;
        };
        Returns: BookingReceipt | null;
      };
      update_booking_status_admin: {
        Args: {
          p_booking_id: string;
          p_new_status: BookingStatus;
          p_admin_notes?: string | null;
        };
        Returns: {
          id: string;
          status: BookingStatus;
          admin_notes: string | null;
        };
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
