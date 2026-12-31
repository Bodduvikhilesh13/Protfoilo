import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useRef, useState, type ReactNode } from 'react';

interface TiltStageProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  cursorLabel?: string;
  onClick?: () => void;
}

export function TiltStage({
  children,
  className = '',
  maxTilt = 7,
  cursorLabel,
  onClick,
}: TiltStageProps) {
  const ref = useRef<HTMLDivElement>(null);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 240, damping: 22, mass: 0.4 });
  const sry = useSpring(ry, { stiffness: 240, damping: 22, mass: 0.4 });
  const [spot, setSpot] = useState({ x: 50, y: 50, active: false });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    ry.set((px - 0.5) * maxTilt * 2);
    rx.set((0.5 - py) * maxTilt * 2);
    setSpot({ x: px * 100, y: py * 100, active: true });
  };

  const handleLeave = () => {
    rx.set(0);
    ry.set(0);
    setSpot((s) => ({ ...s, active: false }));
  };

  return (
    <div className="perspective-stage">
      <motion.div
        ref={ref}
        data-cursor={cursorLabel}
        onClick={onClick}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        style={{
          rotateX: srx,
          rotateY: sry,
          transformStyle: 'preserve-3d',
        }}
        className={`relative overflow-hidden ${className}`}
      >
        {children}
        {/* Dynamic cursor-tracked specular lighting sheen */}
        <div
          aria-hidden="true"
          style={{
            opacity: spot.active ? 1 : 0,
            background: `radial-gradient(460px circle at ${spot.x}% ${spot.y}%, rgba(96, 165, 250, 0.14), transparent 55%)`,
          }}
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        />
      </motion.div>
    </div>
  );
}
