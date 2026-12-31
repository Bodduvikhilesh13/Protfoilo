import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useEffect, useState } from 'react';

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [hoveringInteractive, setHoveringInteractive] = useState(false);
  const [cursorLabel, setCursorLabel] = useState('');
  const [visible, setVisible] = useState(false);

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);

  const ringX = useSpring(rawX, { stiffness: 320, damping: 28, mass: 0.45 });
  const ringY = useSpring(rawY, { stiffness: 320, damping: 28, mass: 0.45 });
  const dotX = useSpring(rawX, { stiffness: 900, damping: 45, mass: 0.15 });
  const dotY = useSpring(rawY, { stiffness: 900, damping: 45, mass: 0.15 });

  useEffect(() => {
    const mediaQuery = window.matchMedia('(pointer: fine)');
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!mediaQuery.matches || reducedQuery.matches) return;

    setEnabled(true);
    document.body.classList.add('custom-cursor-active');

    const handleMove = (e: PointerEvent) => {
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      setVisible(true);

      const target = e.target as HTMLElement | null;
      if (!target) return;

      const labelHost = target.closest('[data-cursor]') as HTMLElement | null;
      if (labelHost?.dataset.cursor) {
        setCursorLabel(labelHost.dataset.cursor);
        setHoveringInteractive(true);
        return;
      }

      setCursorLabel('');
      const interactive = target.closest('a, button, input, textarea, select, [role="button"]');
      setHoveringInteractive(Boolean(interactive));
    };

    const handleLeave = () => setVisible(false);
    const handleEnter = () => setVisible(true);

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    document.addEventListener('mouseenter', handleEnter);

    return () => {
      document.body.classList.remove('custom-cursor-active');
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
      document.removeEventListener('mouseenter', handleEnter);
    };
  }, [rawX, rawY]);

  if (!enabled) return null;

  const hasLabel = Boolean(cursorLabel);
  const ringSize = hasLabel ? 84 : hoveringInteractive ? 48 : 30;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[110] hidden md:block">
      {/* Outer magnetic ring */}
      <motion.div
        style={{ x: ringX, y: ringY }}
        animate={{
          width: ringSize,
          height: ringSize,
          marginLeft: -ringSize / 2,
          marginTop: -ringSize / 2,
          opacity: visible ? 1 : 0,
          backgroundColor: hasLabel
            ? 'rgba(59, 130, 246, 0.94)'
            : hoveringInteractive
              ? 'rgba(59, 130, 246, 0.12)'
              : 'rgba(255, 255, 255, 0)',
          borderColor: hasLabel
            ? 'rgba(147, 197, 253, 0.9)'
            : hoveringInteractive
              ? 'rgba(59, 130, 246, 0.7)'
              : 'rgba(148, 163, 184, 0.55)',
        }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="fixed top-0 left-0 rounded-full border flex items-center justify-center"
      >
        {hasLabel && (
          <span className="font-mono text-[10px] font-medium tracking-[0.16em] uppercase text-white">
            {cursorLabel}
          </span>
        )}
      </motion.div>

      {/* Center crisp dot */}
      <motion.div
        style={{ x: dotX, y: dotY }}
        animate={{
          opacity: visible && !hasLabel ? 1 : 0,
          scale: hoveringInteractive ? 0.6 : 1,
        }}
        transition={{ duration: 0.12 }}
        className="fixed top-0 left-0 w-1.5 h-1.5 -ml-[3px] -mt-[3px] rounded-full bg-[#2563EB] dark:bg-white"
      />
    </div>
  );
}
