import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Clock, MessageCircle } from 'lucide-react';
import {
  CLINIC_DENTISTS,
  CLINIC_SERVICES,
  DEFAULT_CLINIC_SETTINGS,
  toWhatsAppNumber,
} from '../data/clinicData';
import type { ClinicWhatsAppSettings, DentalService } from '../types/booking';

interface ServiceDetailPageProps {
  service: DentalService;
  clinicSettings: ClinicWhatsAppSettings;
  onBackHome: () => void;
  onViewAllServices: () => void;
  onSelectServicePage: (serviceId: string) => void;
  onBookService: (serviceId: string, dentistId?: string) => void;
}

export const ServiceDetailPage: React.FC<ServiceDetailPageProps> = ({
  service,
  clinicSettings,
  onBackHome,
  onViewAllServices,
  onSelectServicePage,
  onBookService,
}) => {
  const [brokenPortraits, setBrokenPortraits] = useState<Record<string, boolean>>({});

  const eligibleDentists = CLINIC_DENTISTS.filter((d) =>
    service.eligibleDentistIds.includes(d.id)
  );
  const otherServices = CLINIC_SERVICES.filter((s) => s.id !== service.id);

  const serviceWhatsAppUrl = `https://wa.me/${toWhatsAppNumber(clinicSettings.whatsappNumber) || DEFAULT_CLINIC_SETTINGS.whatsappNumber}?text=${encodeURIComponent(
    `Hello ${clinicSettings.clinicName}, I have a question about ${service.name}.`
  )}`;

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-10 md:py-14 space-y-12">
      {/* Breadcrumb & Back Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <button
            type="button"
            onClick={onBackHome}
            className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors"
          >
            Home
          </button>
          <span aria-hidden="true">/</span>
          <button
            type="button"
            onClick={onViewAllServices}
            className="hover:text-slate-900 underline-offset-4 hover:underline transition-colors"
          >
            Services
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-slate-900 font-medium">{service.name}</span>
        </div>

        <button
          type="button"
          onClick={onViewAllServices}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All Dental Services
        </button>
      </div>

      {/* Main Service Content & Booking Action Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <div className="lg:col-span-8 space-y-10">
          {/* Header */}
          <div className="space-y-4">
            <div className="text-xs text-slate-500">
              <span>{service.category}</span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span className="font-mono-tabular">{service.durationMinutes} min appointment</span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span>{service.feeEstimate}</span>
            </div>

            <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-slate-900 text-balance">
              {service.name}
            </h1>

            <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
              {service.overview}
            </p>
          </div>

          {/* Ideal For */}
          <div className="border-t border-slate-200 pt-8 space-y-4">
            <h2 className="font-display text-xl font-semibold text-slate-900">
              When to Book This Treatment
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-700 list-disc pl-5">
              {service.idealFor.map((item) => (
                <li key={item} className="leading-relaxed">
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Clinical Steps */}
          <div className="border-t border-slate-200 pt-8 space-y-5">
            <h2 className="font-display text-xl font-semibold text-slate-900">
              What Happens During Your Visit
            </h2>
            <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
              {service.steps.map((step, index) => (
                <div key={step.title} className="py-4 flex flex-col sm:flex-row gap-2 sm:gap-6">
                  <div className="font-mono-tabular text-xs font-semibold text-[#0F4C5C] sm:w-12 shrink-0 pt-0.5">
                    {String(index + 1).padStart(2, '0')}.
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-slate-900">{step.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{step.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Preparation & Aftercare */}
          <div className="border-t border-slate-200 pt-8 space-y-3">
            <h2 className="font-display text-xl font-semibold text-slate-900">
              Preparation & Aftercare
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">{service.aftercare}</p>
          </div>

          {/* FAQs */}
          <div className="border-t border-slate-200 pt-8 space-y-5">
            <h2 className="font-display text-xl font-semibold text-slate-900">
              Common Questions
            </h2>
            <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
              {service.faqs.map((faq) => (
                <div key={faq.question} className="py-4 space-y-1.5">
                  <h3 className="text-sm font-semibold text-slate-900">{faq.question}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Sticky Booking & Clinician Rail */}
        <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="space-y-1 border-b border-slate-200 pb-4">
              <div className="text-xs text-slate-500">{service.feeEstimate}</div>
              <div className="text-lg font-semibold text-slate-900">Schedule This Visit</div>
              <div className="flex items-center gap-2 text-xs text-slate-600 font-mono-tabular pt-1">
                <Clock className="w-3.5 h-3.5 text-[#0F4C5C]" />
                <span>{service.durationMinutes} minutes · {clinicSettings.frontDeskHours}</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-medium text-slate-700">
                Available Clinicians for This Service
              </div>
              <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
                {eligibleDentists.map((dentist) => {
                  const showFallback = !dentist.portraitUrl || brokenPortraits[dentist.id];
                  return (
                    <div
                      key={dentist.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {showFallback ? (
                          <div className="w-10 h-10 rounded-lg bg-[#0F4C5C] text-white flex items-center justify-center font-display text-xs font-semibold shrink-0">
                            {dentist.initials}
                          </div>
                        ) : (
                          <img
                            src={dentist.portraitUrl}
                            alt={dentist.name}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setBrokenPortraits((prev) => ({ ...prev, [dentist.id]: true }))
                            }
                            className="w-10 h-10 rounded-lg object-cover bg-slate-100 shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 truncate">
                            {dentist.name}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {dentist.credentials} · {dentist.workingDaysLabel}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onBookService(service.id, dentist.id)}
                        className="px-2.5 py-1.5 text-xs font-medium text-[#0F4C5C] bg-[#EEF1F4] hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                      >
                        Select
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => onBookService(service.id)}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap"
              >
                Book Appointment
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href={serviceWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-slate-700 bg-[#EEF1F4] hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#15803D]" />
                Ask Front Desk on WhatsApp
              </a>
            </div>
          </div>

          {/* Other Services Navigation */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">Other Dental Services</h3>
            <div className="divide-y divide-slate-200">
              {otherServices.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectServicePage(item.id)}
                  className="w-full text-left py-2.5 flex items-center justify-between gap-2 text-xs text-slate-700 hover:text-[#0F4C5C] transition-colors"
                >
                  <span className="truncate">{item.name}</span>
                  <span className="font-mono-tabular text-slate-400 shrink-0">
                    {item.durationMinutes}m
                  </span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
