/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Analytics } from '@vercel/analytics/react';
import { MotionConfig } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { AboutPrau } from './components/AboutPrau';
import { BookingStatusPage } from './components/BookingStatusPage';
import { BookingWizard } from './components/BookingWizard';
import { DocumentaryShowcase } from './components/DocumentaryShowcase';
import { FinalCta } from './components/FinalCta';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { HikingInfoPage } from './components/HikingInfoPage';
import { HowToBook } from './components/HowToBook';
import { Navbar } from './components/Navbar';
import { PackageCatalog } from './components/PackageCatalog';
import { PackageDetailModal } from './components/PackageDetailModal';
import { PoliciesPage } from './components/PoliciesPage';
import { TrustSection } from './components/TrustSection';
import {
  DEFAULT_GALLERY_ITEMS,
  PLACEHOLDER_POLICIES,
  PREVIEW_PACKAGES,
} from './data/mockPackages';
import {
  fetchPackages,
  fetchPublicGallery,
  fetchPublicGuides,
  fetchPublicTestimonials,
  fetchSitePolicies,
} from './services/bookingService';
import type {
  AppRoute,
  GalleryItemRecord,
  GuideRecord,
  PackageRecord,
  SitePolicyRecord,
  TestimonialRecord,
} from './types/database';
import { applyRouteSeo } from './utils/seo';

const AdminDashboard = lazy(() => import('./components/AdminDashboard'));

const VALID_ROUTES: readonly AppRoute[] = [
  '/',
  '/booking',
  '/cek-booking',
  '/informasi',
  '/kebijakan',
  '/admin',
];

function parsePathname(pathname: string): AppRoute {
  const cleaned = pathname.replace(/\/+$/, '') || '/';
  return VALID_ROUTES.includes(cleaned as AppRoute) ? (cleaned as AppRoute) : '/';
}

function getInitialPackageIdFromUrl(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('paket');
  } catch {
    return null;
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => parsePathname(window.location.pathname));
  const [preselectedPackageId, setPreselectedPackageId] = useState<string | null>(() =>
    getInitialPackageIdFromUrl()
  );

  const [packages, setPackages] = useState<PackageRecord[]>(PREVIEW_PACKAGES);
  const [packagesSource, setPackagesSource] = useState<'supabase' | 'preview'>('preview');
  const [packagesError, setPackagesError] = useState<string | null>(null);
  const [isLoadingPackages, setIsLoadingPackages] = useState(true);

  const [guides, setGuides] = useState<GuideRecord[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialRecord[]>([]);
  const [galleryItems, setGalleryItems] = useState<GalleryItemRecord[]>(DEFAULT_GALLERY_ITEMS);
  const [policies, setPolicies] = useState<SitePolicyRecord[]>(PLACEHOLDER_POLICIES);

  const [selectedDetail, setSelectedDetail] = useState<PackageRecord | null>(null);

  // Sync browser back/forward buttons
  useEffect(() => {
    const onPopState = () => {
      setRoute(parsePathname(window.location.pathname));
      setPreselectedPackageId(getInitialPackageIdFromUrl());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Update SEO metadata whenever route changes
  useEffect(() => {
    applyRouteSeo(route);
  }, [route]);

  // Initial data load from authoritative Supabase (with honest preview/placeholder states)
  useEffect(() => {
    let active = true;

    fetchPackages()
      .then((res) => {
        if (!active) return;
        setPackages(res.packages);
        setPackagesSource(res.source);
        setPackagesError(res.error);
      })
      .finally(() => {
        if (active) setIsLoadingPackages(false);
      });

    fetchPublicGuides().then((res) => {
      if (active) setGuides(res);
    });

    fetchPublicTestimonials().then((res) => {
      if (active) setTestimonials(res);
    });

    fetchPublicGallery().then((res) => {
      if (active && res.length > 0) setGalleryItems(res);
    });

    fetchSitePolicies().then((res) => {
      if (active && res.length > 0) setPolicies(res);
    });

    return () => {
      active = false;
    };
  }, []);

  const navigate = useCallback((nextRoute: AppRoute, hash?: string) => {
    const targetUrl = hash ? `${nextRoute}#${hash}` : nextRoute;
    if (window.location.pathname + window.location.hash !== targetUrl) {
      window.history.pushState({}, '', targetUrl);
    }
    setRoute(nextRoute);
    if (nextRoute !== '/booking') {
      setPreselectedPackageId(null);
    }

    if (hash) {
      window.setTimeout(() => {
        if (hash === 'top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleBookPackage = useCallback((pkg: PackageRecord) => {
    setPreselectedPackageId(pkg.id);
    const nextUrl = `/booking?paket=${encodeURIComponent(pkg.id)}`;
    window.history.pushState({}, '', nextUrl);
    setRoute('/booking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const docPackage = useMemo(
    () =>
      packages.find(
        (pkg) => pkg.slug === 'addon-dokumentasi-cinematic-kanca-visual'
      ),
    [packages]
  );

  // Full-screen Admin Console (separate from marketing navbar/footer)
  if (route === '/admin') {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense
          fallback={
            <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center">
              <div className="flex items-center gap-2.5 text-[14px] font-semibold text-[#334155]">
                <Loader2 className="w-5 h-5 animate-spin text-[#0369a1]" />
                <span>Memuat Admin Console...</span>
              </div>
            </div>
          }
        >
          <AdminDashboard onNavigate={navigate} />
        </Suspense>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-white text-[#0f172a] overflow-x-clip flex flex-col">
        <Navbar currentRoute={route} onNavigate={navigate} />

        <main className="flex-1">
          {route === '/' && (
            <>
              <Hero onNavigate={navigate} />
              <PackageCatalog
                packages={packages}
                packagesSource={packagesSource}
                packagesError={packagesError}
                isLoading={isLoadingPackages}
                onBookPackage={handleBookPackage}
                onSelectDetail={setSelectedDetail}
              />
              <DocumentaryShowcase
                galleryItems={galleryItems}
                docPackage={docPackage}
                onBookPackage={handleBookPackage}
              />
              <AboutPrau />
              <TrustSection
                guides={guides}
                testimonials={testimonials}
                onNavigate={navigate}
              />
              <HowToBook />
              <FinalCta onNavigate={navigate} />
            </>
          )}

          {route === '/booking' && (
            <BookingWizard
              packages={packages}
              packagesSource={packagesSource}
              packagesError={packagesError}
              policies={policies}
              initialPackageId={preselectedPackageId}
              onNavigate={navigate}
            />
          )}

          {route === '/cek-booking' && <BookingStatusPage onNavigate={navigate} />}

          {route === '/informasi' && (
            <HikingInfoPage guides={guides} onNavigate={navigate} />
          )}

          {route === '/kebijakan' && (
            <PoliciesPage policies={policies} onNavigate={navigate} />
          )}
        </main>

        <Footer onNavigate={navigate} />

        <PackageDetailModal
          pkg={selectedDetail}
          onClose={() => setSelectedDetail(null)}
          onBookPackage={handleBookPackage}
        />

        <Analytics />
      </div>
    </MotionConfig>
  );
}
