import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronDown, MessageCircle, X } from 'lucide-react';
import { DEFAULT_CLINIC_SETTINGS, toWhatsAppNumber } from '../data/clinicData';
import type { ClinicWhatsAppSettings } from '../types/booking';

interface MobileFaqDrawerProps {
  clinicSettings: ClinicWhatsAppSettings;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  bottomBarVisible?: boolean;
  onBookAssessment: () => void;
}

type QuickFaqTab = 'recovery' | 'costs';

interface QuickFaqItem {
  question: string;
  answer: string;
}

const QUICK_FAQ_CONTENT: Record<QuickFaqTab, { label: string; items: QuickFaqItem[] }> = {
  recovery: {
    label: 'Recovery Time',
    items: [
      {
        question: 'How fast do I get fixed teeth?',
        answer:
          'Implant-supported fixed teeth are delivered in 3 to 7 days—avoiding the 6 to 12+ month healing wait of conventional two-piece implants.',
      },
      {
        question: 'Is there heavy pain, stitches, or swelling?',
        answer:
          'Implant placement is a surgical procedure done under local anesthesia. Some pain and swelling can happen afterwards. Dr. Younis will explain what to expect in your case.',
      },
      {
        question: 'When can I eat normally again?',
        answer:
          'Start with a soft-chew adaptation diet during the first few weeks while cortical bone remodels around the rigidly splinted bridge, then gradually return to normal foods.',
      },
      {
        question: 'How many days are needed from out of city?',
        answer:
          'Plan 3 to 7 working days in Rawalpindi (Mon–Sat, 11:00–21:00; Sunday off). Send an OPG X-ray photo on WhatsApp beforehand to confirm preliminary eligibility.',
      },
    ],
  },
  costs: {
    label: 'Costs & Fees',
    items: [
      {
        question: 'What is the typical full-mouth restoration cost?',
        answer:
          'Full-arch and full-mouth corticobasal rehabilitations typically range from PKR 500,000 to PKR 1,500,000+ depending on single vs. dual arch scope and prosthetic material.',
      },
      {
        question: 'Are bone graft or sinus lift fees added?',
        answer:
          'No in most cases. Anchoring into dense basal cortical bone typically avoids bone grafting, sinus lift surgery, and the extra surgical costs that come with them.',
      },
      {
        question: 'Will I receive a clear quote before deciding?',
        answer:
          'Yes. After your clinical exam with Dr. M. Younis, you receive a written 3-to-7-day roadmap and transparent PKR fee scope to review with your family—zero pressure.',
      },
      {
        question: 'What about partial bridges, dentures, or braces?',
        answer:
          'Segmental basal implants (3+ teeth), loose denture rescue, fixed braces, and veneers are scoped individually based on your scan and treatment goals.',
      },
    ],
  },
};

export const MobileFaqDrawer: React.FC<MobileFaqDrawerProps> = ({
  clinicSettings,
  isOpen,
  onOpenChange,
  bottomBarVisible = true,
  onBookAssessment,
}) => {
  const [activeTab, setActiveTab] = useState<QuickFaqTab>('recovery');
  const [openQuestion, setOpenQuestion] = useState<string>(
    QUICK_FAQ_CONTENT.recovery.items[0].question
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onOpenChange]);

  const handleTabChange = (tab: QuickFaqTab) => {
    setActiveTab(tab);
    setOpenQuestion(QUICK_FAQ_CONTENT[tab].items[0].question);
  };

  const whatsappFaqHref = `https://wa.me/${toWhatsAppNumber(clinicSettings.whatsappNumber) || DEFAULT_CLINIC_SETTINGS.whatsappNumber}?text=${encodeURIComponent(
    activeTab === 'recovery'
      ? 'Assalam-o-Alaikum, I have a question about implant recovery time with Dr. M. Younis.'
      : 'Assalam-o-Alaikum, I would like a cost estimate for dental implants with Dr. M. Younis.'
  )}`;

  const currentItems = QUICK_FAQ_CONTENT[activeTab].items;

  if (!isOpen) {
    return null;
  }

  return (
    <>
      <div
        className="md:hidden fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />

      <div
        id="mobile-faq-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mobile-faq-drawer-title"
        className={`md:hidden fixed inset-x-0 z-50 bg-white border-t border-slate-200 rounded-t-2xl shadow-[0_-12px_32px_rgba(15,23,42,0.16)] max-h-[72vh] flex flex-col overflow-hidden ${
          bottomBarVisible ? 'bottom-[69px]' : 'bottom-0'
        }`}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-3 border-b border-slate-200 shrink-0">
              <div className="space-y-0.5">
                <h2
                  id="mobile-faq-drawer-title"
                  className="font-display text-base font-bold text-slate-900"
                >
                  Quick Answers: Recovery &amp; Costs
                </h2>
                <p className="text-xs text-slate-500">
                  Dr. M. Younis · Corticobasal Implant Guide
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close FAQ drawer"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Category Tabs */}
            <div className="px-4 py-2.5 bg-[#F8F9FA] border-b border-slate-200 shrink-0">
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#EEF1F4] rounded-lg">
                {(['recovery', 'costs'] as QuickFaqTab[]).map((tab) => {
                  const isActive = activeTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => handleTabChange(tab)}
                      className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-white text-[#0F4C5C] shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {QUICK_FAQ_CONTENT[tab].label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable FAQ Accordions */}
            <div className="flex-1 overflow-y-auto px-4 divide-y divide-slate-200">
              {currentItems.map((item) => {
                const expanded = openQuestion === item.question;
                return (
                  <div key={item.question} className="py-3.5">
                    <button
                      type="button"
                      onClick={() => setOpenQuestion(expanded ? '' : item.question)}
                      aria-expanded={expanded}
                      className="w-full flex items-start justify-between gap-3 text-left"
                    >
                      <span className="text-sm font-semibold text-slate-900 leading-snug">
                        {item.question}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-500 shrink-0 mt-0.5 transition-transform duration-200 ${
                          expanded ? 'rotate-180 text-[#0F4C5C]' : ''
                        }`}
                      />
                    </button>
                    {expanded && (
                      <p className="text-xs text-slate-600 leading-relaxed pt-2 pr-4">
                        {item.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Drawer Footer Actions */}
            <div className="px-4 py-3 bg-[#F8F9FA] border-t border-slate-200 grid grid-cols-2 gap-2.5 shrink-0">
              <a
                href={whatsappFaqHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onOpenChange(false)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-semibold text-[#15803D] bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                Ask on WhatsApp
              </a>
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  onBookAssessment();
                }}
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap"
              >
                Book Assessment
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>
      </div>
    </>
  );
};
