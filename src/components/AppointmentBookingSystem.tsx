import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  BOOKING_CONSULTATION_GROUPS,
  buildFrontDeskWhatsAppMessage,
  buildFrontDeskWhatsAppUrl,
  buildSlotId,
  CLINIC_DENTISTS,
  findBookingConsultationOption,
  formatDateReadable,
  formatDiaryCopyLine,
  formatSlotDisplay,
  generateReferenceCode,
  getUpcomingClinicDays,
  isTimeSlotInPast,
  OTHER_DENTAL_SERVICE_ID,
  PATIENT_CONCERN_LABELS,
  REFERRAL_SOURCE_LABELS,
  type BookingConsultationOption,
} from '../data/clinicData';
import type {
  AppointmentRecord,
  BookedSlotRecord,
  ClinicWhatsAppSettings,
  Dentist,
  PatientConcern,
  ReferralSource,
  VisitType,
} from '../types/booking';

export interface AppointmentBookingSystemProps {
  clinicSettings: ClinicWhatsAppSettings;
  preselectedServiceId?: string | null;
  preselectedDentistId?: string | null;
  onBookingCompleted?: (appointment: AppointmentRecord) => void;
}

type BookingStep = 1 | 2;

export const AppointmentBookingSystem: React.FC<AppointmentBookingSystemProps> = ({
  clinicSettings,
  preselectedServiceId,
  preselectedDentistId,
  onBookingCompleted,
}) => {
  const clinicDays = useMemo(() => getUpcomingClinicDays(14), []);
  const initialDentistId = preselectedDentistId || 'dr-younas-baloch';
  const initialDentistSlots = useMemo(() => {
    const found = CLINIC_DENTISTS.find((d) => d.id === initialDentistId) ?? CLINIC_DENTISTS[0];
    return found.slotTimes;
  }, [initialDentistId]);

  const todayAllPassed = useMemo(() => {
    const today = clinicDays[0];
    if (!today || today.isSunday) return false;
    return initialDentistSlots.every((t) => isTimeSlotInPast(today.iso, t));
  }, [clinicDays, initialDentistSlots]);

  const firstOpenDay = useMemo(() => {
    const match = clinicDays.find(
      (d) => !d.isSunday && initialDentistSlots.some((t) => !isTimeSlotInPast(d.iso, t))
    );
    return match?.iso ?? clinicDays.find((d) => !d.isSunday)?.iso ?? clinicDays[0].iso;
  }, [clinicDays, initialDentistSlots]);

  const [step, setStep] = useState<BookingStep>(1);
  const [slotPrompt, setSlotPrompt] = useState<string | null>(null);
  const slotGridRef = useRef<HTMLDivElement | null>(null);
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    findBookingConsultationOption(preselectedServiceId).id
  );
  const [otherIssueText, setOtherIssueText] = useState('');
  const [selectedDentistId, setSelectedDentistId] = useState<string>(initialDentistId);
  const [selectedDate, setSelectedDate] = useState<string>(firstOpenDay);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string | null>(null);

  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [visitType, setVisitType] = useState<VisitType>('new-patient');
  const [patientConcern, setPatientConcern] = useState<PatientConcern>(
    findBookingConsultationOption(preselectedServiceId).defaultConcern
  );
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
      const resolved = findBookingConsultationOption(preselectedServiceId);
      setSelectedServiceId(resolved.id);
      setPatientConcern(resolved.defaultConcern);
      setSelectedTimeSlot(null);
      setConfirmedBooking(null);
      setStep(1);
    }
  }, [preselectedServiceId]);

  useEffect(() => {
    if (preselectedDentistId) {
      const currentOption = findBookingConsultationOption(selectedServiceId);
      if (!currentOption.eligibleDentistIds.includes(preselectedDentistId)) {
        const compatible = findBookingConsultationOption('corticobasal-consultation');
        if (compatible.eligibleDentistIds.includes(preselectedDentistId)) {
          setSelectedServiceId(compatible.id);
          setPatientConcern(compatible.defaultConcern);
        }
      }
      setSelectedDentistId(preselectedDentistId);
      setSelectedTimeSlot(null);
      setConfirmedBooking(null);
      setStep(1);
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

  const selectedService: BookingConsultationOption = useMemo(
    () => findBookingConsultationOption(selectedServiceId),
    [selectedServiceId]
  );

  const isOtherSelected = selectedService.id === OTHER_DENTAL_SERVICE_ID;
  const effectiveServiceName = useMemo(() => {
    if (!isOtherSelected) return selectedService.name;
    const detail = otherIssueText.trim();
    if (!detail) return 'Other Dental Consultation';
    return `Other: ${detail}`.slice(0, 100);
  }, [isOtherSelected, otherIssueText, selectedService.name]);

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
    const option = findBookingConsultationOption(serviceId);
    setSelectedServiceId(option.id);
    setSelectedTimeSlot(null);
    setFormError(null);
    setPatientConcern(option.defaultConcern);
  };

  const handleSelectDentist = (dentistId: string) => {
    setSelectedDentistId(dentistId);
    setSelectedTimeSlot(null);
  };

  const handleSelectDate = (isoDate: string) => {
    setSelectedDate(isoDate);
    setSelectedTimeSlot(null);
  };

  const handleSelectSlot = (time24: string) => {
    setSelectedTimeSlot(time24);
    setSlotPrompt(null);
    setFormError(null);
    setStep(2);
  };

  const handleStepClick = (targetStep: BookingStep) => {
    if (targetStep === 1) {
      setStep(1);
      setSlotPrompt(null);
      return;
    }

    if (selectedTimeSlot !== null) {
      setSlotPrompt(null);
      setStep(2);
      return;
    }

    setStep(1);
    setSlotPrompt(
      'Pick an available date and time slot below to continue to your details & WhatsApp.'
    );

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.requestAnimationFrame(() => {
      slotGridRef.current?.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedTimeSlot) {
      setFormError('Please select an available time slot first.');
      setStep(1);
      return;
    }

    const cleanName = patientName.trim();
    const cleanPhone = patientPhone.trim();
    const cleanOther = otherIssueText.trim();
    const baseNotes = notes.trim();
    const cleanNotes = isOtherSelected && cleanOther
      ? (baseNotes ? `Other issue: ${cleanOther} — ${baseNotes}` : `Other issue: ${cleanOther}`).slice(0, 500)
      : baseNotes;

    if (isOtherSelected && cleanOther.length < 2) {
      setFormError('Please describe your dental concern in the "Other" box before confirming.');
      setStep(1);
      return;
    }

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
      setStep(1);
      return;
    }

    setSubmitting(true);

    const slotId = buildSlotId(selectedDentist.id, selectedDate, selectedTimeSlot);
    const appointmentId = `apt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const referenceCode = generateReferenceCode();
    const safeServiceName = effectiveServiceName.slice(0, 100);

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
        serviceName: safeServiceName,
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
        serviceName: safeServiceName,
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
    setSlotPrompt(null);
    setOtherIssueText('');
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
      {/* Simplified 2-Step Stepper Bar */}
      <div className="border-b border-slate-200 bg-[#F8F9FA] px-5 py-3.5 overflow-x-auto">
        <div className="flex items-center gap-2 min-w-max">
          {[
            { num: 1 as BookingStep, label: '01. Treatment & Time Slot' },
            { num: 2 as BookingStep, label: '02. Your Details & WhatsApp' },
          ].map((item, idx) => {
            const isActive = step === item.num;
            const isReady = item.num === 1 || selectedTimeSlot !== null;

            return (
              <React.Fragment key={item.num}>
                <button
                  type="button"
                  aria-current={isActive ? 'step' : undefined}
                  onClick={() => handleStepClick(item.num)}
                  className={`min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] ${
                    isActive
                      ? 'bg-[#0F4C5C] text-white'
                      : isReady
                        ? 'text-slate-700 hover:bg-white hover:text-slate-900'
                        : 'text-slate-600 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
                {idx < 1 && <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />}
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
              {/* Grouped Dentistry Treatment Picker + Other */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight text-slate-900">
                    Choose Treatment &amp; Available Slot
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Select any dental consultation or treatment below (or choose Other), then tap an
                    open time slot to finish.
                  </p>
                </div>

                {formError && (
                  <div className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-sm text-red-800">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="booking-service-select" className="block text-xs font-semibold text-slate-700">
                      Treatment / Consultation
                    </label>
                    <select
                      id="booking-service-select"
                      value={selectedServiceId}
                      onChange={(e) => handleSelectService(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C] focus:border-[#0F4C5C]"
                    >
                      {BOOKING_CONSULTATION_GROUPS.map((group) => (
                        <optgroup key={group.label} label={group.label}>
                          {group.options.map((option) => (
                            <option key={option.id} value={option.id}>
                              {option.name} ({option.durationMinutes} min)
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>

                    {isOtherSelected && (
                      <div className="pt-2 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label
                            htmlFor="booking-other-issue"
                            className="block text-xs font-semibold text-slate-700"
                          >
                            Describe Your Dental Issue *
                          </label>
                          <span className="text-[11px] text-slate-400 font-mono-tabular">
                            {otherIssueText.length}/120
                          </span>
                        </div>
                        <input
                          id="booking-other-issue"
                          type="text"
                          required
                          maxLength={120}
                          value={otherIssueText}
                          onChange={(e) => {
                            setOtherIssueText(e.target.value);
                            if (formError) setFormError(null);
                          }}
                          placeholder="e.g. Cold sensitivity, loose crown, second opinion..."
                          className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C] focus:border-[#0F4C5C]"
                        />
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-slate-700">Clinician</span>
                    <div className="grid grid-cols-1 gap-2">
                      {eligibleDentists.map((dentist) => {
                        const isSelected = dentist.id === selectedDentist.id;
                        const showFallback = !dentist.portraitUrl || brokenPortraits[dentist.id];
                        return (
                          <button
                            key={dentist.id}
                            type="button"
                            onClick={() => handleSelectDentist(dentist.id)}
                            className={`flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-lg border text-left transition-colors ${
                              isSelected
                                ? 'border-[#0F4C5C] bg-[#0F4C5C]/[0.05]'
                                : 'border-slate-300 bg-white hover:border-slate-400'
                            }`}
                          >
                            {showFallback ? (
                              <div className="w-8 h-8 rounded-md bg-[#0F4C5C] text-white flex items-center justify-center font-display text-xs font-semibold shrink-0">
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
                                className="w-8 h-8 rounded-md object-cover object-top bg-slate-100 shrink-0"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold text-slate-900 truncate">
                                {dentist.name}
                              </div>
                            </div>
                            <span
                              className={`text-xs font-medium shrink-0 ${
                                isSelected ? 'text-[#0F4C5C]' : 'text-slate-400'
                              }`}
                            >
                              {isSelected ? 'Selected' : 'Select'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Date Strip & Live Slot Grid */}
              <div ref={slotGridRef} className="scroll-mt-24 space-y-5 pt-5 border-t border-slate-200">
                {slotPrompt && (
                  <div
                    role="status"
                    className="p-3.5 rounded-lg border border-amber-200 bg-amber-50 text-sm text-amber-900"
                  >
                    {slotPrompt}
                  </div>
                )}

                {todayAllPassed && selectedDate === firstOpenDay && (
                  <p className="text-xs text-slate-500">
                    All of today’s consultation slots have passed—showing the next open clinic day (
                    {formatDateReadable(firstOpenDay)}).
                  </p>
                )}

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
                  <div className="py-8 text-center text-sm text-slate-500">
                    Checking real-time availability for {formatDateReadable(selectedDate)}...
                  </div>
                ) : (
                  <div className="space-y-5">
                    {renderSlotGrid(morningSlots, 'Morning Session')}
                    {renderSlotGrid(afternoonSlots, 'Afternoon & Evening Session')}
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 2 && (
            <form onSubmit={handleSubmitBooking} className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight text-slate-900">
                    Patient Details &amp; WhatsApp Confirmation
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Reserves your slot online and prepares a structured summary for Dr. M. Younis’s
                    front desk WhatsApp diary.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 underline whitespace-nowrap shrink-0"
                >
                  Change Slot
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
                  <dd className="font-medium text-slate-900 mt-0.5 break-words">
                    {effectiveServiceName}
                  </dd>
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
