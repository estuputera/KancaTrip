-- ============================================================================
-- Kanca Trip — Production Supabase Schema & Migration (Gunung Prau, Dieng)
-- Covers: RBAC Profiles, Packages, Departure Schedules & Quotas,
--         Atomic Bookings RPC (server-side pricing & quota locking),
--         Safe Public Status Lookup RPC, Guides, Testimonials, Gallery,
--         Site Policies, and Strict Row Level Security (RLS).
-- ============================================================================

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- 1a. Profiles (RBAC for Admin Dashboard)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 1b. Packages (Authoritative catalog & pricing)
create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null check (category in ('private_trip', 'open_trip', 'guide_addon')),
  description text not null,
  price integer not null check (price >= 0),
  unit_label text not null default 'pax',
  duration_label text,
  min_participants integer not null default 1 check (min_participants >= 1),
  max_participants integer not null default 20 check (max_participants >= min_participants),
  image_url text,
  features jsonb not null default '[]'::jsonb,
  highlights jsonb not null default '[]'::jsonb,
  itinerary jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 1c. Departure Schedules & Quotas
create table if not exists public.departure_schedules (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.packages(id) on delete cascade,
  departure_date date not null,
  basecamp text not null check (basecamp in ('Patak Banteng', 'Dieng', 'Dwarawati', 'Kalilembu')),
  total_quota integer not null check (total_quota > 0),
  remaining_quota integer not null check (remaining_quota >= 0 and remaining_quota <= total_quota),
  status text not null default 'open' check (status in ('open', 'full', 'closed')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (package_id, departure_date, basecamp)
);

-- 1d. Bookings (6-state lifecycle + idempotency key)
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique,
  idempotency_key text unique,
  schedule_id uuid references public.departure_schedules(id) on delete set null,
  primary_package_id uuid references public.packages(id) on delete set null,
  customer_name text not null check (char_length(trim(customer_name)) >= 2),
  customer_phone text not null check (char_length(regexp_replace(customer_phone, '\D', '', 'g')) between 9 and 15),
  customer_phone_normalized text not null,
  customer_email text,
  trip_date date not null,
  basecamp text not null check (basecamp in ('Patak Banteng', 'Dieng', 'Dwarawati', 'Kalilembu')),
  participant_count integer not null default 1 check (participant_count between 1 and 50),
  notes text,
  total_price integer not null check (total_price >= 0),
  dp_amount integer not null default 0 check (dp_amount >= 0 and dp_amount <= total_price),
  status text not null default 'pending' check (
    status in ('pending', 'waiting_payment', 'paid', 'confirmed', 'completed', 'cancelled')
  ),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 1e. Booking Items (Server-calculated immutable price snapshot)
create table if not exists public.booking_items (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  package_id uuid references public.packages(id) on delete set null,
  package_name text not null,
  unit_label text not null default 'pax',
  quantity integer not null check (quantity > 0),
  unit_price integer not null check (unit_price >= 0),
  subtotal integer not null check (subtotal = quantity * unit_price),
  created_at timestamptz not null default now()
);

-- 1f. Guides (Verified profiles managed by Admin)
create table if not exists public.guides (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role_title text not null,
  experience_years integer check (experience_years is null or experience_years >= 0),
  qualifications text,
  bio text not null,
  photo_url text,
  is_verified boolean not null default false,
  is_published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 1g. Testimonials (Only verified real reviews should be published)
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  trip_type text,
  trip_date date,
  rating integer not null check (rating between 1 and 5),
  review_text text not null,
  photo_url text,
  is_verified boolean not null default false,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 1h. Gallery Items (Kanca Visual editorial showcase)
create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  caption text,
  category text not null default 'sunrise' check (category in ('sunrise', 'camp', 'guide', 'documentation')),
  image_url text not null,
  photographer_credit text default 'Kanca Visual',
  is_published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 1i. Site Policies (Editable business policies)
create table if not exists public.site_policies (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (
    slug in ('booking_terms', 'cancellation', 'refund', 'payment', 'safety', 'privacy')
  ),
  title text not null,
  summary text,
  content text not null,
  is_placeholder boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 2. INDEXES
-- ============================================================================
create index if not exists idx_packages_active_sort on public.packages (is_active, category, sort_order);
create index if not exists idx_schedules_lookup on public.departure_schedules (package_id, departure_date, status);
create index if not exists idx_bookings_status_date on public.bookings (status, trip_date desc);
create index if not exists idx_bookings_code_phone on public.bookings (booking_code, customer_phone_normalized);
create index if not exists idx_booking_items_booking on public.booking_items (booking_id);
create index if not exists idx_testimonials_pub on public.testimonials (is_published, is_verified, created_at desc);
create index if not exists idx_guides_pub on public.guides (is_published, sort_order);
create index if not exists idx_gallery_pub on public.gallery_items (is_published, sort_order);

-- ============================================================================
-- 3. HELPER FUNCTIONS & TRIGGERS
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_packages_updated_at on public.packages;
create trigger trg_packages_updated_at before update on public.packages
  for each row execute function public.set_updated_at();

drop trigger if exists trg_schedules_updated_at on public.departure_schedules;
create trigger trg_schedules_updated_at before update on public.departure_schedules
  for each row execute function public.set_updated_at();

drop trigger if exists trg_bookings_updated_at on public.bookings;
create trigger trg_bookings_updated_at before update on public.bookings
  for each row execute function public.set_updated_at();

drop trigger if exists trg_policies_updated_at on public.site_policies;
create trigger trg_policies_updated_at before update on public.site_policies
  for each row execute function public.set_updated_at();

-- Auto-create profile row with role='customer' when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Role check helper used across all RLS policies
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Normalize Indonesian phone numbers to digits-only starting with 62 when applicable
create or replace function public.normalize_phone(raw_phone text)
returns text
language plpgsql
immutable
as $$
declare
  digits text;
begin
  digits := regexp_replace(coalesce(raw_phone, ''), '\D', '', 'g');
  if left(digits, 1) = '0' then
    digits := '62' || substr(digits, 2);
  end if;
  return digits;
end;
$$;

-- ============================================================================
-- 4. ATOMIC RPC FUNCTIONS (NO CLIENT PRICE OR QUOTA TRUST)
-- ============================================================================

create or replace function public.create_booking_atomic(
  p_idempotency_key text,
  p_primary_package_id uuid,
  p_schedule_id uuid,
  p_trip_date date,
  p_basecamp text,
  p_participant_count integer,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_notes text,
  p_addons jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing public.bookings%rowtype;
  v_primary_pkg public.packages%rowtype;
  v_schedule public.departure_schedules%rowtype;
  v_addon jsonb;
  v_addon_pkg public.packages%rowtype;
  v_addon_qty integer;
  v_addon_id uuid;
  v_seen_addons uuid[] := '{}'::uuid[];
  v_total_price bigint := 0;
  v_dp_amount bigint := 0;
  v_booking_id uuid;
  v_booking_code text;
  v_phone_norm text;
  v_effective_date date;
  v_effective_basecamp text;
  v_items_json jsonb := '[]'::jsonb;
  v_attempt integer := 0;
  v_clean_key text;
begin
  v_clean_key := nullif(trim(coalesce(p_idempotency_key, '')), '');

  -- Idempotency replay protection (require >= 16 chars to prevent short predictable probing)
  if v_clean_key is not null then
    if char_length(v_clean_key) < 16 or char_length(v_clean_key) > 128 then
      raise exception 'Kunci transaksi tidak valid.';
    end if;

    select * into v_existing from public.bookings where idempotency_key = v_clean_key;
    if found then
      select coalesce(jsonb_agg(jsonb_build_object(
        'package_name', package_name,
        'unit_label', unit_label,
        'quantity', quantity,
        'unit_price', unit_price,
        'subtotal', subtotal
      )), '[]'::jsonb)
      into v_items_json
      from public.booking_items where booking_id = v_existing.id;

      return jsonb_build_object(
        'booking_code', v_existing.booking_code,
        'customer_name', v_existing.customer_name,
        'customer_phone', v_existing.customer_phone,
        'trip_date', v_existing.trip_date,
        'basecamp', v_existing.basecamp,
        'participant_count', v_existing.participant_count,
        'notes', v_existing.notes,
        'total_price', v_existing.total_price,
        'dp_amount', v_existing.dp_amount,
        'status', v_existing.status,
        'created_at', v_existing.created_at,
        'items', v_items_json
      );
    end if;
  end if;

  if char_length(trim(coalesce(p_customer_name, ''))) < 2 or char_length(trim(p_customer_name)) > 120 then
    raise exception 'Nama lengkap harus antara 2 sampai 120 karakter.';
  end if;

  v_phone_norm := public.normalize_phone(p_customer_phone);
  if char_length(v_phone_norm) < 9 or char_length(v_phone_norm) > 15 then
    raise exception 'Nomor WhatsApp tidak valid (9–15 digit).';
  end if;

  if p_customer_email is not null and char_length(trim(p_customer_email)) > 0 then
    if char_length(trim(p_customer_email)) > 254 or trim(p_customer_email) !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
      raise exception 'Format email tidak valid.';
    end if;
  end if;

  if p_notes is not null and char_length(p_notes) > 1000 then
    raise exception 'Catatan maksimal 1000 karakter.';
  end if;

  if p_participant_count is null or p_participant_count < 1 or p_participant_count > 50 then
    raise exception 'Jumlah peserta harus antara 1 sampai 50 orang.';
  end if;

  if jsonb_typeof(coalesce(p_addons, '[]'::jsonb)) <> 'array' then
    raise exception 'Format layanan tambahan tidak valid.';
  end if;

  -- Fetch authoritative primary package
  select * into v_primary_pkg
  from public.packages
  where id = p_primary_package_id and is_active = true;

  if not found then
    raise exception 'Paket trip tidak ditemukan atau sedang tidak aktif.';
  end if;

  if p_participant_count < v_primary_pkg.min_participants then
    raise exception 'Jumlah peserta minimum untuk paket ini adalah % orang.', v_primary_pkg.min_participants;
  end if;

  if p_participant_count > v_primary_pkg.max_participants then
    raise exception 'Jumlah peserta maksimum untuk paket ini adalah % orang.', v_primary_pkg.max_participants;
  end if;

  -- Lock & validate departure schedule if supplied (required for open_trip)
  if v_primary_pkg.category = 'open_trip' and p_schedule_id is null then
    raise exception 'Open Trip wajib memilih jadwal keberangkatan yang tersedia.';
  end if;

  if p_schedule_id is not null then
    select * into v_schedule
    from public.departure_schedules
    where id = p_schedule_id and package_id = v_primary_pkg.id
    for update;

    if not found then
      raise exception 'Jadwal keberangkatan tidak ditemukan.';
    end if;

    if v_schedule.status <> 'open' then
      raise exception 'Jadwal keberangkatan yang dipilih sudah ditutup atau penuh.';
    end if;

    if v_schedule.departure_date < current_date then
      raise exception 'Tanggal keberangkatan sudah lewat.';
    end if;

    if v_schedule.remaining_quota < p_participant_count then
      raise exception 'Sisa kuota hanya % kursi untuk jadwal tersebut.', v_schedule.remaining_quota;
    end if;

    v_effective_date := v_schedule.departure_date;
    v_effective_basecamp := v_schedule.basecamp;

    update public.departure_schedules
    set remaining_quota = remaining_quota - p_participant_count,
        status = case when remaining_quota - p_participant_count = 0 then 'full' else 'open' end
    where id = v_schedule.id;
  else
    if p_trip_date is null or p_trip_date < current_date then
      raise exception 'Tanggal rencana pendakian harus hari ini atau setelahnya.';
    end if;
    if p_basecamp not in ('Patak Banteng', 'Dieng', 'Dwarawati', 'Kalilembu') then
      raise exception 'Basecamp tidak valid.';
    end if;
    v_effective_date := p_trip_date;
    v_effective_basecamp := p_basecamp;
  end if;

  -- Calculate authoritative primary item subtotal
  if v_primary_pkg.unit_label = 'pax' then
    v_total_price := v_primary_pkg.price * p_participant_count;
  else
    v_total_price := v_primary_pkg.price;
  end if;

  -- Generate collision-safe booking code
  loop
    v_attempt := v_attempt + 1;
    v_booking_code := 'KCT-' || to_char(current_date, 'YYYY') || '-' || upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 6));
    exit when not exists (select 1 from public.bookings where booking_code = v_booking_code);
    if v_attempt > 10 then
      raise exception 'Gagal membuat kode booking unik. Silakan coba lagi.';
    end if;
  end loop;

  -- Pre-validate add-on prices, deduplicate IDs, and enforce integer bounds
  for v_addon in select * from jsonb_array_elements(coalesce(p_addons, '[]'::jsonb))
  loop
    if jsonb_typeof(v_addon) <> 'object' then
      raise exception 'Item layanan tambahan tidak valid.';
    end if;

    if coalesce(v_addon->>'quantity', '') !~ '^[0-9]+$' then
      raise exception 'Kuantitas layanan tambahan harus berupa bilangan bulat positif.';
    end if;

    v_addon_qty := (v_addon->>'quantity')::integer;
    if v_addon_qty <= 0 or v_addon_qty > 50 then
      raise exception 'Kuantitas layanan tambahan harus antara 1 sampai 50.';
    end if;

    begin
      v_addon_id := (v_addon->>'package_id')::uuid;
    exception when invalid_text_representation then
      raise exception 'ID layanan tambahan tidak valid.';
    end;

    if v_addon_id = any(v_seen_addons) then
      raise exception 'Duplikasi layanan tambahan terdeteksi.';
    end if;
    v_seen_addons := array_append(v_seen_addons, v_addon_id);

    select * into v_addon_pkg
    from public.packages
    where id = v_addon_id
      and is_active = true
      and category = 'guide_addon'
      and id <> v_primary_pkg.id;

    if not found then
      raise exception 'Salah satu layanan tambahan tidak tersedia.';
    end if;

    if v_addon_qty > v_addon_pkg.max_participants then
      raise exception 'Jumlah "%" melebihi batas maksimum (%).', v_addon_pkg.name, v_addon_pkg.max_participants;
    end if;

    v_total_price := v_total_price + (v_addon_pkg.price::bigint * v_addon_qty);
  end loop;

  if v_total_price > 2147483647 then
    raise exception 'Total transaksi melebihi batas sistem.';
  end if;

  v_dp_amount := round(v_total_price * 0.5)::bigint;

  begin
    insert into public.bookings (
      booking_code,
      idempotency_key,
      schedule_id,
      primary_package_id,
      customer_name,
      customer_phone,
      customer_phone_normalized,
      customer_email,
      trip_date,
      basecamp,
      participant_count,
      notes,
      total_price,
      dp_amount,
      status
    )
    values (
      v_booking_code,
      v_clean_key,
      p_schedule_id,
      v_primary_pkg.id,
      trim(p_customer_name),
      trim(p_customer_phone),
      v_phone_norm,
      nullif(trim(coalesce(p_customer_email, '')), ''),
      v_effective_date,
      v_effective_basecamp,
      p_participant_count,
      nullif(trim(coalesce(p_notes, '')), ''),
      v_total_price::integer,
      v_dp_amount::integer,
      'pending'
    )
    returning id into v_booking_id;
  exception when unique_violation then
    if v_clean_key is not null then
      select * into v_existing from public.bookings where idempotency_key = v_clean_key;
      if found then
        select coalesce(jsonb_agg(jsonb_build_object(
          'package_name', package_name,
          'unit_label', unit_label,
          'quantity', quantity,
          'unit_price', unit_price,
          'subtotal', subtotal
        )), '[]'::jsonb)
        into v_items_json
        from public.booking_items where booking_id = v_existing.id;

        return jsonb_build_object(
          'booking_code', v_existing.booking_code,
          'customer_name', v_existing.customer_name,
          'customer_phone', v_existing.customer_phone,
          'trip_date', v_existing.trip_date,
          'basecamp', v_existing.basecamp,
          'participant_count', v_existing.participant_count,
          'notes', v_existing.notes,
          'total_price', v_existing.total_price,
          'dp_amount', v_existing.dp_amount,
          'status', v_existing.status,
          'created_at', v_existing.created_at,
          'items', v_items_json
        );
      end if;
    end if;
    raise exception 'Pesanan duplikat terdeteksi. Silakan muat ulang halaman dan coba lagi.';
  end;

  -- Insert primary booking item snapshot
  insert into public.booking_items (
    booking_id, package_id, package_name, unit_label, quantity, unit_price, subtotal
  )
  values (
    v_booking_id,
    v_primary_pkg.id,
    v_primary_pkg.name,
    v_primary_pkg.unit_label,
    case when v_primary_pkg.unit_label = 'pax' then p_participant_count else 1 end,
    v_primary_pkg.price,
    case when v_primary_pkg.unit_label = 'pax' then v_primary_pkg.price * p_participant_count else v_primary_pkg.price end
  );

  -- Insert add-on item snapshots
  for v_addon in select * from jsonb_array_elements(coalesce(p_addons, '[]'::jsonb))
  loop
    v_addon_qty := (v_addon->>'quantity')::integer;
    select * into v_addon_pkg from public.packages where id = (v_addon->>'package_id')::uuid;

    insert into public.booking_items (
      booking_id, package_id, package_name, unit_label, quantity, unit_price, subtotal
    )
    values (
      v_booking_id,
      v_addon_pkg.id,
      v_addon_pkg.name,
      v_addon_pkg.unit_label,
      v_addon_qty,
      v_addon_pkg.price,
      v_addon_pkg.price * v_addon_qty
    );
  end loop;

  select coalesce(jsonb_agg(jsonb_build_object(
    'package_name', package_name,
    'unit_label', unit_label,
    'quantity', quantity,
    'unit_price', unit_price,
    'subtotal', subtotal
  )), '[]'::jsonb)
  into v_items_json
  from public.booking_items where booking_id = v_booking_id;

  return jsonb_build_object(
    'booking_code', v_booking_code,
    'customer_name', trim(p_customer_name),
    'customer_phone', trim(p_customer_phone),
    'trip_date', v_effective_date,
    'basecamp', v_effective_basecamp,
    'participant_count', p_participant_count,
    'notes', nullif(trim(coalesce(p_notes, '')), ''),
    'total_price', v_total_price,
    'dp_amount', v_dp_amount,
    'status', 'pending',
    'created_at', now(),
    'items', v_items_json
  );
end;
$$;

-- Safe public booking status lookup (requires BOTH booking_code AND normalized phone)
create or replace function public.lookup_booking_status(
  p_booking_code text,
  p_customer_phone text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
  v_items jsonb;
  v_phone_norm text;
begin
  v_phone_norm := public.normalize_phone(p_customer_phone);

  if char_length(trim(coalesce(p_booking_code, ''))) < 5 or char_length(v_phone_norm) < 9 then
    return null;
  end if;

  select * into v_booking
  from public.bookings
  where upper(booking_code) = upper(trim(p_booking_code))
    and customer_phone_normalized = v_phone_norm;

  if not found then
    return null;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'package_name', package_name,
    'unit_label', unit_label,
    'quantity', quantity,
    'unit_price', unit_price,
    'subtotal', subtotal
  )), '[]'::jsonb)
  into v_items
  from public.booking_items where booking_id = v_booking.id;

  return jsonb_build_object(
    'booking_code', v_booking.booking_code,
    'customer_name', v_booking.customer_name,
    'trip_date', v_booking.trip_date,
    'basecamp', v_booking.basecamp,
    'participant_count', v_booking.participant_count,
    'total_price', v_booking.total_price,
    'dp_amount', v_booking.dp_amount,
    'status', v_booking.status,
    'created_at', v_booking.created_at,
    'updated_at', v_booking.updated_at,
    'items', v_items
  );
