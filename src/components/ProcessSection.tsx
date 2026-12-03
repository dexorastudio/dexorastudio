import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, CheckSquare } from 'lucide-react';
import { PROCESS_STAGES } from '../config/agency';
import { useReducedMotion } from '../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

interface ProcessSectionProps {
  onStartProject: () => void;
}

export const ProcessSection: React.FC<ProcessSectionProps> = ({
  onStartProject,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const [activeStepIndex, setActiveStepIndex] = useState(0);

  const activeStage = PROCESS_STAGES[activeStepIndex] || PROCESS_STAGES[0];

  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.process-reveal', {
        y: 26,
        opacity: 0,
        duration: 0.65,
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
      id="process"
      ref={sectionRef}
      className="relative text-[#171923] py-20 sm:py-28 px-4 sm:px-8 border-b-[1.5px] border-[#171923] overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 z-0 bg-dot-tangerine pointer-events-none"
      />
      <div className="max-w-7xl mx-auto relative z-10">
        {/* Section Header Strip */}
        <div className="process-reveal flex flex-wrap items-center justify-between gap-3 border-b border-[#171923]/30 pb-3 mb-10 font-mono text-[11px] uppercase tracking-[0.16em] text-[#171923]">
          <span>05 / OUR PROCESS</span>
          <span>FOUR INTERACTIVE STAGES · DISCOVER TO LAUNCH</span>
        </div>

        <div className="process-reveal flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <h2 className="font-display font-extrabold uppercase text-[clamp(2.2rem,5vw,4.3rem)] leading-[0.96] tracking-[-0.03em] text-[#171923]">
            HOW IDEAS BECOME REALITY.
          </h2>
          <p className="text-base sm:text-lg text-[#171923]/85 max-w-md font-medium">
            Step through each sprint stage to see what gets planned, designed,
            engineered, and shipped every week.
          </p>
        </div>

        {/* Interactive Stage Selector Tabs */}
        <div className="process-reveal grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          {PROCESS_STAGES.map((stage, idx) => {
            const isSelected = idx === activeStepIndex;
            return (
              <button
                key={stage.step}
                type="button"
                onClick={() => setActiveStepIndex(idx)}
                className={`text-left rounded-xl border-[1.5px] border-[#171923] p-4 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#171923] text-[#F7F3E9] shadow-[5px_5px_0px_#FFE58A] -translate-y-0.5'
                    : 'bg-[#F7F3E9] text-[#171923] hover:bg-[#FFE58A]'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                  <span className={isSelected ? 'text-[#FFE58A]' : 'text-[#464B5E]'}>
                    STEP {stage.step}
                  </span>
                  <span className="text-[11px] uppercase">{stage.timeframe}</span>
                </div>
                <div className="mt-1.5 font-display text-xl sm:text-2xl font-extrabold uppercase">
                  {stage.phase}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Stage Inspection Panel (Inspired by Slick Gantt & Step Card) */}
        <div className="process-reveal rounded-2xl bg-[#171923] text-[#F7F3E9] border-[1.5px] border-[#171923] shadow-[8px_8px_0px_#FFE58A] p-6 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Step Narrative */}
            <div className="lg:col-span-6">
              <div className="flex items-center gap-4 font-mono text-xs uppercase tracking-[0.14em] text-[#FFE58A] pb-3 border-b border-white/15">
                <span>
                  STEP {activeStage.step} / 04
                </span>
                <span>·</span>
                <span>{activeStage.timeframe}</span>
              </div>

              <h3 className="mt-5 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-[#FFFFFF]">
                {activeStage.phase}
              </h3>

              <p className="mt-4 text-base sm:text-lg text-[#F7F3E9]/85 leading-relaxed">
                {activeStage.summary}
              </p>

              <button
                type="button"
                onClick={onStartProject}
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#FFE58A] hover:bg-[#FF7138] text-[#171923] border-[1.5px] border-[#FFFFFF] px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer transition-colors"
              >
                <span>Start Step 01 With Us</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Right Deliverables Checklist */}
            <div className="lg:col-span-6">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#FFE58A] pb-3 border-b border-white/15">
                YOU RECEIVE IN THIS STAGE
              </p>
              <div className="divide-y divide-white/15">
                {activeStage.deliverables.map((item) => (
                  <div
                    key={item.label}
                    className="py-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <CheckSquare className="w-4 h-4 text-[#FF7138] shrink-0" />
                      <span className="text-sm sm:text-base font-medium text-[#FFFFFF]">
                        {item.label}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-[#FFE58A] tabular-nums">
                      {item.tag}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive 4-Week Studio Timeline Visualizer */}
          <div className="mt-8 pt-6 border-t border-white/15">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-white/60 mb-3">
              <span>TIMELINE ARCHITECTURE</span>
              <span>DISCOVER → DESIGN → DEVELOP → DELIVER</span>
            </div>

            <div className="space-y-2.5">
              {PROCESS_STAGES.map((stage, idx) => {
                const active = idx === activeStepIndex;
                return (
                  <div
                    key={stage.step}
                    onClick={() => setActiveStepIndex(idx)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveStepIndex(idx);
                      }
                    }}
                    className="grid grid-cols-12 items-center gap-3 cursor-pointer group"
                  >
                    <div
                      className={`col-span-4 sm:col-span-3 font-mono text-xs uppercase tracking-[0.08em] truncate ${
                        active
                          ? 'text-[#FFE58A] font-semibold'
                          : 'text-white/65 group-hover:text-white'
                      }`}
                    >
                      {stage.step} · {stage.phase}
                    </div>
                    <div className="col-span-8 sm:col-span-9 h-7 rounded-md bg-white/5 border border-white/15 relative overflow-hidden">
                      <div
                        className="h-full rounded-sm transition-all duration-300 flex items-center px-2.5 font-mono text-[10px] font-semibold uppercase text-[#171923]"
                        style={{
                          marginLeft: `${stage.barStart}%`,
                          width: `${stage.barWidth}%`,
                          backgroundColor: active
                            ? stage.accentColor === '#2455E8'
                              ? '#FFE58A'
                              : stage.accentColor
                            : 'rgba(247, 243, 233, 0.28)',
                          color: active ? '#171923' : '#FFFFFF',
                        }}
                      >
                        <span className="truncate">{stage.timeframe}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
