import React, { useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { DexoraLogo } from './DexoraLogo';

interface NavbarProps {
  onNavigateSection: (sectionId: string) => void;
}

const NAV_LINKS = [
  { id: 'work', label: 'Work' },
  { id: 'services', label: 'Services' },
  { id: 'about', label: 'About' },
  { id: 'process', label: 'Process' },
  { id: 'contact', label: 'Contact' },
] as const;

export const Navbar: React.FC<NavbarProps> = ({ onNavigateSection }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (id: string) => {
    setMobileOpen(false);
    onNavigateSection(id);
  };

  return (
    <header className="fixed top-3 sm:top-4 left-0 right-0 z-50 px-3 sm:px-6 pointer-events-none">
      <div className="max-w-7xl mx-auto pointer-events-auto">
        <nav
          aria-label="Primary Navigation"
          className="flex items-center justify-between gap-2 sm:gap-4 rounded-xl bg-[#F7F3E9]/95 backdrop-blur-md border-[1.5px] border-[#171923] shadow-[4px_4px_0px_#171923] px-3 sm:px-5 py-2 sm:py-2.5"
        >
          {/* Logo Left */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('top');
            }}
            className="flex items-center min-w-0 shrink-0 focus:outline-none"
          >
            <DexoraLogo size="nav" tone="dark" />
          </a>

          {/* Desktop Center Nav Links */}
          <ul className="hidden lg:flex items-center gap-6 xl:gap-8">
            {NAV_LINKS.map((link) => (
              <li key={link.id}>
                <a
                  href={`#${link.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(link.id);
                  }}
                  className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-[#171923] hover:text-[#2455E8] transition-colors whitespace-nowrap"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          {/* Right Action Controls (no public Admin link) */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleLinkClick('contact')}
              className="hidden min-[420px]:inline-flex items-center gap-1.5 rounded-lg bg-[#FF7138] hover:bg-[#2455E8] text-[#171923] hover:text-[#FFFFFF] border-[1.5px] border-[#171923] shadow-[3px_3px_0px_#171923] px-3 sm:px-4 py-2 font-mono text-[11px] sm:text-xs font-semibold uppercase tracking-[0.1em] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <span>Start a Project</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </button>

            <button
              type="button"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#FFE58A] text-[#171923] border-[1.5px] border-[#171923] shadow-[2px_2px_0px_#171923] shrink-0 cursor-pointer"
            >
              {mobileOpen ? (
                <X className="w-4 h-4" />
              ) : (
                <Menu className="w-4 h-4" />
              )}
            </button>
          </div>
        </nav>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden mt-2 rounded-xl bg-[#F7F3E9] border-[1.5px] border-[#171923] shadow-[6px_6px_0px_#171923] p-5">
            <div className="flex flex-col divide-y divide-[#171923]/15">
              {NAV_LINKS.map((link, idx) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleLinkClick(link.id)}
                  className="flex items-center justify-between py-3.5 text-left font-display text-xl font-bold uppercase tracking-tight text-[#171923] hover:text-[#2455E8] transition-colors"
                >
                  <span>{link.label}</span>
                  <span className="font-mono text-xs text-[#464B5E]">
                    0{idx + 1}
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t border-[#171923]/15">
              <button
                type="button"
                onClick={() => handleLinkClick('contact')}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#2455E8] text-[#FFFFFF] border-[1.5px] border-[#171923] shadow-[3px_3px_0px_#171923] px-4 py-3 font-mono text-xs font-semibold uppercase tracking-[0.12em]"
              >
                <span>Start a Project</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