end;
$$;

-- Admin-only status update that safely restores schedule quota when cancelled
create or replace function public.update_booking_status_admin(
  p_booking_id uuid,
  p_new_status text,
  p_admin_notes text default null
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
  v_old_status text;
begin
  if not public.is_admin() then
    raise exception 'Akses ditolak: hanya administrator yang dapat mengubah status booking.';
  end if;

  if p_new_status not in ('pending', 'waiting_payment', 'paid', 'confirmed', 'completed', 'cancelled') then
    raise exception 'Status booking tidak valid.';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id for update;
  if not found then
    raise exception 'Data booking tidak ditemukan.';
  end if;

  v_old_status := v_booking.status;

  if v_booking.schedule_id is not null then
    -- Restore seats when transitioning into cancelled
    if v_old_status <> 'cancelled' and p_new_status = 'cancelled' then
      update public.departure_schedules
      set remaining_quota = least(total_quota, remaining_quota + v_booking.participant_count),
          status = case when status = 'full' then 'open' else status end
      where id = v_booking.schedule_id;
    -- Re-consume seats if re-opening a cancelled booking
    elsif v_old_status = 'cancelled' and p_new_status <> 'cancelled' then
      update public.departure_schedules
      set remaining_quota = remaining_quota - v_booking.participant_count,
          status = case when remaining_quota - v_booking.participant_count = 0 then 'full' else 'open' end
      where id = v_booking.schedule_id
        and remaining_quota >= v_booking.participant_count;
      if not found then
        raise exception 'Sisa kuota jadwal tidak mencukupi untuk mengaktifkan kembali booking ini.';
      end if;
    end if;
  end if;

  update public.bookings
  set status = p_new_status,
      admin_notes = coalesce(p_admin_notes, admin_notes)
  where id = p_booking_id
  returning * into v_booking;

  return v_booking;
end;
$$;

-- Restrict direct execute permissions and grant explicitly
revoke all on function public.create_booking_atomic(text, uuid, uuid, date, text, integer, text, text, text, text, jsonb) from public;
grant execute on function public.create_booking_atomic(text, uuid, uuid, date, text, integer, text, text, text, text, jsonb) to anon, authenticated;

revoke all on function public.lookup_booking_status(text, text) from public;
grant execute on function public.lookup_booking_status(text, text) to anon, authenticated;

revoke all on function public.update_booking_status_admin(uuid, text, text) from public;
grant execute on function public.update_booking_status_admin(uuid, text, text) to authenticated;

-- ============================================================================
-- 5. STRICT ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.packages enable row level security;
alter table public.departure_schedules enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_items enable row level security;
alter table public.guides enable row level security;
alter table public.testimonials enable row level security;
alter table public.gallery_items enable row level security;
alter table public.site_policies enable row level security;

-- Profiles: users read own profile; admins read all (role updates locked from client!)
drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());

