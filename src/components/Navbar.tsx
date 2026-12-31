import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { ArrowUpRight, Lock, Menu, Moon, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { isSafeHref } from '../lib/api';

const NAV_ITEMS = [
  { id: 'home', index: '00', label: 'Home' },
  { id: 'about', index: '01', label: 'About' },
  { id: 'experience', index: '02', label: 'Experience' },
  { id: 'projects', index: '03', label: 'Projects' },
  { id: 'skills', index: '04', label: 'Skills' },
  { id: 'certifications', index: '05', label: 'Certifications' },
  { id: 'resume', index: '06', label: 'Resume' },
  { id: 'contact', index: '07', label: 'Contact' },
];

export function Navbar() {
  const { portfolio, theme, toggleTheme, isAdmin, openAdminModal } = usePortfolio();
  const [activeId, setActiveId] = useState('home');
  const [menuOpen, setMenuOpen] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 32, restDelta: 0.001 });

  useEffect(() => {
    const onScroll = () => {
      const pos = window.scrollY + window.innerHeight * 0.32;
      let current = 'home';
      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.id);
        if (el && el.offsetTop <= pos) current = item.id;
      }
      setActiveId(current);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const navigate = (id: string) => {
    setMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activeItem = NAV_ITEMS.find((i) => i.id === activeId) || NAV_ITEMS[0];

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-40">
        <div className="bg-white/92 dark:bg-[#030305]/90 border-b border-slate-900/8 dark:border-white/8">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
            {/* Brand wordmark */}
            <a
              href="#home"
              data-cursor="HOME"
              onClick={(e) => {
                e.preventDefault();
                navigate('home');
              }}
              className="font-display text-sm sm:text-base font-bold tracking-[-0.02em] text-[#090B10] dark:text-[#F5F7FA] whitespace-nowrap shrink-0"
            >
              BV<span className="text-[#2563EB] dark:text-[#3B82F6]">.</span>{' '}
              <span className="hidden sm:inline font-medium text-slate-600 dark:text-[#9AA3B5] text-xs ml-1.5 tracking-wide uppercase font-mono">
                {portfolio.profile.fullName}
              </span>
            </a>

            {/* Live active section indicator (desktop center) */}
            <div className="hidden md:flex items-center gap-6 text-[12px] font-mono">
              {NAV_ITEMS.slice(1, 6).map((item) => {
                const active = activeId === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(item.id);
                    }}
                    className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'text-[#090B10] dark:text-white'
                        : 'text-slate-500 dark:text-[#6D768A] hover:text-[#090B10] dark:hover:text-white'
                    }`}
                  >
                    <span className="text-[#2563EB] dark:text-[#3B82F6] mr-1">{item.index}</span>
                    {item.label}
                    {active && (
                      <motion.span
                        layoutId="active-nav-bar"
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute inset-x-0 -bottom-0.5 h-px bg-[#2563EB] dark:bg-[#3B82F6]"
                      />
                    )}
                  </a>
                );
              })}
            </div>

            {/* Right control cluster */}
            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden sm:inline md:hidden font-mono text-[11px] text-slate-500 dark:text-[#6D768A] mr-2 tabular-nums">
                {activeItem.index} / {activeItem.label}
              </span>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-slate-900/12 dark:border-white/12 text-slate-700 dark:text-[#D1D5DB] hover:border-[#2563EB] dark:hover:border-[#3B82F6] transition-colors cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => openAdminModal('overview')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[11px] font-mono font-medium uppercase tracking-wider rounded-full border border-slate-900/15 dark:border-white/15 bg-[#090B10] dark:bg-white text-white dark:text-[#030305] hover:opacity-85 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Lock className="w-3 h-3" />
                <span>{isAdmin ? 'Manage' : 'Admin'}</span>
              </button>

              <button
                type="button"
                data-cursor={menuOpen ? 'CLOSE' : 'MENU'}
                onClick={() => setMenuOpen((p) => !p)}
                aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={menuOpen}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[11px] font-mono font-medium uppercase tracking-wider rounded-full border border-slate-900/15 dark:border-white/15 text-[#090B10] dark:text-white hover:border-[#2563EB] dark:hover:border-[#3B82F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {menuOpen ? <X className="w-3.5 h-3.5" /> : <Menu className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{menuOpen ? 'Close' : 'Menu'}</span>
              </button>
            </div>
          </div>

          {/* Scroll progress hairline */}
          <motion.div
            style={{ scaleX }}
            className="h-[1.5px] w-full bg-[#2563EB] dark:bg-[#3B82F6] origin-left"
          />
        </div>
      </header>

      {/* Fullscreen cinematic navigation overlay */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="fullscreen-nav"
            initial={{ clipPath: 'inset(0% 0% 100% 0%)' }}
            animate={{
              clipPath: 'inset(0% 0% 0% 0%)',
              transition: { duration: 0.55, ease: [0.77, 0, 0.175, 1] },
            }}
            exit={{
              clipPath: 'inset(0% 0% 100% 0%)',
              transition: { duration: 0.42, ease: [0.77, 0, 0.175, 1] },
            }}
            className="fixed inset-0 z-50 bg-[#030305] text-[#F5F7FA] flex flex-col overflow-y-auto"
          >
            <div aria-hidden="true" className="absolute inset-0 tech-grid opacity-30 pointer-events-none" />

            <div className="relative z-10 max-w-[1440px] w-full mx-auto px-5 sm:px-8 h-16 flex items-center justify-between shrink-0 border-b border-white/10">
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#7D879C]">
                Navigation Index
              </span>
              <button
                type="button"
                data-cursor="CLOSE"
                onClick={() => setMenuOpen(false)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-mono uppercase tracking-wider rounded-full border border-white/20 text-white hover:bg-white hover:text-[#030305] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Close</span>
              </button>
            </div>

            <div className="relative z-10 flex-1 max-w-[1440px] w-full mx-auto px-5 sm:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-end">
              <nav aria-label="Full navigation" className="lg:col-span-8 flex flex-col">
                {NAV_ITEMS.map((item, idx) => {
                  const active = activeId === item.id;
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      initial={{ opacity: 0, y: 24 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        delay: 0.08 + idx * 0.04,
                        duration: 0.45,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      onClick={() => navigate(item.id)}
                      className="group text-left py-2.5 sm:py-3.5 border-b border-white/8 flex items-baseline gap-5 sm:gap-8 cursor-pointer"
                    >
                      <span className="font-mono text-xs sm:text-sm text-[#3B82F6] tabular-nums w-7 shrink-0">
                        {item.index}
                      </span>
                      <span
                        className={`font-display text-3xl sm:text-5xl md:text-6xl font-bold tracking-[-0.035em] transition-all duration-200 group-hover:translate-x-3 ${
                          active ? 'text-white' : 'text-white/55 group-hover:text-white'
                        }`}
                      >
                        {item.label}
                      </span>
                      <ArrowUpRight className="w-6 h-6 ml-auto text-white/25 group-hover:text-[#3B82F6] group-hover:translate-x-1 group-hover:-translate-y-1 transition-all hidden sm:block" />
                    </motion.button>
                  );
                })}
              </nav>

              <div className="lg:col-span-4 space-y-6 text-sm text-[#9AA3B5] lg:text-right">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#6D768A] mb-2">
                    Location
                  </p>
                  <p className="text-white">{portfolio.profile.location}</p>
                  <p className="font-mono text-xs text-[#6D768A] mt-1 tabular-nums">
                    17.3850° N · 78.4867° E
                  </p>
                </div>

                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#6D768A] mb-2">
                    Direct
                  </p>
                  <a
                    href={`mailto:${portfolio.profile.email}`}
                    className="block text-white hover:text-[#60A5FA] transition-colors"
                  >
                    {portfolio.profile.email}
                  </a>
                  <p className="font-mono text-xs text-[#9AA3B5] mt-1 tabular-nums">
                    {portfolio.profile.phone}
                  </p>
                </div>

                <div className="flex lg:justify-end gap-5 pt-2 text-xs font-mono uppercase tracking-wider">
                  {isSafeHref(portfolio.profile.githubUrl) && (
                    <a
                      href={portfolio.profile.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white/75 hover:text-white"
                    >
                      GitHub
                    </a>
                  )}
                  {isSafeHref(portfolio.profile.linkedinUrl) && (
                    <a
                      href={portfolio.profile.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-white/75 hover:text-white"
                    >
                      LinkedIn
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      openAdminModal('overview');
                    }}
                    className="text-[#60A5FA] hover:underline cursor-pointer"
                  >
                    Admin Panel
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
