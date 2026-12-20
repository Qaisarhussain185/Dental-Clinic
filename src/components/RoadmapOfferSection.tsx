import React from 'react';
import { ArrowRight, MessageCircle, ShieldCheck } from 'lucide-react';
import { CORTICOBASAL_COMPARISON } from '../data/clinicData';

export interface RoadmapOfferSectionProps {
  onSeeOpenSlots: () => void;
  onOpenXrayCheck: () => void;
  onViewAllServices: () => void;
}

const ROADMAP_ITEMS: ReadonlyArray<{
  index: string;
  title: string;
  tag: string;
  description: string;
}> = [
  {
    index: '01',
    title: 'Dedicated Consultation with Dr. M. Younis',
    tag: 'Core Assessment',
    description:
      'In-person examination of your jawbone density, bite alignment, and existing dentures or dental work inside a reserved live time slot.',
  },
  {
    index: '02',
    title: 'Free WhatsApp OPG X-Ray Pre-Check',
    tag: 'Included Before Travel',
    description:
      'Send an existing OPG or dental X-ray photo on WhatsApp for a preliminary eligibility check before spending time or money traveling to Rawalpindi.',
  },
  {
    index: '03',
    title: 'Written 3–7 Day Plan & Exact PKR Quote',
    tag: 'Included With Visit',
    description:
      'Leave with a clear step-by-step clinical timeline and transparent PKR fee scope to review comfortably with your family—zero pressure to decide on the spot.',
  },
  {
    index: '04',
    title: 'Priority Scheduling for Out-of-City Patients',
    tag: 'Included for Travelers',
    description:
      'If you are traveling from outside Rawalpindi or Islamabad, our front desk coordinates consecutive clinic days so you can complete care in one focused trip.',
  },
];

export const RoadmapOfferSection: React.FC<RoadmapOfferSectionProps> = ({
  onSeeOpenSlots,
  onOpenXrayCheck,
  onViewAllServices,
}) => {
  return (
    <>
      {/* Objection-Handling Comparison Table */}
      <section
        id="why-basal"
        className="scroll-mt-20 max-w-[1200px] mx-auto px-6 py-8 md:py-10 border-t border-slate-200"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 space-y-4">
            <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Why Bone Grafting Is Often Unnecessary
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Many patients are told they lack enough jawbone for dental implants or must wait 6 to
              12+ months with painful grafts. Corticobasal implants anchor into dense basal bone
              directly—often avoiding grafts and sinus lifts in suitable patients.
            </p>
            <button
              type="button"
              onClick={onViewAllServices}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F4C5C] hover:underline underline-offset-4 whitespace-nowrap"
            >
              See All Dental Services
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="hidden sm:grid sm:grid-cols-12 bg-[#F8F9FA] border-b border-slate-200 px-5 py-3 text-xs font-semibold text-slate-600">
              <div className="sm:col-span-3">Comparison</div>
              <div className="sm:col-span-4">Conventional Implants</div>
              <div className="sm:col-span-5 text-[#0F4C5C]">
                Dr. M. Younis’s Corticobasal Protocol
              </div>
            </div>
            <div className="divide-y divide-slate-200">
              {CORTICOBASAL_COMPARISON.map((row) => (
                <div
                  key={row.dimension}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-4 px-5 py-4 text-sm"
                >
                  <div className="sm:col-span-3 font-semibold text-slate-900">{row.dimension}</div>
                  <div className="sm:col-span-4 text-slate-500">
                    <span className="sm:hidden text-xs font-medium text-slate-400">
                      Conventional:{' '}
                    </span>
                    {row.traditional}
                  </div>
                  <div className="sm:col-span-5 font-medium text-slate-900">
                    <span className="sm:hidden text-xs font-semibold text-[#0F4C5C]">
                      Corticobasal:{' '}
                    </span>
                    {row.corticobasal}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Named Offer Stack & Guarantee: The 3–7 Day Fixed Teeth Roadmap */}
      <section
        id="roadmap-offer"
        className="scroll-mt-20 max-w-[1200px] mx-auto px-6 py-8 md:py-10 border-t border-slate-200"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Column: Offer Positioning, Guarantee & Real Live Slot CTA */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-medium text-[#0F4C5C]">
                What Happens at Your First Visit
              </p>
              <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                The 3–7 Day Fixed Teeth Roadmap
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Move from loose dentures, missing teeth, or conflicting advice to one clear,
                written plan—built around real live appointment slots with Dr. M. Younis.
              </p>
            </div>

            {/* Risk-Reversal Guarantee Block (Hairline bordered, zero left-bar cliché) */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <ShieldCheck className="w-4 h-4 text-[#0F4C5C] shrink-0" />
                <span>No Surprise Fees Guarantee</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                No surprise fees before treatment begins. You review and approve your written
                3–7 day plan and exact PKR cost before any procedure starts—no hidden charges
                sprung on you mid-treatment.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row flex-wrap items-stretch sm:items-center lg:items-stretch xl:items-center gap-3">
              <button
                type="button"
                onClick={onSeeOpenSlots}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-3 text-sm font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] focus-visible:ring-offset-2"
              >
                See Open Slots
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={onOpenXrayCheck}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-3 text-sm font-semibold text-[#15803D] bg-white border border-slate-200 hover:border-[#15803D]/50 hover:bg-[#F8F9FA] rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                Free WhatsApp X-Ray Check
              </button>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Live calendar availability shown directly on the booking page—no waiting for a
              callback to see open times.
            </p>
          </div>

          {/* Right Column: Hairline Editorial Stack of Core Visit + Real Bonuses */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {ROADMAP_ITEMS.map((item) => (
              <div key={item.index} className="p-5 sm:p-6 flex items-start gap-4">
                <span className="font-mono-tabular text-sm font-semibold text-[#0F4C5C] pt-0.5 shrink-0">
                  {item.index}.
                </span>
                <div className="space-y-1.5 min-w-0">
                  <div className="text-xs text-slate-500">{item.tag}</div>
                  <h3 className="font-display text-base font-semibold text-slate-900 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
