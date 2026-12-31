import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';

interface IntroLoaderProps {
  onComplete?: () => void;
}

export function IntroLoader({ onComplete }: IntroLoaderProps) {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState(() => !prefersReduced);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (prefersReduced) {
      setVisible(false);
      onComplete?.();
      return;
    }

    const duration = 1280;
    const start = performance.now();
    let raf = 0;

    const frame = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(elapsed / duration, 1);
      // Smooth cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(Math.round(eased * 100));

      if (t < 1) {
        raf = requestAnimationFrame(frame);
      } else {
        window.setTimeout(() => {
          setVisible(false);
          onComplete?.();
        }, 220);
      }
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [prefersReduced, onComplete]);

  const dismiss = () => {
    setVisible(false);
    onComplete?.();
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="cinematic-preloader"
          initial={{ clipPath: 'inset(0% 0% 0% 0%)' }}
          exit={{
            clipPath: 'inset(0% 0% 100% 0%)',
            transition: { duration: 0.72, ease: [0.77, 0, 0.175, 1] },
          }}
          onClick={dismiss}
          className="fixed inset-0 z-[120] bg-[#030305] text-[#F5F7FA] flex flex-col justify-between p-6 sm:p-10 cursor-pointer select-none overflow-hidden"
          aria-label="Loading Boddu Vikhilesh portfolio"
        >
          {/* Subtle fine technical grid */}
          <div aria-hidden="true" className="absolute inset-0 tech-grid-fine opacity-40" />

          {/* Top bar */}
          <div className="relative z-10 flex items-center justify-between text-[11px] font-mono text-[#6D768A] tracking-widest uppercase">
            <span>Boddu Vikhilesh</span>
            <span>Hyderabad · IN</span>
          </div>

          {/* Center display reveal */}
          <div className="relative z-10 flex flex-col items-center text-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <span className="font-display text-4xl sm:text-6xl font-extrabold tracking-[-0.04em] text-white inline-block">
                BV<span className="text-[#3B82F6]">.</span>
              </span>
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="mt-3 font-mono text-[11px] tracking-[0.26em] uppercase text-[#7D879C]"
            >
              AI &amp; Software Engineering
            </motion.p>

            {/* Laser progress hairline */}
            <div className="mt-8 w-56 sm:w-72 h-px bg-white/10 relative overflow-hidden">
              <div
                style={{ transform: `scaleX(${progress / 100})` }}
                className="h-full w-full bg-gradient-to-r from-[#2563EB] to-[#93C5FD] origin-left transition-transform duration-75"
              />
            </div>
          </div>

          {/* Bottom monumental counter */}
          <div className="relative z-10 flex items-end justify-between">
            <span className="font-mono text-[11px] tracking-[0.18em] uppercase text-[#6D768A]">
              Portfolio · 2027
            </span>
            <span className="font-display text-5xl sm:text-7xl md:text-8xl font-bold tracking-[-0.05em] leading-none text-white tabular-nums">
              {String(progress).padStart(3, '0')}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
