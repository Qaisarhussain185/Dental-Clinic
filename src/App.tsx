import { useEffect, useMemo, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { ArrowLeft, ArrowRight, Lock } from 'lucide-react';
import {
  db,
  subscribeToAuth,
  testFirestoreConnection,
} from './firebase';
import {
  CLINIC_DENTISTS,
  CLINIC_SERVICES,
  CLINICAL_PROOF_METRICS,
  CORTICOBASAL_COMPARISON,
  DEFAULT_CLINIC_SETTINGS,
  SERVICE_CATEGORIES,
} from './data/clinicData';
import type { ClinicWhatsAppSettings, ServiceCategory } from './types/booking';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppointmentBookingSystem } from './components/AppointmentBookingSystem';
import { FrontDeskDiary } from './components/FrontDeskDiary';
import { ServiceDetailPage } from './components/ServiceDetailPage';
import { DoctorIntroPage } from './components/DoctorIntroPage';
import { DoctorVideoSection } from './components/DoctorVideoSection';
import { CasesAndTestimonialsSection } from './components/CasesAndTestimonialsSection';
import { ClinicTrustAndVisitSections } from './components/ClinicTrustAndVisitSections';

type AppRoute =
  | { page: 'home' }
  | { page: 'services' }
  | { page: 'service'; serviceId: string }
  | { page: 'doctor' }
  | { page: 'staff' };