-- Packages: public reads active; admins manage all
drop policy if exists "Public read active packages" on public.packages;
create policy "Public read active packages" on public.packages
  for select to anon, authenticated using (is_active = true or public.is_admin());
drop policy if exists "Admin manage packages" on public.packages;
create policy "Admin manage packages" on public.packages
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Schedules: public reads open future schedules; admins manage all
drop policy if exists "Public read open schedules" on public.departure_schedules;
create policy "Public read open schedules" on public.departure_schedules
  for select to anon, authenticated
  using ((status = 'open' and departure_date >= current_date) or public.is_admin());
drop policy if exists "Admin manage schedules" on public.departure_schedules;
create policy "Admin manage schedules" on public.departure_schedules
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Bookings & Booking Items: ZERO direct public read/insert/update!
-- Creation goes strictly through create_booking_atomic().
-- Public status lookup goes strictly through lookup_booking_status().
drop policy if exists "Allow public insert bookings" on public.bookings;
drop policy if exists "Allow public insert booking items" on public.booking_items;
drop policy if exists "Admin manage bookings" on public.bookings;
create policy "Admin manage bookings" on public.bookings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "Admin manage booking items" on public.booking_items;
create policy "Admin manage booking items" on public.booking_items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Guides: public reads published; admins manage all
drop policy if exists "Public read published guides" on public.guides;
create policy "Public read published guides" on public.guides
  for select to anon, authenticated using (is_published = true or public.is_admin());
