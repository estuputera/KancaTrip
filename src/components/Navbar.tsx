import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { ArrowRight, Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AppRoute } from '../types/database';
import { KancaLogo } from './KancaLogo';
import { EASE_EDITORIAL } from './MotionPrimitives';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute, hash?: string) => void;
}

const NAV_LINKS: Array<{ label: string; route: AppRoute; hash?: string }> = [
  { label: 'Paket Trip', route: '/', hash: 'paket' },
  { label: 'Panduan', route: '/informasi' },
  { label: 'Cek Booking', route: '/cek-booking' },
  { label: 'Kebijakan', route: '/kebijakan' },
];

export function Navbar({ currentRoute, onNavigate }: NavbarProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 56);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const overHero = currentRoute === '/' && !isScrolled;

  const handleNavClick = (route: AppRoute, hash?: string) => {
    setMobileMenuOpen(false);
    onNavigate(route, hash);
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
        overHero
          ? 'bg-gradient-to-b from-[#071929]/72 via-[#071929]/28 to-transparent text-white'
          : 'bg-white/92 backdrop-blur-lg text-[#0f172a] border-b border-slate-200/80 shadow-[0_6px_30px_-20px_rgba(15,23,42,0.28)]'
      }`}
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 py-4 sm:py-5 grid grid-cols-2 lg:grid-cols-3 items-center gap-4">
        {/* Kiri: High-Contrast Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('/', 'top');
          }}
          className="justify-self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] rounded-lg"
          aria-label="Kanca Trip Beranda"
        >
          <KancaLogo
            tone={overHero ? 'light' : 'dark'}
            tripColorClass={
              overHero
                ? 'text-[#ffffff] drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)]'
                : undefined
            }
          />
        </a>

        {/* Tengah: 4 Nav Links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden lg:flex items-center justify-center gap-8"
        >
          {NAV_LINKS.map((link) => {
            const isActive =
              !link.hash && currentRoute === link.route;
            return (
              <a
                key={`${link.route}-${link.hash ?? ''}`}
                href={link.hash ? `/#${link.hash}` : link.route}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(link.route, link.hash);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`nav-underline text-[14px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] rounded-sm ${
                  overHero
                    ? 'text-white/95 hover:text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]'
                    : isActive
                      ? 'text-[#0369a1]'
                      : 'text-[#0f172a]/80 hover:text-[#0f172a]'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Kanan: Primary CTA & Mobile Menu Toggle */}
        <div className="justify-self-end flex items-center gap-2.5 sm:gap-3 shrink-0">
          <motion.button
            type="button"
            onClick={() => handleNavClick('/booking')}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            className={`hidden sm:inline-flex items-center justify-center gap-1.5 px-6 py-2.5 rounded-full text-[14px] font-semibold whitespace-nowrap shrink-0 transition-all duration-200 shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] ${
              overHero
                ? 'bg-white text-[#0f172a] hover:bg-[#f1f5f9]'
                : 'bg-[#0f172a] text-white hover:bg-black'
            }`}
          >
            <span>Pesan Sekarang</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.4} />
          </motion.button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileMenuOpen}
            className={`lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] ${
              overHero
                ? 'bg-[#0f172a]/55 backdrop-blur-sm border border-white/20 text-white hover:bg-[#0f172a]/80'
                : 'bg-slate-100 text-[#0f172a] hover:bg-slate-200/80'
            }`}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Smooth scroll progress hairline */}
      <motion.div
        style={{ scaleX: smoothProgress }}
        className={`origin-left h-[2px] w-full bg-gradient-to-r from-[#0284c7] via-[#38bdf8] to-[#f59e0b] transition-opacity duration-300 ${
          overHero ? 'opacity-0' : 'opacity-100'
        }`}
      />

      {/* Mobile Menu Dropdown */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
            className="lg:hidden bg-white/95 backdrop-blur-xl text-[#0f172a] border-t border-slate-200/80 px-6 py-6 shadow-xl"
          >
            <nav aria-label="Navigasi seluler" className="flex flex-col gap-3.5">
              {NAV_LINKS.map((link) => {
                const isActive = !link.hash && currentRoute === link.route;
                return (
                  <a
                    key={`mobile-${link.route}-${link.hash ?? ''}`}
                    href={link.hash ? `/#${link.hash}` : link.route}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick(link.route, link.hash);
                    }}
                    className={`text-[16px] font-semibold py-1.5 transition-colors ${
                      isActive ? 'text-[#0369a1]' : 'text-[#0f172a] hover:text-[#0284c7]'
                    }`}
                  >
                    {link.label}
                  </a>
                );
              })}
              <button
                type="button"
                onClick={() => handleNavClick('/booking')}
                className="mt-2 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#0f172a] text-white text-[14px] font-semibold cursor-pointer"
              >
                <span>Pesan Sekarang</span>
                <ArrowRight className="w-4 h-4" strokeWidth={2.4} />
              </button>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
