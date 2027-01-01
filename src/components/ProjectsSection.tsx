import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ExternalLink,
  Github,
  Layers,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { isSafeHref } from '../lib/api';
import type { ProjectItem } from '../types';
import { MagneticButton } from './MagneticButton';
import { TiltStage } from './TiltStage';

function wrapOffset(value: number, width: number): number {
  if (width <= 0) return 0;
  return ((value % width) + width) % width;
}

export function ProjectsSection() {
  const { portfolio } = usePortfolio();
  const projects = portfolio.projects;
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const firstSetRef = useRef<HTMLDivElement>(null);

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isDraggingUI, setIsDraggingUI] = useState(false);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

  const offsetRef = useRef(0);
  const pausedRef = useRef(false);
  const modalOpenRef = useRef(false);
  const singleWidthRef = useRef(0);
  const activeSlideRef = useRef(0);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    startOffset: number;
    dragging: boolean;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startOffset: 0,
    dragging: false,
    moved: false,
  });

  const selectedProject: ProjectItem | null =
    selectedIndex !== null ? projects[selectedIndex] || null : null;

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    modalOpenRef.current = selectedIndex !== null;
  }, [selectedIndex]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setIsPaused(true);
    }
  }, []);

  const applyTransform = useCallback(() => {
    const track = trackRef.current;
    const width = singleWidthRef.current;
    if (!track) return;
    if (width > 0) {
      offsetRef.current = wrapOffset(offsetRef.current, width);
      track.style.transform = `translate3d(${-offsetRef.current}px, 0, 0)`;

      if (projects.length > 0) {
        const slideWidth = width / projects.length;
        const nextIdx = Math.floor((offsetRef.current + slideWidth * 0.35) / slideWidth) % projects.length;
        if (nextIdx !== activeSlideRef.current) {
          activeSlideRef.current = nextIdx;
          setActiveSlide(nextIdx);
        }
      }
    }
  }, [projects.length]);

  // Measure single loop width reliably on resize and content changes
  useEffect(() => {
    const firstSet = firstSetRef.current;
    if (!firstSet || projects.length === 0) return;

    const measure = () => {
      const gap = window.innerWidth >= 1024 ? 48 : 24;
      singleWidthRef.current = firstSet.offsetWidth + gap;
      applyTransform();
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(firstSet);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [projects.length, applyTransform]);

  // Smooth continuous auto-scroll loop (vertical page scrolling always passes straight through)
  useEffect(() => {
    if (projects.length <= 1) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (
        !pausedRef.current &&
        !modalOpenRef.current &&
        !dragRef.current.dragging &&
        singleWidthRef.current > 0
      ) {
        const speed = window.innerWidth >= 1024 ? 52 : 36;
        offsetRef.current += speed * dt;
        applyTransform();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [projects.length, applyTransform]);

  const stepSlide = useCallback(
    (direction: 1 | -1) => {
      const width = singleWidthRef.current;
      if (width <= 0 || projects.length === 0) return;
      setIsPaused(true);
      pausedRef.current = true;
      const slideWidth = width / projects.length;
      const targetIndex = (activeSlideRef.current + direction + projects.length) % projects.length;
      const start = offsetRef.current;
      const delta = direction * slideWidth;
      const duration = 420;
      const startTime = performance.now();

      const animate = (now: number) => {
        const t = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        offsetRef.current = start + delta * eased;
        applyTransform();
        if (t < 1 && !dragRef.current.dragging) {
          requestAnimationFrame(animate);
        } else {
          activeSlideRef.current = targetIndex;
          setActiveSlide(targetIndex);
        }
      };
      requestAnimationFrame(animate);
    },
    [projects.length, applyTransform]
  );

  // Pointer drag left/right + click to pause
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || projects.length <= 1) return;
    const target = e.target as HTMLElement;
    if (target.closest('a, button')) return;

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startOffset: offsetRef.current,
      dragging: false,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (!drag.dragging) {
      if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
        // Vertical gesture: release drag tracking so vertical page scrolling stays effortless
        drag.active = false;
        return;
      }
      if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) {
        drag.dragging = true;
        drag.moved = true;
        pausedRef.current = true;
        setIsPaused(true);
        setIsDraggingUI(true);
        viewportRef.current?.setPointerCapture?.(e.pointerId);
      } else {
        return;
      }
    }

    offsetRef.current = drag.startOffset - dx;
    applyTransform();
  };

  const endPointerDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const wasDragging = drag.dragging;
    if (wasDragging) {
      try {
        viewportRef.current?.releasePointerCapture?.(e.pointerId);
      } catch {
        // ignore if already released
      }
    } else {
      // Plain click on carousel surface toggles auto-scroll pause/resume
      const target = e.target as HTMLElement;
      if (!target.closest('a, button')) {
        setIsPaused((prev) => !prev);
      }
    }

    dragRef.current.active = false;
    dragRef.current.dragging = false;
    dragRef.current.pointerId = null;
    setIsDraggingUI(false);

    if (wasDragging) {
      window.setTimeout(() => {
        dragRef.current.moved = false;
      }, 60);
    }
  };

  const openProjectModal = (idx: number) => {
    if (dragRef.current.moved) return;
    setIsPaused(true);
    setSelectedIndex(idx);
  };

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

  const renderSlideCard = (project: ProjectItem, idx: number, keyPrefix: string) => {
    const hasCover = isSafeHref(project.coverImageUrl) && !imageErrors[project.id];
    const hasVideo = isSafeHref(project.demoVideoUrl);

    return (
      <article
        key={`${keyPrefix}-${project.id}`}
        className="w-[85vw] max-w-[460px] lg:w-[76vw] lg:max-w-[960px] shrink-0 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 xl:gap-12 items-center"
      >
        {/* Visual stage */}
        <div className="lg:col-span-7">
          <TiltStage
            maxTilt={5}
            cursorLabel={isDraggingUI ? 'DRAG' : 'CASE STUDY'}
            onClick={() => openProjectModal(idx)}
            className="rounded-2xl border border-slate-900/12 dark:border-white/12 bg-[#0A0C12] aspect-[16/10] cursor-pointer group"
          >
            {hasCover ? (
              <img
                src={project.coverImageUrl}
                alt={project.title}
                draggable={false}
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={() =>
                  setImageErrors((prev) => ({ ...prev, [project.id]: true }))
                }
                className="w-full h-full object-cover select-none transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center tech-grid-fine bg-[#080A0F]">
                <Layers className="w-10 h-10 text-[#60A5FA]/70 mb-3" />
                <p className="font-display text-lg font-medium text-white/85 px-4 text-center">
                  {project.title}
                </p>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent pointer-events-none" />
            <div className="absolute bottom-4 left-4 right-4 sm:bottom-5 sm:left-5 sm:right-5 flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.18em] text-white/85 pointer-events-none">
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

        {/* Editorial brief */}
        <div className="lg:col-span-5 flex flex-col justify-center space-y-4 lg:space-y-5">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
            Case Study · {String(idx + 1).padStart(2, '0')} /{' '}
            {String(projects.length).padStart(2, '0')}
          </p>

          <h3 className="font-display text-2xl lg:text-3xl xl:text-4xl font-bold tracking-[-0.03em] leading-[1.08] text-[#090B10] dark:text-white">
            {project.title}
          </h3>

          <p className="text-sm lg:text-[15px] leading-[1.68] text-slate-600 dark:text-[#9AA3B5]">
            {project.shortSummary}
          </p>

          {project.achievement && (
            <p className="font-mono text-xs text-[#2563EB] dark:text-[#60A5FA] tracking-wide">
              Verified Impact · {project.achievement}
            </p>
          )}

          <div className="pt-3 lg:pt-4 border-t border-slate-900/10 dark:border-white/10">
            <p className="font-mono text-xs text-slate-600 dark:text-[#8E98AD] leading-relaxed">
              {project.technologies.join(' · ')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <MagneticButton>
              <button
                type="button"
                data-cursor="OPEN"
                onClick={(e) => {
                  e.stopPropagation();
                  openProjectModal(idx);
                }}
                className="inline-flex items-center gap-2 px-5 lg:px-6 py-2.5 lg:py-3 rounded-full bg-[#090B10] dark:bg-white text-white dark:text-[#030305] text-xs font-mono uppercase tracking-[0.14em] hover:bg-[#2563EB] dark:hover:bg-[#3B82F6] dark:hover:text-white transition-colors cursor-pointer"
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
                onClick={(e) => e.stopPropagation()}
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
  };

  return (
    <section
      id="projects"
      className="relative border-t border-slate-900/10 dark:border-white/10 py-24 sm:py-28 overflow-x-clip"
    >
      {/* Top section header */}
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 pb-12 sm:pb-14">
        <div className="flex items-center justify-between border-b border-slate-900/10 dark:border-white/10 pb-4 mb-10 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-[#6D768A]">
          <span>
            <span className="text-[#2563EB] dark:text-[#3B82F6] mr-2">03</span>
            Selected Case Studies
          </span>
          <span className="tabular-nums">{projects.length} Case Studies</span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <h2 className="font-display font-bold tracking-[-0.038em] leading-[1.02] text-[clamp(2.2rem,5.2vw,4.5rem)] text-[#090B10] dark:text-[#F5F7FA] max-w-4xl">
            Engineered like products, built for real workflows.
          </h2>

          {projects.length > 1 && (
            <div className="flex items-center gap-3 shrink-0">
              <span className="font-mono text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-[#6D768A] tabular-nums mr-1">
                {String(activeSlide + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}
              </span>

              <button
                type="button"
                onClick={() => stepSlide(-1)}
                aria-label="Previous project"
                className="w-9 h-9 rounded-full border border-slate-900/15 dark:border-white/15 flex items-center justify-center text-[#090B10] dark:text-white hover:border-[#2563EB] dark:hover:border-[#3B82F6] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsPaused((prev) => !prev)}
                aria-label={isPaused ? 'Resume auto-scroll' : 'Pause auto-scroll'}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-slate-900/15 dark:border-white/15 font-mono text-[10px] uppercase tracking-[0.16em] text-[#090B10] dark:text-white hover:border-[#2563EB] dark:hover:border-[#3B82F6] transition-colors cursor-pointer"
              >
                {isPaused ? (
                  <>
                    <Play className="w-3 h-3 fill-current" />
                    <span>Paused</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3 h-3" />
                    <span>Auto</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => stepSlide(1)}
                aria-label="Next project"
                className="w-9 h-9 rounded-full border border-slate-900/15 dark:border-white/15 flex items-center justify-center text-[#090B10] dark:text-white hover:border-[#2563EB] dark:hover:border-[#3B82F6] transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Auto-scrolling horizontal carousel (drag left/right or click to stop; page wheel always scrolls vertically) */}
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endPointerDrag}
        onPointerCancel={endPointerDrag}
        className={`relative w-full overflow-hidden select-none touch-pan-y ${
          projects.length > 1
            ? isDraggingUI
              ? 'cursor-grabbing'
              : 'cursor-grab'
            : ''
        }`}
      >
        <div
          ref={trackRef}
          className="flex items-stretch gap-6 lg:gap-12 px-5 sm:px-8 will-change-transform w-max"
        >
          <div ref={firstSetRef} className="flex items-stretch gap-6 lg:gap-12 shrink-0">
            {projects.map((project, idx) => renderSlideCard(project, idx, 'primary'))}
          </div>
          {projects.length > 1 && (
            <div aria-hidden="true" className="flex items-stretch gap-6 lg:gap-12 shrink-0">
              {projects.map((project, idx) => renderSlideCard(project, idx, 'clone'))}
            </div>
          )}
        </div>
      </div>

      {/* Subtle hint below carousel */}
      {projects.length > 1 && (
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 mt-8 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500 dark:text-[#6D768A]">
          <span>Click to {isPaused ? 'resume' : 'pause'} · Drag left or right to browse</span>
          <span className="tabular-nums hidden sm:inline">
            {isPaused ? 'Auto-scroll stopped' : 'Auto-scrolling'}
          </span>
        </div>
      )}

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
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
