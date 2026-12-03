import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from '../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

export const IntroSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.intro-reveal', {
        y: 36,
        opacity: 0,
        duration: 0.75,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 78%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="intro"
      ref={sectionRef}
      className="relative text-[#FFFFFF] py-20 sm:py-28 px-4 sm:px-8 border-b-[1.5px] border-[#171923] overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 z-0 bg-dot-cobalt pointer-events-none"
      />
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="intro-reveal flex items-center justify-between border-b border-white/25 pb-3 mb-10 font-mono text-[11px] uppercase tracking-[0.18em] text-[#FFE58A]">
          <span>01 / STUDIO MANIFESTO</span>
          <span>CREATIVITY · CODE · CHARACTER</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-8">
            <h2 className="intro-reveal font-display font-extrabold uppercase text-[clamp(2.4rem,6.5vw,5.4rem)] leading-[0.95] tracking-[-0.03em] text-[#FFFFFF]">
              ORDINARY IS NOT{' '}
              <span className="text-[#FFE58A] underline decoration-[#FF7138] decoration-4 underline-offset-8">
                OUR THING.
              </span>
            </h2>

            <p className="intro-reveal mt-8 text-lg sm:text-2xl text-[#F7F3E9] max-w-2xl leading-relaxed font-normal">
              We turn ambitious ideas into memorable digital experiences through
              creativity, technology, and thoughtful design.
            </p>
          </div>

          {/* Geometric Neo-Pop Graphic Composition */}
          <div className="intro-reveal lg:col-span-4 flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[300px] aspect-square rounded-2xl bg-[#171923] border-[1.5px] border-[#FFFFFF] shadow-[8px_8px_0px_#FFE58A] p-6 flex flex-col justify-between overflow-hidden">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-[#FFE58A]">
                <span>DEXORA LAB</span>
                <span>01 // 09</span>
              </div>

              <div className="relative flex-1 flex items-center justify-center my-4">
                <div className="w-28 h-28 rounded-full bg-[#FF7138] border-[1.5px] border-[#FFFFFF]" />
                <div className="w-24 h-24 rounded-2xl bg-[#FFE58A] border-[1.5px] border-[#171923] -ml-10 rotate-12 flex items-center justify-center font-display font-extrabold text-3xl text-[#171923]">
                  DS
                </div>
              </div>

              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em] text-[#F7F3E9]">
                <span>WEB</span>
                <span>·</span>
                <span>3D</span>
                <span>·</span>
                <span>AI</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
