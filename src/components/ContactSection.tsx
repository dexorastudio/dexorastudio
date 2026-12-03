import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Instagram,
  Mail,
  MessageCircle,
  Paperclip,
  Send,
  X,
} from 'lucide-react';
import {
  AGENCY_CONFIG,
  BUDGET_OPTIONS,
  OFFICIAL_SERVICES,
  type ServiceName,
} from '../config/agency';

interface ContactSectionProps {
  preselectedService?: ServiceName | '';
  referenceNote?: string;
}

export const ContactSection: React.FC<ContactSectionProps> = ({
  preselectedService = '',
  referenceNote = '',
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [projectType, setProjectType] = useState<string>(
    preselectedService || OFFICIAL_SERVICES[0],
  );
  const [budget, setBudget] = useState<string>('');
  const [deadline, setDeadline] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [referenceWebsite, setReferenceWebsite] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [honeypot, setHoneypot] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitResult, setSubmitResult] = useState<{
    id: string;
    emailDispatched: boolean;
    emailStatus?: string;
  } | null>(null);

  useEffect(() => {
    if (preselectedService) {
      setProjectType(preselectedService);
    }
  }, [preselectedService]);

  useEffect(() => {
    if (referenceNote) {
      setProjectDescription((prev) =>
        prev.trim()
          ? prev
          : `Interested in a build inspired by "${referenceNote}". `,
      );
    }
  }, [referenceNote]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setAttachment(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setSubmitError('Attachment must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }
    setSubmitError(null);
    setAttachment(file);
  };

  const buildDirectBriefSummary = () => {
    const lines = [
      `Hello DEXORA STUDIO!`,
      fullName.trim() ? `Name: ${fullName.trim()}` : '',
      email.trim() ? `Email: ${email.trim()}` : '',
      whatsapp.trim() ? `WhatsApp: ${whatsapp.trim()}` : '',
      companyName.trim() ? `Brand/Company: ${companyName.trim()}` : '',
      `Service: ${projectType}`,
      budget ? `Budget: ${budget}` : '',
      deadline.trim() ? `Deadline: ${deadline.trim()}` : '',
      referenceWebsite.trim() ? `Reference: ${referenceWebsite.trim()}` : '',
      projectDescription.trim() ? `\nProject Brief:\n${projectDescription.trim()}` : '',
    ].filter(Boolean);
    return lines.join('\n');
  };

  const buildFallbackWhatsAppHref = () => {
    const text = encodeURIComponent(buildDirectBriefSummary());
    return `${AGENCY_CONFIG.whatsappUrl}?text=${text}`;
  };

  const buildFallbackMailtoHref = () => {
    const subject = encodeURIComponent(
      `Project Inquiry — ${projectType}${budget ? ` (${budget})` : ''}`,
    );
    const body = encodeURIComponent(buildDirectBriefSummary());
    return `mailto:${AGENCY_CONFIG.email}?subject=${subject}&body=${body}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitError(null);
    setSubmitResult(null);
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('fullName', fullName.trim());
      formData.append('email', email.trim());
      formData.append('whatsapp', whatsapp.trim());
      formData.append('companyName', companyName.trim());
      formData.append('projectType', projectType);
      formData.append('budget', budget);
      formData.append('deadline', deadline.trim());
      formData.append('projectDescription', projectDescription.trim());
      formData.append('referenceWebsite', referenceWebsite.trim());
      formData.append('company_website', honeypot);
      if (attachment) {
        formData.append('attachment', attachment);
      }

      const response = await fetch('/api/inquiries', {
        method: 'POST',
        body: formData,
      });

      const rawText = await response.text();
      let payload: {
        ok?: boolean;
        id?: string;
        emailDispatched?: boolean;
        emailStatus?: string;
        error?: string;
      } = {};
      if (rawText) {
        try {
          payload = JSON.parse(rawText) as typeof payload;
        } catch {
          payload = {};
        }
      }

      if (!response.ok || !payload.ok) {
        setSubmitError(
          payload.error ||
            `Could not submit your inquiry right now (HTTP ${response.status}). Please send it directly via WhatsApp or Email below.`,
        );
        return;
      }

      setSubmitResult({
        id: payload.id || '',
        emailDispatched: Boolean(payload.emailDispatched),
        emailStatus: payload.emailStatus,
      });

      // Reset form cleanly
      setFullName('');
      setEmail('');
      setWhatsapp('');
      setCompanyName('');
      setDeadline('');
      setProjectDescription('');
      setReferenceWebsite('');
      setAttachment(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setBudget('');
    } catch {
      setSubmitError(
        'Network error while sending your project inquiry. Please use the WhatsApp or Email option below.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      className="relative py-20 sm:py-28 px-4 sm:px-8 border-b-[1.5px] border-[#171923] overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 z-0 bg-dot-cream pointer-events-none"
      />
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#171923]/20 pb-3 mb-10 font-mono text-[11px] uppercase tracking-[0.16em] text-[#464B5E]">
          <span>06 / START A PROJECT</span>
          <span>DIRECT RESPONSE · WHATSAPP &amp; EMAIL</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: Headline + Direct Official Contact Cards */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <h2 className="font-display font-extrabold uppercase text-[clamp(2.2rem,4.8vw,4rem)] leading-[0.95] tracking-[-0.03em] text-[#171923]">
                LET’S MAKE SOMETHING{' '}
                <span className="inline-block bg-[#2455E8] text-[#FFFFFF] px-2.5 py-0.5 border-[1.5px] border-[#171923] shadow-[4px_4px_0px_#171923]">
                  UNFORGETTABLE.
                </span>
              </h2>
              <p className="mt-5 text-base text-[#464B5E] leading-relaxed">
                Share your goals, timeline, and budget range. Every project
                inquiry goes straight to the DEXORA STUDIO leadership team.
              </p>
            </div>

            {/* Official Instagram Profile Card — Entire Card Clickable */}
            <a
              href={AGENCY_CONFIG.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="neo-card block rounded-2xl bg-[#FFFFFF] p-5 group"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-[#FF7138] border-[1.5px] border-[#171923] flex items-center justify-center text-[#171923] shrink-0">
                    <Instagram className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#2455E8]">
                      INSTAGRAM
                    </p>
                    <p className="font-display text-xl font-extrabold text-[#171923] truncate">
                      {AGENCY_CONFIG.instagramHandle}
                    </p>
                    <p className="text-xs text-[#464B5E]">
                      Official Instagram Profile
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="w-5 h-5 text-[#171923] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
              </div>
            </a>

            {/* Official WhatsApp Card */}
            <a
              href={AGENCY_CONFIG.whatsappPrefillUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="neo-card block rounded-2xl bg-[#FFE58A] p-5 group"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-[#171923] border-[1.5px] border-[#171923] flex items-center justify-center text-[#FFE58A] shrink-0">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#171923]/75">
                      WHATSAPP DIRECT
                    </p>
                    <p className="font-display text-xl font-extrabold text-[#171923] truncate">
                      {AGENCY_CONFIG.whatsappDisplay}
                    </p>
                    <p className="text-xs text-[#171923]/80">
                      Fast Chat · Project Discovery
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="w-5 h-5 text-[#171923] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
              </div>
            </a>

            {/* Official Email Card */}
            <a
              href={`mailto:${AGENCY_CONFIG.email}`}
              className="neo-card block rounded-2xl bg-[#2455E8] text-[#FFFFFF] p-5 group"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-[#FFFFFF] border-[1.5px] border-[#171923] flex items-center justify-center text-[#171923] shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FFE58A]">
                      OFFICIAL EMAIL
                    </p>
                    <p className="font-display text-lg sm:text-xl font-extrabold text-[#FFFFFF] truncate">
                      {AGENCY_CONFIG.email}
                    </p>
                    <p className="text-xs text-white/80">
                      Direct Briefs &amp; Proposals
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="w-5 h-5 text-[#FFE58A] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
              </div>
            </a>
          </div>

          {/* Right Column: Full Inquiry Form */}
          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#171923] shadow-[8px_8px_0px_#171923] p-6 sm:p-8 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#171923]/15">
                <h3 className="font-display text-2xl font-extrabold uppercase text-[#171923]">
                  PROJECT INQUIRY BRIEF
                </h3>
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#464B5E]">
                  ALL BUDGETS IN USD
                </span>
              </div>

              {/* Spam Honeypot Field (hidden from humans) */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="company_website_hp">Company Website</label>
                <input
                  id="company_website_hp"
                  name="company_website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              {/* Grid Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="fullName"
                    className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#171923] mb-1.5"
                  >
                    Full Name *
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ayesha Khan / Alex Mercer"
                    className="w-full rounded-lg bg-[#F7F3E9] border-[1.5px] border-[#171923] px-3.5 py-2.5 text-sm text-[#171923] placeholder:text-[#464B5E]/60 focus:outline-none focus:ring-2 focus:ring-[#2455E8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#171923] mb-1.5"
                  >
                    Email Address *
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-lg bg-[#F7F3E9] border-[1.5px] border-[#171923] px-3.5 py-2.5 text-sm text-[#171923] placeholder:text-[#464B5E]/60 focus:outline-none focus:ring-2 focus:ring-[#2455E8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="whatsapp"
                    className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#171923] mb-1.5"
                  >
                    WhatsApp Number
                  </label>
                  <input
                    id="whatsapp"
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="Optional · +92 300 0000000"
                    className="w-full rounded-lg bg-[#F7F3E9] border-[1.5px] border-[#171923] px-3.5 py-2.5 text-sm text-[#171923] placeholder:text-[#464B5E]/60 focus:outline-none focus:ring-2 focus:ring-[#2455E8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="companyName"
                    className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#171923] mb-1.5"
                  >
                    Company / Brand Name
                  </label>
                  <input
                    id="companyName"
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-lg bg-[#F7F3E9] border-[1.5px] border-[#171923] px-3.5 py-2.5 text-sm text-[#171923] placeholder:text-[#464B5E]/60 focus:outline-none focus:ring-2 focus:ring-[#2455E8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="projectType"
                    className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#171923] mb-1.5"
                  >
                    Project Type *
                  </label>
                  <select
                    id="projectType"
                    required
                    value={projectType}
                    onChange={(e) => setProjectType(e.target.value)}
                    className="w-full rounded-lg bg-[#F7F3E9] border-[1.5px] border-[#171923] px-3.5 py-2.5 text-sm text-[#171923] focus:outline-none focus:ring-2 focus:ring-[#2455E8]"
                  >
                    {OFFICIAL_SERVICES.map((service) => (
                      <option key={service} value={service}>
                        {service}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="budget"
                    className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#171923] mb-1.5"
                  >
                    Budget *
                  </label>
                  <select
                    id="budget"
                    required
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full rounded-lg bg-[#F7F3E9] border-[1.5px] border-[#171923] px-3.5 py-2.5 text-sm text-[#171923] focus:outline-none focus:ring-2 focus:ring-[#2455E8]"
                  >
                    <option value="" disabled>
                      Select budget range
                    </option>
                    {BUDGET_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="deadline"
                    className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#171923] mb-1.5"
                  >
                    Target Deadline
                  </label>
                  <input
                    id="deadline"
                    type="text"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    placeholder="e.g. 3 weeks or Flexible"
                    className="w-full rounded-lg bg-[#F7F3E9] border-[1.5px] border-[#171923] px-3.5 py-2.5 text-sm text-[#171923] placeholder:text-[#464B5E]/60 focus:outline-none focus:ring-2 focus:ring-[#2455E8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="referenceWebsite"
                    className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#171923] mb-1.5"
                  >
                    Reference Website
                  </label>
                  <input
                    id="referenceWebsite"
                    type="url"
                    value={referenceWebsite}
                    onChange={(e) => setReferenceWebsite(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full rounded-lg bg-[#F7F3E9] border-[1.5px] border-[#171923] px-3.5 py-2.5 text-sm text-[#171923] placeholder:text-[#464B5E]/60 focus:outline-none focus:ring-2 focus:ring-[#2455E8]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="projectDescription"
                  className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#171923] mb-1.5"
                >
                  Project Description *
                </label>
                <textarea
                  id="projectDescription"
                  required
                  rows={4}
                  value={projectDescription}
                  onChange={(e) => setProjectDescription(e.target.value)}
                  placeholder="Tell us about your brand, core goals, pages or features needed..."
                  className="w-full rounded-lg bg-[#F7F3E9] border-[1.5px] border-[#171923] px-3.5 py-2.5 text-sm text-[#171923] placeholder:text-[#464B5E]/60 focus:outline-none focus:ring-2 focus:ring-[#2455E8]"
                />
              </div>

              {/* Optional Attachment Upload */}
              <div>
                <label
                  htmlFor="attachment"
                  className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#171923] mb-1.5"
                >
                  Brief / Brand File Upload (Optional · PDF, Image, DOC up to 5
                  MB)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label
                    htmlFor="attachment"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#F7F3E9] hover:bg-[#FFE58A] border-[1.5px] border-dashed border-[#171923] px-4 py-2.5 font-mono text-xs font-medium text-[#171923] cursor-pointer transition-colors"
                  >
                    <Paperclip className="w-4 h-4" />
                    <span>
                      {attachment ? attachment.name : 'Choose File to Attach'}
                    </span>
                  </label>
                  <input
                    ref={fileInputRef}
                    id="attachment"
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                  {attachment && (
                    <button
                      type="button"
                      onClick={() => {
                        setAttachment(null);
                        if (fileInputRef.current) {
                          fileInputRef.current.value = '';
                        }
                      }}
                      className="inline-flex items-center gap-1 font-mono text-xs text-[#FF7138] hover:underline cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Error / Direct Fallback Options */}
              {submitError && (
                <div
                  role="alert"
                  className="rounded-xl bg-[#FF7138]/15 border-[1.5px] border-[#171923] p-4 text-sm text-[#171923]"
                >
                  <p className="font-semibold">Submission Notice</p>
                  <p className="mt-1">{submitError}</p>
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    <a
                      href={buildFallbackWhatsAppHref()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFE58A] hover:bg-[#FFFFFF] border-[1.5px] border-[#171923] px-3.5 py-2 font-mono text-xs font-semibold uppercase text-[#171923] transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Send via WhatsApp</span>
                    </a>
                    <a
                      href={buildFallbackMailtoHref()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#2455E8] hover:bg-[#171923] border-[1.5px] border-[#171923] px-3.5 py-2 font-mono text-xs font-semibold uppercase text-[#FFFFFF] transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Send via Email</span>
                    </a>
                  </div>
                </div>
              )}

              {/* Success Confirmation */}
              {submitResult && (
                <div
                  role="status"
                  className="rounded-xl bg-[#FFE58A] border-[1.5px] border-[#171923] p-4 flex items-start gap-3 text-sm text-[#171923]"
                >
                  <CheckCircle2 className="w-5 h-5 text-[#2455E8] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">
                      Inquiry Received &amp; Saved (Ref:{' '}
                      <span className="font-mono text-xs">
                        {submitResult.id.slice(0, 8)}
                      </span>
                      )
                    </p>
                    <p className="mt-1">
                      {submitResult.emailDispatched
                        ? 'Your project brief has been saved and dispatched to studiodexora@gmail.com. We will reply shortly via WhatsApp or email.'
                        : 'Your project brief has been saved to the DEXORA STUDIO review queue. Our team will reach out shortly via email or WhatsApp.'}
                    </p>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="neo-button w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#2455E8] hover:bg-[#171923] disabled:opacity-60 text-[#FFFFFF] px-6 py-4 font-mono text-sm font-semibold uppercase tracking-[0.14em] cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>
                  {submitting ? 'Submitting Inquiry...' : 'Send Project Inquiry'}
                </span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};
