import React, { useMemo, useState } from 'react';
import { ArrowRight, ExternalLink, Instagram, MessageCircle, Play } from 'lucide-react';
import {
  CASE_GALLERY_CATEGORIES,
  CLINICAL_CASE_STUDIES,
  INSTAGRAM_FEEDBACK_STORIES,
  parseInstagramReelUrls,
} from '../data/clinicData';
import type { CaseGalleryCategory, ClinicWhatsAppSettings } from '../types/booking';

interface CasesAndTestimonialsSectionProps {
  clinicSettings: ClinicWhatsAppSettings;
  onSelectService: (serviceId: string) => void;
  onBookCaseService: (serviceId: string) => void;
}

export const CasesAndTestimonialsSection: React.FC<CasesAndTestimonialsSectionProps> = ({
  clinicSettings,
  onSelectService,
  onBookCaseService,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CaseGalleryCategory>('All');
  const [caseViewMode, setCaseViewMode] = useState<Record<string, 'after' | 'before'>>({});
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [activeReelEmbedIndex, setActiveReelEmbedIndex] = useState<number | null>(null);

  const filteredCases = useMemo(() => {
    if (selectedCategory === 'All') return CLINICAL_CASE_STUDIES;
    return CLINICAL_CASE_STUDIES.filter((c) => c.category === selectedCategory);
  }, [selectedCategory]);

  const parsedReels = useMemo(
    () => parseInstagramReelUrls(clinicSettings.instagramReelUrls),
    [clinicSettings.instagramReelUrls]
  );

  const instagramHandle = clinicSettings.instagramHandle?.trim() || '@dryounasbaloch';
  const instagramProfileHref =
    clinicSettings.instagramProfileUrl?.trim() || 'https://www.instagram.com/';

  return (
    <section
      id="cases-testimonials"
      className="max-w-[1200px] mx-auto px-6 py-12 md:py-16 border-t border-slate-200 space-y-16"
    >
      {/* Part 1: Before & After Clinical Case Gallery */}
      <div className="space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
              Before &amp; After Clinical Case Gallery
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Documented restorative and cosmetic cases demonstrating how 72-hour cortical implants,
              denture rescues, E-max veneers, and clear aligners resolve complex clinical presentations.
            </p>
          </div>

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

      {/* Part 2: Patient Feedback Videos from Dr. M. Younis's Clinic Instagram */}
      <div className="border-t border-slate-200 pt-12 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-medium text-[#0F4C5C]">
              Clinic Chairside Video Testimonials · Instagram ({instagramHandle})
            </div>
            <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
              Patient Feedback Recorded at Our Clinic
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Patients regularly share their Day-3 to Day-7 fixed-bridge reactions, denture rescue
              stories, and smile reveals directly on Dr. M. Younis’s Instagram immediately after
              chairside delivery.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={instagramProfileHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap"
            >
              <Instagram className="w-4 h-4" />
              Watch Clinic Reels ({instagramHandle})
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Live Patient Testimonial Instagram Reels */}
        {parsedReels.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {parsedReels.map((reel, idx) => {
              const isPlayerOpen = activeReelEmbedIndex === idx;
              return (
                <div
                  key={reel.originalUrl}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
                >
                  {isPlayerOpen ? (
                    <iframe
                      src={reel.embedUrl}
                      title={`Patient Instagram Testimonial ${idx + 1}`}
                      className="w-full h-[460px] bg-white"
                      allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <div className="p-6 bg-[#0F172A] text-white min-h-[220px] flex flex-col justify-between gap-4">
                      <div className="flex items-center justify-between text-xs text-slate-300 font-mono-tabular">
                        <span>Testimonial {String(idx + 1).padStart(2, '0')}</span>
                        <span>{instagramHandle}</span>
                      </div>
                      <div className="space-y-2">
                        <div className="font-display text-lg font-semibold">
                          Verified Patient Feedback Reel
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          Play this clinic testimonial directly below or open it in the Instagram
                          app.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveReelEmbedIndex(idx)}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap w-fit"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Play Testimonial Reel
                      </button>
                    </div>
                  )}

                  <div className="px-5 py-3.5 bg-[#F8F9FA] border-t border-slate-200 flex items-center justify-between gap-3">
                    {isPlayerOpen ? (
                      <button
                        type="button"
                        onClick={() => setActiveReelEmbedIndex(null)}
                        className="text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
                      >
                        Close Player
                      </button>
                    ) : (
                      <span className="text-xs text-slate-500">Recorded at Clinic</span>
                    )}
                    <a
                      href={reel.originalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F4C5C] hover:underline whitespace-nowrap"
                    >
                      Open on Instagram
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Clinic Chairside Patient Feedback Transcripts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {INSTAGRAM_FEEDBACK_STORIES.map((story, idx) => {
            const linkedReel = parsedReels[idx];
            return (
              <div
                key={story.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
                    <span>{story.recordedStage}</span>
                    <span className="font-mono-tabular shrink-0">{story.clipDuration}</span>
                  </div>

                  <blockquote className="text-base font-medium text-slate-900 leading-relaxed">
                    {story.headlineQuote}
                  </blockquote>

                  <div className="border-t border-slate-200 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <div className="text-slate-500">Before Visiting</div>
                      <div className="text-slate-800 mt-0.5">{story.beforeState}</div>
                    </div>
                    <div>
                      <div className="text-slate-500">Clinic Outcome</div>
                      <div className="text-slate-800 mt-0.5">{story.outcomeSummary}</div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{story.patientLabel}</div>
                    <div className="text-xs text-slate-500">{story.procedure}</div>
                  </div>

                  <div className="flex items-center gap-3">
                    {linkedReel ? (
                      <a
                        href={linkedReel.originalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F4C5C] bg-[#EEF1F4] hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Watch Reel
                      </a>
                    ) : (
                      <a
                        href={instagramProfileHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-[#EEF1F4] hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Instagram className="w-3.5 h-3.5" />
                        View on Instagram
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onBookCaseService(story.serviceId)}
                      className="text-xs font-semibold text-[#0F4C5C] hover:underline underline-offset-4 whitespace-nowrap"
                    >
                      Book Consult
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-[#F8F9FA] border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
            Want to hear from patients with a similar jawbone history before booking? Message our
            front desk on WhatsApp to request relevant before-and-after case videos.
          </p>
          <a
            href={`https://wa.me/${clinicSettings.whatsappNumber}?text=${encodeURIComponent(
              'Assalam-o-Alaikum, I would like to see similar Before & After / patient feedback videos from Dr. M. Younis before booking my consultation.'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#15803D] bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            Request Similar Cases on WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
};
