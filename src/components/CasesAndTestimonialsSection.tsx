import React, { useMemo, useState } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import {
  CASE_GALLERY_CATEGORIES,
  CLINICAL_CASE_STUDIES,
  DEFAULT_CLINIC_SETTINGS,
  toWhatsAppNumber,
} from '../data/clinicData';
import type { CaseGalleryCategory, ClinicWhatsAppSettings } from '../types/booking';

interface CasesAndTestimonialsSectionProps {
  clinicSettings: ClinicWhatsAppSettings;
  compactHome?: boolean;
  onSelectService: (serviceId: string) => void;
  onBookCaseService: (serviceId: string) => void;
}

export const CasesAndTestimonialsSection: React.FC<CasesAndTestimonialsSectionProps> = ({
  clinicSettings,
  compactHome = false,
  onSelectService,
  onBookCaseService,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CaseGalleryCategory>('All');
  const [caseViewMode, setCaseViewMode] = useState<Record<string, 'after' | 'before'>>({});
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const filteredCases = useMemo(() => {
    if (compactHome) {
      return CLINICAL_CASE_STUDIES.filter((c) => Boolean(c.imageUrl));
    }
    if (selectedCategory === 'All') return CLINICAL_CASE_STUDIES;
    return CLINICAL_CASE_STUDIES.filter((c) => c.category === selectedCategory);
  }, [compactHome, selectedCategory]);

  return (
    <section
      id="cases-testimonials"
      className="scroll-mt-20 max-w-[1200px] mx-auto px-6 py-8 md:py-10 border-t border-slate-200 space-y-6"
    >
      {/* Part 1: Before & After Clinical Case Gallery */}
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
              Before &amp; After Clinical Case Gallery
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Documented restorative and cosmetic cases demonstrating how cortical implants (3–7
              days for suitable patients), denture rescues, E-max veneers, and clear aligners
              resolve complex clinical presentations.
            </p>
          </div>

          {!compactHome && (
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EEF1F4] rounded-lg w-fit shrink-0">
              {CASE_GALLERY_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    selectedCategory === category
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredCases.map((item) => {
            const view = caseViewMode[item.id] ?? 'after';
            const activeImageUrl =
              view === 'before' && item.beforeImageUrl ? item.beforeImageUrl : item.imageUrl;
            const activeImageAlt =
              view === 'before' && item.beforeImageAlt
                ? item.beforeImageAlt
                : item.imageAlt || item.title;
            const imageKey = `${item.id}-${view}`;
            const hasImage = Boolean(activeImageUrl && !brokenImages[imageKey]);

            return (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {/* Clinical Visual / Diagnostic Stage Header */}
                  {hasImage ? (
                    <div className="relative aspect-[4/3] bg-slate-100 border-b border-slate-200 overflow-hidden">
                      <img
                        src={activeImageUrl}
                        alt={activeImageAlt}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [imageKey]: true }))
                        }
                        className={`w-full h-full object-cover transition-all duration-300 ${
                          view === 'before' && !item.beforeImageUrl
                            ? 'grayscale brightness-75 scale-[1.01]'
                            : ''
                        }`}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                      <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4 text-white">
                        <div>
                          <div className="text-xs text-slate-200">
                            {item.category} · <span className="font-mono-tabular">{item.timeline}</span>
                          </div>
                          <div className="text-sm font-semibold mt-0.5">
                            {view === 'before'
                              ? 'Pre-Treatment Presentation'
                              : 'Post-Treatment Clinical Outcome'}
                          </div>
                        </div>
                        <span className="text-xs font-mono-tabular text-slate-200 shrink-0">
                          {view === 'before' ? 'Before' : 'After'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`p-6 border-b border-slate-200 transition-colors ${
                        view === 'before' ? 'bg-slate-100' : 'bg-[#0F4C5C] text-white'
                      }`}
                    >
                      <div
                        className={`text-xs ${
                          view === 'before' ? 'text-slate-500' : 'text-teal-100'
                        }`}
                      >
                        {item.category} · <span className="font-mono-tabular">{item.timeline}</span>
                      </div>
                      <div
                        className={`font-display text-lg font-semibold mt-1 ${
                          view === 'before' ? 'text-slate-900' : 'text-white'
                        }`}
                      >
                        {view === 'before'
                          ? 'Initial Presentation & Clinical Findings'
                          : 'Final Delivered Clinical Result'}
                      </div>
                      <p
                        className={`text-xs mt-2 leading-relaxed ${
                          view === 'before' ? 'text-slate-600' : 'text-teal-50/90'
                        }`}
                      >
                        {view === 'before' ? item.beforeSummary : item.afterOutcome}
                      </p>
                    </div>
                  )}

                  {/* Case Details & Before/After Toggle */}
                  <div className="p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs text-slate-500">{item.patientProfile}</div>

                      <div className="inline-flex items-center p-0.5 bg-[#EEF1F4] rounded-lg">
                        <button
                          type="button"
                          onClick={() =>
                            setCaseViewMode((prev) => ({ ...prev, [item.id]: 'before' }))
                          }
                          className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                            view === 'before'
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Before
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCaseViewMode((prev) => ({ ...prev, [item.id]: 'after' }))
                          }
                          className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                            view === 'after'
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          After
                        </button>
                      </div>
                    </div>

                    <h3 className="font-display text-lg font-semibold text-slate-900 leading-snug">
                      {item.title}
                    </h3>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      {view === 'before' ? item.beforeSummary : item.afterOutcome}
                    </p>

                    {!compactHome && (
                      <div className="border-t border-slate-200 pt-4 space-y-2">
                        <div className="text-xs font-semibold text-slate-900">
                          {view === 'before'
                            ? 'Pre-Treatment Clinical Findings'
                            : 'Post-Treatment Clinical Specifications'}
                        </div>
                        <ul className="space-y-1.5 text-xs text-slate-600">
                          {(view === 'before'
                            ? item.beforeClinicalSigns
                            : item.afterClinicalSpecs
                          ).map((point) => (
                            <li key={point} className="flex items-start gap-2">
                              <span className="text-[#0F4C5C] font-semibold" aria-hidden="true">
                                ·
                              </span>
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-6 py-4 bg-[#F8F9FA] border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectService(item.serviceId)}
                    className="text-xs font-medium text-slate-700 hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap"
                  >
                    Read Procedure Guide
                  </button>
                  <button
                    type="button"
                    onClick={() => onBookCaseService(item.serviceId)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F4C5C] hover:underline underline-offset-4 whitespace-nowrap"
                  >
                    Book Similar Assessment
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Quiet WhatsApp CTA for Similar Case History */}
      <div className="bg-[#F8F9FA] border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
          Want to see documented before-and-after cases matching your jawbone history before
          booking? Message our front desk on WhatsApp.
        </p>
        <a
          href={`https://wa.me/${toWhatsAppNumber(clinicSettings.whatsappNumber) || DEFAULT_CLINIC_SETTINGS.whatsappNumber}?text=${encodeURIComponent(
            'Assalam-o-Alaikum, I would like to see similar Before & After cases from Dr. M. Younis before booking my consultation.'
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#15803D] bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          Request Similar Cases on WhatsApp
        </a>
      </div>
    </section>
  );
};
