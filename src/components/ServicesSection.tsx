import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowUpRight,
  Box,
  Code2,
  Cpu,
  Globe,
  Layers,
  Megaphone,
  PenTool,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { SERVICES_LIST, type ServiceItem, type ServiceName } from '../config/agency';
import { useReducedMotion } from '../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

interface ServicesSectionProps {
  onSelectService: (service: ServiceName) => void;
}

const MOTIF_ICON: Record<ServiceItem['motif'], React.ReactNode> = {
  browser: <Globe className="w-5 h-5" />,
  code: <Code2 className="w-5 h-5" />,
  cube: <Box className="w-5 h-5" />,
  mark: <PenTool className="w-5 h-5" />,
  grid: <Layers className="w-5 h-5" />,
  cart: <ShoppingBag className="w-5 h-5" />,
  poster: <Sparkles className="w-5 h-5" />,
  signal: <Megaphone className="w-5 h-5" />,
  spark: <Cpu className="w-5 h-5" />,
};

export const ServicesSection: React.FC<ServicesSectionProps> = ({
  onSelectService,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.service-card-anim', {
        y: 28,
        opacity: 0,
        duration: 0.65,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.services-grid-wrap',
          start: 'top 82%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="services"
      ref={sectionRef}
      className="relative py-20 sm:py-28 px-4 sm:px-8 border-b-[1.5px] border-[#171923] overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 z-0 bg-dot-cream pointer-events-none"
      />
      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#171923]/20 pb-3 mb-10 font-mono text-[11px] uppercase tracking-[0.16em] text-[#464B5E]">
          <span>02 / SERVICES</span>
          <span>09 INTEGRATED CAPABILITIES</span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <h2 className="font-display font-extrabold uppercase text-[clamp(2.2rem,5vw,4.2rem)] leading-[0.98] tracking-[-0.03em] text-[#171923] max-w-2xl">
            EVERY CRAFT NEEDED TO LAUNCH &amp; SCALE.
          </h2>
          <p className="text-base sm:text-lg text-[#464B5E] max-w-md leading-relaxed">
            Pick a single discipline or partner with DEXORA STUDIO end-to-end.
            Click any service to start a scoped inquiry immediately.
          </p>
        </div>

        {/* 9 Services Expressive Grid */}
        <div className="services-grid-wrap grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SERVICES_LIST.map((service) => {
            const isDark = service.accentBg === '#171923';
            const isBlue = service.accentBg === '#2455E8';
            const isWhite = service.accentBg === '#FFFFFF';
            const mutedText =
              isDark || isBlue ? 'text-white/80' : 'text-[#171923]/80';
            const dividerColor =
              isDark || isBlue ? 'border-white/20' : 'border-[#171923]/15';

            return (
              <article
                key={service.number}
                style={{
                  backgroundColor: service.accentBg,
                  color: service.accentText,
                }}
                className="service-card-anim neo-card rounded-2xl p-6 sm:p-7 flex flex-col justify-between min-h-[300px]"
              >
                <div>
                  {/* Top Index + Geometric Icon Box */}
                  <div className={`flex items-center justify-between pb-4 border-b ${dividerColor}`}>
                    <span className="font-mono text-2xl font-semibold tracking-tight tabular-nums">
                      {service.number}
                    </span>
                    <span
                      className={`inline-flex items-center justify-center w-10 h-10 rounded-lg border-[1.5px] ${
                        isDark
                          ? 'bg-[#FFE58A] text-[#171923] border-[#FFFFFF]'
                          : isBlue
                            ? 'bg-[#FFFFFF] text-[#171923] border-[#171923]'
                            : isWhite
                              ? 'bg-[#2455E8] text-[#FFFFFF] border-[#171923]'
                              : 'bg-[#FFFFFF] text-[#171923] border-[#171923]'
                      }`}
                    >
                      {MOTIF_ICON[service.motif]}
                    </span>
                  </div>

                  {/* Title + Tagline */}
                  <h3 className="mt-5 font-display text-2xl sm:text-[26px] font-extrabold uppercase tracking-tight leading-tight">
                    {service.title}
                  </h3>
                  <p className={`mt-2 text-sm font-semibold ${mutedText}`}>
                    {service.tagline}
                  </p>
                  <p className={`mt-3 text-sm leading-relaxed ${mutedText}`}>
                    {service.description}
                  </p>
                </div>

                {/* Bottom Unboxed Deliverables + CTA */}
                <div className={`mt-6 pt-4 border-t ${dividerColor}`}>
                  <p className={`font-mono text-[11px] uppercase tracking-[0.08em] ${mutedText}`}>
                    {service.deliverables.join(' · ')}
                  </p>

                  <button
                    type="button"
                    onClick={() => onSelectService(service.title)}
                    className={`mt-4 inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] underline underline-offset-4 cursor-pointer transition-opacity hover:opacity-80 ${
                      isDark ? 'text-[#FFE58A]' : ''
                    }`}
                  >
                    <span>Inquire for {service.title}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