drop policy if exists "Admin manage guides" on public.guides;
create policy "Admin manage guides" on public.guides
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Testimonials: public reads ONLY verified + published; admins manage all
drop policy if exists "Public read verified testimonials" on public.testimonials;
create policy "Public read verified testimonials" on public.testimonials
  for select to anon, authenticated using ((is_published = true and is_verified = true) or public.is_admin());
drop policy if exists "Admin manage testimonials" on public.testimonials;
create policy "Admin manage testimonials" on public.testimonials
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Gallery: public reads published; admins manage all
drop policy if exists "Public read published gallery" on public.gallery_items;
create policy "Public read published gallery" on public.gallery_items
  for select to anon, authenticated using (is_published = true or public.is_admin());
drop policy if exists "Admin manage gallery" on public.gallery_items;
create policy "Admin manage gallery" on public.gallery_items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Site Policies: public reads all policies; admins manage all
drop policy if exists "Public read site policies" on public.site_policies;
create policy "Public read site policies" on public.site_policies
  for select to anon, authenticated using (true);
drop policy if exists "Admin manage site policies" on public.site_policies;
create policy "Admin manage site policies" on public.site_policies
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ============================================================================
-- 6. SEED DATA (PACKAGES + EDITABLE POLICY PLACEHOLDERS ONLY)
-- Note: NO fabricated testimonials, NO fake guide bios, NO fake bookings!
-- ============================================================================

