import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, MessageCircle } from 'lucide-react';
import {
  CLINIC_DENTISTS,
  CLINIC_SERVICES,
  CLINICAL_PROOF_METRICS,
  DEFAULT_CLINIC_SETTINGS,
  DOCTOR_PROFILE,
  toWhatsAppNumber,
} from '../data/clinicData';
import type { ClinicWhatsAppSettings } from '../types/booking';
import { DoctorVideoSection } from './DoctorVideoSection';

interface DoctorIntroPageProps {
  clinicSettings: ClinicWhatsAppSettings;
  onBackHome: () => void;
  onSelectServicePage: (serviceId: string) => void;
  onBookWithDrYounas: (serviceId?: string) => void;
}

export const DoctorIntroPage: React.FC<DoctorIntroPageProps> = ({
  clinicSettings,
  onBackHome,
  onSelectServicePage,
  onBookWithDrYounas,
}) => {
  const [portraitBroken, setPortraitBroken] = useState(false);
  const drServices = CLINIC_SERVICES.filter((s) =>
    s.eligibleDentistIds.includes('dr-younas-baloch')
  );
  const drProfileDentist = CLINIC_DENTISTS.find((d) => d.id === 'dr-younas-baloch');

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-10 md:py-14 space-y-14">
      {/* Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <button
            type="button"
            onClick={onBackHome}
            className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors"
          >
            Home
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-slate-900 font-medium">{DOCTOR_PROFILE.name}</span>
        </div>

        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Clinic Home
        </button>
      </div>

      {/* Doctor Profile Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-8 flex flex-col justify-between gap-6">
            {drProfileDentist?.portraitUrl && !portraitBroken ? (
              <img
                src={drProfileDentist.portraitUrl}
                alt={`${DOCTOR_PROFILE.name}, Principal Dental Surgeon`}
                referrerPolicy="no-referrer"
                onError={() => setPortraitBroken(true)}
                className="w-32 h-32 rounded-xl object-cover object-top bg-slate-100 border border-slate-200"
              />
            ) : (
              <div className="w-24 h-24 rounded-xl bg-[#0F4C5C] text-white flex items-center justify-center font-display text-3xl font-bold tracking-tight">
                MY
              </div>
            )}

            <div className="space-y-2">
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                {DOCTOR_PROFILE.name}
              </h1>
              <p className="text-xs text-slate-600 leading-relaxed">
                {DOCTOR_PROFILE.credentials}
              </p>
            </div>

            <dl className="space-y-3 border-t border-slate-200 pt-4 text-xs">
              <div>
                <dt className="text-slate-500">Clinical Experience</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">
                  {DOCTOR_PROFILE.experienceYears}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Practice Structure</dt>
                <dd className="font-semibold text-slate-900 mt-0.5">
                  {DOCTOR_PROFILE.teamSummary}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Consultation Schedule</dt>
                <dd className="font-semibold text-slate-900 font-mono-tabular mt-0.5">
                  {clinicSettings.frontDeskHours}
                </dd>
              </div>
            </dl>

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => onBookWithDrYounas('corticobasal-consultation')}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap"
              >
                <ArrowRight className="w-4 h-4" />
                Book with Dr. M. Younis
              </button>

              <a
                href={`https://wa.me/${toWhatsAppNumber(clinicSettings.whatsappNumber) || DEFAULT_CLINIC_SETTINGS.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-slate-700 bg-[#EEF1F4] hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#15803D]" />
                Message Clinic Front Desk
              </a>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-8">
          <div className="space-y-4">
            <div className="text-xs font-medium text-[#0F4C5C]">
              Surgeon Introduction & Clinical Philosophy
            </div>
            <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-slate-900 text-balance">
              {DOCTOR_PROFILE.headline}
            </h2>
            <div className="space-y-4 text-base text-slate-600 leading-relaxed max-w-2xl">
              {DOCTOR_PROFILE.biography.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 border-t border-b border-slate-200 py-6">
            {CLINICAL_PROOF_METRICS.map((item) => (
              <div key={item.label}>
                <div className="font-display text-xl font-bold text-slate-900 font-mono-tabular">
                  {item.value}
                </div>
                <div className="text-xs font-medium text-[#0F4C5C] mt-1">{item.label}</div>
              </div>
            ))}
          </div>

          <div className="space-y-4">
            <h3 className="font-display text-xl font-semibold text-slate-900">
              Core Surgical & Restorative Areas
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {DOCTOR_PROFILE.clinicalFocusAreas.map((area) => (
                <div
                  key={area.title}
                  className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5"
                >
                  <div className="text-sm font-semibold text-slate-900">{area.title}</div>
                  <p className="text-xs text-slate-600 leading-relaxed">{area.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Dedicated Doctor Video Section */}
      <section className="space-y-5 border-t border-slate-200 pt-12">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
            Video Introduction & Clinical Briefings
          </h2>
          <p className="text-sm text-slate-600 max-w-2xl">
            Watch Dr. M. Younis explain minimally invasive corticobasal implants, fixed braces for
            malaligned teeth, and how fixed teeth are delivered in 3 to 7 days.
          </p>
        </div>

        <DoctorVideoSection
          clinicSettings={clinicSettings}
          onSelectService={onSelectServicePage}
          onBookAssessment={() => onBookWithDrYounas('corticobasal-consultation')}
        />
      </section>

      {/* Treatments Led by Dr. M. Younis */}
      <section className="space-y-5 border-t border-slate-200 pt-12">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Procedures Performed by Dr. M. Younis
          </h2>
          <p className="text-sm text-slate-600">
            Explore any service guide or jump directly to booking an open time slot.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {drServices.map((service) => (
            <div
              key={service.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="text-xs text-slate-500">
                  {service.category} ·{' '}
                  <span className="font-mono-tabular">{service.durationMinutes} min</span>
                </div>
                <div className="text-sm font-semibold text-slate-900 truncate">
                  {service.name}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onSelectServicePage(service.id)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-[#EEF1F4] hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  Guide
                </button>
                <button
                  type="button"
                  onClick={() => onBookWithDrYounas(service.id)}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap"
                >
                  Book
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
