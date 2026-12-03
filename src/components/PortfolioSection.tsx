import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, X } from 'lucide-react';
import { CONCEPT_PROJECTS, type ConceptProject } from '../config/agency';
import { useReducedMotion } from '../hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

interface PortfolioSectionProps {
  onStartSimilarProject: (projectTitle: string) => void;
}

export const PortfolioSection: React.FC<PortfolioSectionProps> = ({
  onStartSimilarProject,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const [activeId, setActiveId] = useState<string>(CONCEPT_PROJECTS[0].id);
  const [modalProject, setModalProject] = useState<ConceptProject | null>(null);

  const activeProject =
    CONCEPT_PROJECTS.find((p) => p.id === activeId) || CONCEPT_PROJECTS[0];

  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.portfolio-reveal', {
        y: 30,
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
      id="work"
      ref={sectionRef}
      className="relative py-20 sm:py-28 px-4 sm:px-8 border-b-[1.5px] border-[#171923] overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 z-0 bg-[#FFFFFF] pointer-events-none"
      />
      <div className="max-w-7xl mx-auto relative z-10">
        {/* Top Rule Bar */}
        <div className="portfolio-reveal flex flex-wrap items-center justify-between gap-3 border-b border-[#171923]/20 pb-3 mb-10 font-mono text-[11px] uppercase tracking-[0.16em] text-[#464B5E]">
          <span>03 / SELECTED WORK</span>
          <span>CONCEPT CASE ARCHIVE · 04 INDUSTRIES</span>
        </div>

        <div className="portfolio-reveal flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <h2 className="font-display font-extrabold uppercase text-[clamp(2.2rem,5vw,4.2rem)] leading-[0.98] tracking-[-0.03em] text-[#171923]">
            SELECTED WORK &amp; CONCEPTS.
          </h2>
          <p className="text-sm sm:text-base text-[#464B5E] max-w-md leading-relaxed">
            Interactive concept studies created to demonstrate DEXORA STUDIO’s
            visual direction, 3D craft, and technical architecture across
            industries.
          </p>
        </div>

        {/* Slick-Inspired Interactive Case Files Ledger + Editorial Spread */}
        <div className="portfolio-reveal grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Ledger Table */}
          <div className="lg:col-span-5 border-[1.5px] border-[#171923] rounded-2xl bg-[#F7F3E9] shadow-[6px_6px_0px_#171923] overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b-[1.5px] border-[#171923] bg-[#FFE58A] font-mono text-[11px] font-semibold uppercase tracking-[0.15em] text-[#171923]">
              <span>CASE FILES</span>
              <span>0{CONCEPT_PROJECTS.length} CONCEPTS</span>
            </div>

            <div className="divide-y divide-[#171923]/15">
              {CONCEPT_PROJECTS.map((project) => {
                const selected = project.id === activeProject.id;
                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => setActiveId(project.id)}
                    className={`w-full text-left px-5 py-4 flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#2455E8] text-[#FFFFFF]'
                        : 'hover:bg-[#FFE58A]/40 text-[#171923]'
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span
                        className={`font-mono text-xs tabular-nums shrink-0 ${
                          selected ? 'text-[#FFE58A]' : 'text-[#464B5E]'
                        }`}
                      >
                        {project.index}
                      </span>
                      <span
                        className="w-3 h-3 rounded-sm border border-[#171923] shrink-0"
                        style={{ backgroundColor: project.accentColor }}
                      />
                      <div className="min-w-0">
                        <div className="font-display font-bold text-lg truncate">
                          {project.title}
                        </div>
                        <div
                          className={`font-mono text-[11px] uppercase tracking-[0.08em] truncate ${
                            selected ? 'text-white/80' : 'text-[#464B5E]'
                          }`}
                        >
                          {project.industry}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`font-mono text-xs tabular-nums shrink-0 ${
                        selected ? 'text-[#FFE58A]' : 'text-[#464B5E]'
                      }`}
                    >
                      {project.year}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Editorial Concept Spread */}
          <div className="lg:col-span-7 neo-card rounded-2xl bg-[#F7F3E9] p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#171923]/20 font-mono text-[11px] uppercase tracking-[0.14em] text-[#464B5E]">
              <span>
                N° {activeProject.index} · {activeProject.year} · CONCEPT STUDY
              </span>
              <span className="text-[#171923] font-semibold">
                {activeProject.industry}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              {/* Visual Artwork Preview */}
              <div className="md:col-span-6">
                <div className="relative aspect-[4/3] rounded-xl overflow-hidden border-[1.5px] border-[#171923] bg-[#FFFFFF] group">
                  <img
                    src={activeProject.imagePath}
                    alt={`${activeProject.title} — ${activeProject.industry} concept preview`}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
              </div>

              {/* Project Brief & Tech Spec Sheet */}
              <div className="md:col-span-6 flex flex-col justify-between">
                <div>
                  <h3 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#171923]">
                    {activeProject.title}
                  </h3>
                  <p className="mt-1 font-mono text-xs uppercase tracking-[0.12em] text-[#2455E8] font-medium">
                    {activeProject.category}
                  </p>
                  <p className="mt-4 text-sm text-[#171923]/85 leading-relaxed">
                    {activeProject.shortDesc}
                  </p>
                </div>

                {/* Hairline Spec Ledger */}
                <dl className="mt-5 divide-y divide-[#171923]/15 border-t border-b border-[#171923]/15 font-mono text-xs">
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-[#464B5E] uppercase">Role</dt>
                    <dd className="text-[#171923] text-right font-medium">
                      {activeProject.role}
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-[#464B5E] uppercase">Timeline</dt>
                    <dd className="text-[#171923] text-right font-medium">
                      {activeProject.timeline}
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-[#464B5E] uppercase">Stack</dt>
                    <dd className="text-[#171923] text-right font-medium">
                      {activeProject.technologies.join(' · ')}
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between items-center gap-4">
                    <dt className="text-[#464B5E] uppercase">Palette</dt>
                    <dd className="flex items-center gap-2">
                      {activeProject.palette.map((hex) => (
                        <span
                          key={hex}
                          className="inline-flex items-center gap-1 text-[11px]"
                        >
                          <span
                            className="w-3 h-3 rounded-xs border border-[#171923]"
                            style={{ backgroundColor: hex }}
                          />
                          <span>{hex}</span>
                        </span>
                      ))}
                    </dd>
                  </div>
                </dl>

                <div className="mt-5 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setModalProject(activeProject)}
                    className="neo-button inline-flex items-center gap-2 rounded-lg bg-[#171923] hover:bg-[#2455E8] text-[#FFFFFF] px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
                  >
                    <span>Inspect Concept</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onStartSimilarProject(activeProject.title)}
                    className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#171923] underline underline-offset-4 hover:text-[#2455E8] cursor-pointer"
                  >
                    Build Similar -&gt;
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* All Concept Thumbnails Quick Strip */}
        <div className="portfolio-reveal mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CONCEPT_PROJECTS.map((project) => {
            const isCurrent = project.id === activeProject.id;
            return (
              <div
                key={project.id}
                onClick={() => setActiveId(project.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveId(project.id);
                  }
                }}
                className={`rounded-xl border-[1.5px] border-[#171923] p-3 transition-all cursor-pointer ${
                  isCurrent
                    ? 'bg-[#FFE58A] shadow-[5px_5px_0px_#171923]'
                    : 'bg-[#F7F3E9] hover:bg-[#FFFFFF]'
                }`}
              >
                <div className="aspect-[4/3] rounded-lg overflow-hidden border border-[#171923]/30 mb-3">
                  <img
                    src={project.imagePath}
                    alt={project.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[#464B5E]">
                  <span>{project.index} · CONCEPT</span>
                  <span>{project.year}</span>
                </div>
                <h4 className="mt-1 font-display text-lg font-extrabold text-[#171923]">
                  {project.title}
                </h4>
                <p className="text-xs text-[#464B5E] mt-0.5 truncate">
                  {project.category}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Concept Inspection Modal */}
      {modalProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="concept-modal-title"
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-[#171923]/70 backdrop-blur-sm"
          onClick={() => setModalProject(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-[#F7F3E9] border-2 border-[#171923] shadow-[10px_10px_0px_#171923] overflow-hidden max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-[#2455E8] text-[#FFFFFF] border-b-[1.5px] border-[#171923]">
              <span className="font-mono text-xs uppercase tracking-[0.15em]">
                CONCEPT CASE STUDY · N° {modalProject.index}
              </span>
              <button
                type="button"
                aria-label="Close concept detail"
                onClick={() => setModalProject(null)}
                className="w-8 h-8 rounded-lg bg-[#FFE58A] text-[#171923] border border-[#171923] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 sm:p-8">
              <div className="aspect-[16/10] rounded-xl overflow-hidden border-[1.5px] border-[#171923] mb-6">
                <img
                  src={modalProject.imagePath}
                  alt={modalProject.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#2455E8] font-semibold">
                {modalProject.industry} · CONCEPT PROJECT
              </p>
              <h3
                id="concept-modal-title"
                className="mt-1 font-display text-3xl sm:text-4xl font-extrabold text-[#171923]"
              >
                {modalProject.title}
              </h3>

              <p className="mt-4 text-base text-[#171923]/90 leading-relaxed">
                {modalProject.fullBrief}
              </p>

              <div className="mt-5 p-4 rounded-xl bg-[#FFE58A] border-[1.5px] border-[#171923]">
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#171923] font-semibold">
                  Key Design &amp; Engineering Highlight
                </p>
                <p className="mt-1 text-sm text-[#171923]">
                  {modalProject.highlight}
                </p>
              </div>

              <div className="mt-6 pt-5 border-t border-[#171923]/20 flex flex-wrap items-center justify-between gap-4">
                <p className="font-mono text-xs text-[#464B5E]">
                  Stack: {modalProject.technologies.join(' · ')}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const title = modalProject.title;
                    setModalProject(null);
                    onStartSimilarProject(title);
                  }}
                  className="neo-button inline-flex items-center gap-2 rounded-lg bg-[#FF7138] text-[#171923] px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
                >
                  <span>Request a Similar Build</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