insert into public.packages (slug, name, category, description, price, unit_label, duration_label, min_participants, max_participants, features, highlights, itinerary, is_active, sort_order)
values
  (
    'private-trip-eksklusif-prau',
    'Private Trip Eksklusif Prau',
    'private_trip',
    'Pendakian privat dengan ritme santai sesuai keinginan rombongan Anda. Termasuk tenda dome eksklusif, perlengkapan makan hangat, guide lokal, dan pilihan basecamp terbaik di Dieng.',
    750000, 'pax', '2H1M', 2, 16,
    '["Tiket simaksi & asuransi pendakian", "Tenda dome eksklusif + matras foil", "Makan 3x menu hangat di camp", "Guide lokal & P3K standar gunung", "Dokumentasi foto dasar via ponsel/kamera"]'::jsonb,
    '[{"label":"Min. Peserta","value":"2 Pax"},{"label":"Level Jalur","value":"Pemula–Menengah"},{"label":"Jadwal","value":"Bebas Pilih"}]'::jsonb,
    '[{"time":"14.00","activity":"Registrasi & briefing di basecamp pilihan Dieng/Wonosobo"},{"time":"15.00","activity":"Mulai pendakian santai menuju area camp puncak Prau"},{"time":"18.00","activity":"Tiba di camp, menikmati senja, makan malam hangat & istirahat"},{"time":"05.00","activity":"Sesi golden sunrise Sindoro–Sumbing & kopi pagi puncak"},{"time":"09.30","activity":"Turun kembali ke basecamp & selesai"}]'::jsonb,
    true, 1
  ),
  (
    'open-trip-sunrise-prau',
    'Open Trip Sunrise Prau',
    'open_trip',
    'Perjalanan akhir pekan bersama pendaki baru dalam kuota kecil yang hangat dan tertata. Titik kumpul di Basecamp Patak Banteng atau Dieng dengan pendampingan penuh hingga puncak.',
    285000, 'pax', '2H1M', 1, 12,
    '["Simaksi resmi & briefing keselamatan", "Tenda bersama kapasitas nyaman (isi 3)", "Kopi hangat, teh & sarapan pagi puncak", "Leader berpengalaman jalur Dieng", "Dokumentasi grup golden sunrise"]'::jsonb,
    '[{"label":"Kuota Grup","value":"Maks 12 Pax"},{"label":"Meeting Point","value":"Patak Banteng"},{"label":"Keberangkatan","value":"Sesuai Jadwal"}]'::jsonb,
    '[{"time":"15.30","activity":"Kumpul & perkenalan grup di Basecamp Patak Banteng"},{"time":"16.30","activity":"Pendakian bersama leader menuju sabana puncak"},{"time":"19.30","activity":"Check-in tenda, makan malam & istirahat"},{"time":"05.00","activity":"Menikmati sunrise & foto grup di atas lautan awan"},{"time":"10.00","activity":"Packing & perjalanan turun kembali ke basecamp"}]'::jsonb,
    true, 2
  ),
  (
    'paket-guide-lokal-bersertifikat',
    'Paket Guide Lokal Bersertifikat',
    'guide_addon',
    'Pendampingan jalur oleh warga asli Dieng & Wonosobo yang menguasai navigasi cuaca, titik camp teduh, dan spot sunrise paling sepi untuk rombongan mandiri hingga 6 orang.',
    450000, 'trip', '2H1M', 1, 6,
    '["Navigasi 4 pilihan jalur resmi Prau", "Rekomendasi titik tenda terbaik", "Komunikasi HT & standar P3K dasar", "Maksimal 6 pendaki per 1 guide"]'::jsonb,
    '[{"label":"Rasio","value":"1 Guide : 6 Pax"},{"label":"Jalur","value":"4 Basecamp"},{"label":"Pendampingan","value":"Guide Lokal"}]'::jsonb,
    '[]'::jsonb,
    true, 3
  ),
  (
    'addon-dokumentasi-cinematic-kanca-visual',
    'Add-on: Dokumentasi Cinematic by Kanca Visual',
    'guide_addon',
    'Kru visual khusus dari Kanca Visual mendampingi langkah Anda sejak pendakian senja hingga sunrise. Warna sinematik, grading editorial, dan siap dibagikan.',
    350000, 'trip', 'Foto + Video', 1, 10,
    '["Foto editorial high-resolution color-graded", "1 reel sinematik vertikal", "Pengambilan angle golden hour & blue hour", "Pengiriman rapi via tautan privat"]'::jsonb,
    '[{"label":"Output Foto","value":"Hi-Res Graded"},{"label":"Output Video","value":"1 Reel Vertikal"},{"label":"Tim","value":"Kanca Visual"}]'::jsonb,
    '[]'::jsonb,
    true, 4
  ),
  (
    'addon-porter-pribadi',
    'Add-on: Porter Pribadi (Max 20kg)',
    'guide_addon',
    'Fokus menikmati perjalanan tanpa beban logistik berlebih. Porter lokal kami membawa perlengkapan camp dan beban pribadi hingga 20 kg dengan aman sampai area puncak.',
    300000, 'hari', 'Per hari', 1, 20,
    '["Kapasitas bawa maksimal 20 kg", "Bongkar & pasang tenda di lokasi camp", "Tersedia untuk naik–turun seluruh basecamp"]'::jsonb,
    '[{"label":"Kapasitas","value":"Max 20 kg"},{"label":"Cakupan","value":"Naik & Turun"},{"label":"Bonus","value":"Pasang Tenda"}]'::jsonb,
    '[]'::jsonb,
    true, 5
  ),
  (
    'addon-sewa-sleeping-bag-matras',
    'Add-on: Sewa Sleeping Bag & Matras Hangat',
    'guide_addon',
    'Perlengkapan tidur bersih dan berinsulasi polar tebal untuk suhu malam Gunung Prau. Disiapkan langsung di basecamp sebelum pendakian.',
    65000, 'set', '1 Set', 1, 30,
    '["Sleeping bag polar tebal", "Matras spon/alumunium foil", "Siap ambil langsung di basecamp"]'::jsonb,
    '[{"label":"Isi Paket","value":"SB + Matras"},{"label":"Lokasi Ambil","value":"Basecamp"},{"label":"Kondisi","value":"Siap Pakai"}]'::jsonb,
    '[]'::jsonb,
    true, 6
  )
