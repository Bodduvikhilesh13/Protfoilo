import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';

export function ToastStack() {
  const { toasts, dismissToast } = usePortfolio();

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-5 right-5 z-[90] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl border border-slate-900/10 dark:border-white/12 bg-white dark:bg-[#11151E] shadow-lg text-sm text-[#0B0F19] dark:text-[#F4F6FA]"
          >
            {toast.kind === 'success' && (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
            )}
            {toast.kind === 'error' && (
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
            )}
            {toast.kind === 'info' && (
              <Info className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] mt-0.5 shrink-0" />
            )}
            <p className="flex-1 text-xs sm:text-[13px] leading-snug">{toast.text}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
