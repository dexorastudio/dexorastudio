import React from 'react';
import { ArrowUp, ArrowUpRight, Instagram, Mail, MessageCircle } from 'lucide-react';
import { AGENCY_CONFIG, SERVICES_LIST, type ServiceName } from '../config/agency';
import { DexoraLogo } from './DexoraLogo';

interface FooterProps {
  onNavigateSection: (id: string) => void;
  onSelectService: (service: ServiceName) => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigateSection,
  onSelectService,
}) => {
  const year = new Date().getFullYear();

  return (
    <footer className="relative z-20 bg-dot-ink text-[#F7F3E9] pt-16 sm:pt-24 pb-10 px-4 sm:px-8 border-t-[1.5px] border-[#171923]">
      <div className="max-w-7xl mx-auto">
        {/* Top Manifesto CTA Strip */}
        <div className="pb-12 border-b border-white/15 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-3xl">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#FFE58A] mb-4">
              {AGENCY_CONFIG.name} · PAKISTAN
            </p>
            <h2 className="font-display font-extrabold uppercase text-[clamp(2.2rem,5.2vw,4.5rem)] leading-[0.95] tracking-[-0.03em] text-[#FFFFFF]">
              GOOD IDEAS DESERVE{' '}
              <span className="text-[#FF7138]">EXTRAORDINARY</span> EXECUTION.
            </h2>
          </div>

          <a
            href={`mailto:${AGENCY_CONFIG.email}`}
            className="inline-flex items-center gap-2.5 self-start lg:self-end rounded-xl bg-[#2455E8] hover:bg-[#FF7138] text-[#FFFFFF] hover:text-[#171923] border-[1.5px] border-[#FFFFFF] px-6 py-4 font-mono text-xs sm:text-sm font-semibold uppercase tracking-[0.12em] transition-colors"
          >
            <span>{AGENCY_CONFIG.email}</span>
            <ArrowUpRight className="w-4 h-4" />
          </a>
        </div>

        {/* Directory Grid */}
        <div className="py-12 grid grid-cols-1 md:grid-cols-12 gap-10 border-b border-white/15">
          {/* Brand Summary */}
          <div className="md:col-span-4 space-y-4">
            <DexoraLogo size="md" tone="light" />
            <p className="text-sm text-white/75 leading-relaxed max-w-sm">
              Creative digital agency serving startups, entrepreneurs,
              businesses, personal brands, and international clients from
              Pakistan.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={AGENCY_CONFIG.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 hover:border-[#FFE58A] hover:text-[#FFE58A] px-3 py-2 font-mono text-xs transition-colors"
              >
                <Instagram className="w-3.5 h-3.5" />
                <span>{AGENCY_CONFIG.instagramHandle}</span>
              </a>
              <a
                href={AGENCY_CONFIG.whatsappPrefillUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 hover:border-[#FF7138] hover:text-[#FF7138] px-3 py-2 font-mono text-xs transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
              <a
                href={`mailto:${AGENCY_CONFIG.email}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 hover:border-[#2455E8] hover:text-[#FFE58A] px-3 py-2 font-mono text-xs transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email</span>
              </a>
            </div>
          </div>

          {/* Navigation */}
          <div className="md:col-span-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#FFE58A] mb-4">
              NAVIGATION
            </p>
            <ul className="space-y-2.5 text-sm">
              {[
                { id: 'work', label: 'Selected Work' },
                { id: 'services', label: 'Services' },
                { id: 'about', label: 'About Dexora' },
                { id: 'process', label: 'Our Process' },
                { id: 'contact', label: 'Start a Project' },
              ].map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onNavigateSection(item.id)}
                    className="text-white/80 hover:text-[#FFE58A] transition-colors cursor-pointer"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* All 9 Official Services */}
          <div className="md:col-span-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#FFE58A] mb-4">
              CAPABILITIES (01–09)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {SERVICES_LIST.map((service) => (
                <button
                  key={service.number}
                  type="button"
                  onClick={() => onSelectService(service.title)}
                  className="text-left text-white/80 hover:text-[#FF7138] transition-colors cursor-pointer truncate"
                >
                  <span className="font-mono text-xs text-white/45 mr-2">
                    {service.number}
                  </span>
                  {service.title}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Copyright + Back to Top (zero public Admin link) */}
        <div className="pt-8 flex flex-wrap items-center justify-between gap-4 font-mono text-xs text-white/60">
          <p>
            © {year} {AGENCY_CONFIG.name}. ALL RIGHTS RESERVED.
          </p>

          <button
            type="button"
            onClick={() => onNavigateSection('top')}
            className="inline-flex items-center gap-1.5 text-white hover:text-[#FFE58A] transition-colors cursor-pointer"
          >
            <span>Back to Top</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
};
