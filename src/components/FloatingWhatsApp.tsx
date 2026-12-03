import React from 'react';
import { MessageCircle } from 'lucide-react';
import { AGENCY_CONFIG } from '../config/agency';

export const FloatingWhatsApp: React.FC = () => {
  return (
    <a
      href={AGENCY_CONFIG.whatsappPrefillUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with DEXORA STUDIO on WhatsApp"
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 inline-flex items-center gap-2 rounded-full bg-[#FFE58A] hover:bg-[#FF7138] text-[#171923] border-[1.5px] border-[#171923] shadow-[4px_4px_0px_#171923] px-4 py-3 font-mono text-xs font-semibold uppercase tracking-[0.1em] transition-transform hover:-translate-y-0.5"
    >
      <MessageCircle className="w-4 h-4 fill-[#171923] text-[#171923]" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
};
