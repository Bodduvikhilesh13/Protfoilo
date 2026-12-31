import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDownRight, Download, Github, Linkedin } from 'lucide-react';
import { useRef, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { HERO_BACKDROP_DEFAULT } from '../data/defaultPortfolio';
import { getDownloadUrl, isSafeHref, resolveAssetUrl } from '../lib/api';
import { MagneticButton } from './MagneticButton';
import { NeuralCanvas } from './NeuralCanvas';

function SplitRevealWord({
  word,
  delayStart = 0,
  accentLastChar = false,
}: {
  word: string;
  delayStart?: number;
  accentLastChar?: boolean;
}) {
  return (
    <span className="inline-flex overflow-hidden py-1" aria-label={word}>
      {Array.from(word).map((char, i) => {
        const isDot = accentLastChar && char === '.';
        return (
          <motion.span
            key={`${word}-${i}`}
            initial={{ y: '115%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{
              duration: 0.72,
              delay: delayStart + i * 0.036,
              ease: [0.16, 1, 0.3, 1],
            }}
            className={`inline-block ${isDot ? 'text-[#2563EB] dark:text-[#3B82F6]' : ''}`}
          >
            {char}
          </motion.span>
        );
      })}
    </span>
  );
}

const MARQUEE_ITEMS = [
  'Artificial Intelligence',
  'Generative AI',
  'Python Systems',
  'FastAPI Architecture',
  'Deep Learning',
  'Data Analytics',
  'OCR Automation',
  'Google Cloud',
];

export function HeroSection() {
  const { portfolio, theme, openAdminModal } = usePortfolio();
  const { profile } = portfolio;
  const sectionRef = useRef<HTMLElement>(null);
  const [spot, setSpot] = useState({ x: 50, y: 40 });
  const [bgError, setBgError] = useState(false);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const titleY = useTransform(scrollYProgress, [0, 1], ['0%', '22%']);
  const titleOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.15]);
  const gridY = useTransform(scrollYProgress, [0, 1], ['0%', '12%']);

  const nameParts = profile.fullName.trim().split(/\s+/);
  const firstName = (nameParts[0] || 'BODDU').toUpperCase();
  const lastName = (nameParts.slice(1).join(' ') || 'VIKHILESH').toUpperCase() + '.';

  const hasResume = isSafeHref(profile.resumeUrl);
  const hasGithub = isSafeHref(profile.githubUrl);
  const hasLinkedin = isSafeHref(profile.linkedinUrl);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="home"
      ref={sectionRef}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse' || !sectionRef.current) return;
        const rect = sectionRef.current.getBoundingClientRect();
        setSpot({
          x: ((e.clientX - rect.left) / rect.width) * 100,
          y: ((e.clientY - rect.top) / rect.height) * 100,
        });
      }}
      className="relative min-h-[100svh] flex flex-col justify-between overflow-hidden bg-[#F3F4F6] dark:bg-[#030305]"
    >
      {/* Parallax subtle architectural photo wash */}
      {!bgError && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={resolveAssetUrl(profile.heroBackgroundUrl || HERO_BACKDROP_DEFAULT)}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setBgError(true)}
            className="w-full h-full object-cover opacity-[0.04] dark:opacity-[0.16] scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#F3F4F6]/65 to-[#F3F4F6] dark:via-[#030305]/60 dark:to-[#030305]" />
        </div>
      )}

      {/* Animated parallax technical grid */}
      <motion.div
        style={{ y: gridY }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 tech-grid opacity-75"
      />

      {/* Pointer-following optical studio illumination */}
      <div
        aria-hidden="true"
        style={{
          background:
            theme === 'dark'
              ? `radial-gradient(720px circle at ${spot.x}% ${spot.y}%, rgba(59, 130, 246, 0.14), transparent 58%)`
              : `radial-gradient(640px circle at ${spot.x}% ${spot.y}%, rgba(37, 99, 235, 0.08), transparent 58%)`,
        }}
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
      />

      {/* Hero 3D Metallic Gyroscopic AI Sculpture */}
      <NeuralCanvas theme={theme} />

      {/* Top technical coordinate rail */}
      <div className="relative z-10 max-w-[1440px] w-full mx-auto px-5 sm:px-8 pt-24 sm:pt-28 flex items-center justify-between gap-4 text-[11px] font-mono tracking-[0.14em] uppercase text-slate-500 dark:text-[#6D768A]">
        <span className="truncate">{profile.availabilityStatus}</span>
        <span className="hidden sm:inline tabular-nums shrink-0">
          17.3850° N · 78.4867° E
        </span>
      </div>

      {/* Center Monumental Typography */}
      <motion.div
        style={{ y: titleY, opacity: titleOpacity }}
        className="relative z-10 max-w-[1440px] w-full mx-auto px-5 sm:px-8 my-auto py-8 sm:py-10"
      >
        <div className="max-w-5xl">
          <h1 className="font-display font-extrabold tracking-[-0.048em] leading-[0.88] text-[clamp(3.3rem,11.6vw,10.2rem)] text-[#090B10] dark:text-[#F5F7FA] select-none">
            <span className="block">
              <SplitRevealWord word={firstName} delayStart={0.05} />
            </span>
            <span className="block">
              <SplitRevealWord word={lastName} delayStart={0.22} accentLastChar />
            </span>
          </h1>

          {/* Architectural identity triad */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.56, ease: [0.16, 1, 0.3, 1] }}
            className="mt-8 sm:mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end"
          >
            <div className="lg:col-span-6 space-y-1.5 font-mono text-xs sm:text-[13px] tracking-[0.14em] uppercase text-slate-700 dark:text-[#C8D0DF]">
              <p>AI Application Developer</p>
              <p>Python Developer</p>
              <p className="text-[#2563EB] dark:text-[#60A5FA]">Computer Science Engineer</p>
            </div>

            <div className="lg:col-span-6 max-w-md">
              <p className="text-sm sm:text-[15px] leading-[1.68] text-slate-600 dark:text-[#9AA3B5]">
                {profile.intro}
              </p>
            </div>
          </motion.div>

          {/* Magnetic CTAs & Social links */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.68, ease: [0.16, 1, 0.3, 1] }}
            className="mt-9 sm:mt-11 flex flex-wrap items-center gap-4"
          >
            <MagneticButton>
              <button
                type="button"
                data-cursor="EXPLORE"
                onClick={() => scrollTo('projects')}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#090B10] dark:bg-white text-white dark:text-[#030305] text-xs font-mono font-medium uppercase tracking-[0.12em] hover:bg-[#2563EB] dark:hover:bg-[#3B82F6] dark:hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Selected Work</span>
                <ArrowDownRight className="w-4 h-4" />
              </button>
            </MagneticButton>

            <MagneticButton strength={0.2}>
              {hasResume ? (
                <a
                  href={getDownloadUrl(
                    profile.resumeUrl,
                    profile.resumeFileName || 'Boddu_Vikhilesh_Resume.pdf'
                  )}
                  download={profile.resumeFileName || 'Boddu_Vikhilesh_Resume.pdf'}
                  data-cursor="PDF"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-slate-900/20 dark:border-white/20 text-[#090B10] dark:text-[#F5F7FA] text-xs font-mono font-medium uppercase tracking-[0.12em] hover:border-[#2563EB] dark:hover:border-[#3B82F6] transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Resume</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => scrollTo('resume')}
                  data-cursor="PDF"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-slate-900/20 dark:border-white/20 text-[#090B10] dark:text-[#F5F7FA] text-xs font-mono font-medium uppercase tracking-[0.12em] hover:border-[#2563EB] dark:hover:border-[#3B82F6] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Resume</span>
                </button>
              )}
            </MagneticButton>

            <div className="flex items-center gap-4 ml-1 text-slate-600 dark:text-[#9AA3B5]">
              {hasGithub ? (
                <a
                  href={profile.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub profile"
                  className="p-2 hover:text-[#2563EB] dark:hover:text-white transition-colors"
                >
                  <Github className="w-4 h-4" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => openAdminModal('profile')}
                  title="Add GitHub URL in Admin"
                  aria-label="Add GitHub URL"
                  className="p-2 hover:text-[#2563EB] dark:hover:text-white transition-colors cursor-pointer"
                >
                  <Github className="w-4 h-4" />
                </button>
              )}
              {hasLinkedin ? (
                <a
                  href={profile.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn profile"
                  className="p-2 hover:text-[#2563EB] dark:hover:text-white transition-colors"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => openAdminModal('profile')}
                  title="Add LinkedIn URL in Admin"
                  aria-label="Add LinkedIn URL"
                  className="p-2 hover:text-[#2563EB] dark:hover:text-white transition-colors cursor-pointer"
                >
                  <Linkedin className="w-4 h-4" />
                </button>
              )}
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Bottom scroll cue & subtle marquee ribbon */}
      <div className="relative z-10 w-full">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 pb-6 flex items-end justify-between">
          <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500 dark:text-[#6D768A] tabular-nums">
            B.Tech CSE · Class of 2027
          </div>

          <button
            type="button"
            data-cursor="SCROLL"
            onClick={() => scrollTo('about')}
            className="flex flex-col items-center gap-2 text-[10px] font-mono uppercase tracking-[0.22em] text-slate-600 dark:text-[#9AA3B5] hover:text-[#2563EB] dark:hover:text-white transition-colors cursor-pointer"
          >
            <span>Scroll</span>
            <span className="w-px h-10 bg-slate-900/15 dark:bg-white/15 relative overflow-hidden">
              <span className="absolute inset-0 bg-[#2563EB] dark:bg-[#3B82F6] animate-scroll-line" />
            </span>
          </button>
        </div>

        {/* Continuous typographic marquee divider */}
        <div className="border-y border-slate-900/8 dark:border-white/8 bg-white/55 dark:bg-[#06080C]/75 overflow-hidden py-3">
          <div className="animate-marquee flex items-center gap-10 font-mono text-[11px] uppercase tracking-[0.22em] text-slate-500 dark:text-[#6D768A]">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
              <span key={i} className="inline-flex items-center gap-10 whitespace-nowrap">
                <span>{item}</span>
                <span aria-hidden="true" className="w-1 h-1 rounded-full bg-[#2563EB] dark:bg-[#3B82F6]" />
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
