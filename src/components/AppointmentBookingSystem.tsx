import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Copy,
  MessageCircle,
  Phone,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  buildFrontDeskWhatsAppMessage,
  buildFrontDeskWhatsAppUrl,
  buildSlotId,
  CLINIC_DENTISTS,
  CLINIC_SERVICES,
  formatDateReadable,
  formatDiaryCopyLine,
  formatSlotDisplay,
  generateReferenceCode,
  getUpcomingClinicDays,
  isTimeSlotInPast,
  PATIENT_CONCERN_LABELS,
  REFERRAL_SOURCE_LABELS,
  SERVICE_CATEGORIES,
} from '../data/clinicData';
import type {
  AppointmentRecord,
  BookedSlotRecord,
  ClinicWhatsAppSettings,
  DentalService,
  Dentist,
  PatientConcern,
  ReferralSource,
  ServiceCategory,
  VisitType,
} from '../types/booking';

export interface AppointmentBookingSystemProps {
  clinicSettings: ClinicWhatsAppSettings;
  preselectedServiceId?: string | null;
  preselectedDentistId?: string | null;
  onBookingCompleted?: (appointment: AppointmentRecord) => void;
}

type BookingStep = 1 | 2 | 3 | 4;

export const AppointmentBookingSystem: React.FC<AppointmentBookingSystemProps> = ({
  clinicSettings,
  preselectedServiceId,
  preselectedDentistId,
  onBookingCompleted,
}) => {
  const clinicDays = useMemo(() => getUpcomingClinicDays(14), []);
  const firstOpenDay = useMemo(
    () => clinicDays.find((d) => !d.isSunday)?.iso ?? clinicDays[0].iso,
    [clinicDays]
  );

  const [step, setStep] = useState<BookingStep>(1);
  const [categoryFilter, setCategoryFilter] = useState<'All' | ServiceCategory>('All');
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    preselectedServiceId || CLINIC_SERVICES[0].id
  );
  const [selectedDentistId, setSelectedDentistId] = useState<string>(
    preselectedDentistId || 'dr-younas-baloch'
  );
  const [selectedDate, setSelectedDate] = useState<string>(firstOpenDay);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string | null>(null);

  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [visitType, setVisitType] = useState<VisitType>('new-patient');
  const [patientConcern, setPatientConcern] = useState<PatientConcern>('no_bone_rejected');
  const [referralSource, setReferralSource] = useState<ReferralSource>('tiktok');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [bookedSlots, setBookedSlots] = useState<BookedSlotRecord[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [slotLoadError, setSlotLoadError] = useState<string | null>(null);

  const [confirmedBooking, setConfirmedBooking] = useState<AppointmentRecord | null>(null);
  const [copiedDiary, setCopiedDiary] = useState(false);
  const [brokenPortraits, setBrokenPortraits] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (preselectedServiceId) {
      setSelectedServiceId(preselectedServiceId);
      setConfirmedBooking(null);
      setStep(2);
    }
  }, [preselectedServiceId]);

  useEffect(() => {
    if (preselectedDentistId) {
      const compatibleService =
        CLINIC_SERVICES.find(
          (s) => s.id === selectedServiceId && s.eligibleDentistIds.includes(preselectedDentistId)
        ) ?? CLINIC_SERVICES.find((s) => s.eligibleDentistIds.includes(preselectedDentistId));
      if (compatibleService) {
        setSelectedServiceId(compatibleService.id);
      }
      setSelectedDentistId(preselectedDentistId);
      setSelectedTimeSlot(null);
      setConfirmedBooking(null);
      setStep(3);
    }
  }, [preselectedDentistId]);

  useEffect(() => {
    setLoadingSlots(true);
    setSlotLoadError(null);
    const slotsQuery = query(
      collection(db, 'bookedSlots'),
      where('date', '==', selectedDate),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      slotsQuery,
      (snapshot) => {
        const records: BookedSlotRecord[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            dentistId: String(data.dentistId ?? ''),
            date: String(data.date ?? ''),
            timeSlot: String(data.timeSlot ?? ''),
            serviceId: String(data.serviceId ?? ''),
            status: (data.status as BookedSlotRecord['status']) ?? 'booked',
          };
        });
        setBookedSlots(records);
        setLoadingSlots(false);
      },
      (error) => {
        setSlotLoadError('Could not load live slot availability. Please refresh.');
        setLoadingSlots(false);
        handleFirestoreError(error, OperationType.LIST, 'bookedSlots');
      }
    );

    return unsubscribe;
  }, [selectedDate]);

  const selectedService: DentalService = useMemo(
    () => CLINIC_SERVICES.find((s) => s.id === selectedServiceId) ?? CLINIC_SERVICES[0],
    [selectedServiceId]
  );

  const eligibleDentists: Dentist[] = useMemo(() => {
    const filtered = CLINIC_DENTISTS.filter((d) =>
      selectedService.eligibleDentistIds.includes(d.id)
    );
    return filtered.length > 0 ? filtered : [CLINIC_DENTISTS[0]];
  }, [selectedService]);

  const selectedDentist: Dentist = useMemo(
    () => eligibleDentists.find((d) => d.id === selectedDentistId) ?? eligibleDentists[0],
    [eligibleDentists, selectedDentistId]
  );

  useEffect(() => {
    if (!eligibleDentists.some((d) => d.id === selectedDentistId)) {
      setSelectedDentistId(eligibleDentists[0].id);
      setSelectedTimeSlot(null);
    }
  }, [eligibleDentists, selectedDentistId]);

  const filteredServices = useMemo(() => {
    if (categoryFilter === 'All') return CLINIC_SERVICES;
    return CLINIC_SERVICES.filter((s) => s.category === categoryFilter);
  }, [categoryFilter]);

  const reservedSlotSet = useMemo(() => {
    const set = new Set<string>();
    for (const slot of bookedSlots) {
      if (
        slot.dentistId === selectedDentist.id &&
        slot.date === selectedDate &&
        (slot.status === 'booked' || slot.status === 'blocked')
      ) {
        set.add(slot.timeSlot);
      }
    }
    return set;
  }, [bookedSlots, selectedDentist.id, selectedDate]);

  const selectedDayMeta = useMemo(
    () => clinicDays.find((d) => d.iso === selectedDate),
    [clinicDays, selectedDate]
  );

  const morningSlots = useMemo(
    () => selectedDentist.slotTimes.filter((t) => Number(t.split(':')[0]) < 13),
    [selectedDentist]
  );

  const afternoonSlots = useMemo(
    () => selectedDentist.slotTimes.filter((t) => Number(t.split(':')[0]) >= 13),
    [selectedDentist]
  );

  const handleSelectService = (serviceId: string) => {
    setSelectedServiceId(serviceId);
    setSelectedTimeSlot(null);
    if (serviceId === 'failed-implant-rescue') setPatientConcern('loose_dentures');
    else if (serviceId === 'corticobasal-full-arch' || serviceId === 'corticobasal-consultation')
      setPatientConcern('no_bone_rejected');
    else if (serviceId === 'partial-basal-implants') setPatientConcern('missing_teeth');
    else if (serviceId === 'urgent-relief') setPatientConcern('urgent_pain');
    else setPatientConcern('general_care');
    setStep(2);
  };

  const handleSelectDentist = (dentistId: string) => {
    setSelectedDentistId(dentistId);
    setSelectedTimeSlot(null);
    setStep(3);
  };

  const handleSelectDate = (isoDate: string) => {
    setSelectedDate(isoDate);
    setSelectedTimeSlot(null);
  };

  const handleSelectSlot = (time24: string) => {
    setSelectedTimeSlot(time24);
    setStep(4);
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedTimeSlot) {
      setFormError('Please select an available time slot first.');
      setStep(3);
      return;
    }

    const cleanName = patientName.trim();
    const cleanPhone = patientPhone.trim();
    const cleanNotes = notes.trim();

    if (cleanName.length < 2 || cleanName.length > 100) {
      setFormError('Please enter the patient’s full name (2–100 characters).');
      return;
    }

    if (!/^[+\d\s().\-]{7,24}$/.test(cleanPhone)) {
      setFormError('Please enter a valid WhatsApp or mobile phone number.');
      return;
    }

    if (cleanNotes.length > 500) {
      setFormError('Clinical notes must be 500 characters or fewer.');
      return;
    }

    if (reservedSlotSet.has(selectedTimeSlot)) {
      setFormError('That time slot was just reserved. Please select another open slot.');
      setStep(3);
      return;
    }

    setSubmitting(true);

    const slotId = buildSlotId(selectedDentist.id, selectedDate, selectedTimeSlot);
    const appointmentId = `apt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const referenceCode = generateReferenceCode();

    try {
      const batch = writeBatch(db);
      const slotRef = doc(db, 'bookedSlots', slotId);
      const appointmentRef = doc(db, 'appointments', appointmentId);

      batch.set(slotRef, {
        dentistId: selectedDentist.id,
        date: selectedDate,
        timeSlot: selectedTimeSlot,
        serviceId: selectedService.id,
        status: 'booked',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(appointmentRef, {
        referenceCode,
        slotId,
        serviceId: selectedService.id,
        serviceName: selectedService.name,
        dentistId: selectedDentist.id,
        dentistName: selectedDentist.name,
        date: selectedDate,
        timeSlot: selectedTimeSlot,
        patientName: cleanName,
        patientPhone: cleanPhone,
        visitType,
        referralSource,
        patientConcern,
        notes: cleanNotes,
        diaryStatus: 'pending_diary',
        whatsappSent: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();

      const completedRecord: AppointmentRecord = {
        id: appointmentId,
        referenceCode,
        slotId,
        serviceId: selectedService.id,
        serviceName: selectedService.name,
        dentistId: selectedDentist.id,
        dentistName: selectedDentist.name,
        date: selectedDate,
        timeSlot: selectedTimeSlot,
        patientName: cleanName,
        patientPhone: cleanPhone,
        visitType,
        referralSource,
        patientConcern,
        notes: cleanNotes,
        diaryStatus: 'pending_diary',
        whatsappSent: false,
      };

      setConfirmedBooking(completedRecord);
      onBookingCompleted?.(completedRecord);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message.includes('already exists') || message.includes('PERMISSION_DENIED')) {
        setFormError(
          'This slot may have just been booked or blocked. Please pick another available time slot.'
        );
      } else {
        setFormError('Unable to complete booking right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyDiaryLine = async () => {
    if (!confirmedBooking) return;
    const text = formatDiaryCopyLine(confirmedBooking);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedDiary(true);
      setTimeout(() => setCopiedDiary(false), 2000);
    } catch {
      setCopiedDiary(false);
    }
  };

  const handleStartNewBooking = () => {
    setConfirmedBooking(null);
    setSelectedTimeSlot(null);
    setPatientName('');
    setPatientPhone('');
    setNotes('');
    setFormError(null);
    setStep(1);
  };

  const renderSlotGrid = (slots: string[], label: string) => {
    if (slots.length === 0) return null;
    const isSunday = selectedDayMeta?.isSunday ?? false;

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-slate-900">{label}</h4>
          <span className="text-xs text-slate-500">
            {isSunday ? 'Clinic closed Sundays' : 'Dedicated consultation window'}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          {slots.map((time24) => {
            const isReserved = reservedSlotSet.has(time24);
            const isPast = isTimeSlotInPast(selectedDate, time24);
            const disabled = isSunday || isReserved || isPast;
            const isSelected = selectedTimeSlot === time24 && !disabled;

            return (
              <button
                key={time24}
                type="button"
                disabled={disabled}
                onClick={() => handleSelectSlot(time24)}
                className={`min-h-[44px] px-3 py-2.5 rounded-lg border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] ${
                  disabled
                    ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                    : isSelected
                      ? 'bg-[#0F4C5C] border-[#0F4C5C] text-white'
                      : 'bg-white border-slate-200 text-slate-900 hover:border-[#0F4C5C]'
                }`}
              >
                <div className="font-mono-tabular text-sm font-medium whitespace-nowrap">
                  {formatSlotDisplay(time24)}
                </div>
                <div
                  className={`text-xs mt-0.5 whitespace-nowrap ${
                    disabled
                      ? 'text-slate-400'
                      : isSelected
                        ? 'text-white/85'
                        : 'text-slate-500'
                  }`}
                >
                  {isSunday
                    ? 'Closed'
                    : isReserved
                      ? 'Reserved'
                      : isPast
                        ? 'Passed'
                        : 'Available'}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  if (confirmedBooking) {
    const whatsappUrl = buildFrontDeskWhatsAppUrl(
      clinicSettings.whatsappNumber,
      confirmedBooking
    );
    const whatsappPreview = buildFrontDeskWhatsAppMessage(confirmedBooking);

    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 md:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2 border-b border-slate-200 pb-6">
              <div className="flex items-center gap-2 text-sm font-medium text-[#0F4C5C]">
                <Check className="w-4 h-4 shrink-0" />
                <span>Slot Reserved · Ready for WhatsApp Front Desk Confirmation</span>
              </div>
              <h3 className="text-2xl font-semibold tracking-tight text-slate-900">
                Appointment Request #{confirmedBooking.referenceCode}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Your slot is locked on the clinic schedule. Send the prepared summary to{' '}
                {clinicSettings.clinicName}’s front desk on WhatsApp so the receptionist can log it
                in the clinic diary. If you have an OPG or CBCT scan, you can attach it in the same
                WhatsApp chat.
              </p>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <div>
                <dt className="text-slate-500">Clinician</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {confirmedBooking.dentistName}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Treatment Focus</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {confirmedBooking.serviceName}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Date & Time</dt>
                <dd className="font-medium text-slate-900 font-mono-tabular mt-0.5">
                  {formatDateReadable(confirmedBooking.date)} ·{' '}
                  {formatSlotDisplay(confirmedBooking.timeSlot)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Patient Contact</dt>
                <dd className="font-medium text-slate-900 mt-0.5">
                  {confirmedBooking.patientName} · {confirmedBooking.patientPhone}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                Send to Front Desk on WhatsApp
              </a>

              <button
                type="button"
                onClick={handleCopyDiaryLine}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-slate-800 bg-[#EEF1F4] hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {copiedDiary ? (
                  <>
                    <Check className="w-4 h-4 text-[#0F4C5C]" />
                    Copied Diary Entry
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Copy Diary Entry
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleStartNewBooking}
                className="inline-flex items-center justify-center px-4 py-3 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                Book Another Visit
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#F8F9FA] border border-slate-200 rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-200 pb-3">
              <span className="font-medium text-slate-700">WhatsApp Front Desk Message</span>
              <span className="font-mono-tabular">{clinicSettings.displayPhone}</span>
            </div>
            <pre className="text-xs text-slate-700 whitespace-pre-wrap font-mono-tabular leading-relaxed">
              {whatsappPreview}
            </pre>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Interactive Stepper Bar */}
      <div className="border-b border-slate-200 bg-[#F8F9FA] px-5 py-3.5 overflow-x-auto">
        <div className="flex items-center gap-2 min-w-max">
          {[
            { num: 1 as BookingStep, label: '01. Select Treatment' },
            { num: 2 as BookingStep, label: '02. Choose Clinician' },
            { num: 3 as BookingStep, label: '03. Date & Time' },
            { num: 4 as BookingStep, label: '04. Details & WhatsApp' },
          ].map((item, idx) => {
            const isActive = step === item.num;
            const isReachable =
              item.num === 1 ||
              item.num === 2 ||
              item.num === 3 ||
              (item.num === 4 && selectedTimeSlot !== null);

            return (
              <React.Fragment key={item.num}>
                <button
                  type="button"
                  disabled={!isReachable}
                  onClick={() => isReachable && setStep(item.num)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#0F4C5C] text-white'
                      : isReachable
                        ? 'text-slate-700 hover:bg-white hover:text-slate-900'
                        : 'text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {item.label}
                </button>
                {idx < 3 && <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Main Two-Column Booking Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-8 p-6 md:p-8 border-b lg:border-b-0 lg:border-r border-slate-200">
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-semibold tracking-tight text-slate-900">
                  Select Dental Service
                </h3>
                <p className="text-sm text-slate-600 mt-1">
                  Choose a corticobasal implant consultation, denture rescue, or general dental
                  visit.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EEF1F4] rounded-lg w-fit">
                {SERVICE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      categoryFilter === cat
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat === 'All' ? 'All Services' : cat}
                  </button>
                ))}
              </div>

              <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
                {filteredServices.map((service) => {
                  const isSelected = service.id === selectedServiceId;
                  return (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => handleSelectService(service.id)}
                      className={`w-full text-left py-4 px-3 -mx-3 rounded-lg transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isSelected ? 'bg-[#0F4C5C]/5' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="space-y-1 pr-4">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span>{service.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">{service.durationMinutes} min</span>
                          <span aria-hidden="true">·</span>
                          <span>{service.feeEstimate}</span>
                        </div>
                        <div className="text-base font-semibold text-slate-900">{service.name}</div>
                        <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
                          {service.summary}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center justify-center px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 ${
                          isSelected
                            ? 'bg-[#0F4C5C] text-white'
                            : 'bg-[#EEF1F4] text-slate-800'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Select Service'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight text-slate-900">
                    Choose Clinician
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Available clinicians for {selectedService.name}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 underline whitespace-nowrap shrink-0"
                >
                  Change Service
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {eligibleDentists.map((dentist) => {
                  const isSelected = dentist.id === selectedDentist.id;
                  const showFallback = !dentist.portraitUrl || brokenPortraits[dentist.id];

                  return (
                    <button
                      key={dentist.id}
                      type="button"
                      onClick={() => handleSelectDentist(dentist.id)}
                      className={`text-left p-5 rounded-xl border transition-colors flex flex-col justify-between gap-4 ${
                        isSelected
                          ? 'border-[#0F4C5C] bg-[#0F4C5C]/[0.03]'
                          : 'border-slate-200 bg-white hover:border-slate-400'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center gap-4">
                          {showFallback ? (
                            <div className="w-14 h-14 rounded-lg bg-[#0F4C5C] text-white flex items-center justify-center font-display text-base font-semibold shrink-0">
                              {dentist.initials}
                            </div>
                          ) : (
                            <img
                              src={dentist.portraitUrl}
                              alt={`${dentist.name}, ${dentist.role}`}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenPortraits((prev) => ({ ...prev, [dentist.id]: true }))
                              }
                              className="w-14 h-14 rounded-lg object-cover bg-slate-100 shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="text-base font-semibold text-slate-900 truncate">
                              {dentist.name}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {dentist.credentials}
                            </div>
                          </div>
                        </div>

                        <div className="text-xs text-slate-500">
                          {dentist.experienceLabel} · {dentist.workingDaysLabel}
                        </div>

                        <p className="text-sm text-slate-600 leading-relaxed">{dentist.bio}</p>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs font-medium">
                        <span className="text-slate-500">
                          {dentist.slotTimes.length} daily slots
                        </span>
                        <span className="text-[#0F4C5C]">
                          {isSelected ? 'Selected — View Times' : 'View Available Times'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight text-slate-900">
                    Select Date & Available Time Slot
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Showing live open slots for {selectedDentist.name}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 underline whitespace-nowrap shrink-0"
                >
                  Change Clinician
                </button>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                {clinicDays.map((day) => {
                  const isSelected = day.iso === selectedDate;
                  return (
                    <button
                      key={day.iso}
                      type="button"
                      onClick={() => handleSelectDate(day.iso)}
                      className={`min-w-[72px] px-3 py-2.5 rounded-lg border text-center transition-colors shrink-0 ${
                        isSelected
                          ? 'bg-[#0F4C5C] border-[#0F4C5C] text-white'
                          : day.isSunday
                            ? 'bg-slate-50 border-slate-200 text-slate-400'
                            : 'bg-white border-slate-200 text-slate-900 hover:border-slate-400'
                      }`}
                    >
                      <div
                        className={`text-xs ${
                          isSelected ? 'text-white/80' : 'text-slate-500'
                        }`}
                      >
                        {day.dayName}
                      </div>
                      <div className="font-mono-tabular text-base font-semibold mt-0.5">
                        {day.dayNum}
                      </div>
                      <div
                        className={`text-[11px] ${
                          isSelected ? 'text-white/80' : 'text-slate-500'
                        }`}
                      >
                        {day.isSunday ? 'Closed' : day.monthShort}
                      </div>
                    </button>
                  );
                })}
              </div>

              {slotLoadError && (
                <div className="p-3.5 rounded-lg border border-amber-200 bg-amber-50 text-sm text-amber-900">
                  {slotLoadError}
                </div>
              )}

              {loadingSlots ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  Checking real-time availability for {formatDateReadable(selectedDate)}...
                </div>
              ) : (
                <div className="space-y-6 pt-2">
                  {renderSlotGrid(morningSlots, 'Morning Session')}
                  {renderSlotGrid(afternoonSlots, 'Afternoon & Evening Session')}
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <form onSubmit={handleSubmitBooking} className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight text-slate-900">
                    Patient Details & Pre-Consultation Context
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Reserves your slot online and prepares a structured summary for Dr. M. Younis’s
                    front desk WhatsApp diary.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 underline whitespace-nowrap shrink-0"
                >
                  Change Time
                </button>
              </div>

              {formError && (
                <div className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-sm text-red-800">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="patient-name" className="block text-sm font-medium text-slate-800">
                    Patient Full Name
                  </label>
                  <input
                    id="patient-name"
                    type="text"
                    required
                    maxLength={100}
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g. Tariq Mahmood"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C] focus:border-[#0F4C5C]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="patient-phone" className="block text-sm font-medium text-slate-800">
                    WhatsApp / Mobile Number
                  </label>
                  <input
                    id="patient-phone"
                    type="tel"
                    required
                    maxLength={24}
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    placeholder="e.g. +92 300 5550192"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#0F4C5C] focus:border-[#0F4C5C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="patient-concern"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Primary Situation / Bone History
                  </label>
                  <select
                    id="patient-concern"
                    value={patientConcern}
                    onChange={(e) => setPatientConcern(e.target.value as PatientConcern)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
                  >
                    {(Object.keys(PATIENT_CONCERN_LABELS) as PatientConcern[]).map((key) => (
                      <option key={key} value={key}>
                        {PATIENT_CONCERN_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="referral-source"
                    className="block text-sm font-medium text-slate-800"
                  >
                    How Did You Hear About Dr. M. Younis?
                  </label>
                  <select
                    id="referral-source"
                    value={referralSource}
                    onChange={(e) => setReferralSource(e.target.value as ReferralSource)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
                  >
                    {(Object.keys(REFERRAL_SOURCE_LABELS) as ReferralSource[]).map((key) => (
                      <option key={key} value={key}>
                        {REFERRAL_SOURCE_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-sm font-medium text-slate-800">Visit Category</span>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'new-patient' as VisitType, label: 'New Patient' },
                    { id: 'returning' as VisitType, label: 'Returning Patient' },
                    { id: 'urgent' as VisitType, label: 'Urgent Pain / Issue' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setVisitType(opt.id)}
                      className={`px-4 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                        visitType === opt.id
                          ? 'bg-[#0F4C5C] border-[#0F4C5C] text-white'
                          : 'bg-white border-slate-300 text-slate-700 hover:border-slate-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="patient-notes" className="block text-sm font-medium text-slate-800">
                    Clinical History or X-Ray Notes (Optional)
                  </label>
                  <span className="text-xs text-slate-400 font-mono-tabular">
                    {notes.length}/500
                  </span>
                </div>
                <textarea
                  id="patient-notes"
                  rows={3}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Wearing upper denture for 6 years, told I need a sinus lift, have OPG X-ray..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C] focus:border-[#0F4C5C]"
                />
              </div>

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200">
                <p className="text-xs text-slate-500 max-w-md leading-relaxed">
                  Confirming locks this time slot and generates a one-tap WhatsApp summary for{' '}
                  {clinicSettings.clinicName}’s front desk diary.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  {submitting ? 'Reserving Slot...' : 'Confirm & Prepare WhatsApp'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Right Live Appointment Summary Rail */}
        <aside className="lg:col-span-4 bg-[#F8F9FA] p-6 md:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-6">
            <div>
              <h4 className="text-sm font-semibold text-slate-900">Appointment Summary</h4>
              <p className="text-xs text-slate-500 mt-1">
                Synced with clinic availability & WhatsApp front desk
              </p>
            </div>

            <dl className="space-y-4 divide-y divide-slate-200 text-sm">
              <div className="pt-0 flex items-start gap-3">
                <Stethoscope className="w-4 h-4 text-[#0F4C5C] mt-0.5 shrink-0" />
                <div>
                  <dt className="text-xs text-slate-500">Service</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">{selectedService.name}</dd>
                  <dd className="text-xs text-slate-500 font-mono-tabular mt-0.5">
                    {selectedService.durationMinutes} min · {selectedService.feeEstimate}
                  </dd>
                </div>
              </div>

              <div className="pt-4 flex items-start gap-3">
                <UserCheck className="w-4 h-4 text-[#0F4C5C] mt-0.5 shrink-0" />
                <div>
                  <dt className="text-xs text-slate-500">Clinician</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">{selectedDentist.name}</dd>
                  <dd className="text-xs text-slate-500 mt-0.5">
                    {selectedDentist.experienceLabel}
                  </dd>
                </div>
              </div>

              <div className="pt-4 flex items-start gap-3">
                <Calendar className="w-4 h-4 text-[#0F4C5C] mt-0.5 shrink-0" />
                <div>
                  <dt className="text-xs text-slate-500">Date</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">
                    {formatDateReadable(selectedDate)}
                  </dd>
                </div>
              </div>

              <div className="pt-4 flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#0F4C5C] mt-0.5 shrink-0" />
                <div>
                  <dt className="text-xs text-slate-500">Time Slot</dt>
                  <dd className="font-medium text-slate-900 font-mono-tabular mt-0.5">
                    {selectedTimeSlot ? formatSlotDisplay(selectedTimeSlot) : 'Not selected yet'}
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          <div className="pt-5 border-t border-slate-200 space-y-2 text-xs text-slate-600">
            <div className="flex items-center gap-2 font-medium text-slate-800">
              <Phone className="w-3.5 h-3.5 text-[#0F4C5C] shrink-0" />
              <span>Front Desk WhatsApp: {clinicSettings.displayPhone}</span>
            </div>
            <p className="leading-relaxed text-slate-500">
              {clinicSettings.frontDeskHours}. Have an existing OPG X-ray? Bring it or attach it on
              WhatsApp after confirming your slot.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
