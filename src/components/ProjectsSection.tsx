import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ExternalLink,
  Github,
  Layers,
  Play,
  Plus,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { isSafeHref } from '../lib/api';
import type { ProjectItem } from '../types';
import { MagneticButton } from './MagneticButton';
import { TiltStage } from './TiltStage';

gsap.registerPlugin(ScrollTrigger);

export function ProjectsSection() {
  const { portfolio, openAdminModal } = usePortfolio();
  const projects = portfolio.projects;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

  const selectedProject: ProjectItem | null =
    selectedIndex !== null ? projects[selectedIndex] || null : null;

  // GSAP ScrollTrigger horizontal pinned gallery on desktop (when reduced motion is off)
  useEffect(() => {
    const wrapper = wrapperRef.current;
    const track = trackRef.current;
    if (!wrapper || !track || projects.length <= 1) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px)', () => {
      const getDistance = () => Math.max(0, track.scrollWidth - window.innerWidth);

      const tween = gsap.to(track, {
        x: () => -getDistance(),
        ease: 'none',
        scrollTrigger: {
          trigger: wrapper,
          start: 'top top',
          end: () => `+=${Math.max(getDistance(), 600)}`,
          pin: true,
          scrub: 0.75,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const idx = Math.round(self.progress * (projects.length - 1));
            setActiveSlide(idx);
          },
        },
      });

      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
      };
    });

    return () => mm.revert();
  }, [projects.length]);

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIndex(null);
      if (e.key === 'ArrowRight')
        setSelectedIndex((prev) => (prev === null ? 0 : (prev + 1) % projects.length));
      if (e.key === 'ArrowLeft')
        setSelectedIndex((prev) =>
          prev === null ? 0 : (prev - 1 + projects.length) % projects.length
        );
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedIndex, projects.length]);

  return (
    <section
      id="projects"
      className="relative border-t border-slate-900/10 dark:border-white/10 bg-white dark:bg-[#050608] overflow-x-clip"
    >
      {/* Top section header */}
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 pt-24 sm:pt-28 pb-10">
        <div className="flex items-center justify-between border-b border-slate-900/10 dark:border-white/10 pb-4 mb-10 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-[#6D768A]">
          <span>
            <span className="text-[#2563EB] dark:text-[#3B82F6] mr-2">03</span>
            Selected Case Studies
          </span>
          <button
            type="button"
            onClick={() => openAdminModal('projects')}
            className="inline-flex items-center gap-1.5 text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Project</span>
          </button>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <h2 className="font-display font-bold tracking-[-0.038em] leading-[1.02] text-[clamp(2.2rem,5.2vw,4.5rem)] text-[#090B10] dark:text-[#F5F7FA] max-w-4xl">
            Engineered like products, built for real workflows.
          </h2>
          <p className="hidden lg:block font-mono text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-[#6D768A] tabular-nums shrink-0">
            {String(activeSlide + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')} · Scroll →
          </p>
        </div>
      </div>

      {/* Desktop: Scroll-Pinned Horizontal Cinema Gallery */}
      <div ref={wrapperRef} className="hidden lg:flex items-center min-h-[86vh] overflow-hidden">
        <div ref={trackRef} className="flex items-stretch gap-12 px-8 xl:px-14 py-8 will-change-transform">
          {projects.map((project, idx) => {
            const hasCover = isSafeHref(project.coverImageUrl) && !imageErrors[project.id];
            const hasVideo = isSafeHref(project.demoVideoUrl);

            return (
              <article
                key={project.id}
                className="w-[82vw] max-w-[1180px] shrink-0 grid grid-cols-12 gap-10 xl:gap-14 items-center"
              >
                {/* Left monumental visual stage */}
                <div className="col-span-7">
                  <TiltStage
                    maxTilt={6}
                    cursorLabel="CASE STUDY"
                    onClick={() => setSelectedIndex(idx)}
                    className="rounded-2xl border border-slate-900/12 dark:border-white/12 bg-[#0A0C12] aspect-[16/10] cursor-pointer group"
                  >
                    {hasCover ? (
                      <img
                        src={project.coverImageUrl}
                        alt={project.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={() =>
                          setImageErrors((prev) => ({ ...prev, [project.id]: true }))
                        }
                        className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center tech-grid-fine bg-[#080A0F]">
                        <Layers className="w-10 h-10 text-[#60A5FA]/70 mb-3" />
                        <p className="font-display text-lg font-medium text-white/85">
                          {project.title}
                        </p>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent pointer-events-none" />
                    <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.18em] text-white/85">
                      <span>{project.category}</span>
                      {hasVideo && (
                        <span className="inline-flex items-center gap-1.5">
                          <Play className="w-3.5 h-3.5 fill-current" />
                          Demo Video
                        </span>
                      )}
                    </div>
                  </TiltStage>
                </div>

                {/* Right editorial brief */}
                <div className="col-span-5 flex flex-col justify-center space-y-6">
                  <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                    Case Study · {String(idx + 1).padStart(2, '0')} /{' '}
                    {String(projects.length).padStart(2, '0')}
                  </p>

                  <h3 className="font-display text-3xl xl:text-4xl font-bold tracking-[-0.03em] leading-[1.08] text-[#090B10] dark:text-white">
                    {project.title}
                  </h3>

                  <p className="text-[15px] leading-[1.7] text-slate-600 dark:text-[#9AA3B5]">
                    {project.shortSummary}
                  </p>

                  {project.achievement && (
                    <p className="font-mono text-xs text-[#2563EB] dark:text-[#60A5FA] tracking-wide">
                      Verified Impact · {project.achievement}
                    </p>
                  )}

                  <div className="pt-4 border-t border-slate-900/10 dark:border-white/10">
                    <p className="font-mono text-xs text-slate-600 dark:text-[#8E98AD] leading-relaxed">
                      {project.technologies.join(' · ')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <MagneticButton>
                      <button
                        type="button"
                        data-cursor="OPEN"
                        onClick={() => setSelectedIndex(idx)}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#090B10] dark:bg-white text-white dark:text-[#030305] text-xs font-mono uppercase tracking-[0.14em] hover:bg-[#2563EB] dark:hover:bg-[#3B82F6] dark:hover:text-white transition-colors cursor-pointer"
                      >
                        <span>Open Case Study</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </MagneticButton>

                    {isSafeHref(project.githubUrl) && (
                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-slate-700 dark:text-[#C8D0DF] hover:text-[#2563EB] dark:hover:text-white"
                      >
                        <Github className="w-4 h-4" />
                        <span>Code</span>
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Mobile / Tablet: Cinematic Full-Width Stacked Showcases */}
      <div className="lg:hidden max-w-[1440px] mx-auto px-5 sm:px-8 pb-24 space-y-16">
        {projects.map((project, idx) => {
          const hasCover = isSafeHref(project.coverImageUrl) && !imageErrors[project.id];
          return (
            <motion.article
              key={project.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              onClick={() => setSelectedIndex(idx)}
              className="space-y-5 cursor-pointer"
            >
              <div className="relative rounded-2xl overflow-hidden border border-slate-900/10 dark:border-white/10 aspect-[16/10] bg-[#0B0E14]">
                {hasCover ? (
                  <img
                    src={project.coverImageUrl}
                    alt={project.title}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    onError={() =>
                      setImageErrors((prev) => ({ ...prev, [project.id]: true }))
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center tech-grid-fine">
                    <Layers className="w-8 h-8 text-[#60A5FA]" />
                  </div>
                )}
              </div>
              <div className="space-y-2.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                  {String(idx + 1).padStart(2, '0')} · {project.category}
                </p>
                <h3 className="font-display text-2xl font-bold text-[#090B10] dark:text-white">
                  {project.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-[#9AA3B5] leading-relaxed">
                  {project.shortSummary}
                </p>
                {project.achievement && (
                  <p className="font-mono text-xs text-[#2563EB] dark:text-[#60A5FA]">
                    {project.achievement}
                  </p>
                )}
                <p className="font-mono text-xs text-slate-500 dark:text-[#6D768A] pt-1">
                  {project.technologies.join(' · ')}
                </p>
              </div>
            </motion.article>
          );
        })}
      </div>

      {/* Fullscreen Case Study Modal */}
      <AnimatePresence>
        {selectedProject && selectedIndex !== null && (
          <motion.div
            key="case-study-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedIndex(null)}
            className="fixed inset-0 z-[75] bg-black/82 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          >
            <motion.div
              key={selectedProject.id}
              role="dialog"
              aria-modal="true"
              aria-labelledby="case-study-title"
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#090B10] border border-slate-900/12 dark:border-white/12 shadow-2xl"
            >
              {/* Hero visual / Demo video */}
              <div className="relative aspect-[16/9] bg-[#030305] overflow-hidden">
                {isSafeHref(selectedProject.demoVideoUrl) ? (
                  <video
                    src={selectedProject.demoVideoUrl}
                    controls
                    playsInline
                    className="w-full h-full object-contain bg-black"
                  />
                ) : isSafeHref(selectedProject.coverImageUrl) ? (
                  <img
                    src={selectedProject.coverImageUrl}
                    alt={selectedProject.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center tech-grid-fine">
                    <Layers className="w-10 h-10 text-[#3B82F6]" />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedIndex(null)}
                  aria-label="Close case study"
                  className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/70 text-white border border-white/15 flex items-center justify-center hover:bg-white hover:text-black transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 sm:p-10 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-xs uppercase tracking-[0.18em] text-[#2563EB] dark:text-[#60A5FA]">
                  <span>
                    Case Study {String(selectedIndex + 1).padStart(2, '0')} · {selectedProject.category}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedIndex(
                          (selectedIndex - 1 + projects.length) % projects.length
                        )
                      }
                      aria-label="Previous project"
                      className="p-2 rounded-full border border-slate-900/15 dark:border-white/15 text-[#090B10] dark:text-white hover:border-[#2563EB] cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedIndex((selectedIndex + 1) % projects.length)}
                      aria-label="Next project"
                      className="p-2 rounded-full border border-slate-900/15 dark:border-white/15 text-[#090B10] dark:text-white hover:border-[#2563EB] cursor-pointer"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h3
                  id="case-study-title"
                  className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#090B10] dark:text-white"
                >
                  {selectedProject.title}
                </h3>

                {selectedProject.achievement && (
                  <p className="font-mono text-sm text-[#2563EB] dark:text-[#60A5FA]">
                    Verified Achievement · {selectedProject.achievement}
                  </p>
                )}

                <p className="text-[15px] sm:text-base leading-[1.78] text-slate-700 dark:text-[#B4BDCE]">
                  {selectedProject.description}
                </p>

                <div className="pt-6 border-t border-slate-900/10 dark:border-white/10">
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-[#6D768A] mb-2">
                    Technology Stack
                  </p>
                  <p className="font-mono text-sm text-[#090B10] dark:text-white">
                    {selectedProject.technologies.join(' · ')}
                  </p>
                </div>

                {isSafeHref(selectedProject.architectureDiagramUrl) && (
                  <div className="pt-6 border-t border-slate-900/10 dark:border-white/10">
                    <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-[#6D768A] mb-3">
                      System Architecture Diagram
                    </p>
                    <img
                      src={selectedProject.architectureDiagramUrl}
                      alt={`${selectedProject.title} architecture diagram`}
                      referrerPolicy="no-referrer"
                      className="w-full h-auto rounded-xl border border-slate-900/10 dark:border-white/10 bg-[#030305]"
                    />
                  </div>
                )}

                {selectedProject.screenshots &&
                  selectedProject.screenshots.filter(isSafeHref).length > 0 && (
                    <div className="pt-6 border-t border-slate-900/10 dark:border-white/10">
                      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-[#6D768A] mb-3">
                        Project Screenshots
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {selectedProject.screenshots.filter(isSafeHref).map((s, i) => (
                          <img
                            key={i}
                            src={s}
                            alt={`${selectedProject.title} screenshot ${i + 1}`}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            className="w-full h-52 object-cover rounded-xl border border-slate-900/10 dark:border-white/10"
                          />
                        ))}
                      </div>
                    </div>
                  )}

                <div className="pt-6 border-t border-slate-900/10 dark:border-white/10 flex flex-wrap items-center gap-3">
                  {isSafeHref(selectedProject.githubUrl) && (
                    <a
                      href={selectedProject.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#090B10] dark:bg-white text-white dark:text-[#030305] text-xs font-mono uppercase tracking-wider hover:opacity-90"
                    >
                      <Github className="w-4 h-4" />
                      <span>Repository</span>
                    </a>
                  )}
                  {isSafeHref(selectedProject.liveDemoUrl) && (
                    <a
                      href={selectedProject.liveDemoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#2563EB] dark:bg-[#3B82F6] text-white text-xs font-mono uppercase tracking-wider hover:opacity-90"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Live Demo</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedIndex(null);
                      openAdminModal('projects');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-900/15 dark:border-white/15 text-xs font-mono uppercase tracking-wider hover:border-[#2563EB] ml-auto cursor-pointer"
                  >
                    <span>Edit / Upload Media</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
