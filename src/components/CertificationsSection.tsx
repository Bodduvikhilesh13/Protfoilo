import { motion } from 'framer-motion';
import { Award, Download, ExternalLink, Eye, FileText, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import { CERT_STUDIO_BACKDROP } from '../data/defaultPortfolio';
import { getDownloadUrl, isSafeHref, resolveAssetUrl } from '../lib/api';
import { MagneticButton } from './MagneticButton';
import { TiltStage } from './TiltStage';

interface CertificationsSectionProps {
  onPreviewDocument: (doc: {
    title: string;
    subtitle: string;
    url: string;
    fileType: 'pdf' | 'image' | 'link';
    fileName?: string;
  }) => void;
}

export function CertificationsSection({ onPreviewDocument }: CertificationsSectionProps) {
  const { portfolio, openAdminModal } = usePortfolio();
  const [activeCategory, setActiveCategory] = useState('All');

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    portfolio.certifications.forEach((c) => {
      if (c.category) set.add(c.category);
    });
    return Array.from(set);
  }, [portfolio.certifications]);

  const filtered = useMemo(() => {
    if (activeCategory === 'All') return portfolio.certifications;
    return portfolio.certifications.filter((c) => c.category === activeCategory);
  }, [portfolio.certifications, activeCategory]);

  return (
    <section
      id="certifications"
      className="relative py-28 sm:py-36 border-t border-slate-900/10 dark:border-white/10 bg-white dark:bg-[#050608] overflow-hidden"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8">
        <div className="flex items-center justify-between border-b border-slate-900/10 dark:border-white/10 pb-4 mb-16 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-[#6D768A]">
          <span>
            <span className="text-[#2563EB] dark:text-[#3B82F6] mr-2">05</span>
            Digital Credential Wall
          </span>
          <span className="tabular-nums">{portfolio.certifications.length} Credentials</span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-14">
          <div className="max-w-3xl">
            <h2 className="font-display font-bold tracking-[-0.038em] leading-[1.02] text-[clamp(2.2rem,5.2vw,4.5rem)] text-[#090B10] dark:text-[#F5F7FA]">
              Verified credentials, archived for inspection.
            </h2>
            <p className="mt-4 text-[15px] text-slate-600 dark:text-[#9AA3B5] leading-relaxed max-w-xl">
              Upload unlimited PDF or image certificates anytime via the Admin manager with credential IDs, verification links, and instant fullscreen viewing.
            </p>
          </div>

          <MagneticButton>
            <button
              type="button"
              data-cursor="UPLOAD"
              onClick={() => openAdminModal('certifications')}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#2563EB] dark:bg-[#3B82F6] text-white text-xs font-mono uppercase tracking-[0.14em] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Certificate</span>
            </button>
          </MagneticButton>
        </div>

        {/* Animated category filter underline bar */}
        <div className="flex flex-wrap items-center gap-6 mb-14 border-b border-slate-900/10 dark:border-white/10 pb-3">
          {categories.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`relative pb-3 -mb-[13px] font-mono text-xs uppercase tracking-[0.14em] transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'text-[#090B10] dark:text-white'
                    : 'text-slate-500 dark:text-[#6D768A] hover:text-[#090B10] dark:hover:text-white'
                }`}
              >
                {cat}
                {active && (
                  <motion.span
                    layoutId="cert-filter-underline"
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#2563EB] dark:bg-[#3B82F6]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* 3D Perspective Credential Wall */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((cert, idx) => {
            const hasFile = isSafeHref(cert.certificateUrl) && cert.fileType !== 'none';
            const hasVerify = isSafeHref(cert.verificationUrl);
            const isImg = hasFile && cert.fileType === 'image';
            const isPdf = hasFile && cert.fileType === 'pdf';

            return (
              <motion.div
                key={cert.id}
                layout
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.55,
                  delay: Math.min(idx * 0.06, 0.24),
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <TiltStage
                  maxTilt={7}
                  cursorLabel={hasFile ? 'INSPECT' : 'ATTACH'}
                  className="rounded-2xl border border-slate-900/12 dark:border-white/12 bg-[#F3F4F6] dark:bg-[#0A0C12] flex flex-col h-full"
                >
                  {/* Visual Plate */}
                  <div
                    onClick={() =>
                      hasFile
                        ? onPreviewDocument({
                            title: cert.title,
                            subtitle: `${cert.issuer} · ${cert.completionDate}`,
                            url: cert.certificateUrl,
                            fileType: isPdf ? 'pdf' : isImg ? 'image' : 'link',
                            fileName: cert.fileName || `${cert.title}.pdf`,
                          })
                        : openAdminModal('certifications')
                    }
                    className="relative aspect-[4/3] bg-[#06080D] overflow-hidden cursor-pointer"
                  >
                    {isImg ? (
                      <img
                        src={cert.certificateUrl}
                        alt={`${cert.title} certificate`}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="relative w-full h-full flex flex-col justify-between p-6">
                        <img
                          src={resolveAssetUrl(CERT_STUDIO_BACKDROP)}
                          alt=""
                          aria-hidden="true"
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="absolute inset-0 w-full h-full object-cover opacity-50"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/30" />

                        <div className="relative z-10 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-white/65">
                          <span>#{String(idx + 1).padStart(2, '0')}</span>
                          <span>{isPdf ? 'PDF' : hasFile ? 'LINK' : 'READY'}</span>
                        </div>

                        <div className="relative z-10">
                          {isPdf ? (
                            <FileText className="w-7 h-7 text-[#60A5FA] mb-3" />
                          ) : (
                            <Award className="w-7 h-7 text-white/85 mb-3" />
                          )}
                          <p className="font-display text-lg font-bold text-white leading-snug line-clamp-2">
                            {cert.title}
                          </p>
                          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/65 mt-1.5">
                            {cert.issuer}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Metadata & actions */}
                  <div className="p-6 flex flex-col flex-1">
                    <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-[#6D768A]">
                      <span>{cert.category}</span>
                      <span className="tabular-nums">{cert.completionDate}</span>
                    </div>

                    <h3 className="font-display text-lg font-bold text-[#090B10] dark:text-white mt-2 leading-snug">
                      {cert.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-[#9AA3B5] mt-1">
                      {cert.issuer}
                    </p>

                    {cert.credentialId && (
                      <p className="font-mono text-[11px] text-slate-500 dark:text-[#7D879C] mt-3 tabular-nums">
                        ID · {cert.credentialId}
                      </p>
                    )}

                    <div className="mt-auto pt-5 flex flex-wrap items-center gap-3 border-t border-slate-900/8 dark:border-white/8">
                      {hasFile ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              onPreviewDocument({
                                title: cert.title,
                                subtitle: `${cert.issuer} · ${cert.completionDate}`,
                                url: cert.certificateUrl,
                                fileType: isPdf ? 'pdf' : isImg ? 'image' : 'link',
                                fileName: cert.fileName || `${cert.title}.pdf`,
                              })
                            }
                            className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#090B10] dark:text-white hover:text-[#2563EB] dark:hover:text-[#60A5FA] cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>
                          <a
                            href={getDownloadUrl(
                              cert.certificateUrl,
                              cert.fileName || cert.title.replace(/\s+/g, '_')
                            )}
                            download={cert.fileName || cert.title}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-slate-600 dark:text-[#9AA3B5] hover:text-[#090B10] dark:hover:text-white"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download</span>
                          </a>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openAdminModal('certifications')}
                          className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-slate-600 dark:text-[#9AA3B5] hover:text-[#2563EB] dark:hover:text-[#60A5FA] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Attach File</span>
                        </button>
                      )}

                      {hasVerify && (
                        <a
                          href={cert.verificationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-cursor="VERIFY"
                          className="inline-flex items-center gap-1 text-xs font-mono uppercase tracking-wider text-[#2563EB] dark:text-[#60A5FA] hover:underline ml-auto"
                        >
                          <span>Verify</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </TiltStage>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
