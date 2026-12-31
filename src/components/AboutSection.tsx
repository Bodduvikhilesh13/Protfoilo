import { motion } from 'framer-motion';
import { GraduationCap, MapPin, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { isSafeHref } from '../lib/api';
import { TiltStage } from './TiltStage';

const DOMAINS = [
  {
    name: 'Artificial Intelligence',
    short: 'AI',
    detail: 'Applied ML pipelines, evaluation metrics, and practical intelligent tooling.',
    angle: 0,
  },
  {
    name: 'Generative AI',
    short: 'GenAI',
    detail: 'Gemini API experiments, RAG workflows, embeddings, and prompt engineering.',
    angle: 60,
  },
  {
    name: 'Python Development',
    short: 'Python',
    detail: 'Clean automation scripts, async APIs, OCR workflows, and model pipelines.',
    angle: 120,
  },
  {
    name: 'Data Analytics',
    short: 'Analytics',
    detail: 'Power BI dashboards, SQL modeling, DAX calculations, and data cleaning.',
    angle: 180,
  },
  {
    name: 'Software Engineering',
    short: 'SWE',
    detail: 'Modular architecture, browser extensions, version control, and Docker basics.',
    angle: 240,
  },
  {
    name: 'Backend Development',
    short: 'Backend',
    detail: 'FastAPI services, async request handling, and relational MySQL integration.',
    angle: 300,
  },
];

export function AboutSection() {
  const { portfolio, isAdmin, openAdminModal } = usePortfolio();
  const { profile, media } = portfolio;
  const [activeDomain, setActiveDomain] = useState(0);
  const [photoError, setPhotoError] = useState(false);

  useEffect(() => {
    setPhotoError(false);
  }, [profile.profilePhotoUrl]);

  const personalPhotos = media.filter(
    (m) => m.category === 'personal' || m.category === 'achievement'
  );

  return (
    <section
      id="about"
      className="relative py-28 sm:py-36 border-t border-slate-900/10 dark:border-white/10 overflow-hidden"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8">
        {/* Section index rail */}
        <div className="flex items-center justify-between border-b border-slate-900/10 dark:border-white/10 pb-4 mb-16 sm:mb-20 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-[#6D768A]">
          <span>
            <span className="text-[#2563EB] dark:text-[#3B82F6] mr-2">01</span>
            Engineer Identity
          </span>
          <span>Profile · Education</span>
        </div>

        {/* Monumental editorial statement */}
        <motion.div
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-5xl mb-20 sm:mb-24"
        >
          <h2 className="font-display font-bold tracking-[-0.038em] leading-[1.03] text-[clamp(2.2rem,5.2vw,4.5rem)] text-[#090B10] dark:text-[#F5F7FA]">
            Connecting artificial intelligence, Python systems, and{' '}
            <span className="text-[#2563EB] dark:text-[#60A5FA]">
              real-world engineering.
            </span>
          </h2>
        </motion.div>

        {/* Asymmetrical composition: Tilted portrait + Narrative & Technical Identity Diagram */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-16 items-start">
          {/* Interactive tilted portrait composition */}
          <div className="lg:col-span-5">
            <TiltStage
              maxTilt={6}
              cursorLabel={profile.profilePhotoUrl ? 'PORTRAIT' : 'UPLOAD'}
              onClick={!profile.profilePhotoUrl ? () => openAdminModal('media') : undefined}
              className="rounded-2xl border border-slate-900/12 dark:border-white/12 bg-[#0B0E14] aspect-[4/5]"
            >
              {profile.profilePhotoUrl && isSafeHref(profile.profilePhotoUrl) && !photoError ? (
                <img
                  src={profile.profilePhotoUrl}
                  alt={profile.fullName}
                  referrerPolicy="no-referrer"
                  onError={() => setPhotoError(true)}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="relative w-full h-full flex flex-col justify-between p-8 tech-grid-fine bg-[#090B10]">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-[#6D768A]">
                    <span>Subject · 01</span>
                    <span>MLRITM · 2027</span>
                  </div>

                  <div className="flex flex-col items-center text-center">
                    <div className="relative w-32 h-32 rounded-full border border-white/15 flex items-center justify-center mb-6">
                      <span className="font-display text-5xl font-bold tracking-tight text-white">
                        BV
                      </span>
                      <span className="absolute -inset-2 rounded-full border border-[#3B82F6]/30 border-dashed" />
                    </div>
                    <p className="font-display text-xl font-semibold text-white">
                      {profile.fullName}
                    </p>
                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#60A5FA] mt-2">
                      Hyderabad, India
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openAdminModal('media');
                    }}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-mono uppercase tracking-wider rounded-full border border-white/15 text-white/85 hover:bg-white hover:text-[#030305] transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isAdmin ? 'Upload Portrait' : 'Add Photo via Admin'}</span>
                  </button>
                </div>
              )}

              {/* Subtle technical corner registration marks */}
              <span aria-hidden="true" className="absolute top-3 left-3 w-4 h-4 border-t border-l border-[#3B82F6]/70" />
              <span aria-hidden="true" className="absolute bottom-3 right-3 w-4 h-4 border-b border-r border-[#3B82F6]/70" />
            </TiltStage>

            {/* Education ledger below portrait */}
            <div className="mt-8 pt-6 border-t border-slate-900/10 dark:border-white/10 space-y-3">
              <div className="flex items-start gap-3">
                <GraduationCap className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] mt-1 shrink-0" />
                <div>
                  <p className="font-display text-sm font-semibold text-[#090B10] dark:text-white">
                    {profile.educationSchool}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-[#9AA3B5] mt-1">
                    {profile.educationDegree}
                  </p>
                  <p className="font-mono text-[11px] text-slate-500 dark:text-[#6D768A] mt-1 tabular-nums">
                    Expected {profile.educationGraduation}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-[#9AA3B5]">
                <MapPin className="w-4 h-4 text-slate-500 dark:text-[#6D768A] shrink-0" />
                <span>{profile.location}</span>
              </div>
            </div>
          </div>

          {/* Right narrative + interactive SVG orbital identity graphic */}
          <div className="lg:col-span-7 space-y-12">
            <div className="space-y-5">
              {profile.aboutParagraphs.map((para, idx) => (
                <motion.p
                  key={idx}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{
                    duration: 0.55,
                    delay: idx * 0.08,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="text-[15px] sm:text-[17px] leading-[1.78] text-slate-700 dark:text-[#B4BDCE] max-w-[65ch]"
                >
                  {para}
                </motion.p>
              ))}
            </div>

            {/* Interactive Technical Identity Diagram */}
            <div className="pt-8 border-t border-slate-900/10 dark:border-white/10">
              <div className="flex items-baseline justify-between mb-6">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-[#6D768A]">
                  Technical Focus Map
                </p>
                <p className="font-mono text-[11px] text-[#2563EB] dark:text-[#60A5FA]">
                  Hover a node to inspect
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                {/* Orbital SVG diagram */}
                <div className="md:col-span-6 flex items-center justify-center">
                  <svg
                    viewBox="0 0 320 320"
                    className="w-full max-w-[300px] h-auto overflow-visible"
                    role="img"
                    aria-label="Interactive engineering capability diagram"
                  >
                    {/* Concentric precision rings */}
                    <circle
                      cx="160"
                      cy="160"
                      r="120"
                      fill="none"
                      className="stroke-slate-900/10 dark:stroke-white/12"
                      strokeDasharray="3 6"
                    />
                    <circle
                      cx="160"
                      cy="160"
                      r="76"
                      fill="none"
                      className="stroke-slate-900/10 dark:stroke-white/10"
                    />
                    <circle
                      cx="160"
                      cy="160"
                      r="34"
                      className="fill-[#2563EB]/10 stroke-[#2563EB] dark:stroke-[#3B82F6]"
                      strokeWidth="1.2"
                    />
                    <text
                      x="160"
                      y="164"
                      textAnchor="middle"
                      className="fill-[#090B10] dark:fill-white font-display font-bold text-[12px]"
                    >
                      CSE
                    </text>

                    {/* Radial connectors + interactive nodes */}
                    {DOMAINS.map((domain, i) => {
                      const rad = ((domain.angle - 90) * Math.PI) / 180;
                      const nx = 160 + Math.cos(rad) * 120;
                      const ny = 160 + Math.sin(rad) * 120;
                      const isActive = activeDomain === i;
                      return (
                        <g
                          key={domain.name}
                          onMouseEnter={() => setActiveDomain(i)}
                          onClick={() => setActiveDomain(i)}
                          className="cursor-pointer"
                        >
                          <line
                            x1="160"
                            y1="160"
                            x2={nx}
                            y2={ny}
                            className={
                              isActive
                                ? 'stroke-[#2563EB] dark:stroke-[#3B82F6]'
                                : 'stroke-slate-900/12 dark:stroke-white/12'
                            }
                            strokeWidth={isActive ? 1.8 : 1}
                          />
                          <circle
                            cx={nx}
                            cy={ny}
                            r={isActive ? 26 : 20}
                            className={
                              isActive
                                ? 'fill-[#2563EB] dark:fill-[#3B82F6] transition-all duration-200'
                                : 'fill-white dark:fill-[#0F131C] stroke-slate-900/20 dark:stroke-white/20 transition-all duration-200'
                            }
                          />
                          <text
                            x={nx}
                            y={ny + 4}
                            textAnchor="middle"
                            className={`font-mono text-[9.5px] font-medium pointer-events-none ${
                              isActive
                                ? 'fill-white'
                                : 'fill-[#090B10] dark:fill-[#D1D5DB]'
                            }`}
                          >
                            {domain.short}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Active domain editorial readout */}
                <div className="md:col-span-6 space-y-5">
                  <div>
                    <p className="font-mono text-xs text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                      0{activeDomain + 1} / 0{DOMAINS.length}
                    </p>
                    <h3 className="font-display text-2xl font-bold text-[#090B10] dark:text-white mt-1.5">
                      {DOMAINS[activeDomain].name}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-[#9AA3B5] mt-2 leading-relaxed">
                      {DOMAINS[activeDomain].detail}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-2 pt-4 border-t border-slate-900/10 dark:border-white/10">
                    {DOMAINS.map((d, i) => (
                      <button
                        key={d.name}
                        type="button"
                        onClick={() => setActiveDomain(i)}
                        className={`text-xs font-mono transition-colors cursor-pointer ${
                          activeDomain === i
                            ? 'text-[#2563EB] dark:text-[#60A5FA] underline underline-offset-4'
                            : 'text-slate-500 dark:text-[#6D768A] hover:text-[#090B10] dark:hover:text-white'
                        }`}
                      >
                        {d.short}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Uploaded personal & achievement photos strip */}
            {personalPhotos.length > 0 && (
              <div className="pt-8 border-t border-slate-900/10 dark:border-white/10">
                <div className="flex items-center justify-between mb-5">
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-[#6D768A]">
                    Field Notes &amp; Achievements
                  </p>
                  <button
                    type="button"
                    onClick={() => openAdminModal('media')}
                    className="text-xs font-mono text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                  >
                    Manage
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {personalPhotos.slice(0, 6).map((photo) => (
                    <figure
                      key={photo.id}
                      className="rounded-xl overflow-hidden border border-slate-900/10 dark:border-white/10 bg-[#0D1016]"
                    >
                      <img
                        src={photo.url}
                        alt={photo.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-36 object-cover"
                      />
                    </figure>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
