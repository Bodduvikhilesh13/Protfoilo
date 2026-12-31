import { motion } from 'framer-motion';
import { Download, ExternalLink, FileText, Upload } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { getDownloadUrl, isSafeHref } from '../lib/api';
import { MagneticButton } from './MagneticButton';
import { PdfCanvasViewer } from './PdfCanvasViewer';

export function ResumeSection() {
  const { portfolio, openAdminModal } = usePortfolio();
  const { profile } = portfolio;
  const hasResume = isSafeHref(profile.resumeUrl);

  return (
    <section
      id="resume"
      className="relative py-28 sm:py-36 border-t border-slate-900/10 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#030305] overflow-hidden"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 tech-grid opacity-45" />

      <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8">
        <div className="flex items-center justify-between border-b border-slate-900/10 dark:border-white/10 pb-4 mb-16 font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-[#6D768A]">
          <span>
            <span className="text-[#2563EB] dark:text-[#3B82F6] mr-2">06</span>
            Curriculum Vitae
          </span>
          <span>PDF Document Stage</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
          {/* Left editorial dossier sidebar */}
          <div className="lg:col-span-4 space-y-8">
            <div>
              <h2 className="font-display font-bold tracking-[-0.036em] leading-[1.04] text-[clamp(2rem,4vw,3.4rem)] text-[#090B10] dark:text-[#F5F7FA]">
                Latest Resume.
              </h2>
              <p className="mt-4 text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-[#9AA3B5]">
                Replacing the PDF in the Admin manager automatically updates this viewer and the Hero download button.
              </p>
            </div>

            <div className="border-t border-slate-900/10 dark:border-white/10 pt-6 space-y-4 font-mono text-xs">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500 dark:text-[#6D768A]">
                  Candidate
                </p>
                <p className="text-[#090B10] dark:text-white mt-1">{profile.fullName}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500 dark:text-[#6D768A]">
                  Degree
                </p>
                <p className="text-[#090B10] dark:text-white mt-1">{profile.educationDegree}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500 dark:text-[#6D768A]">
                  Expected Graduation
                </p>
                <p className="text-[#090B10] dark:text-white mt-1 tabular-nums">
                  {profile.educationGraduation}
                </p>
              </div>
              {hasResume && (
                <div>
                  <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500 dark:text-[#6D768A]">
                    Active File
                  </p>
                  <p className="text-[#2563EB] dark:text-[#60A5FA] mt-1 truncate">
                    {profile.resumeFileName || 'Boddu_Vikhilesh_Resume.pdf'}
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-col items-start gap-3 pt-2">
              {hasResume && (
                <MagneticButton>
                  <a
                    href={getDownloadUrl(
                      profile.resumeUrl,
                      profile.resumeFileName || 'Boddu_Vikhilesh_Resume.pdf'
                    )}
                    download={profile.resumeFileName || 'Boddu_Vikhilesh_Resume.pdf'}
                    data-cursor="PDF"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#2563EB] dark:bg-[#3B82F6] text-white text-xs font-mono uppercase tracking-[0.14em] hover:opacity-90"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download PDF</span>
                  </a>
                </MagneticButton>
              )}

              <div className="flex flex-wrap items-center gap-3">
                {hasResume && (
                  <a
                    href={profile.resumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-900/15 dark:border-white/15 text-xs font-mono uppercase tracking-wider hover:border-[#2563EB]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Fullscreen</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => openAdminModal('resume')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-900/15 dark:border-white/15 text-xs font-mono uppercase tracking-wider hover:border-[#2563EB] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{hasResume ? 'Replace PDF' : 'Upload PDF'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right elevated document viewer */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-8"
          >
            <div className="rounded-2xl overflow-hidden border border-slate-900/12 dark:border-white/12 bg-white dark:bg-[#090B10] shadow-2xl shadow-black/15 dark:shadow-black/50">
              {hasResume ? (
                <div className="h-[680px] sm:h-[820px]">
                  <PdfCanvasViewer
                    url={profile.resumeUrl}
                    fileName={profile.resumeFileName || 'Boddu_Vikhilesh_Resume.pdf'}
                  />
                </div>
              ) : (
                <div className="aspect-[16/11] sm:aspect-[16/10] flex flex-col items-center justify-center p-10 text-center tech-grid-fine bg-white dark:bg-[#080A0F]">
                  <div className="w-16 h-16 rounded-full border border-[#2563EB]/40 dark:border-[#3B82F6]/40 flex items-center justify-center mb-6">
                    <FileText className="w-6 h-6 text-[#2563EB] dark:text-[#60A5FA]" />
                  </div>
                  <p className="font-display text-2xl font-bold text-[#090B10] dark:text-white">
                    Document Stage Ready
                  </p>
                  <p className="mt-2.5 text-sm text-slate-600 dark:text-[#9AA3B5] max-w-sm leading-relaxed">
                    Upload your latest resume PDF via the Admin panel to preview and serve it right here.
                  </p>
                  <button
                    type="button"
                    onClick={() => openAdminModal('resume')}
                    className="mt-7 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#090B10] dark:bg-white text-white dark:text-[#030305] text-xs font-mono uppercase tracking-[0.14em] hover:bg-[#2563EB] dark:hover:bg-[#3B82F6] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Upload Resume PDF</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
