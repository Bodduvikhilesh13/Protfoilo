import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { Award, ChevronDown, Edit3, Plus } from 'lucide-react';
import { useRef, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { isSafeHref } from '../lib/api';

interface ExperienceSectionProps {
  onPreviewDocument: (doc: {
    title: string;
    subtitle: string;
    url: string;
    fileType: 'pdf' | 'image' | 'link';
  }) => void;
}

export function ExperienceSection({ onPreviewDocument }: ExperienceSectionProps) {
  const { portfolio, isAdmin, openAdminModal } = usePortfolio();
  const sectionRef = useRef<HTMLElement>(null);
  const [expandedId, setExpandedId] = useState<string>(
    portfolio.experiences[0]?.id || ''
  );

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 75%', 'end 65%'],
  });
  const spineScale = useSpring(scrollYProgress, { stiffness: 180, damping: 28 });

  return (
    <section
      id="experience"
      ref={sectionRef}
      className="relative py-28 sm:py-36 border-t border-slate-900/10 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#030305] overflow-hidden"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 tech-grid opacity-45" />

      <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8">
        {/* Section index rail */}
        <div className="flex items-center justify-between border-b border-slate-900/10 dark:border-white/10 pb-4 mb-16 sm:mb-20 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-[#6D768A]">
          <span>
            <span className="text-[#2563EB] dark:text-[#3B82F6] mr-2">02</span>
            Experience Timeline
          </span>
          {isAdmin ? (
            <button
              type="button"
              onClick={() => openAdminModal('experience')}
              className="inline-flex items-center gap-1.5 text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Manage</span>
            </button>
          ) : (
            <span>{portfolio.experiences.length} Virtual Internships</span>
          )}
        </div>

        <div className="max-w-4xl mb-20">
          <h2 className="font-display font-bold tracking-[-0.036em] leading-[1.04] text-[clamp(2.2rem,5vw,4.2rem)] text-[#090B10] dark:text-[#F5F7FA]">
            Applied training with industry programs.
          </h2>
        </div>

        {/* Scroll-drawn asymmetric timeline */}
        <div className="relative">
          {/* Static track */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-px bg-slate-900/10 dark:bg-white/10"
          />
          {/* Animated cobalt progress spine */}
          <motion.div
            aria-hidden="true"
            style={{ scaleY: spineScale }}
            className="hidden lg:block absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-[1.5px] bg-[#2563EB] dark:bg-[#3B82F6] origin-top"
          />

          <div className="space-y-12 lg:space-y-20">
            {portfolio.experiences.map((exp, idx) => {
              const isLeft = idx % 2 === 0;
              const isOpen = expandedId === exp.id;
              const hasCert =
                isSafeHref(exp.certificateUrl) && exp.certificateFileType !== 'none';
              const yearMatch = exp.startDate.match(/\d{4}/);
              const year = yearMatch ? yearMatch[0] : '';

              return (
                <motion.article
                  key={exp.id}
                  initial={{ opacity: 0, y: 28 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  className="relative grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-16 items-start"
                >
                  {/* Center node */}
                  <span
                    aria-hidden="true"
                    className={`hidden lg:flex absolute left-1/2 -translate-x-1/2 top-7 w-3.5 h-3.5 rounded-full items-center justify-center transition-colors ${
                      isOpen
                        ? 'bg-[#2563EB] dark:bg-[#3B82F6]'
                        : 'bg-[#F3F4F6] dark:bg-[#030305] border border-slate-900/30 dark:border-white/30'
                    }`}
                  />

                  {/* Date & index side */}
                  <div
                    className={`${
                      isLeft ? 'lg:order-1 lg:text-right lg:pr-12' : 'lg:order-2 lg:text-left lg:pl-12'
                    } pt-1`}
                  >
                    <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                      0{idx + 1} · {exp.startDate} &ndash; {exp.endDate}
                    </p>
                    {year && (
                      <p className="hidden lg:block font-display font-extrabold text-6xl xl:text-7xl tracking-[-0.05em] text-slate-900/10 dark:text-white/10 mt-2 tabular-nums leading-none">
                        {year}
                      </p>
                    )}
                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-[#6D768A] mt-2">
                      {exp.location || 'Virtual Internship'}
                    </p>
                  </div>

                  {/* Interactive dossier panel */}
                  <div className={`${isLeft ? 'lg:order-2 lg:pl-12' : 'lg:order-1 lg:pr-12'}`}>
                    <div
                      className={`rounded-2xl border transition-colors ${
                        isOpen
                          ? 'border-[#2563EB]/45 dark:border-[#3B82F6]/45 bg-white dark:bg-[#0B0E14]'
                          : 'border-slate-900/10 dark:border-white/10 bg-white/75 dark:bg-[#07090D] hover:border-slate-900/25 dark:hover:border-white/25'
                      }`}
                    >
                      <button
                        type="button"
                        data-cursor={isOpen ? 'CLOSE' : 'EXPAND'}
                        onClick={() => setExpandedId(isOpen ? '' : exp.id)}
                        aria-expanded={isOpen}
                        className="w-full text-left p-6 sm:p-8 flex items-start justify-between gap-4 cursor-pointer"
                      >
                        <div>
                          <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#090B10] dark:text-[#F5F7FA]">
                            {exp.role}
                          </h3>
                          <p className="text-sm text-slate-600 dark:text-[#9AA3B5] mt-1.5">
                            <span className="font-medium text-slate-900 dark:text-white">
                              {exp.company}
                            </span>
                            {exp.collaboration ? ` ${exp.collaboration}` : ''}
                          </p>
                          <p className="font-mono text-[11px] tracking-wide text-slate-500 dark:text-[#6D768A] mt-4">
                            {exp.technologies.join(' · ')}
                          </p>
                        </div>
                        <ChevronDown
                          className={`w-5 h-5 shrink-0 mt-1 text-slate-400 transition-transform duration-300 ${
                            isOpen ? 'rotate-180 text-[#2563EB] dark:text-[#3B82F6]' : ''
                          }`}
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            key="panel"
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                            className="overflow-hidden"
                          >
                            <div className="px-6 sm:px-8 pb-7 pt-4 border-t border-slate-900/8 dark:border-white/8">
                              <ul className="space-y-3 text-sm sm:text-[15px] text-slate-700 dark:text-[#B4BDCE] leading-relaxed">
                                {exp.highlights.map((h, i) => (
                                  <li key={i} className="flex items-start gap-3">
                                    <span className="font-mono text-[11px] text-[#2563EB] dark:text-[#60A5FA] mt-1 tabular-nums">
                                      {String(i + 1).padStart(2, '0')}
                                    </span>
                                    <span>{h}</span>
                                  </li>
                                ))}
                              </ul>

                              <div className="mt-6 flex flex-wrap items-center gap-3">
                                {hasCert && (
                                  <button
                                    type="button"
                                    data-cursor="VIEW"
                                    onClick={() =>
                                      onPreviewDocument({
                                        title: `${exp.role} Certificate`,
                                        subtitle: `${exp.company}${exp.collaboration ? ` ${exp.collaboration}` : ''} · ${exp.startDate} – ${exp.endDate}`,
                                        url: exp.certificateUrl,
                                        fileType:
                                          exp.certificateFileType === 'pdf'
                                            ? 'pdf'
                                            : exp.certificateFileType === 'image'
                                              ? 'image'
                                              : 'link',
                                      })
                                    }
                                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-mono uppercase tracking-wider rounded-full bg-[#2563EB] dark:bg-[#3B82F6] text-white hover:opacity-90 cursor-pointer"
                                  >
                                    <Award className="w-3.5 h-3.5" />
                                    <span>View Certificate</span>
                                  </button>
                                )}
                                {isAdmin && (
                                  <button
                                    type="button"
                                    onClick={() => openAdminModal('experience')}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-mono uppercase tracking-wider rounded-full border border-slate-900/15 dark:border-white/15 hover:border-[#2563EB] cursor-pointer"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    <span>Edit / Attach Certificate</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
