export type ServiceCategory =
  | 'Corticobasal Implants'
  | 'Denture & Implant Rescue'
  | 'Cosmetic & Aligners'
  | 'Restorative & Preventive'
  | 'Urgent Care';

export interface ServiceFaq {
  question: string;
  answer: string;
}

export interface DentalService {
  id: string;
  category: ServiceCategory;
  name: string;
  durationMinutes: number;
  feeEstimate: string;
  summary: string;
  overview: string;
  idealFor: string[];
  steps: { title: string; detail: string }[];
  aftercare: string;
  faqs: ServiceFaq[];
  eligibleDentistIds: string[];
}

export interface Dentist {
  id: string;
  name: string;
  credentials: string;
  role: string;
  specialty: string;
  experienceLabel: string;
  workingDaysLabel: string;
  portraitUrl?: string;
  initials: string;
  bio: string;
  slotTimes: string[];
}

export type SlotStatus = 'booked' | 'blocked' | 'cancelled';

export interface BookedSlotRecord {
  id: string;
  dentistId: string;
  date: string;
  timeSlot: string;
  serviceId: string;
  status: SlotStatus;
}

export type VisitType = 'new-patient' | 'returning' | 'urgent';

export type ReferralSource =
  | 'tiktok'
  | 'instagram'
  | 'youtube'
  | 'facebook'
  | 'referral'
  | 'google_walkin';

export type PatientConcern =
  | 'no_bone_rejected'
  | 'loose_dentures'
  | 'missing_teeth'
  | 'general_care'
  | 'urgent_pain';

export type DiaryStatus = 'pending_diary' | 'noted_in_diary' | 'completed' | 'cancelled';

export interface AppointmentRecord {
  id: string;
  referenceCode: string;
  slotId: string;
  serviceId: string;
  serviceName: string;
  dentistId: string;
  dentistName: string;
  date: string;
  timeSlot: string;
  patientName: string;
  patientPhone: string;
  visitType: VisitType;
  referralSource?: ReferralSource;
  patientConcern?: PatientConcern;
  notes: string;
  diaryStatus: DiaryStatus;
  whatsappSent: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClinicWhatsAppSettings {
  whatsappNumber: string;
  displayPhone: string;
  clinicName: string;
  frontDeskHours: string;
  introVideoUrl?: string;
  introVideoTitle?: string;
  clinicAddress?: string;
  clinicLandmarks?: string;
  googleMapsUrl?: string;
  instagramHandle?: string;
  instagramProfileUrl?: string;
  instagramReelUrls?: string;
  facebookHandle?: string;
  facebookPageUrl?: string;
}

export type CaseGalleryCategory =
  | 'All'
  | 'Corticobasal Implants'
  | 'Denture Rescue'
  | 'Hollywood Smile'
  | 'Clear Aligners';

export interface ClinicalCaseStudy {
  id: string;
  category: Exclude<CaseGalleryCategory, 'All'>;
  serviceId: string;
  title: string;
  patientProfile: string;
  timeline: string;
  beforeSummary: string;
  beforeClinicalSigns: string[];
  afterOutcome: string;
  afterClinicalSpecs: string[];
  beforeImageUrl?: string;
  beforeImageAlt?: string;
  imageUrl?: string;
  imageAlt?: string;
}

export interface InstagramFeedbackStory {
  id: string;
  patientLabel: string;
  procedure: string;
  serviceId: string;
  recordedStage: string;
  headlineQuote: string;
  beforeState: string;
  outcomeSummary: string;
  clipDuration: string;
  defaultReelUrl?: string;
}

export interface SterilizationEquipmentItem {
  id: string;
  number: string;
  category: string;
  title: string;
  summary: string;
  patientBenefit: string;
  standardLabel: string;
}

export interface FirstVisitStep {
  number: string;
  title: string;
  duration: string;
  description: string;
}

export interface ClinicFaqEntry {
  category: 'Implants & Bone Loss' | 'First Visit & Scans' | 'Safety & Comfort' | 'Fees & Follow-Up';
  question: string;
  answer: string;
}

export interface PatientVideoReview {
  id: string;
  title: string;
  patientLabel: string;
  serviceId: string;
  stageLabel?: string;
  caption?: string;
  videoUrl: string;
  sortOrder: number;
  published: boolean;
  isFallback?: boolean;
}
