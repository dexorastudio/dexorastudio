import React, { useEffect, useState } from 'react';
import { AGENCY_CONFIG } from '../config/agency';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface PreloaderRevealProps {
  onComplete: () => void;
}

export const PreloaderReveal: React.FC<PreloaderRevealProps> = ({
  onComplete,
}) => {
  const reducedMotion = useReducedMotion();
  const [count, setCount] = useState(0);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (reducedMotion) {
      onComplete();
      return;
    }

    let rafId = 0;
    const duration = 520;
    const start = performance.now();

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setCount(Math.round(eased * 100));

      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setExiting(true);
        window.setTimeout(onComplete, 280);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [onComplete, reducedMotion]);

  if (reducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex flex-col justify-between bg-[#2455E8] text-[#FFFFFF] p-6 sm:p-10 transition-transform duration-300 ease-out ${
        exiting ? '-translate-y-full pointer-events-none' : 'translate-y-0'
      }`}
    >
      <div className="flex items-center justify-between border-b border-white/25 pb-4 font-mono text-xs uppercase tracking-[0.18em]">
        <span>{AGENCY_CONFIG.name}</span>
        <span>CREATIVE DIGITAL AGENCY</span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#FFE58A] mb-3">
            NEO-POP FUTURISM · PAKISTAN
          </p>
          <p className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-tight leading-none max-w-lg">
            WE MAKE DIGITAL DREAMS REAL.
          </p>
        </div>

        <div className="font-display text-7xl sm:text-8xl md:text-9xl font-extrabold leading-none tracking-tighter tabular-nums text-[#FFE58A]">
          {String(count).padStart(2, '0')}
        </div>
      </div>
    </div>
  );
};
