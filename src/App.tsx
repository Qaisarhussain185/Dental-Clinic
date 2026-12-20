import { useEffect, useMemo, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { ArrowLeft, ArrowRight, Lock, Menu, MessageCircle, X } from 'lucide-react';
import {
  db,
  subscribeToAuth,
  testFirestoreConnection,
} from './firebase';
import {
  CLINIC_SERVICES,
  CLINICAL_PROOF_METRICS,
  CORTICOBASAL_COMPARISON,
  DEFAULT_CLINIC_SETTINGS,
  SERVICE_CATEGORIES,
  toWhatsAppNumber,
} from './data/clinicData';
import type { ClinicWhatsAppSettings, ServiceCategory } from './types/booking';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppointmentBookingSystem } from './components/AppointmentBookingSystem';
import { FrontDeskDiary } from './components/FrontDeskDiary';
import { ServiceDetailPage } from './components/ServiceDetailPage';
import { DoctorIntroPage } from './components/DoctorIntroPage';
import { DoctorVideoSection } from './components/DoctorVideoSection';
import { PatientVideoReviewCarousel } from './components/PatientVideoReviewCarousel';
import { CasesAndTestimonialsSection } from './components/CasesAndTestimonialsSection';
import { ClinicTrustAndVisitSections } from './components/ClinicTrustAndVisitSections';
import { MobileFaqDrawer } from './components/MobileFaqDrawer';
import { WhatsAppChatWidget } from './components/WhatsAppChatWidget';
import { RoadmapOfferSection } from './components/RoadmapOfferSection';

type AppRoute =
  | { page: 'home' }
  | { page: 'book' }
  | { page: 'services' }
  | { page: 'service'; serviceId: string }
  | { page: 'doctor' }
  | { page: 'visit' }
  | { page: 'staff' };

