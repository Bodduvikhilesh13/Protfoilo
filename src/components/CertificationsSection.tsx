import { motion } from 'framer-motion';
import { Download, ExternalLink, Eye } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { getDownloadUrl, isSafeHref } from '../lib/api';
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
  const { portfolio } = usePortfolio();

  return (
    <section
      id="certifications"
      className="relative py-28 sm:py-36 border-t border-slate-900/10 dark:border-white/10 overflow-hidden"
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
              Verified PDF certificates with credential IDs, verification links, and instant fullscreen viewing.
            </p>
          </div>
        </div>

        {/* Clean Credential Wall */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {portfolio.certifications.map((cert, idx) => {
            const cleanUrl = (cert.certificateUrl || '').split(/[?#]/)[0].toLowerCase();
            const hasFile = isSafeHref(cert.certificateUrl);
            const hasVerify = isSafeHref(cert.verificationUrl);
            const previewType: 'pdf' | 'image' | 'link' =
              cert.fileType === 'pdf' || cleanUrl.endsWith('.pdf')
                ? 'pdf'
                : cert.fileType === 'image' || /\.(jpe?g|png|webp|gif|avif)$/i.test(cleanUrl)
                  ? 'image'
                  : 'link';

            const openCertificate = () => {
              if (!hasFile) return;
              onPreviewDocument({
                title: cert.title,
                subtitle: `${cert.issuer} · ${cert.completionDate}`,
                url: cert.certificateUrl,
                fileType: previewType,
                fileName:
                  cert.fileName ||
                  `${cert.title}${previewType === 'pdf' ? '.pdf' : ''}`,
              });
            };

            return (
              <motion.div
                key={cert.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.5,
                  delay: Math.min(idx * 0.05, 0.2),
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <TiltStage
                  maxTilt={5}
                  cursorLabel={hasFile ? 'INSPECT' : undefined}
                  onClick={hasFile ? openCertificate : undefined}
                  className={`group rounded-2xl border border-slate-900/12 dark:border-white/12 bg-[#F3F4F6] dark:bg-[#0A0C12] flex flex-col h-full transition-colors ${
                    hasFile
                      ? 'cursor-pointer hover:border-[#2563EB]/55 dark:hover:border-[#3B82F6]/55'
                      : ''
                  }`}
                >
                  {/* Metadata & actions */}
                  <div
                    title={hasFile ? 'Click or right-click to inspect certificate' : undefined}
                    onContextMenu={(e) => {
                      if (!hasFile) return;
                      e.preventDefault();
                      openCertificate();
                    }}
                    className="p-6 sm:p-7 flex flex-col flex-1"
                  >
                    <div className="mb-5">
                      <div className="flex items-center justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-[#6D768A]">
                        <span>{cert.category}</span>
                        <span className="tabular-nums shrink-0">{cert.completionDate}</span>
                      </div>

                      <h3 className="font-display text-lg font-bold text-[#090B10] dark:text-white mt-3 leading-snug">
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
                    </div>

                    {(hasFile || hasVerify) && (
                      <div className="mt-auto pt-5 flex flex-wrap items-center gap-4 border-t border-slate-900/8 dark:border-white/8">
                        {hasFile && (
                          <>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openCertificate();
                              }}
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
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-slate-600 dark:text-[#9AA3B5] hover:text-[#090B10] dark:hover:text-white"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download</span>
                            </a>
                          </>
                        )}

                        {hasVerify ? (
                          <a
                            href={cert.verificationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-cursor="VERIFY"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-xs font-mono uppercase tracking-wider text-[#2563EB] dark:text-[#60A5FA] hover:underline ml-auto"
                          >
                            <span>Verify</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        ) : (
                          hasFile && (
                            <span className="ml-auto font-mono text-[10px] uppercase tracking-[0.14em] text-[#2563EB] dark:text-[#60A5FA] opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none select-none">
                              Right-click to view
                            </span>
                          )
                        )}
                      </div>
                    )}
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
