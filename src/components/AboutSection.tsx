import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ABOUT_CONTENT } from '../config/agency';
import { About3DScene } from './About3DScene';
import { useReducedMotion } from '../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

export const AboutSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.about-reveal', {
        y: 28,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 80%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative py-20 sm:py-28 px-4 sm:px-8 border-b-[1.5px] border-[#171923] overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 z-0 bg-dot-butter pointer-events-none"
      />
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="about-reveal flex flex-wrap items-center justify-between gap-3 border-b border-[#171923]/25 pb-3 mb-10 font-mono text-[11px] uppercase tracking-[0.16em] text-[#171923]">
          <span>04 / ABOUT DEXORA STUDIO</span>
          <span>STORY · VISION · PHILOSOPHY · EDGE</span>
        </div>

        <h2 className="about-reveal font-display font-extrabold uppercase text-[clamp(2.2rem,5.4vw,4.6rem)] leading-[0.96] tracking-[-0.03em] text-[#171923] max-w-4xl">
          {ABOUT_CONTENT.headline}
        </h2>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Story, Vision, Philosophy + Interactive 3D Totem */}
          <div className="lg:col-span-6 space-y-6">
            <div className="about-reveal neo-card rounded-2xl bg-[#FFFFFF] p-6 sm:p-7">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2455E8]">
                OUR STORY
              </p>
              <p className="mt-3 text-base text-[#171923] leading-relaxed">
                {ABOUT_CONTENT.story}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="about-reveal neo-card rounded-2xl bg-[#F7F3E9] p-6">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FF7138]">
                  OUR VISION
                </p>
                <p className="mt-2.5 text-sm text-[#171923] leading-relaxed">
                  {ABOUT_CONTENT.vision}
                </p>
              </div>

              <div className="about-reveal neo-card rounded-2xl bg-[#171923] text-[#F7F3E9] p-6">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FFE58A]">
                  OUR PHILOSOPHY
                </p>
                <p className="mt-2.5 text-sm text-[#F7F3E9]/90 leading-relaxed">
                  {ABOUT_CONTENT.philosophy}
                </p>
              </div>
            </div>

            <div className="about-reveal rounded-2xl border-[1.5px] border-[#171923] bg-[#F7F3E9] shadow-[6px_6px_0px_#171923] overflow-hidden h-[290px] sm:h-[320px] relative">
              <div className="absolute top-3 left-4 z-10 font-mono text-[10px] uppercase tracking-[0.15em] text-[#464B5E]">
                FIG. 04 / MODULAR TOTEM
              </div>
              <About3DScene />
            </div>
          </div>

          {/* Right: Why Choose Us 4 Pillars */}
          <div className="lg:col-span-6">
            <div className="about-reveal rounded-2xl bg-[#F7F3E9] border-[1.5px] border-[#171923] shadow-[8px_8px_0px_#171923] p-6 sm:p-8">
              <div className="flex items-center justify-between border-b border-[#171923]/20 pb-3 mb-6">
                <h3 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[#171923]">
                  WHY CHOOSE DEXORA
                </h3>
                <span className="font-mono text-xs text-[#2455E8] font-semibold">
                  04 PILLARS
                </span>
              </div>

              <div className="divide-y divide-[#171923]/15">
                {ABOUT_CONTENT.pillars.map((pillar) => (
                  <div key={pillar.index} className="py-5 first:pt-1 last:pb-1">
                    <div className="flex items-start gap-4">
                      <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#2455E8] text-[#FFFFFF] font-mono text-xs font-semibold shrink-0 border border-[#171923]">
                        {pillar.index}
                      </span>
                      <div>
                        <h4 className="font-display text-xl font-bold text-[#171923]">
                          {pillar.title}
                        </h4>
                        <p className="mt-1.5 text-sm text-[#464B5E] leading-relaxed">
                          {pillar.detail}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
