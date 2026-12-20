import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Clock,
  ExternalLink,
  Facebook,
  Instagram,
  MapPin,
  MessageCircle,
  Navigation,
  ShieldCheck,
} from 'lucide-react';
import {
  CLINIC_GPS_COORDINATES,
  CLINIC_LANDLINE,
  CLINIC_WIDE_FAQS,
  DEFAULT_CLINIC_SETTINGS,
  FIRST_VISIT_GUIDE_STEPS,
  STERILIZATION_EQUIPMENT_SHOWCASE,
  toWhatsAppNumber,
} from '../data/clinicData';
import type { ClinicFaqEntry, ClinicWhatsAppSettings } from '../types/booking';

interface ClinicTrustAndVisitSectionsProps {
  clinicSettings: ClinicWhatsAppSettings;
  onBookConsultation: () => void;
}

type FaqFilter = 'All' | ClinicFaqEntry['category'];

const FAQ_CATEGORIES: FaqFilter[] = [
  'All',
  'Implants & Bone Loss',
  'First Visit & Scans',
  'Safety & Comfort',
  'Fees & Follow-Up',
];

export const ClinicTrustAndVisitSections: React.FC<ClinicTrustAndVisitSectionsProps> = ({
  clinicSettings,
  onBookConsultation,
}) => {
  const [sterileBroken, setSterileBroken] = useState(false);
  const [operatoryBroken, setOperatoryBroken] = useState(false);
  const [faqCategory, setFaqCategory] = useState<FaqFilter>('All');
  const [openFaqQuestion, setOpenFaqQuestion] = useState<string>(CLINIC_WIDE_FAQS[0].question);

  const filteredFaqs = useMemo(() => {
    if (faqCategory === 'All') return CLINIC_WIDE_FAQS;
    return CLINIC_WIDE_FAQS.filter((f) => f.category === faqCategory);
  }, [faqCategory]);

  const hasAddress = Boolean(clinicSettings.clinicAddress?.trim());
  const hasLandmarks = Boolean(clinicSettings.clinicLandmarks?.trim());
  const hasMapsUrl = Boolean(clinicSettings.googleMapsUrl?.trim());

  const clinicWaNumber =
    toWhatsAppNumber(clinicSettings.whatsappNumber) || DEFAULT_CLINIC_SETTINGS.whatsappNumber;

  const whatsappLocationHref = `https://wa.me/${clinicWaNumber}?text=${encodeURIComponent(
    `Assalam-o-Alaikum, please share the exact Google Maps pin location and nearby landmarks for ${clinicSettings.clinicName}.`
  )}`;

  const whatsappOpgHref = `https://wa.me/${clinicWaNumber}?text=${encodeURIComponent(
    `Assalam-o-Alaikum, I would like to share my OPG X-ray photo / ask a first-visit question before booking at ${clinicSettings.clinicName}.`
  )}`;

  return (
    <>
      {/* Sterilization & Modern Equipment Showcase */}
      <section
        id="sterilization-tech"
        className="max-w-[1200px] mx-auto px-6 py-12 md:py-16 border-t border-slate-200 space-y-10"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-medium text-[#0F4C5C]">
              International Infection Control &amp; Surgical Diagnostics
            </div>
            <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
              Sterilization &amp; Modern Clinical Equipment
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Immediate-load basal implantology demands hospital-grade asepsis and calibrated bone
              diagnostics. Every instrument tray is vacuum-autoclaved and unsealed strictly at
              chairside.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 shrink-0">
            <ShieldCheck className="w-4 h-4 text-[#0F4C5C]" />
            <span>Class-B Vacuum Sterilization Protocol</span>
          </div>
        </div>

        {/* Two Architectural Clinical Environment Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="aspect-video bg-slate-100 border-b border-slate-200 overflow-hidden">
              {sterileBroken ? (
                <div className="w-full h-full bg-gradient-to-br from-[#EEF1F4] to-slate-200 flex items-center justify-center p-6 text-center">
                  <div className="space-y-1">
                    <div className="font-display text-lg font-semibold text-slate-900">
                      Dedicated Class-B Sterilization Bay
                    </div>
                    <p className="text-xs text-slate-600">
                      Ultrasonic bath, heat-sealed pouches &amp; EN 13060 autoclave verification
                    </p>
                  </div>
                </div>
              ) : (
                <img
                  src="/src/assets/images/clinic_sterilization_suite_1797597240736.jpg"
                  alt="Dental sterilization bay with Class-B vacuum autoclave and heat-sealed surgical pouches"
                  referrerPolicy="no-referrer"
                  onError={() => setSterileBroken(true)}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="p-6 space-y-1.5">
              <div className="text-xs text-slate-500">Central Sterilization Room · Pouch Traceability</div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Dedicated Sterilization Bay &amp; Sealed Instrument Trays
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Instruments travel through cold enzymatic disinfection, ultrasonic cleaning, sealed
                pouch packaging, and Class-B vacuum autoclaving before entering any treatment room.
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="aspect-video bg-slate-100 border-b border-slate-200 overflow-hidden">
              {operatoryBroken ? (
                <div className="w-full h-full bg-gradient-to-br from-[#EEF1F4] to-slate-200 flex items-center justify-center p-6 text-center">
                  <div className="space-y-1">
                    <div className="font-display text-lg font-semibold text-slate-900">
                      3D Cortical Imaging &amp; Implant Operatory
                    </div>
                    <p className="text-xs text-slate-600">
                      Digital OPG &amp; CBCT assessment for immediate-load basal placement
                    </p>
                  </div>
                </div>
              ) : (
                <img
                  src="/src/assets/images/clinic_cbct_operatory_1797597241800.jpg"
                  alt="Modern dental implant surgical operatory with 3D CBCT radiographic workstation"
                  referrerPolicy="no-referrer"
                  onError={() => setOperatoryBroken(true)}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="p-6 space-y-1.5">
              <div className="text-xs text-slate-500">Implantology Suite · 3D Bone Analysis</div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Digital Cortical Bone Mapping &amp; Surgical Operatory
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Panoramic and 3D bone volume diagnostics let Dr. M. Younis plan dense cortical
                anchorage carefully—often avoiding grafts and sinus lifts in suitable patients.
              </p>
            </div>
          </div>
        </div>

        {/* 4 Clinical Technology & Sterilization Standards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {STERILIZATION_EQUIPMENT_SHOWCASE.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
                  <span>
                    {item.number}. {item.category}
                  </span>
                  <span className="font-mono-tabular text-slate-700">{item.standardLabel}</span>
                </div>
                <h3 className="font-display text-lg font-semibold text-slate-900">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.summary}</p>
              </div>
              <div className="pt-3 border-t border-slate-200 text-xs text-slate-700">
                <span className="font-semibold text-[#0F4C5C]">Patient benefit:</span>{' '}
                {item.patientBenefit}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Clinic Location, Landmarks & Directions */}
      <section
        id="clinic-location"
        className="max-w-[1200px] mx-auto px-6 py-12 md:py-16 border-t border-slate-200"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="text-xs font-medium text-[#0F4C5C]">
              Visiting the Clinic · Directions &amp; Access
            </div>
            <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
              Clinic Location, Landmarks &amp; Directions
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Visit Family Dental Clinic &amp; International Basal Implants Center in{' '}
              <span className="font-medium text-slate-900">Gulzar-e-Quaid, Rawalpindi</span>.
              Whether visiting locally or traveling from another city, our front desk coordinates
              timings and pin directions.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {hasMapsUrl && (
                <a
                  href={clinicSettings.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  Open Google Maps Pin
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <a
                href={whatsappLocationHref}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  hasMapsUrl
                    ? 'text-[#15803D] bg-[#EEF1F4] hover:bg-slate-200'
                    : 'text-white bg-[#15803D] hover:bg-[#166534]'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Ask Reception on WhatsApp
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 md:p-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <MapPin className="w-3.5 h-3.5 text-[#0F4C5C]" />
                  <span>Clinic Address &amp; Coordinates</span>
                </div>
                <p className="text-sm font-medium text-slate-900 leading-relaxed">
                  {hasAddress ? clinicSettings.clinicAddress : 'Gulzar-e-Quaid, Rawalpindi'}
                </p>
                <p className="text-xs text-slate-500 font-mono-tabular">
                  GPS Pin: {CLINIC_GPS_COORDINATES}
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <Clock className="w-3.5 h-3.5 text-[#0F4C5C]" />
                  <span>Working Hours &amp; Front Desk</span>
                </div>
                <p className="text-sm text-slate-600 font-mono-tabular">
                  {clinicSettings.frontDeskHours}
                </p>
                <p className="text-xs text-slate-600 font-mono-tabular">
                  WhatsApp: {clinicSettings.displayPhone} · Landline: {CLINIC_LANDLINE}
                </p>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5 grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-slate-600">
              <div className="space-y-1.5">
                <div className="font-semibold text-slate-900">
                  Directions, Landmarks &amp; Access
                </div>
                <p className="leading-relaxed">
                  {hasLandmarks
                    ? clinicSettings.clinicLandmarks
                    : 'Gulzar-e-Quaid, Rawalpindi. Call our front desk landline (051-5191754) or WhatsApp (0345-5151540) for turn-by-turn landmark guidance or senior arrival assistance.'}
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="font-semibold text-slate-900">
                  Out-of-City &amp; International Patient Planning
                </div>
                <p className="leading-relaxed">
                  Share your OPG scan via WhatsApp before traveling to Rawalpindi. Full-arch
                  corticobasal implant cases typically complete within 3 to 7 working days
                  (Mon–Sat, 11:00–21:00).
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* First-Visit Guide & Clinic-Wide FAQs */}
      <section
        id="first-visit-faq"
        className="max-w-[1200px] mx-auto px-6 py-12 md:py-16 border-t border-slate-200 space-y-14"
      >
        {/* Part A: First-Visit Guide */}
        <div className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs font-medium text-[#0F4C5C]">
                Patient Preparation · Step-by-Step
              </div>
              <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
                Your First Visit Guide
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                No rushed surprises or pushy sales pitches. Know exactly what to bring, how long the
                evaluation takes, and how you receive your written treatment roadmap.
              </p>
            </div>
            <button
              type="button"
              onClick={onBookConsultation}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap self-start md:self-auto"
            >
              Reserve First Consultation
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FIRST_VISIT_GUIDE_STEPS.map((step) => (
              <div
                key={step.number}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-mono-tabular font-semibold text-[#0F4C5C]">
                      Step {step.number}
                    </span>
                    <span className="font-mono-tabular">{step.duration}</span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 leading-snug">
                    {step.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Part B: Clinic-Wide FAQs */}
        <div
          id="patient-faqs"
          className="border-t border-slate-200 pt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          <div className="lg:col-span-4 space-y-4">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              Clinic-Wide Patient FAQs
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Clear clinical answers covering severe bone loss, 3–7 day implant safety,
              sterilization standards, scans, and treatment fees.
            </p>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {FAQ_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => {
                    setFaqCategory(category);
                    const firstMatch =
                      category === 'All'
                        ? CLINIC_WIDE_FAQS[0]
                        : CLINIC_WIDE_FAQS.find((f) => f.category === category);
                    if (firstMatch) setOpenFaqQuestion(firstMatch.question);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    faqCategory === category
                      ? 'bg-[#0F4C5C] text-white'
                      : 'bg-[#EEF1F4] text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            <div className="pt-2">
              <a
                href={whatsappOpgHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#15803D] hover:underline underline-offset-4"
              >
                <MessageCircle className="w-4 h-4" />
                Send Your OPG / Question on WhatsApp
              </a>
            </div>
          </div>

          <div className="lg:col-span-8 divide-y divide-slate-200 border-t border-b border-slate-200 bg-white rounded-xl px-6">
            {filteredFaqs.map((item) => {
              const isOpen = openFaqQuestion === item.question;
              return (
                <div key={item.question} className="py-5">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenFaqQuestion(isOpen ? '' : item.question)
                    }
                    className="w-full flex items-start justify-between gap-4 text-left"
                    aria-expanded={isOpen}
                  >
                    <div className="space-y-1">
                      <div className="text-xs text-slate-500">{item.category}</div>
                      <h3 className="text-base font-semibold text-slate-900 leading-snug">
                        {item.question}
                      </h3>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 mt-1 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#0F4C5C]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="text-sm text-slate-600 leading-relaxed pt-3 pr-6">
                      {item.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Part C: Official Clinic Social Media Section (Facebook & Instagram) */}
        <div id="social-media" className="border-t border-slate-200 pt-12 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="text-xs font-medium text-[#0F4C5C]">
                Clinic Social Channels · Case Reveals &amp; Patient Education
              </div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                Follow Dr. M. Younis on Facebook &amp; Instagram
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                View documented patient cases, chairside feedback clips, 3–7 day
                corticobasal implant walkthroughs, and fixed braces smiles across our official
                channels.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Instagram Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-slate-900">
                    <div className="w-9 h-9 rounded-lg bg-[#EEF1F4] flex items-center justify-center text-[#0F4C5C]">
                      <Instagram className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-900">Instagram</div>
                      <div className="text-xs text-slate-500">
                        {clinicSettings.instagramHandle?.trim() || '@drmyounis'}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-slate-500">Reels &amp; Chairside Reviews</span>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">
                  Daily patient feedback Reels after Day-3 bridge delivery, Hollywood Smile reveals,
                  and quick clinical explainers on bypassing sinus lifts and bone grafts.
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200">
                <a
                  href={
                    clinicSettings.instagramProfileUrl?.trim() || 'https://www.instagram.com/'
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap"
                >
                  <Instagram className="w-3.5 h-3.5" />
                  Follow on Instagram
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href="#cases-testimonials"
                  className="text-xs font-medium text-slate-700 hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap"
                >
                  View Clinic Testimonials
                </a>
              </div>
            </div>

            {/* Facebook Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-slate-900">
                    <div className="w-9 h-9 rounded-lg bg-[#EEF1F4] flex items-center justify-center text-[#0F4C5C]">
                      <Facebook className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-900">Facebook</div>
                      <div className="text-xs text-slate-500">
                        {clinicSettings.facebookHandle?.trim() || clinicSettings.clinicName}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-slate-500">Patient Stories &amp; Q&amp;A</span>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">
                  Full-length patient conversations, family caregiver briefings in Urdu and English,
                  and clinic updates on corticobasal implants and clear dental aligners.
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200">
                <a
                  href={clinicSettings.facebookPageUrl?.trim() || 'https://www.facebook.com/'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap"
                >
                  <Facebook className="w-3.5 h-3.5" />
                  Follow on Facebook
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={`https://wa.me/${clinicWaNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D] hover:underline underline-offset-4 whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  Message Desk
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
