import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { AGENCY_CONFIG } from '../config/agency';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface HeroSectionProps {
  onExploreWork: () => void;
  onStartProject: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onExploreWork,
  onStartProject,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 24,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="top"
      ref={sectionRef}
      className="relative min-h-screen flex flex-col justify-between pt-24 sm:pt-28 pb-8 px-4 sm:px-8 overflow-hidden border-b-[1.5px] border-[#171923]"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 z-0 bg-dot-cream pointer-events-none"
      />

      {/* Top Editorial Spec Strip */}
      <div className="max-w-7xl w-full mx-auto relative z-10">
        <div className="hero-stagger flex flex-wrap items-center justify-between gap-3 border-b border-[#171923]/20 pb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[#464B5E]">
          <span>00 / DEXORA STUDIO</span>
          <span>CREATIVE DIGITAL AGENCY · PAKISTAN</span>
          <span className="hidden md:inline text-[#171923] font-medium">
            WEB · 3D · BRANDING · AI AUTOMATION
          </span>
        </div>
      </div>

      {/* Main Expressive Neo-Pop Hero Stage */}
      <div className="max-w-7xl w-full mx-auto my-auto py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-4 items-center">
        {/* Left Typography & CTAs */}
        <div className="lg:col-span-7 relative z-10 flex flex-col items-start">
          <p className="hero-stagger font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#2455E8] mb-4">
            BUILT FOR STARTUPS, FOUNDERS &amp; GLOBAL BRANDS
          </p>

          <h1 className="hero-stagger font-display font-extrabold uppercase text-[clamp(2.8rem,7.2vw,6.2rem)] leading-[0.93] tracking-[-0.03em] text-[#171923]">
            WE MAKE{' '}
            <span className="inline-block bg-[#2455E8] text-[#FFFFFF] px-3 py-0.5 border-[1.5px] border-[#171923] shadow-[5px_5px_0px_#171923] -rotate-1">
              DIGITAL
            </span>{' '}
            DREAMS{' '}
            <span className="inline-block bg-[#FFE58A] text-[#171923] px-3 py-0.5 border-[1.5px] border-[#171923] shadow-[5px_5px_0px_#171923] rotate-1">
              REAL.
            </span>
          </h1>

          <p className="hero-stagger mt-6 sm:mt-8 text-base sm:text-xl font-medium text-[#171923]/85 max-w-xl leading-relaxed">
            Creative thinking. Extraordinary design. Digital experiences without
            limits.
          </p>

          <div className="hero-stagger mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onExploreWork}
              className="neo-button inline-flex items-center gap-2.5 rounded-xl bg-[#2455E8] hover:bg-[#171923] text-[#FFFFFF] px-6 py-3.5 font-mono text-xs sm:text-sm font-semibold uppercase tracking-[0.12em] cursor-pointer"
            >
              <span>Explore Our Work</span>
              <ArrowDown className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onStartProject}
              className="neo-button inline-flex items-center gap-2.5 rounded-xl bg-[#FF7138] hover:bg-[#FFE58A] text-[#171923] px-6 py-3.5 font-mono text-xs sm:text-sm font-semibold uppercase tracking-[0.12em] cursor-pointer"
            >
              <span>Start a Project</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right Open Architectural Staging Space for Floating 3D Retro Mouse */}
        <div className="lg:col-span-5 relative z-[2] flex items-center justify-center">
          <div className="relative w-full h-[260px] sm:h-[340px] lg:h-[490px] rounded-2xl border-[1.5px] border-dashed border-[#171923]/25 bg-[#FFFFFF]/35 flex flex-col justify-between p-4 pointer-events-none">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[#464B5E]">
              <span>FIG. 00 / RETRO MOUSE</span>
              <span>INTERACTIVE 3D HARDWARE</span>
            </div>

            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[#171923]/75">
              <span>POINTER TRACKING</span>
              <span>SCROLL TO EXPLORE</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Hairline Scroll Cue */}
      <div className="max-w-7xl w-full mx-auto relative z-10 pt-4 border-t border-[#171923]/20 flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.15em] text-[#464B5E]">
        <span>{AGENCY_CONFIG.email}</span>
        <button
          type="button"
          onClick={onExploreWork}
          className="inline-flex items-center gap-2 text-[#171923] font-semibold hover:text-[#2455E8] transition-colors cursor-pointer"
        >
          <span>Scroll to Explore</span>
          <ArrowDown className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
};
