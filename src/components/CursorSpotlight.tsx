import { motion, useMotionTemplate, useMotionValue, useSpring } from 'framer-motion';
import { useEffect, useState } from 'react';
import { usePortfolio } from '../context/PortfolioContext';

export function CursorSpotlight() {
  const { theme } = usePortfolio();
  const [visible, setVisible] = useState(false);

  const rawX = useMotionValue(50);
  const rawY = useMotionValue(35);
  const x = useSpring(rawX, { stiffness: 180, damping: 28, mass: 0.4 });
  const y = useSpring(rawY, { stiffness: 180, damping: 28, mass: 0.4 });

  useEffect(() => {
    const mediaQuery = window.matchMedia('(pointer: fine)');
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!mediaQuery.matches || reducedQuery.matches) return;

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      setVisible(true);
    };

    const handleLeave = () => setVisible(false);

    // Initialize near upper center before first movement
    rawX.set(window.innerWidth * 0.55);
    rawY.set(window.innerHeight * 0.35);
    setVisible(true);

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [rawX, rawY]);

  const darkBg = useMotionTemplate`radial-gradient(680px circle at ${x}px ${y}px, rgba(59, 130, 246, 0.14), rgba(37, 99, 235, 0.04) 38%, transparent 64%)`;
  const lightBg = useMotionTemplate`radial-gradient(620px circle at ${x}px ${y}px, rgba(37, 99, 235, 0.10), rgba(59, 130, 246, 0.03) 38%, transparent 62%)`;

  return (
    <motion.div
      aria-hidden="true"
      style={{
        background: theme === 'dark' ? darkBg : lightBg,
        opacity: visible ? 1 : 0,
      }}
      className="pointer-events-none fixed inset-0 z-[1] transition-opacity duration-500"
    />
  );
}