function parseHashRoute(): AppRoute {
  const raw = window.location.hash.replace(/^#/, '');
  if (raw === '/staff' || raw === 'staff-portal') {
    return { page: 'staff' };
  }
  if (raw === '/doctor' || raw === 'doctor') {
    return { page: 'doctor' };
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
  const [brokenClinicians, setBrokenClinicians] = useState<Record<string, boolean>>({});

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
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    let active = true;
    async function loadClinicSettings() {
      try {
        const snap = await getDoc(doc(db, 'clinicSettings', 'whatsapp'));
        if (active && snap.exists()) {
          const data = snap.data();
          const rawWa = String(data.whatsappNumber ?? '').trim();
          const rawDisplay = String(data.displayPhone ?? '').trim();
          const rawName = String(data.clinicName ?? '').trim();
          const rawHours = String(data.frontDeskHours ?? '').trim();

          setClinicSettings({
            whatsappNumber:
              !rawWa || rawWa === '923001234567'
                ? DEFAULT_CLINIC_SETTINGS.whatsappNumber
                : rawWa,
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
            instagramHandle: data.instagramHandle
              ? String(data.instagramHandle)
              : DEFAULT_CLINIC_SETTINGS.instagramHandle,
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
    let hash = '#/';
    if (nextRoute.page === 'services') hash = '#/services';
    if (nextRoute.page === 'service') hash = `#/service/${nextRoute.serviceId}`;
    if (nextRoute.page === 'doctor') hash = '#/doctor';
    if (nextRoute.page === 'staff') hash = '#/staff';

    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
    setRoute(nextRoute);

    if (scrollTargetId) {
      requestAnimationFrame(() => {
        const el = document.getElementById(scrollTargetId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const jumpToBooking = (options?: { serviceId?: string; dentistId?: string }) => {
    if (options?.serviceId) setPreselectedServiceId(options.serviceId);
    if (options?.dentistId) setPreselectedDentistId(options.dentistId);
    navigateTo({ page: 'home' }, 'booking-system');
  };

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
        {/* Public Top Bar Contract: 3 clean zones separated by gap-8 */}
        <header className="sticky top-0 z-30 bg-[#F8F9FA]/95 backdrop-blur-sm border-b border-slate-200">
          <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => navigateTo({ page: 'home' })}
              className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left"
            >
              Family Dental Clinic
            </button>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              <button
                type="button"
                onClick={() => navigateTo({ page: 'services' })}
                className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                  route.page === 'services' || route.page === 'service'
                    ? 'text-slate-900 underline'
                    : ''
                }`}
              >
                Services
              </button>
              <button
                type="button"
                onClick={() => navigateTo({ page: 'doctor' })}
                className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                  route.page === 'doctor' ? 'text-slate-900 underline' : ''
                }`}
              >
                Dr. M. Younis
              </button>
              <button
                type="button"
                onClick={() => navigateTo({ page: 'home' }, 'cases-testimonials')}
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Results &amp; Reviews
              </button>
              <button
                type="button"
                onClick={() => navigateTo({ page: 'home' }, 'sterilization-tech')}
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Sterilization
              </button>
              <button
                type="button"
                onClick={() => navigateTo({ page: 'home' }, 'first-visit-faq')}
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Visit &amp; FAQ
              </button>
            </nav>

            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => jumpToBooking()}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Book Consultation
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1">
          {route.page === 'doctor' ? (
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
            </section>
          ) : (
            <>
              {/* Hero Section Built Around Dr. M. Younis & Family Dental Clinic */}
              <section className="max-w-[1200px] mx-auto px-6 pt-10 pb-12 md:pt-14 md:pb-16">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                  <div className="lg:col-span-6 flex flex-col justify-between space-y-8 py-2">
                    <div className="space-y-5">
                      <p className="text-sm font-medium text-[#0F4C5C]">
                        {clinicSettings.clinicName} · Gulzar-e-Quaid, Rawalpindi
                      </p>
                      <h1 className="font-display text-[clamp(2.1rem,3.8vw,3.35rem)] leading-[1.08] font-bold tracking-tight text-slate-900 text-balance">
                        Fixed teeth in 3–7 days without surgery or bone grafting.
                      </h1>
                      <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                        Led by Dr. M. Younis (25 years in clinical dentistry), Pakistan’s pioneer
                        in corticobasal implantology restores fixed implant teeth without surgical
                        cuts, bone grafting, sinus lifting, or ridge splitting—alongside fixed
                        braces for malaligned teeth.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() =>
                          jumpToBooking({ serviceId: 'corticobasal-consultation' })
                        }
                        className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        Book Implant Assessment
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTo({ page: 'doctor' })}
                        className="inline-flex items-center gap-2 px-4 py-3.5 text-sm font-medium text-slate-800 hover:text-slate-900 underline underline-offset-4 whitespace-nowrap shrink-0"
                      >
                        Meet Dr. M. Younis
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-6">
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
                        src="/src/assets/images/hero_dental_studio_1797590281013.jpg"
                        alt="Family Dental Clinic & International Basal Implants Center consultation suite"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroBroken(true)}
                        className="w-full h-full min-h-[300px] lg:max-h-[440px] object-cover rounded-xl border border-slate-200"
                      />
                    )}
                  </div>
                </div>

                {/* 4-Column Clinical Proof Strip */}
                <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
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

              {/* Corticobasal Immediate-Load Method vs Traditional Implants */}
              <section
                id="cortical-method"
                className="max-w-[1200px] mx-auto px-6 py-12 border-t border-slate-200"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <div className="lg:col-span-4 space-y-3">
                    <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                      Why Bone Grafting Is Often Unnecessary
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Even in severe jawbone atrophy or after 10+ years of denture wear, 99% of
                      patients still have dense basal cortical bone available for immediate-load
                      fixed bridges.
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

              {/* Public Online Appointment Booking Section */}
              <section
                id="booking-system"
                className="max-w-[1200px] mx-auto px-6 py-10 md:py-14 border-t border-slate-200"
              >
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                  <div className="space-y-2">
                    <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
                      Book Your Consultation or Treatment Visit
                    </h2>
                    <p className="text-sm text-slate-600 max-w-2xl">
                      Select your service, clinician, and open slot. Your reservation generates a
                      one-tap WhatsApp summary for our front desk diary.
                    </p>
                  </div>
                  <div className="text-xs text-slate-600 font-mono-tabular">
                    {clinicSettings.frontDeskHours} · {clinicSettings.displayPhone}
                  </div>
                </div>

                <AppointmentBookingSystem
                  clinicSettings={clinicSettings}
                  preselectedServiceId={preselectedServiceId}
                  preselectedDentistId={preselectedDentistId}
                />
              </section>

              {/* Treatments Overview Linking to Dedicated Service Pages */}
              <section
                id="treatments"
                className="max-w-[1200px] mx-auto px-6 py-12 border-t border-slate-200"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-4 space-y-4">
                    <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                      Clinical & Smile Services
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Detailed treatment pages covering 3–7 day cortical implants, failed implant
                      rescue, fixed braces, clear dental aligners, Hollywood Smile veneers, and
                      restorative care.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigateTo({ page: 'services' })}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F4C5C] hover:underline underline-offset-4"
                    >
                      Open All Service Pages
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="lg:col-span-8 divide-y divide-slate-200 border-t border-b border-slate-200">
                    {CLINIC_SERVICES.map((service, index) => (
                      <div
                        key={service.id}
                        className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="text-xs text-slate-500">
                            {service.category} ·{' '}
                            <span className="font-mono-tabular">{service.durationMinutes} min</span>{' '}
                            · {service.feeEstimate}
                          </div>
                          <button
                            type="button"
                            onClick={() => navigateTo({ page: 'service', serviceId: service.id })}
                            className="text-left text-base font-semibold text-slate-900 hover:text-[#0F4C5C] transition-colors"
                          >
                            {String(index + 1).padStart(2, '0')}. {service.name}
                          </button>
                          <p className="text-sm text-slate-600 max-w-xl">{service.summary}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                          <button
                            type="button"
                            onClick={() => navigateTo({ page: 'service', serviceId: service.id })}
                            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-[#EEF1F4] hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                          >
                            Service Guide
                          </button>
                          <button
                            type="button"
                            onClick={() => jumpToBooking({ serviceId: service.id })}
                            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap"
                          >
                            Book
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* Doctor Video Section */}
              <section
                id="doctor-video"
                className="max-w-[1200px] mx-auto px-6 py-12 border-t border-slate-200"
              >
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                  <div className="space-y-2">
                    <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
                      Video Briefing with Dr. M. Younis
                    </h2>
                    <p className="text-sm text-slate-600 max-w-2xl">
                      Watch Dr. M. Younis explain how minimally invasive basal implants deliver
                      fixed teeth in 3–7 days without surgical cuts, bone grafting, sinus lifts, or
                      ridge splitting.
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

              {/* Clinicians & Surgical Standards */}
              <section
                id="clinicians"
                className="max-w-[1200px] mx-auto px-6 py-12 border-t border-slate-200"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <div className="lg:col-span-5 space-y-4">
                    <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                      Surgical Leadership &amp; Clinical Team
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Led by Dr. M. Younis—pioneer of corticobasal implantology in Pakistan with 25
                      years in clinical dentistry and thousands of satisfied patients—supported by
                      an associate dental surgeon and dedicated front-desk staff.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigateTo({ page: 'doctor' })}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F4C5C] hover:underline underline-offset-4"
                    >
                      Open Dr. M. Younis’s Introduction Page
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <div className="border-t border-slate-200 pt-4 space-y-2 text-xs text-slate-600">
                      <div className="font-semibold text-slate-900">
                        Minimally Invasive Philosophy &amp; Diagnostics
                      </div>
                      <p>
                        Class-B vacuum autoclave sterilization, low-dose digital radiographic
                        mapping, and flapless cortical anchorage for 3–7 day fixed bridge loading.
                      </p>
                    </div>
                  </div>

                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {CLINIC_DENTISTS.map((dentist) => {
                      const showFallback = !dentist.portraitUrl || brokenClinicians[dentist.id];
                      return (
                        <div
                          key={dentist.id}
                          className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
                        >
                          <div className="space-y-4">
                            {showFallback ? (
                              <div className="w-16 h-16 rounded-xl bg-[#0F4C5C] text-white flex flex-col items-center justify-center">
                                <span className="font-display text-xl font-bold tracking-tight">
                                  {dentist.initials}
                                </span>
                              </div>
                            ) : (
                              <img
                                src={dentist.portraitUrl}
                                alt={`${dentist.name}, ${dentist.role}`}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setBrokenClinicians((prev) => ({ ...prev, [dentist.id]: true }))
                                }
                                className="w-16 h-16 rounded-xl object-cover bg-slate-100"
                              />
                            )}

                            <div className="space-y-1">
                              <h3 className="text-lg font-semibold text-slate-900">
                                {dentist.name}
                              </h3>
                              <div className="text-xs text-slate-500">
                                {dentist.credentials} · {dentist.experienceLabel}
                              </div>
                              <p className="text-sm text-slate-600 leading-relaxed pt-1">
                                {dentist.bio}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => jumpToBooking({ dentistId: dentist.id })}
                            className="w-full px-4 py-2.5 text-xs font-semibold text-slate-900 bg-[#EEF1F4] hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                          >
                            Book with {dentist.name}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Before & After Clinical Case Gallery & Instagram Patient Video Testimonials */}
              <CasesAndTestimonialsSection
                clinicSettings={clinicSettings}
                onSelectService={(id) => navigateTo({ page: 'service', serviceId: id })}
                onBookCaseService={(serviceId) => jumpToBooking({ serviceId })}
              />

              {/* Sterilization Showcase, Location & Directions, First-Visit Guide & Clinic-Wide FAQs */}
              <ClinicTrustAndVisitSections
                clinicSettings={clinicSettings}
                onBookConsultation={() =>
                  jumpToBooking({ serviceId: 'corticobasal-consultation' })
                }
              />
            </>
          )}
        </main>

        {/* Quiet Footer with discreet Staff-Only Portal link */}
        <footer className="border-t border-slate-200 bg-white mt-8">
          <div className="max-w-[1200px] mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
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
                href={`https://wa.me/${clinicSettings.whatsappNumber}`}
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
      </div>
    </ErrorBoundary>
  );
}