function parseHashRoute(): AppRoute {
  const raw = window.location.hash.replace(/^#/, '');
  if (raw === '/staff' || raw === 'staff-portal') {
    return { page: 'staff' };
  }
  if (raw === '/book' || raw === 'book' || raw === 'booking-system' || raw === '/booking') {
    return { page: 'book' };
  }
  if (raw === '/doctor' || raw === 'doctor') {
    return { page: 'doctor' };
  }
  if (raw === '/visit' || raw === 'visit' || raw === 'first-visit-faq' || raw === 'sterilization-tech') {
    return { page: 'visit' };
  }
  if (raw === '/services' || raw === 'services') {
    return { page: 'services' };
  }
  if (raw.startsWith('/service/')) {
    const serviceId = raw.replace('/service/', '');
    if (CLINIC_SERVICES.some((s) => s.id === serviceId)) {
      return { page: 'service', serviceId };
    }
  }
  return { page: 'home' };
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [clinicSettings, setClinicSettings] =
    useState<ClinicWhatsAppSettings>(DEFAULT_CLINIC_SETTINGS);
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute());
  const [serviceFilter, setServiceFilter] = useState<'All' | ServiceCategory>('All');
  const [preselectedServiceId, setPreselectedServiceId] = useState<string | null>(null);
  const [preselectedDentistId, setPreselectedDentistId] = useState<string | null>(null);
  const [heroBroken, setHeroBroken] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [faqDrawerOpen, setFaqDrawerOpen] = useState(false);
  const [whatsappChatOpen, setWhatsappChatOpen] = useState(false);
  const [whatsappPreset, setWhatsappPreset] = useState<{ topicId: string; nonce: number } | null>(
    null
  );
  const [isScrolled, setIsScrolled] = useState(false);
  const [pendingScrollId, setPendingScrollId] = useState<string | null>(null);

  useEffect(() => {
    testFirestoreConnection();
    const unsubAuth = subscribeToAuth((currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubAuth;
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
      setMobileMenuOpen(false);
      setFaqDrawerOpen(false);
      setWhatsappChatOpen(false);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!pendingScrollId || route.page !== 'home') return;
    const targetId = pendingScrollId;
    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const frame = window.requestAnimationFrame(() => {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({
          behavior: prefersReduced ? 'auto' : 'smooth',
          block: 'start',
        });
      }
      setPendingScrollId(null);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [route.page, pendingScrollId]);

  useEffect(() => {
    let active = true;
    async function loadClinicSettings() {
      try {
        const snap = await getDoc(doc(db, 'clinicSettings', 'whatsapp'));
        if (active && snap.exists()) {
          const data = snap.data();
          const rawWa = String(data.whatsappNumber ?? '').trim();
          const normalizedWa = toWhatsAppNumber(rawWa);
          const rawDisplay = String(data.displayPhone ?? '').trim();
          const rawName = String(data.clinicName ?? '').trim();
          const rawHours = String(data.frontDeskHours ?? '').trim();

          setClinicSettings({
            whatsappNumber:
              !normalizedWa || normalizedWa === '923001234567'
                ? DEFAULT_CLINIC_SETTINGS.whatsappNumber
                : normalizedWa,
            displayPhone:
              !rawDisplay || rawDisplay === '+92 300 123 4567'
                ? DEFAULT_CLINIC_SETTINGS.displayPhone
                : rawDisplay,
            clinicName:
              !rawName || rawName === 'Dr. Younas Baloch Dental'
                ? DEFAULT_CLINIC_SETTINGS.clinicName
                : rawName,
            frontDeskHours:
              !rawHours || rawHours === 'Mon – Sat · 09:00 – 19:00'
                ? DEFAULT_CLINIC_SETTINGS.frontDeskHours
                : rawHours,
            introVideoUrl: data.introVideoUrl ? String(data.introVideoUrl) : '',
            introVideoTitle: data.introVideoTitle
              ? String(data.introVideoTitle)
              : DEFAULT_CLINIC_SETTINGS.introVideoTitle,
            clinicAddress: data.clinicAddress
              ? String(data.clinicAddress)
              : DEFAULT_CLINIC_SETTINGS.clinicAddress,
            clinicLandmarks: data.clinicLandmarks
              ? String(data.clinicLandmarks)
              : DEFAULT_CLINIC_SETTINGS.clinicLandmarks,
            googleMapsUrl: data.googleMapsUrl
              ? String(data.googleMapsUrl)
              : DEFAULT_CLINIC_SETTINGS.googleMapsUrl,
            instagramHandle:
              !data.instagramHandle || data.instagramHandle === '@dryounasbaloch'
                ? DEFAULT_CLINIC_SETTINGS.instagramHandle
                : String(data.instagramHandle),
            instagramProfileUrl: data.instagramProfileUrl ? String(data.instagramProfileUrl) : '',
            instagramReelUrls: data.instagramReelUrls
              ? String(data.instagramReelUrls)
              : DEFAULT_CLINIC_SETTINGS.instagramReelUrls,
            facebookHandle:
              !data.facebookHandle || data.facebookHandle === 'Dr. Younas Baloch Dental'
                ? DEFAULT_CLINIC_SETTINGS.facebookHandle
                : String(data.facebookHandle),
            facebookPageUrl: data.facebookPageUrl ? String(data.facebookPageUrl) : '',
          });
        }
      } catch {
        // Fallback cleanly to DEFAULT_CLINIC_SETTINGS
      }
    }
    loadClinicSettings();
    return () => {
      active = false;
    };
  }, [route.page]);

  const navigateTo = (nextRoute: AppRoute, scrollTargetId?: string) => {
    setMobileMenuOpen(false);
    setFaqDrawerOpen(false);
    setWhatsappChatOpen(false);

    let hash = '#/';
    if (nextRoute.page === 'book') hash = '#/book';
    if (nextRoute.page === 'services') hash = '#/services';
    if (nextRoute.page === 'service') hash = `#/service/${nextRoute.serviceId}`;
    if (nextRoute.page === 'doctor') hash = '#/doctor';
    if (nextRoute.page === 'visit') hash = '#/visit';
    if (nextRoute.page === 'staff') hash = '#/staff';

    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }

    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    if (scrollTargetId) {
      if (route.page === nextRoute.page) {
        setPendingScrollId(null);
        requestAnimationFrame(() => {
          const el = document.getElementById(scrollTargetId);
          if (el) {
            el.scrollIntoView({
              behavior: prefersReduced ? 'auto' : 'smooth',
              block: 'start',
            });
          }
        });
      } else {
        setPendingScrollId(scrollTargetId);
        setRoute(nextRoute);
      }
      return;
    }

    setPendingScrollId(null);
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  const jumpToBooking = (options?: { serviceId?: string; dentistId?: string }) => {
    if (options?.serviceId) setPreselectedServiceId(options.serviceId);
    if (options?.dentistId) setPreselectedDentistId(options.dentistId);
    navigateTo({ page: 'book' });
  };

  const openWhatsAppWidget = (topicId?: string) => {
    setMobileMenuOpen(false);
    setFaqDrawerOpen(false);
    if (topicId) {
      setWhatsappPreset({ topicId, nonce: Date.now() });
    }
    setWhatsappChatOpen(true);
  };

  const showMobileBottomBar = route.page !== 'book' && route.page !== 'staff';

  const navItems: Array<{ label: string; active: boolean; onClick: () => void }> = [
    {
      label: 'Services',
      active: route.page === 'services' || route.page === 'service',
      onClick: () => navigateTo({ page: 'services' }),
    },
    {
      label: 'Dr. M. Younis',
      active: route.page === 'doctor',
      onClick: () => navigateTo({ page: 'doctor' }),
    },
    {
      label: 'Reviews',
      active: false,
      onClick: () => navigateTo({ page: 'home' }, 'patient-reviews'),
    },
    {
      label: 'Results',
      active: false,
      onClick: () => navigateTo({ page: 'home' }, 'cases-testimonials'),
    },
    {
      label: 'Visit & FAQ',
      active: route.page === 'visit',
      onClick: () => navigateTo({ page: 'visit' }),
    },
  ];

  const whatsappPrecheckUrl = `https://wa.me/${toWhatsAppNumber(clinicSettings.whatsappNumber) || DEFAULT_CLINIC_SETTINGS.whatsappNumber}?text=${encodeURIComponent(
    'Assalam-o-Alaikum, I would like to ask a question or share an OPG X-ray before booking a dental visit with Dr. M. Younis.'
  )}`;

  const filteredServices = useMemo(() => {
    if (serviceFilter === 'All') return CLINIC_SERVICES;
    return CLINIC_SERVICES.filter((s) => s.category === serviceFilter);
  }, [serviceFilter]);

  const activeServiceDetail =
    route.page === 'service'
      ? CLINIC_SERVICES.find((s) => s.id === route.serviceId) ?? CLINIC_SERVICES[0]
      : null;

  if (route.page === 'staff') {
    return (
      <ErrorBoundary>
        <div className="min-h-screen bg-[#F8F9FA] text-[#111827] flex flex-col">
          <header className="sticky top-0 z-30 bg-[#F8F9FA]/95 backdrop-blur-sm border-b border-slate-200">
            <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
              <div className="flex items-center gap-2.5 text-slate-900 whitespace-nowrap shrink-0">
                <Lock className="w-4 h-4 text-[#0F4C5C]" />
                <span className="font-display text-base font-bold tracking-tight">
                  Family Dental Clinic · Staff Portal
                </span>
              </div>

              <button
                type="button"
                onClick={() => navigateTo({ page: 'home' })}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                Return to Public Website
              </button>
            </div>
          </header>

          <main className="flex-1 max-w-[1200px] w-full mx-auto px-6 py-10 md:py-14">
            <FrontDeskDiary
              user={user}
              authReady={authReady}
              clinicSettings={clinicSettings}
            />
          </main>
        </div>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#F8F9FA] text-[#111827] flex flex-col">
        {/* Optically Centered 3-Zone Desktop Top Bar + Collapsible Mobile/Tablet Drawer */}
        <header
          className={`sticky top-0 z-30 bg-[#F8F9FA]/95 backdrop-blur-sm border-b transition-colors duration-200 ${
            isScrolled || mobileMenuOpen
              ? 'border-slate-300 shadow-[0_1px_12px_rgba(15,23,42,0.06)]'
              : 'border-slate-200'
          }`}
        >
          <div className="max-w-[1200px] mx-auto px-5 md:px-6 h-14 md:h-16 flex items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] gap-4 lg:gap-8">
            {/* Zone 1: Single-line Brand Wordmark */}
            <button
              type="button"
              onClick={() => navigateTo({ page: 'home' })}
              className="justify-self-start font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] rounded-sm"
            >
              Family Dental Clinic
            </button>

            {/* Zone 2: Proof-First Centered Navigation (Desktop lg+) */}
            <nav
              aria-label="Primary"
              className="hidden lg:flex items-center justify-center gap-7 text-sm font-medium text-slate-600"
            >
              {navItems.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  aria-current={item.active ? 'page' : undefined}
                  onClick={item.onClick}
                  className={`py-1 hover:text-slate-900 hover:underline underline-offset-[6px] decoration-slate-400 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] rounded-sm ${
                    item.active
                      ? 'text-slate-900 underline decoration-[#0F4C5C] decoration-2'
                      : ''
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            {/* Zone 3: Single Primary Action (Desktop/Tablet) + Mobile/Tablet Menu Toggle */}
            <div className="justify-self-end flex items-center gap-3 shrink-0">
              <button
                type="button"
                aria-current={route.page === 'book' ? 'page' : undefined}
                onClick={() => jumpToBooking()}
                className={`hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] focus-visible:ring-offset-2 ${
                  route.page === 'book'
                    ? 'bg-[#EEF1F4] text-[#0F4C5C] border border-[#0F4C5C]/25'
                    : 'text-white bg-[#0F4C5C] hover:bg-[#0B3945]'
                }`}
              >
                {route.page === 'book' ? 'Viewing Open Slots' : 'See Open Slots'}
              </button>

              <button
                type="button"
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-drawer"
                onClick={() => setMobileMenuOpen((open) => !open)}
                className="lg:hidden inline-flex items-center justify-center w-11 h-11 -mr-2 rounded-lg text-slate-800 hover:bg-slate-200/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C]"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Collapsible Mobile & Tablet Navigation Drawer */}
          {mobileMenuOpen && (
            <div
              id="mobile-nav-drawer"
              className="lg:hidden absolute top-full inset-x-0 bg-[#F8F9FA] border-b border-slate-300 shadow-[0_12px_28px_rgba(15,23,42,0.10)]"
            >
              <nav aria-label="Mobile navigation" className="max-w-[1200px] mx-auto px-5 md:px-6 py-4 space-y-1">
                {navItems.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    aria-current={item.active ? 'page' : undefined}
                    onClick={item.onClick}
                    className={`w-full min-h-[44px] px-3 py-2.5 rounded-lg flex items-center justify-between text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] ${
                      item.active
                        ? 'bg-[#0F4C5C]/[0.08] text-[#0F4C5C] font-semibold'
                        : 'text-slate-800 hover:bg-slate-200/60'
                    }`}
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setWhatsappChatOpen(false);
                    setFaqDrawerOpen(true);
                  }}
                  className="md:hidden w-full min-h-[44px] px-3 py-2.5 rounded-lg flex items-center justify-between text-left text-sm font-medium text-slate-800 hover:bg-slate-200/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C]"
                >
                  <span>Recovery &amp; Cost FAQ</span>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>

                <div className="pt-4 mt-3 border-t border-slate-200 space-y-2.5">
                  <p className="px-3 text-xs text-slate-500">
                    Ask first · Attach an existing OPG X-ray · No referral needed
                  </p>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 px-1">
                    <a
                      href={whatsappPrecheckUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" />
                      Ask on WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => navigateTo({ page: 'staff' })}
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-200/60 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      Staff Portal
                    </button>
                  </div>
                </div>
              </nav>
            </div>
          )}
        </header>

        {mobileMenuOpen && (
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden fixed inset-0 z-20 bg-slate-900/20 backdrop-blur-[1px] cursor-default"
          />
        )}

        <main className="flex-1">
          {route.page === 'book' ? (
            <section
              id="booking-system"
              className="max-w-[1200px] mx-auto px-6 py-10 md:py-14 space-y-8"
            >
              <button
                type="button"
                onClick={() => navigateTo({ page: 'home' })}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Home
              </button>

              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="text-xs font-medium text-[#0F4C5C]">
                    The 3–7 Day Fixed Teeth Roadmap · Gulzar-e-Quaid, Rawalpindi
                  </div>
                  <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
                    Book Your Consultation
                  </h1>
                  <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
                    Choose any dental treatment or consultation (or select Other), pick a real live
                    time slot below, and confirm directly with our front desk on WhatsApp.
                  </p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Written 3–7 day plan &amp; exact PKR quote · No surprise fees before treatment
                    begins · Priority out-of-city scheduling
                  </p>
                </div>
                <div className="flex flex-col md:items-end gap-2 shrink-0">
                  <div className="text-xs text-slate-600 font-mono-tabular">
                    {clinicSettings.frontDeskHours} · {clinicSettings.displayPhone}
                  </div>
                  <button
                    type="button"
                    onClick={() => openWhatsAppWidget('xray')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] hover:underline underline-offset-4 whitespace-nowrap w-fit"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                    Have an OPG X-ray? Free WhatsApp pre-check
                  </button>
                </div>
              </div>

              <AppointmentBookingSystem
                clinicSettings={clinicSettings}
                preselectedServiceId={preselectedServiceId}
                preselectedDentistId={preselectedDentistId}
              />
            </section>
          ) : route.page === 'doctor' ? (
            <DoctorIntroPage
              clinicSettings={clinicSettings}
              onBackHome={() => navigateTo({ page: 'home' })}
              onSelectServicePage={(id) => navigateTo({ page: 'service', serviceId: id })}
              onBookWithDrYounas={(serviceId) =>
                jumpToBooking({
                  serviceId: serviceId || 'corticobasal-consultation',
                  dentistId: 'dr-younas-baloch',
                })
              }
            />
          ) : route.page === 'service' && activeServiceDetail ? (
            <ServiceDetailPage
              service={activeServiceDetail}
              clinicSettings={clinicSettings}
              onBackHome={() => navigateTo({ page: 'home' })}
              onViewAllServices={() => navigateTo({ page: 'services' })}
              onSelectServicePage={(id) => navigateTo({ page: 'service', serviceId: id })}
              onBookService={(serviceId, dentistId) =>
                jumpToBooking({ serviceId, dentistId })
              }
            />
          ) : route.page === 'visit' ? (
            <div>
              <div className="max-w-[1200px] mx-auto px-6 pt-10 md:pt-14 pb-6 flex flex-wrap items-end justify-between gap-4">
                <div className="space-y-2 max-w-2xl">
                  <div className="text-xs text-slate-500">
                    {clinicSettings.clinicName} · Gulzar-e-Quaid, Rawalpindi
                  </div>
                  <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
                    Visit, Sterilization &amp; Patient FAQs
                  </h1>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo({ page: 'home' })}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Home
                </button>
              </div>
              <ClinicTrustAndVisitSections
                clinicSettings={clinicSettings}
                onBookConsultation={() =>
                  jumpToBooking({ serviceId: 'corticobasal-consultation' })
                }
              />
            </div>
          ) : route.page === 'services' ? (
            <section className="max-w-[1200px] mx-auto px-6 py-10 md:py-14 space-y-10">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-slate-200 pb-8">
                <div className="space-y-3 max-w-2xl">
                  <div className="text-xs text-slate-500">
                    Family Dental Clinic &amp; International Basal Implants Center · Gulzar-e-Quaid, Rawalpindi
                  </div>
                  <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
                    Dental Services &amp; Procedures
                  </h1>
                  <p className="text-base text-slate-600 leading-relaxed">
                    From 3–7 day minimally invasive cortical implants and failed denture rescue to
                    fixed braces, clear aligners, and Hollywood Smile veneers.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EEF1F4] rounded-lg w-fit shrink-0">
                  {SERVICE_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setServiceFilter(cat)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        serviceFilter === cat
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cat === 'All' ? 'All Services' : cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredServices.map((service, index) => (
                  <div
                    key={service.id}
                    className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-6"
                  >
                    <div className="space-y-3">
                      <div className="text-xs text-slate-500">
                        {service.category} ·{' '}
                        <span className="font-mono-tabular">{service.durationMinutes} min</span> ·{' '}
                        {service.feeEstimate}
                      </div>
                      <h2 className="font-display text-xl font-semibold text-slate-900">
                        {String(index + 1).padStart(2, '0')}. {service.name}
                      </h2>
                      <p className="text-sm text-slate-600 leading-relaxed">{service.overview}</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
                      <button
                        type="button"
                        onClick={() => navigateTo({ page: 'service', serviceId: service.id })}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:text-[#0F4C5C] transition-colors whitespace-nowrap"
                      >
                        Read Service Guide
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => jumpToBooking({ serviceId: service.id })}
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap"
                      >
                        Book Visit
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Corticobasal vs Conventional Comparison on Services Page */}
              <div className="border-t border-slate-200 pt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-4 space-y-3">
                  <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                    Why Bone Grafting Is Often Unnecessary
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    May suit some patients with severe bone loss, after an examination. Corticobasal
                    implants engage dense basal cortical bone rather than relying only on softer
                    surface bone.
                  </p>
                </div>

                <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="grid grid-cols-1 sm:grid-cols-12 bg-[#F8F9FA] border-b border-slate-200 px-5 py-3 text-xs font-semibold text-slate-600">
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
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 px-5 py-4 text-sm"
                      >
                        <div className="sm:col-span-3 font-semibold text-slate-900">
                          {row.dimension}
                        </div>
                        <div className="sm:col-span-4 text-slate-500">{row.traditional}</div>
                        <div className="sm:col-span-5 font-medium text-slate-900">
                          {row.corticobasal}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          ) : (
            <>
              {/* Hero Section Built Around Dr. M. Younis & Family Dental Clinic */}
              <section className="max-w-[1200px] mx-auto px-6 pt-6 pb-8 md:pt-10 md:pb-10">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch">
                  <div className="lg:col-span-6 flex flex-col justify-between space-y-6 py-1">
                    <div className="space-y-5">
                      <p className="text-sm font-medium text-[#0F4C5C]">
                        {clinicSettings.clinicName} · Gulzar-e-Quaid, Rawalpindi
                      </p>
                      <h1 className="font-display text-[clamp(2.1rem,3.8vw,3.35rem)] leading-[1.08] font-bold tracking-tight text-slate-900 text-balance">
                        Fixed teeth in 3–7 days for suitable patients.
                      </h1>
                      <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                        Led by Dr. M. Younis (25 years in clinical dentistry), a dental surgeon with
                        a focus on basal implants. Treatment often avoids grafts and sinus lifts in
                        suitable patients—alongside fixed braces for malaligned teeth.
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            jumpToBooking({ serviceId: 'corticobasal-consultation' })
                          }
                          className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] focus-visible:ring-offset-2"
                        >
                          See Open Slots
                          <ArrowRight className="w-4 h-4 shrink-0" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openWhatsAppWidget('xray')}
                          className="inline-flex items-center gap-2 px-4 py-3.5 text-sm font-semibold text-[#15803D] bg-white border border-slate-200 hover:border-[#15803D]/50 hover:bg-[#F8F9FA] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2"
                        >
                          <MessageCircle className="w-4 h-4 shrink-0" />
                          Free WhatsApp X-Ray Check
                        </button>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        No surprise fees before treatment begins · Written 3–7 day plan &amp; exact
                        PKR quote
                      </p>
                    </div>
                  </div>

                  <div className="lg:col-span-6 flex flex-col justify-between gap-2.5">
                    {heroBroken ? (
                      <div className="w-full h-full min-h-[320px] rounded-xl bg-gradient-to-br from-[#EEF1F4] to-slate-200 border border-slate-200 flex items-center justify-center p-8">
                        <div className="text-center space-y-2">
                          <div className="font-display text-2xl font-semibold text-slate-800">
                            {clinicSettings.clinicName}
                          </div>
                          <p className="text-sm text-slate-600">{clinicSettings.frontDeskHours}</p>
                        </div>
                      </div>
                    ) : (
                      <img
                        src="/src/assets/images/hero_smile_reveal_perfected_1797760529111.jpg"
                        alt="Patient smiling with relief while seeing her natural fixed teeth for the first time inside the sunlit consultation lounge"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroBroken(true)}
                        className="w-full h-full min-h-[300px] lg:max-h-[430px] object-cover object-center rounded-xl border border-slate-200"
                      />
                    )}
                    <p className="text-xs text-slate-500 text-right">
                      Smile reveal moment · Illustrative patient transformation photo
                    </p>
                  </div>
                </div>

                {/* 4-Column Clinical Proof Strip */}
                <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {CLINICAL_PROOF_METRICS.map((kpi) => (
                    <div key={kpi.label}>
                      <div className="font-display text-2xl font-bold tracking-tight text-slate-900 font-mono-tabular">
                        {kpi.value}
                      </div>
                      <div className="text-sm font-semibold text-[#0F4C5C] mt-1">{kpi.label}</div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{kpi.detail}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Doctor Video Section — Directly Below Hero for Immediate Trust & Conversion */}
              <section
                id="doctor-video"
                className="scroll-mt-20 max-w-[1200px] mx-auto px-6 py-8 md:py-10 border-t border-slate-200"
              >
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
                  <div className="space-y-1.5">
                    <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
                      Meet Dr. M Younis
                    </h2>
                    <p className="text-sm text-slate-600 max-w-2xl">
                      How basal implants deliver fixed teeth in 3–7 days for suitable patients and
                      often avoid grafts and sinus lifts.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo({ page: 'doctor' })}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F4C5C] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Read Full Doctor Profile
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <DoctorVideoSection
                  clinicSettings={clinicSettings}
                  onSelectService={(id) => navigateTo({ page: 'service', serviceId: id })}
                  onBookAssessment={() =>
                    jumpToBooking({
                      serviceId: 'corticobasal-consultation',
                      dentistId: 'dr-younas-baloch',
                    })
                  }
                />
              </section>

              {/* Verified Patient Video Reviews Carousel — Directly Below Doctor Video */}
              <PatientVideoReviewCarousel
                clinicSettings={clinicSettings}
                refreshKey={route.page}
                onBookService={(serviceId) => jumpToBooking({ serviceId })}
              />

              {/* Real Before & After Photo Cases */}
              <CasesAndTestimonialsSection
                clinicSettings={clinicSettings}
                compactHome
                onSelectService={(id) => navigateTo({ page: 'service', serviceId: id })}
                onBookCaseService={(serviceId) => jumpToBooking({ serviceId })}
              />

              {/* Objection-Handling Comparison + Grand Slam Offer Stack & Guarantee */}
              <RoadmapOfferSection
                onSeeOpenSlots={() => jumpToBooking({ serviceId: 'corticobasal-consultation' })}
                onOpenXrayCheck={() => openWhatsAppWidget('xray')}
                onViewAllServices={() => navigateTo({ page: 'services' })}
              />

              {/* Compact Clinic Visit, Hours & Quick Booking Strip */}
              <section className="max-w-[1200px] mx-auto px-6 py-8 md:py-10 border-t border-slate-200">
                <div className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-2">
                    <div className="text-xs font-medium text-[#0F4C5C]">
                      Gulzar-e-Quaid, Rawalpindi · Open Mon – Sat
                    </div>
                    <h2 className="font-display text-xl md:text-2xl font-bold tracking-tight text-slate-900">
                      Visit {clinicSettings.clinicName}
                    </h2>
                    <p className="text-sm text-slate-600 font-mono-tabular">
                      {clinicSettings.frontDeskHours} · WhatsApp {clinicSettings.displayPhone}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => jumpToBooking()}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap"
                    >
                      See Open Slots
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openWhatsAppWidget()}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#15803D] bg-[#EEF1F4] hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      Ask on WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo({ page: 'visit' })}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-800 bg-[#EEF1F4] hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                    >
                      Location, Sterilization &amp; FAQs
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo({ page: 'services' })}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-800 bg-[#EEF1F4] hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                    >
                      All Services
                    </button>
                    {clinicSettings.googleMapsUrl?.trim() && (
                      <a
                        href={clinicSettings.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-800 bg-[#EEF1F4] hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                      >
                        Google Maps Pin
                      </a>
                    )}
                  </div>
                </div>
              </section>
            </>
          )}
        </main>

        {/* Quiet Footer with discreet Staff-Only Portal link */}
        <footer
          className={`border-t border-slate-200 bg-white md:pb-24 ${
            showMobileBottomBar ? 'pb-28' : 'pb-10'
          }`}
        >
          <div className="max-w-[1200px] mx-auto px-6 pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
            <div>
              <span className="font-semibold text-slate-900">{clinicSettings.clinicName}</span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span>{clinicSettings.frontDeskHours}</span>
            </div>
            <div className="flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={() => navigateTo({ page: 'doctor' })}
                className="hover:text-slate-900 transition-colors"
              >
                Dr. M. Younis
              </button>
              <button
                type="button"
                onClick={() => navigateTo({ page: 'services' })}
                className="hover:text-slate-900 transition-colors"
              >
                All Services
              </button>
              <button
                type="button"
                onClick={() => navigateTo({ page: 'visit' })}
                className="hover:text-slate-900 transition-colors"
              >
                Visit &amp; FAQ
              </button>
              <a
                href={clinicSettings.instagramProfileUrl?.trim() || 'https://www.instagram.com/'}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-900 transition-colors"
              >
                Instagram
              </a>
              <a
                href={clinicSettings.facebookPageUrl?.trim() || 'https://www.facebook.com/'}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-900 transition-colors"
              >
                Facebook
              </a>
              <a
                href={`https://wa.me/${toWhatsAppNumber(clinicSettings.whatsappNumber) || DEFAULT_CLINIC_SETTINGS.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-900 transition-colors"
              >
                WhatsApp Front Desk ({clinicSettings.displayPhone})
              </a>
              <button
                type="button"
                onClick={() => navigateTo({ page: 'staff' })}
                className="hover:text-slate-900 transition-colors"
              >
                Staff Portal
              </button>
            </div>
          </div>
        </footer>

        {/* Mobile Quick-Answer FAQ Sheet (opened from mobile menu drawer) */}
        <MobileFaqDrawer
          clinicSettings={clinicSettings}
          isOpen={faqDrawerOpen}
          onOpenChange={setFaqDrawerOpen}
          bottomBarVisible={showMobileBottomBar}
          onBookAssessment={() => jumpToBooking({ serviceId: 'corticobasal-consultation' })}
        />

        {/* Interactive WhatsApp Query Widget (Desktop floating launcher + Mobile bottom-bar sheet) */}
        <WhatsAppChatWidget
          clinicSettings={clinicSettings}
          isOpen={whatsappChatOpen}
          presetRequest={whatsappPreset}
          bottomBarVisible={showMobileBottomBar}
          onOpenChange={(open) => {
            if (open) {
              setMobileMenuOpen(false);
              setFaqDrawerOpen(false);
            }
            setWhatsappChatOpen(open);
          }}
        />

        {/* Sticky Mobile WhatsApp & Book Bar (hidden on booking and staff pages) */}
        {showMobileBottomBar && (
          <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-sm border-t border-slate-200 px-4 py-3 shadow-[0_-4px_16px_rgba(15,23,42,0.08)]">
            <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
              <button
                type="button"
                aria-expanded={whatsappChatOpen}
                aria-controls="whatsapp-chat-panel"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setFaqDrawerOpen(false);
                  setWhatsappChatOpen((open) => !open);
                }}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                {whatsappChatOpen ? 'Close Chat' : 'WhatsApp'}
              </button>
              <button
                type="button"
                onClick={() => jumpToBooking()}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap"
              >
                Book Visit
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
