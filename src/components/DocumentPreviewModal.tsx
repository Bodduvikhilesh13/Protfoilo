import { AnimatePresence, motion } from 'framer-motion';
import { Download, ExternalLink, X } from 'lucide-react';
import { useEffect } from 'react';
import { getDownloadUrl } from '../lib/api';
import { PdfCanvasViewer } from './PdfCanvasViewer';

export interface PreviewDoc {
  title: string;
  subtitle: string;
  url: string;
  fileType: 'pdf' | 'image' | 'link';
  fileName?: string;
}

interface DocumentPreviewModalProps {
  doc: PreviewDoc | null;
  onClose: () => void;
}

export function DocumentPreviewModal({ doc, onClose }: DocumentPreviewModalProps) {
  useEffect(() => {
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doc, onClose]);

  return (
    <AnimatePresence>
      {doc && (
        <motion.div
          key="doc-preview-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[70] bg-black/80 flex items-center justify-center p-4 sm:p-6"
        >
          <motion.div
            key="doc-preview-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="doc-preview-title"
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl h-[86vh] flex flex-col rounded-2xl overflow-hidden bg-white dark:bg-[#0D1016] border border-slate-900/15 dark:border-white/15 shadow-2xl"
          >
            <div className="px-6 py-4 border-b border-slate-900/10 dark:border-white/10 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h3
                  id="doc-preview-title"
                  className="font-display text-base sm:text-lg font-semibold text-[#0B0F19] dark:text-white truncate"
                >
                  {doc.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#7D879C] truncate mt-0.5">
                  {doc.subtitle}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={getDownloadUrl(doc.url, doc.fileName || doc.title)}
                  download={doc.fileName || doc.title}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-900/15 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Download</span>
                </a>
                <a
                  href={doc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-900/15 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Open</span>
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close preview"
                  className="w-8 h-8 rounded-lg border border-slate-900/15 dark:border-white/15 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-100 dark:bg-[#060709] overflow-auto flex items-center justify-center">
              {doc.fileType === 'image' ? (
                <img
                  src={doc.url}
                  alt={doc.title}
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-full object-contain p-4"
                />
              ) : doc.fileType === 'pdf' ||
                doc.url.split(/[?#]/)[0].toLowerCase().endsWith('.pdf') ||
                doc.url.includes('/api/files/') ? (
                <PdfCanvasViewer
                  url={doc.url}
                  fileName={doc.fileName || `${doc.title}.pdf`}
                  className="w-full h-full"
                />
              ) : (
                <div className="p-8 text-center max-w-md space-y-4">
                  <p className="font-display text-lg font-semibold text-[#0B0F19] dark:text-white">
                    External Certificate Link
                  </p>
                  <p className="text-sm text-slate-600 dark:text-[#9AA3B5] leading-relaxed">
                    This certificate is hosted on an external verification page. Open it in a new tab to view the original credential.
                  </p>
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#2563EB] dark:bg-[#3B82F6] text-white text-xs font-mono uppercase tracking-wider hover:opacity-90"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Certificate</span>
                  </a>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
