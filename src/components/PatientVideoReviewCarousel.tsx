import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Instagram,
  MessageCircle,
  Play,
  X,
} from 'lucide-react';
import { db } from '../firebase';
import {
  CLINIC_SERVICES,
  DEFAULT_CLINIC_SETTINGS,
  parseInstagramReelUrls,
  toWhatsAppNumber,
} from '../data/clinicData';
import type { ClinicWhatsAppSettings, PatientVideoReview } from '../types/booking';
import { resolvePatientVideoUrl } from '../utils/videoUrlResolver';

interface PatientVideoReviewCarouselProps {
  clinicSettings: ClinicWhatsAppSettings;
  refreshKey?: string;
  onBookService: (serviceId: string) => void;
}

export const PatientVideoReviewCarousel: React.FC<PatientVideoReviewCarouselProps> = ({
  clinicSettings,
  refreshKey = 'home',
  onBookService,
}) => {
  const [firestoreReviews, setFirestoreReviews] = useState<PatientVideoReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeReviewId, setActiveReviewId] = useState<string | null>(null);
  const [failedVideoIds, setFailedVideoIds] = useState<Record<string, boolean>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    async function loadPublishedReviews() {
      setLoading(true);
      try {
        const q = query(
          collection(db, 'patientVideoReviews'),
          where('published', '==', true),
          limit(20)
        );
        const snap = await getDocs(q);
        if (!active) return;

        const items: PatientVideoReview[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              title: String(d.title ?? ''),
              patientLabel: String(d.patientLabel ?? ''),
              serviceId: String(d.serviceId ?? 'corticobasal-consultation'),
              stageLabel: d.stageLabel ? String(d.stageLabel) : undefined,
              caption: d.caption ? String(d.caption) : undefined,
              videoUrl: String(d.videoUrl ?? ''),
              sortOrder: typeof d.sortOrder === 'number' ? d.sortOrder : 0,
              published: Boolean(d.published),
            };
          })
          .filter((item) => Boolean(resolvePatientVideoUrl(item.videoUrl)));

        items.sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));
        setFirestoreReviews(items);
      } catch (err) {
        console.error('Could not load published patient video reviews:', err);
        if (active) setFirestoreReviews([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadPublishedReviews();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const instagramHandle = clinicSettings.instagramHandle?.trim() || '@drmyounis';
  const instagramProfileHref =
    clinicSettings.instagramProfileUrl?.trim() || 'https://www.instagram.com/';

  // Fallback to clinic's existing verified Instagram Reel URLs until staff publishes Firestore docs.
  const reviews: PatientVideoReview[] = useMemo(() => {
    if (firestoreReviews.length > 0) return firestoreReviews;

    const fallbackReels = parseInstagramReelUrls(clinicSettings.instagramReelUrls);
    return fallbackReels.map((reel, idx) => ({
      id: `fallback-reel-${idx + 1}`,
      title: `Clinic Patient Feedback ${String(idx + 1).padStart(2, '0')}`,
      patientLabel: `Recorded at Clinic · ${instagramHandle}`,
      serviceId: 'corticobasal-consultation',
      stageLabel: 'Instagram Reel',
      caption: 'Tap to watch this chairside patient story inline or open it directly on Instagram.',
      videoUrl: reel.originalUrl,
      sortOrder: idx,
      published: true,
      isFallback: true,
    }));
  }, [clinicSettings.instagramReelUrls, firestoreReviews, instagramHandle]);

  const updateScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;

    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    setCanScrollPrev(el.scrollLeft > 8);
    setCanScrollNext(el.scrollLeft < maxScrollLeft - 8);

    const firstCard = el.querySelector<HTMLElement>('[data-review-card]');
    if (firstCard) {
      const style = window.getComputedStyle(el);
      const gap = parseFloat(style.columnGap || style.gap || '20') || 20;
      const step = firstCard.offsetWidth + gap;
      if (step > 0) {
        const idx = Math.round(el.scrollLeft / step);
        setCurrentIndex(Math.max(0, Math.min(idx, Math.max(0, reviews.length - 1))));
      }
    }
  }, [reviews.length]);

  useEffect(() => {
    updateScrollState();
    const el = trackRef.current;
    if (!el) return;

    const handleScroll = () => updateScrollState();
    el.addEventListener('scroll', handleScroll, { passive: true });

    const observer = new ResizeObserver(() => updateScrollState());
    observer.observe(el);

    return () => {
      el.removeEventListener('scroll', handleScroll);
      observer.disconnect();
    };
  }, [updateScrollState, reviews.length, loading]);

  const scrollByCards = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>('[data-review-card]');
    const style = window.getComputedStyle(el);
    const gap = parseFloat(style.columnGap || style.gap || '20') || 20;
    const step = card ? card.offsetWidth + gap : 320;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    el.scrollBy({
      left: direction * step,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  };

  const getServiceLabel = (serviceId: string): string => {
    const found = CLINIC_SERVICES.find((s) => s.id === serviceId);
    if (!found) return 'Dental Consultation';
    return found.name;
  };

  if (!loading && reviews.length === 0) {
    return null;
  }

  return (
    <section
      id="patient-reviews"
      aria-label="Verified Patient Video Reviews"
      className="scroll-mt-20 max-w-[1200px] mx-auto px-6 py-8 md:py-10 border-t border-slate-200 space-y-5"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <div className="text-xs font-medium text-[#0F4C5C]">
            Verified Chairside Videos · {instagramHandle}
          </div>
          <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Real Patient Video Reviews
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Tap any vertical reel to play inline and hear directly from patients treated at Family
            Dental Clinic &amp; International Basal Implants Center.
          </p>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
          {!loading && reviews.length > 0 && (
            <span className="text-xs font-mono-tabular text-slate-500 whitespace-nowrap">
              {String(currentIndex + 1).padStart(2, '0')} / {String(reviews.length).padStart(2, '0')}
            </span>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous patient review videos"
              disabled={!canScrollPrev}
              onClick={() => scrollByCards(-1)}
              className="w-11 h-11 md:w-10 md:h-10 rounded-lg border border-slate-200 bg-white text-slate-700 hover:text-slate-900 hover:bg-[#F8F9FA] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next patient review videos"
              disabled={!canScrollNext}
              onClick={() => scrollByCards(1)}
              className="w-11 h-11 md:w-10 md:h-10 rounded-lg border border-slate-200 bg-white text-slate-700 hover:text-slate-900 hover:bg-[#F8F9FA] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex gap-5 overflow-hidden">
          {[1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="w-[80vw] sm:w-[290px] lg:w-[calc((100%-60px)/3.3)] shrink-0 bg-white border border-slate-200 rounded-xl overflow-hidden"
            >
              <div className="aspect-[9/16] bg-slate-100 animate-pulse" />
              <div className="p-4 space-y-2">
                <div className="h-3 w-24 bg-slate-100 rounded" />
                <div className="h-4 w-44 bg-slate-100 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div
          ref={trackRef}
          className="flex gap-5 overflow-x-auto snap-x snap-mandatory pb-2 scroll-smooth [scrollbar-width:thin]"
        >
          {reviews.map((review, idx) => {
            const resolved = resolvePatientVideoUrl(review.videoUrl);
            if (!resolved) return null;

            const isPlaying = activeReviewId === review.id;
            const hasFailed = Boolean(failedVideoIds[review.id]);
            const serviceLabel = getServiceLabel(review.serviceId);

            return (
              <article
                key={review.id}
                data-review-card
                className="snap-start shrink-0 w-[80vw] max-w-[330px] sm:w-[290px] lg:w-[calc((100%-60px)/3.3)] bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
              >
                {/* Vertical 9:16 Media Stage */}
                <div className="relative aspect-[9/16] w-full bg-[#0F172A] overflow-hidden">
                  {isPlaying && !hasFailed ? (
                    resolved.mode === 'mp4' ? (
                      <video
                        key={resolved.embedUrl}
                        src={resolved.embedUrl}
                        controls
                        autoPlay
                        playsInline
                        preload="metadata"
                        onError={() =>
                          setFailedVideoIds((prev) => ({ ...prev, [review.id]: true }))
                        }
                        className="w-full h-full object-contain bg-black"
                      />
                    ) : (
                      <iframe
                        key={resolved.embedUrl}
                        src={resolved.embedUrl}
                        title={review.title}
                        scrolling={resolved.platform === 'instagram' ? 'no' : undefined}
                        className={
                          resolved.platform === 'instagram'
                            ? 'w-full border-0 bg-black absolute left-0 right-0 -top-[56px] h-[calc(100%+260px)]'
                            : 'w-full h-full border-0 bg-black'
                        }
                        allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                        allowFullScreen
                      />
                    )
                  ) : hasFailed ? (
                    <div className="w-full h-full p-6 flex flex-col items-start justify-center gap-3 text-white bg-[#0F172A]">
                      <div className="text-sm font-semibold">Playback Unavailable Inline</div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Your browser could not play this video inline. Open the original link to
                        watch directly.
                      </p>
                      <a
                        href={resolved.originalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
                      >
                        Open Original Video
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setFailedVideoIds((prev) => ({ ...prev, [review.id]: false }));
                        setActiveReviewId(review.id);
                      }}
                      aria-label={`Play patient video review: ${review.title}`}
                      className="group relative w-full h-full text-left flex flex-col justify-between p-5 bg-gradient-to-b from-[#0F172A] via-[#132A38] to-[#08131A] text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#5EEAD4]"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-300 font-mono-tabular">
                        <span>{String(idx + 1).padStart(2, '0')}</span>
                        <span className="truncate">{resolved.platformLabel}</span>
                      </div>

                      <div className="my-auto flex flex-col items-center justify-center gap-3 py-6">
                        <span className="w-14 h-14 rounded-full bg-white text-slate-900 flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                          <Play className="w-6 h-6 ml-0.5 fill-current" />
                        </span>
                        <span className="text-xs font-medium text-slate-200 tracking-wide">
                          Tap to play review
                        </span>
                      </div>

                      <div className="space-y-1.5 bg-gradient-to-t from-black/75 via-black/35 to-transparent -mx-5 -mb-5 px-5 pt-10 pb-5">
                        <div className="text-xs text-[#5EEAD4] truncate">
                          {review.stageLabel ? `${review.stageLabel} · ` : ''}
                          {serviceLabel}
                        </div>
                        <h3 className="font-display text-base font-semibold text-white leading-snug text-balance">
                          {review.title}
                        </h3>
                        {review.caption && (
                          <p className="text-xs text-slate-200 leading-relaxed line-clamp-2">
                            {review.caption}
                          </p>
                        )}
                      </div>
                    </button>
                  )}
                </div>

                {/* Quiet Metadata & Conversion Bar */}
                <div className="p-4 bg-white border-t border-slate-200 flex flex-col gap-3">
                  <div className="text-xs text-slate-600 truncate">{review.patientLabel}</div>

                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                    {isPlaying ? (
                      <button
                        type="button"
                        onClick={() => setActiveReviewId(null)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap"
                      >
                        <X className="w-3.5 h-3.5" />
                        Close Player
                      </button>
                    ) : (
                      <a
                        href={resolved.originalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
                      >
                        Open Source
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => onBookService(review.serviceId)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F4C5C] hover:underline underline-offset-4 whitespace-nowrap"
                    >
                      Book Similar Visit
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <a
          href={instagramProfileHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-[#0F4C5C] transition-colors whitespace-nowrap"
        >
          <Instagram className="w-4 h-4 shrink-0" />
          More patient stories on Instagram ({instagramHandle})
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </a>

        <a
          href={`https://wa.me/${toWhatsAppNumber(clinicSettings.whatsappNumber) || DEFAULT_CLINIC_SETTINGS.whatsappNumber}?text=${encodeURIComponent(
            'Assalam-o-Alaikum, I watched the patient video reviews and would like to ask about a similar case with Dr. M. Younis.'
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#15803D] bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap w-fit"
        >
          <MessageCircle className="w-3.5 h-3.5 shrink-0" />
          Request Similar Case Video on WhatsApp
        </a>
      </div>
    </section>
  );
};