on conflict (slug) do nothing;

insert into public.site_policies (slug, title, summary, content, is_placeholder)
values
  ('booking_terms', 'Syarat & Ketentuan Pemesanan', 'Draft kebijakan pemesanan — wajib ditinjau & diperbarui oleh Admin sebelum publikasi resmi.', '[PLACEHOLDER — Harap isi melalui Dashboard Admin] Cantumkan ketentuan usia minimum peserta, batas waktu konfirmasi pemesanan, aturan perubahan jadwal, serta dokumen identitas yang diperlukan untuk registrasi simaksi Gunung Prau.', true),
  ('cancellation', 'Kebijakan Pembatalan', 'Draft kebijakan pembatalan — sesuaikan persentase dan tenggat waktu resmi Kanca Trip.', '[PLACEHOLDER — Harap isi melalui Dashboard Admin] Jelaskan ketentuan pembatalan oleh peserta (misalnya H-7, H-3, H-1) serta prosedur pembatalan apabila jalur ditutup karena cuaca ekstrem atau force majeure oleh pengelola basecamp.', true),
  ('refund', 'Kebijakan Pengembalian Dana (Refund)', 'Draft kebijakan refund — belum berlaku sebelum disahkan Admin.', '[PLACEHOLDER — Harap isi melalui Dashboard Admin] Tentukan mekanisme pengembalian DP/pelunasan, estimasi hari kerja pemrosesan refund, biaya administrasi bank bila ada, serta opsi reschedule sebagai pengganti refund.', true),
  ('payment', 'Instruksi Pembayaran', 'Draft metode pembayaran — tambahkan rekening bank / QRIS resmi di Dashboard Admin.', '[PLACEHOLDER — Harap isi melalui Dashboard Admin] Masukkan nama bank resmi, nomor rekening atas nama badan usaha/pemilik resmi Kanca Trip, nominal DP yang diwajibkan, batas waktu pelunasan, serta prosedur pengiriman bukti transfer.', true),
  ('safety', 'Pedoman Keselamatan Pendakian', 'Panduan dasar keselamatan jalur Gunung Prau yang dapat diperbarui sesuai SOP terbaru.', '[PLACEHOLDER — Harap lengkapi SOP resmi melalui Dashboard Admin] Pastikan setiap peserta mematuhi instruksi guide lokal, melaporkan kondisi medis sebelum mendaki, membawa pakaian hangat & jas hujan, tidak memisahkan diri dari rombongan, dan membawa turun seluruh sampah pribadi.', true),
  ('privacy', 'Kebijakan Privasi', 'Draft perlindungan data pribadi pelanggan Kanca Trip.', '[PLACEHOLDER — Harap isi melalui Dashboard Admin] Jelaskan bagaimana nama, nomor WhatsApp, alamat email, dan catatan pendakian pelanggan digunakan semata-mata untuk kebutuhan administrasi trip, registrasi simaksi, serta koordinasi keberangkatan dan tidak diperjualbelikan kepada pihak ketiga.', true)
on conflict (slug) do nothing;

-- After creating your admin account in Supabase Auth (Email/Password), promote it manually in SQL Editor:
-- update public.profiles set role = 'admin' where email = 'EMAIL_ADMIN_ANDA';
