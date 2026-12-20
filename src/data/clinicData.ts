import type {
  AppointmentRecord,
  CaseGalleryCategory,
  ClinicFaqEntry,
  ClinicalCaseStudy,
  ClinicWhatsAppSettings,
  DentalService,
  Dentist,
  FirstVisitStep,
  PatientConcern,
  ReferralSource,
  SterilizationEquipmentItem,
} from '../types/booking';

export const CLINIC_LANDLINE = '051-5191754';
export const CLINIC_GPS_COORDINATES = '33°36\'02.1"N 73°07\'39.3"E';

export const DEFAULT_TESTIMONIAL_REEL_URLS = [
  'https://www.instagram.com/reel/DbYQQT4tGK6/',
  'https://www.instagram.com/reel/DW9KkHijXag/',
  'https://www.instagram.com/reel/Db7h3XztbOm/',
  'https://www.instagram.com/reel/DazSxK_NFKd/',
  'https://www.instagram.com/reel/DZue1e3t1R7/',
].join('\n');

export const DEFAULT_CLINIC_SETTINGS: ClinicWhatsAppSettings = {
  whatsappNumber: '923455151540',
  displayPhone: '0345-5151540',
  clinicName: 'Family Dental Clinic & International Basal Implants Center',
  frontDeskHours: 'Mon – Sat · 11:00 – 21:00 · Off: Sun',
  introVideoUrl: '',
  introVideoTitle: 'Dr. M. Younis — Fixed Teeth in 3–7 Days for Suitable Patients',
  clinicAddress: 'Gulzar-e-Quaid, Rawalpindi',
  clinicLandmarks: 'Front Desk Landline: 051-5191754 · GPS: 33°36\'02.1"N 73°07\'39.3"E',
  googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=33.600583,73.127583',
  instagramHandle: '@drmyounis',
  instagramProfileUrl: '',
  instagramReelUrls: DEFAULT_TESTIMONIAL_REEL_URLS,
  facebookHandle: 'Family Dental Clinic & International Basal Implants Center',
  facebookPageUrl: '',
};

export const SERVICE_CATEGORIES = [
  'All',
  'Corticobasal Implants',
  'Denture & Implant Rescue',
  'Cosmetic & Aligners',
  'Restorative & Preventive',
  'Urgent Care',
] as const;

export const REFERRAL_SOURCE_LABELS: Record<ReferralSource, string> = {
  tiktok: 'TikTok',
  instagram: 'Instagram',
  youtube: 'YouTube Shorts',
  facebook: 'Facebook',
  referral: 'Doctor / Patient Referral',
  google_walkin: 'Google Search / Walk-In',
};

export const PATIENT_CONCERN_LABELS: Record<PatientConcern, string> = {
  no_bone_rejected: 'Told I lack jawbone for implants',
  loose_dentures: 'Loose dentures or gum chewing pain',
  missing_teeth: 'Missing 3+ teeth / full-arch loss',
  general_care: 'Routine checkup, cleaning, or filling',
  urgent_pain: 'Acute toothache or loose crown/bridge',
};

export const CLINIC_SERVICES: DentalService[] = [
  {
    id: 'corticobasal-full-arch',
    category: 'Corticobasal Implants',
    name: 'Full-Mouth Corticobasal Implants (Fixed Teeth in 3–7 Days)',
    durationMinutes: 60,
    feeEstimate: 'PKR 500k–1.5M+ Scope',
    summary:
      'Immediate-load full-arch restoration anchored in dense cortical bone—often avoids grafts and sinus lifts in suitable patients.',
    overview:
      'Designed for patients with jawbone loss or failing teeth. Dr. M. Younis anchors basal implants into the dense cortical bone layer—often avoiding grafts and sinus lifts, with fixed functional teeth in 3–7 days for suitable patients.',
    idealFor: [
      'Patients rejected by traditional implantologists due to "insufficient jawbone"',
      'Long-term denture wearers tired of denture glue, slipping, and sore gums',
      'Full-arch breakdown or severe periodontitis requiring permanent fixed teeth',
    ],
    steps: [
      {
        title: 'Day 1: Cortical Mapping & Implant Placement',
        detail:
          'Digital bone evaluation and placement of smooth-surface basal implants into dense cortical bone—often avoids grafts and sinus lifts in suitable patients.',
      },
      {
        title: 'Day 2–3: Rigid Framework & Bite Alignment',
        detail:
          'Precision impressions and rigid cross-arch splinting so forces distribute across the cortical foundation.',
      },
      {
        title: 'Day 3–7: Permanent Fixed Bridge Delivery',
        detail:
          'Your natural-looking fixed teeth are secured within 3–7 days for suitable patients.',
      },
    ],
    aftercare:
      'Start with a soft-chew adaptation diet during the first few weeks while cortical bone remodels around the rigidly splinted bridge, then gradually return to normal foods.',
    faqs: [
      {
        question: 'Why did another dentist tell me I need bone grafting, ridge splitting, or a sinus lift?',
        answer:
          'Conventional two-piece implants rely on softer cancellous (spongy) bone, which shrinks after tooth loss. Corticobasal implants anchor deeper in the dense cortical bone plate. May suit some patients with severe bone loss, after an examination.',
      },
      {
        question: 'Is immediate 3–7 day loading clinically safe?',
        answer:
          'It can suit some patients, but not everyone. Like all implant treatment, it has risks, including implant failure and infection. Dr. Younis will explain the risks and other options before you decide.',
      },
    ],
    eligibleDentistIds: ['dr-younas-baloch'],
  },
  {
    id: 'failed-implant-rescue',
    category: 'Denture & Implant Rescue',
    name: 'Failed Implant & Loose Denture Rescue',
    durationMinutes: 60,
    feeEstimate: 'Complex Rehabilitation',
    summary:
      'Specialized minimally invasive rescue for loose removable dentures, failing bridges, or rejected conventional implants.',
    overview:
      'Many patients arrive after years of denture adhesives or failed conventional implants affected by gum infection or graft failure. Backed by 25 years in clinical dentistry, Dr. M. Younis evaluates remaining basal bone and discusses options for fixed, non-removable teeth in 3–7 days for suitable patients.',
    idealFor: [
      'Patients hiding their smile in family photos due to loose dentures',
      'Failed conventional implants or resorbed bone grafts',
      'Broken fixed bridges where anchor teeth can no longer bear load',
    ],
    steps: [
      {
        title: 'Failure Cause & Bone Audit',
        detail:
          'Review why previous dentures or conventional implants failed and map intact basal bone.',
      },
      {
        title: 'Minimally Invasive Cortical Anchoring',
        detail:
          'Clear compromised fixtures safely and place smooth-surface cortical implants—often avoids grafts and sinus lifts in suitable patients.',
      },
      {
        title: 'Fixed Functional Bridge Within 3–7 Days',
        detail:
          'Deliver a rigid fixed bridge so you leave removable plates and adhesives behind permanently.',
      },
    ],
    aftercare:
      'Follow tailored oral hygiene guidance (water flosser and soft brush around bridge margins) and attend scheduled 6-month checkups.',
    faqs: [
      {
        question: 'Can I switch from 10+ years of dentures to fixed teeth?',
        answer:
          'Yes. Even after decades of denture wear and severe ridge shrinkage, the basal cortical bone remains dense enough for immediate-load anchorage.',
      },
      {
        question: 'How does the cost compare to years of replacing dentures?',
        answer:
          'While full-arch rehabilitation is a higher upfront investment (PKR 500,000–1,500,000+ depending on scope), it eliminates recurring relines, adhesives, and bone loss.',
      },
    ],
    eligibleDentistIds: ['dr-younas-baloch'],
  },
  {
    id: 'corticobasal-consultation',
    category: 'Corticobasal Implants',
    name: '3–7 Day Basal Implant & Bone Assessment',
    durationMinutes: 45,
    feeEstimate: 'Diagnostic Consult',
    summary:
      'In-person surgical eligibility evaluation with Dr. M. Younis—including second opinions for severe bone loss cases.',
    overview:
      'If you have been told you are "not a candidate" for implants or want clarity before committing to full-mouth restoration, this focused consultation at Family Dental Clinic & International Basal Implants Center gives you a definitive answer, exact 3-to-7-day timeline, and transparent treatment plan.',
    idealFor: [
      'Patients seeking a second opinion after being told they lack bone',
      'TikTok, Instagram, or YouTube viewers ready to evaluate eligibility in person',
      'Adults 40–75+ planning full-arch or multi-tooth restoration',
    ],
    steps: [
      {
        title: 'Dental & Medical History Review',
        detail:
          'Discuss denture history, diabetes/BP status, chewing pain, and your timeline goals.',
      },
      {
        title: 'Cortical Bone & Bite Evaluation',
        detail:
          'Assess available basal bone thickness on panoramic/CBCT imaging and examine opposing jaw clearance.',
      },
      {
        title: 'Clear Roadmap & Fee Breakdown',
        detail:
          'Receive a written treatment plan, case timeline (3–7 days for suitable patients), and transparent investment estimate.',
      },
    ],
    aftercare:
      'No recovery needed. Our front desk coordinates follow-up questions directly on WhatsApp if you need time to review your plan with family.',
    faqs: [
      {
        question: 'Should I bring my OPG or CBCT scan?',
        answer:
          'Yes—if you have a recent OPG X-ray or CBCT scan, bring it along or send a photo to our front desk on WhatsApp beforehand.',
      },
      {
        question: 'Is there pressure to start surgery immediately?',
        answer:
          'Never. You receive a clear diagnosis and fee scope so you can make an informed decision with your family.',
      },
    ],
    eligibleDentistIds: ['dr-younas-baloch'],
  },
  {
    id: 'partial-basal-implants',
    category: 'Corticobasal Implants',
    name: 'Segmental Basal Implants (3+ Missing Teeth)',
    durationMinutes: 60,
    feeEstimate: 'Partial Arch Bridge',
    summary:
      'Fixed multi-tooth bridge restoration on cortical implants—restoring chewing power on back molars or front teeth in 3–7 days for suitable patients.',
    overview:
      'When three or more adjacent teeth are missing, chewing shifts unevenly onto remaining teeth, accelerating wear and fracture. Segmental basal implants provide an independent fixed bridge anchored in cortical bone without grinding down healthy neighboring teeth.',
    idealFor: [
      'Missing 3 or more back chewing teeth on one side',
      'Replacing uncomfortable partial metal/acrylic dentures',
      'Avoiding traditional 6-month delayed implant healing',
    ],
    steps: [
      {
        title: 'Segmental Cortical Assessment',
        detail: 'Confirm bone height and nerve/sinus clearances in the missing span.',
      },
      {
        title: 'Basal Implant Placement',
        detail: 'Cortical engagement that often avoids grafts and sinus lifts in suitable patients.',
      },
      {
        title: 'Fixed Bridge Delivery (3–7 Days for Suitable Patients)',
        detail: 'Rigid splinted ceramic/acrylic bridge restored to natural chewing function.',
      },
    ],
    aftercare:
      'Maintain interdental cleaning beneath the bridge pontics and avoid biting hard shells or ice during early cortical adaptation.',
    faqs: [
      {
        question: 'Why not just get a removable partial denture?',
        answer:
          'Partial dentures clasp onto natural teeth, loosen those anchor teeth over time, and allow underlying jawbone to keep shrinking.',
      },
      {
        question: 'Can I chew normally after healing?',
        answer:
          'Yes—once cortical integration stabilizes, patients comfortably return to normal everyday foods including meats and crisp fruits.',
      },
    ],
    eligibleDentistIds: ['dr-younas-baloch'],
  },
  {
    id: 'endodontic-restorative',
    category: 'Restorative & Preventive',
    name: 'Root Canal & Tooth-Colored Restorations',
    durationMinutes: 45,
    feeEstimate: 'Tooth Preservation',
    summary:
      'Endodontic therapy under local anesthesia and shade-matched composite fillings to preserve salvageable natural teeth.',
    overview:
      'Before recommending extractions or implants, we evaluate every tooth for preservation. Salvageable teeth with deep cavities or nerve inflammation are treated comfortably with rotary root canal care and bonded composite restorations.',
    idealFor: [
      'Hot/cold sensitivity or localized pain when biting',
      'Chipped enamel or cavities in natural teeth',
      'Saving strategic natural teeth during mouth rehabilitation',
    ],
    steps: [
      {
        title: 'Vitality & X-Ray Assessment',
        detail: 'Verify root health and determine whether preservation is predictable.',
      },
      {
        title: 'Gentle Anesthesia & Cleaning',
        detail: 'Eliminate bacteria from decay or root canals with modern rotary instruments.',
      },
      {
        title: 'Protective Seal & Restoration',
        detail: 'Restore tooth strength and natural shade to match your smile.',
      },
    ],
    aftercare:
      'Wait until local numbness wears off before chewing; molar root-canal teeth often require a protective crown afterward.',
    faqs: [
      {
        question: 'Do you extract all teeth or save healthy ones?',
        answer:
          'We evaluate every tooth objectively—healthy, strategically sound teeth are preserved whenever clinically predictable.',
      },
      {
        question: 'How long does a filling or root canal visit take?',
        answer:
          'Simple composite restorations take 30–45 minutes; root canal therapy typically completes in 1–2 visits.',
      },
    ],
    eligibleDentistIds: ['dr-younas-baloch', 'associate-dental-surgeon'],
  },
  {
    id: 'periodontal-hygiene',
    category: 'Restorative & Preventive',
    name: 'Ultrasonic Scaling & Gum Stabilization',
    durationMinutes: 45,
    feeEstimate: 'Preventive Hygiene',
    summary:
      'Deep ultrasonic tartar removal, polishing, and periodontal infection control for natural teeth and implants.',
    overview:
      'Gum inflammation is a leading cause of tooth mobility and implant complications. Gentle piezo ultrasonic scaling removes hardened deposits above and below the gumline, stabilizing tissue health before restorative or implant care.',
    idealFor: [
      'Bleeding gums, bad breath, or heavy tartar buildup',
      'Routine 6-month maintenance for existing bridges and implants',
      'Pre-implant gum stabilization',
    ],
    steps: [
      {
        title: 'Periodontal Screening',
        detail: 'Measure gum pocket depths and locate subgingival calculus.',
      },
      {
        title: 'Ultrasonic Debridement',
        detail: 'Gentle vibration and warm water irrigation without scraping healthy enamel.',
      },
      {
        title: 'Polishing & Home Hygiene Plan',
        detail: 'Smooth enamel and demonstrate water-flosser or interdental care.',
      },
    ],
    aftercare:
      'Avoid strongly staining tea or coffee for 2 hours post-polishing and switch to a soft-bristle brush.',
    faqs: [
      {
        question: 'Can scaling loosen teeth?',
        answer:
          'No. When heavy tartar is removed from teeth with advanced bone loss, temporary mobility may feel noticeable because tartar was acting like a false splint—removing the infection is essential to stop further bone loss.',
      },
      {
        question: 'How often should implant patients schedule hygiene?',
        answer: 'Every 6 months for routine examination and specialized maintenance.',
      },
    ],
    eligibleDentistIds: ['associate-dental-surgeon', 'dr-younas-baloch'],
  },
  {
    id: 'hollywood-smile',
    category: 'Cosmetic & Aligners',
    name: 'Hollywood Smile & Porcelain Veneers',
    durationMinutes: 60,
    feeEstimate: 'Smile Design',
    summary:
      'Custom ultra-thin E-max porcelain veneers, digital smile proportion design, and natural shade harmony tailored to your facial features.',
    overview:
      'A lasting Hollywood Smile is never a one-size-fits-all opaque white block—it balances tooth length, lip line curvature, natural enamel translucency, and bite stability. We design your new smile digitally first so you can preview tooth shape and shade before conservative porcelain veneer or ceramic crown placement.',
    idealFor: [
      'Deep intrinsic tooth discoloration resistant to whitening',
      'Worn, chipped, uneven, or small front teeth',
      'Visible gaps (diastema) or asymmetric smile line in photos',
    ],
    steps: [
      {
        title: 'Digital Smile Design & Facial Proportion Mapping',
        detail:
          'Capture facial photographs, bite records, and shade targets to design natural tooth proportions before touching enamel.',
      },
      {
        title: 'Conservative Preparation & Trial Smile Mock-Up',
        detail:
          'Minimal-prep enamel shaping where needed and a physical trial mock-up so you approve aesthetics and speech comfort.',
      },
      {
        title: 'Hand-Layered E-Max Porcelain Bonding',
        detail:
          'Precision adhesive bonding of custom ceramic veneers for stain resistance, natural light reflection, and durable biting strength.',
      },
    ],
    aftercare:
      'Avoid biting directly into hard ice, nutshells, or fingernails; wear a protective nightguard if you clench or grind your teeth during sleep.',
    faqs: [
      {
        question: 'Will my Hollywood Smile look unnaturally bright or bulky?',
        answer:
          'No. We match porcelain translucency and surface texture to natural enamel—choosing between natural pearlescent shades or brighter Hollywood tones based on your skin tone and preference.',
      },
      {
        question: 'How long do porcelain veneers last?',
        answer:
          'With proper oral hygiene and routine 6-month dental checkups, high-grade E-max porcelain veneers typically last 10 to 15+ years without staining.',
      },
    ],
    eligibleDentistIds: ['dr-younas-baloch', 'associate-dental-surgeon'],
  },
  {
    id: 'dental-aligners',
    category: 'Cosmetic & Aligners',
    name: 'Fixed Braces & Clear Dental Aligners',
    durationMinutes: 45,
    feeEstimate: 'Orthodontic Alignment',
    summary:
      'Fixed orthodontic braces and transparent aligner therapy provided by Dr. M. Younis to straighten malaligned and crooked teeth.',
    overview:
      'Whether you require precision fixed braces for complex crowding and bite misalignment or discreet removable clear aligners, Dr. M. Younis designs a structured orthodontic plan tailored to your tooth movement and facial balance.',
    idealFor: [
      'Malaligned, rotated, or crooked upper and lower teeth',
      'Overcrowding, spacing gaps (diastema), or bite discrepancies',
      'Teens and adults seeking fixed braces or clear aligner correction',
    ],
    steps: [
      {
        title: 'Orthodontic Bite & Jaw Analysis',
        detail:
          'Evaluate tooth crowding, gum support, and jaw symmetry to choose fixed braces or clear aligners.',
      },
      {
        title: 'Precision Bracket or Aligner Placement',
        detail:
          'Begin guided orthodontic movement with regular monthly or bi-weekly alignment monitoring.',
      },
      {
        title: 'Final Alignment & Retainer Stabilization',
        detail:
          'Protect your straightened smile with custom retainers once teeth reach balanced alignment.',
      },
    ],
    aftercare:
      'Wear aligners 20 to 22 hours daily, removing them only to eat, drink anything other than cool water, and brush/floss.',
    faqs: [
      {
        question: 'How noticeable are clear dental aligners in person?',
        answer:
          'They are fabricated from medical-grade transparent polymer that sits flush against your teeth, making them virtually unnoticeable in conversation and photos.',
      },
      {
        question: 'Can I eat normally during clear aligner treatment?',
        answer:
          'Yes. Because aligners are removable, you take them out before meals—enjoying normal foods without worrying about broken wires or brackets.',
      },
    ],
    eligibleDentistIds: ['dr-younas-baloch', 'associate-dental-surgeon'],
  },
  {
    id: 'urgent-relief',
    category: 'Urgent Care',
    name: 'Same-Day Toothache & Prosthetic Relief',
    durationMinutes: 30,
    feeEstimate: 'Urgent Triage',
    summary:
      'Priority emergency care for acute chewing pain, gum swelling, broken teeth, or loose crowns/bridges.',
    overview:
      'Acute dental pain or a dislodged bridge disrupts sleep and eating immediately. Our clinic reserves daily urgent slots for rapid pain relief, infection drainage, temporary stabilization, and definitive follow-up planning.',
    idealFor: [
      'Severe throbbing toothache or facial/gum swelling',
      'Loose bridge, detached crown, or broken denture',
      'Sudden trauma or fractured front tooth',
    ],
    steps: [
      {
        title: 'Targeted Emergency Triage',
        detail: 'Immediate diagnostic X-ray and clinical assessment of the painful site.',
      },
      {
        title: 'Rapid Pain & Infection Control',
        detail: 'Local anesthesia, drainage, sedative dressing, or prosthetic stabilization.',
      },
      {
        title: 'Follow-Up Recovery Plan',
        detail: 'Clear medication guidance and priority scheduling for definitive repair.',
      },
    ],
    aftercare:
      'Follow prescribed antibiotic/analgesic instructions and avoid chewing directly on the treated area until stabilized.',
    faqs: [
      {
        question: 'What if I need immediate relief today and no slot shows?',
        answer:
          'Use the WhatsApp Front Desk button immediately—our receptionist keeps daily emergency buffer windows.',
      },
      {
        question: 'Can a detached crown or bridge be re-cemented?',
        answer:
          'Often yes, provided the underlying tooth or implant abutment is intact. Bring the clean restoration with you.',
      },
    ],
    eligibleDentistIds: ['dr-younas-baloch', 'associate-dental-surgeon'],
  },
];

export const OTHER_DENTAL_SERVICE_ID = 'other-dental';

export interface BookingConsultationOption {
  id: string;
  name: string;
  durationMinutes: number;
  feeEstimate: string;
  defaultConcern: PatientConcern;
  eligibleDentistIds: string[];
  isOther?: boolean;
}

export interface BookingConsultationGroup {
  label: string;
  options: BookingConsultationOption[];
}

const BOTH_CLINICIANS = ['dr-younas-baloch', 'associate-dental-surgeon'];
const IMPLANT_CLINICIAN = ['dr-younas-baloch'];

export const BOOKING_CONSULTATION_GROUPS: BookingConsultationGroup[] = [
  {
    label: 'Implants & Denture Rescue',
    options: [
      {
        id: 'corticobasal-full-arch',
        name: 'Full-Mouth Corticobasal Implants (Fixed Teeth in 3–7 Days)',
        durationMinutes: 60,
        feeEstimate: 'PKR 500k–1.5M+ Scope',
        defaultConcern: 'no_bone_rejected',
        eligibleDentistIds: IMPLANT_CLINICIAN,
      },
      {
        id: 'failed-implant-rescue',
        name: 'Failed Implant & Loose Denture Rescue',
        durationMinutes: 45,
        feeEstimate: 'Case-Based Assessment',
        defaultConcern: 'loose_dentures',
        eligibleDentistIds: IMPLANT_CLINICIAN,
      },
      {
        id: 'corticobasal-consultation',
        name: '3–7 Day Basal Implant & Bone Assessment',
        durationMinutes: 45,
        feeEstimate: 'Consultation & Bone Review',
        defaultConcern: 'no_bone_rejected',
        eligibleDentistIds: IMPLANT_CLINICIAN,
      },
      {
        id: 'partial-basal-implants',
        name: 'Segmental Basal Implants (3+ Missing Teeth)',
        durationMinutes: 45,
        feeEstimate: 'Per-Arch Clinical Plan',
        defaultConcern: 'missing_teeth',
        eligibleDentistIds: IMPLANT_CLINICIAN,
      },
      {
        id: 'single-tooth-implant',
        name: 'Single-Tooth Dental Implant',
        durationMinutes: 45,
        feeEstimate: 'Consultation Required',
        defaultConcern: 'missing_teeth',
        eligibleDentistIds: IMPLANT_CLINICIAN,
      },
      {
        id: 'complete-partial-dentures',
        name: 'Complete / Partial Dentures (Removable & Flexible)',
        durationMinutes: 40,
        feeEstimate: 'Consultation Required',
        defaultConcern: 'loose_dentures',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
    ],
  },
  {
    label: 'General & Preventive Dentistry',
    options: [
      {
        id: 'general-dental-checkup',
        name: 'General Dental Checkup & Consultation',
        durationMinutes: 30,
        feeEstimate: 'Consultation & Exam',
        defaultConcern: 'general_care',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
      {
        id: 'periodontal-hygiene',
        name: 'Ultrasonic Scaling, Polishing & Gum Stabilization',
        durationMinutes: 45,
        feeEstimate: 'PKR 4,000–12,000',
        defaultConcern: 'general_care',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
      {
        id: 'digital-dental-xray',
        name: 'Digital Dental X-Ray (OPG / Periapical)',
        durationMinutes: 20,
        feeEstimate: 'Diagnostic Scan',
        defaultConcern: 'general_care',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
      {
        id: 'tooth-colored-fillings',
        name: 'Tooth-Colored Fillings & Cavity Care',
        durationMinutes: 40,
        feeEstimate: 'Consultation Required',
        defaultConcern: 'general_care',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
      {
        id: 'tooth-extraction',
        name: 'Oral Surgery & Tooth Extraction',
        durationMinutes: 40,
        feeEstimate: 'Consultation Required',
        defaultConcern: 'urgent_pain',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
      {
        id: 'wisdom-tooth-extraction',
        name: 'Wisdom Tooth Assessment & Extraction',
        durationMinutes: 45,
        feeEstimate: 'Consultation Required',
        defaultConcern: 'urgent_pain',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
    ],
  },
  {
    label: 'Root Canal & Restorative',
    options: [
      {
        id: 'endodontic-restorative',
        name: 'Root Canal Treatment (Endodontics)',
        durationMinutes: 60,
        feeEstimate: 'PKR 8,000–25,000',
        defaultConcern: 'urgent_pain',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
      {
        id: 'crowns-and-bridges',
        name: 'Dental Crowns & Fixed Bridges (Zirconia / PFM)',
        durationMinutes: 45,
        feeEstimate: 'Consultation Required',
        defaultConcern: 'missing_teeth',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
      {
        id: 'broken-crown-repair',
        name: 'Broken Crown, Bridge or Filling Repair',
        durationMinutes: 35,
        feeEstimate: 'Consultation Required',
        defaultConcern: 'urgent_pain',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
      {
        id: 'inlays-onlays-reconstruction',
        name: 'Inlays, Onlays & Tooth Reconstruction',
        durationMinutes: 50,
        feeEstimate: 'Consultation Required',
        defaultConcern: 'general_care',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
    ],
  },
  {
    label: 'Cosmetic Dentistry & Smile Design',
    options: [
      {
        id: 'hollywood-smile',
        name: 'Hollywood Smile & Porcelain Veneers',
        durationMinutes: 60,
        feeEstimate: 'Custom Smile Plan',
        defaultConcern: 'general_care',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
      {
        id: 'teeth-whitening',
        name: 'Professional Teeth Whitening / Bleaching',
        durationMinutes: 45,
        feeEstimate: 'Consultation Required',
        defaultConcern: 'general_care',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
      {
        id: 'smile-design-bonding',
        name: 'Smile Design & Gap Closure (Bonding)',
        durationMinutes: 45,
        feeEstimate: 'Consultation Required',
        defaultConcern: 'general_care',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
      {
        id: 'gum-contouring',
        name: 'Gum Contouring & Depigmentation',
        durationMinutes: 45,
        feeEstimate: 'Consultation Required',
        defaultConcern: 'general_care',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
    ],
  },
  {
    label: 'Braces, Aligners & Bite Care',
    options: [
      {
        id: 'dental-aligners',
        name: 'Fixed Braces & Clear Dental Aligners',
        durationMinutes: 45,
        feeEstimate: 'Orthodontic Plan',
        defaultConcern: 'general_care',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
      {
        id: 'pediatric-dentistry',
        name: 'Pediatric / Kids Dentistry (Checkups & Sealants)',
        durationMinutes: 30,
        feeEstimate: 'Consultation Required',
        defaultConcern: 'general_care',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
      {
        id: 'retainers-orthodontic-followup',
        name: 'Retainers & Orthodontic Follow-Up',
        durationMinutes: 30,
        feeEstimate: 'Consultation Required',
        defaultConcern: 'general_care',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
      {
        id: 'tmj-night-guard',
        name: 'TMJ / Jaw Pain & Night Guard',
        durationMinutes: 40,
        feeEstimate: 'Consultation Required',
        defaultConcern: 'urgent_pain',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
    ],
  },
  {
    label: 'Urgent Dental Care',
    options: [
      {
        id: 'urgent-relief',
        name: 'Same-Day Toothache & Prosthetic Relief',
        durationMinutes: 30,
        feeEstimate: 'Emergency Exam',
        defaultConcern: 'urgent_pain',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
      {
        id: 'swelling-abscess-emergency',
        name: 'Swelling, Abscess or Dental Emergency',
        durationMinutes: 30,
        feeEstimate: 'Urgent Assessment',
        defaultConcern: 'urgent_pain',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
      {
        id: 'chipped-knocked-out-tooth',
        name: 'Chipped / Knocked-Out Tooth Care',
        durationMinutes: 30,
        feeEstimate: 'Urgent Assessment',
        defaultConcern: 'urgent_pain',
        eligibleDentistIds: BOTH_CLINICIANS,
      },
    ],
  },
  {
    label: 'Other',
    options: [
      {
        id: OTHER_DENTAL_SERVICE_ID,
        name: 'Other (Describe Your Issue)',
        durationMinutes: 30,
        feeEstimate: 'Consultation & Assessment',
        defaultConcern: 'general_care',
        eligibleDentistIds: BOTH_CLINICIANS,
        isOther: true,
      },
    ],
  },
];

export const ALL_BOOKING_CONSULTATION_OPTIONS: BookingConsultationOption[] =
  BOOKING_CONSULTATION_GROUPS.flatMap((group) => group.options);

export function findBookingConsultationOption(id?: string | null): BookingConsultationOption {
  if (id) {
    const match = ALL_BOOKING_CONSULTATION_OPTIONS.find((opt) => opt.id === id);
    if (match) return match;
  }
  return ALL_BOOKING_CONSULTATION_OPTIONS[0];
}

export const CLINIC_DENTISTS: Dentist[] = [
  {
    id: 'dr-younas-baloch',
    name: 'Dr. M. Younis',
    credentials: 'BDS, RDS · Dental surgeon with a focus on basal implants',
    role: 'Principal Dental Surgeon & Corticobasal Implantologist',
    specialty: 'Corticobasal Implants (3–7 Days for Suitable Patients) & Fixed Braces',
    experienceLabel: '25 Years Clinical Experience',
    workingDaysLabel: 'Mon – Sat · 11:00 – 21:00',
    initials: 'MY',
    portraitUrl: '/src/assets/images/dr_m_younis_portrait_1797747423295.jpg',
    bio: 'Dental surgeon with a focus on basal implants and 25 years in clinical dentistry—delivering fixed teeth in 3–7 days for suitable patients, often avoiding grafts and sinus lifts, alongside fixed braces for crooked teeth.',
    slotTimes: ['11:00', '12:00', '13:00', '14:00', '15:00', '16:30', '17:30', '18:30', '19:30', '20:30'],
  },
  {
    id: 'associate-dental-surgeon',
    name: 'Associate Dental Surgeon',
    credentials: 'BDS',
    role: 'General, Restorative & Preventive Care',
    specialty: 'Checkups, Ultrasonic Scaling, Fillings & Routine Care',
    experienceLabel: 'Clinic Surgical Team',
    workingDaysLabel: 'Mon – Sat · 11:00 – 21:00',
    initials: 'AD',
    bio: 'Supports routine oral examinations, ultrasonic hygiene, tooth-colored restorations, and pre-implant stabilization alongside Dr. M. Younis at Family Dental Clinic.',
    slotTimes: ['11:00', '11:45', '12:30', '13:15', '14:00', '15:30', '16:30', '17:30', '18:30', '19:30', '20:15'],
  },
];

export const CLINICAL_PROOF_METRICS = [
  {
    value: '3–7 Days',
    label: 'Fixed Bridge Delivery',
    detail: 'Implant-supported fixed teeth in 3–7 days for suitable patients.',
  },
  {
    value: 'Often No Bone Graft',
    label: 'Bone Graft & Sinus Lift',
    detail: 'Many suitable patients can avoid a bone graft or sinus lift.',
  },
  {
    value: '25 Years',
    label: 'Clinical Dentistry',
    detail: 'Dental surgeon with a focus on basal implants.',
  },
  {
    value: 'Free X-Ray Check',
    label: 'WhatsApp Pre-Check',
    detail: 'Send your existing X-ray on WhatsApp before you travel.',
  },
];

export const DOCTOR_PROFILE = {
  name: 'Dr. M. Younis',
  credentials: 'Dental surgeon with a focus on basal implants',
  experienceYears: '25 Years in Clinical Dentistry',
  teamSummary: 'Family Dental Clinic & International Basal Implants Center, Rawalpindi',
  headline:
    'Implant-supported fixed teeth in 3–7 days for suitable patients, often avoiding grafts and sinus lifts.',
  biography: [
    'Dr. M. Younis is a dental surgeon with a focus on basal implants, practicing at Family Dental Clinic & International Basal Implants Center in Gulzar-e-Quaid, Rawalpindi. With 25 years in clinical dentistry, he plans implant-supported fixed teeth in 3–7 days for suitable patients, often avoiding grafts and sinus lifts.',
    'Focused on careful case selection and conservative planning in dental implants, Dr. Younis also provides fixed braces treatment for patients with malaligned and crooked teeth, alongside cosmetic smile design and tooth-preserving restorative care. His clinic’s social media channels share patient feedback videos and treatment walkthroughs.',
  ],
  clinicalFocusAreas: [
    {
      title: 'Corticobasal Fixed Teeth in 3–7 Days',
      detail: 'Immediate-load basal implants that often avoid grafts and sinus lifts in suitable patients.',
    },
    {
      title: 'Implant & Denture Evaluation',
      detail: 'Options for replacing loose dentures or failed conventional implants after a clinical exam.',
    },
    {
      title: 'Fixed Braces & Orthodontic Alignment',
      detail: 'Comprehensive fixed braces and aligner care for malaligned, crowded, and crooked teeth.',
    },
    {
      title: 'Hollywood Smile & Restorative Dentistry',
      detail: 'Natural-shade porcelain veneers, root canal care, and preventive periodontal maintenance.',
    },
  ],
};

export interface DoctorIcpReel {
  id: 'english';
  languageLabel: string;
  title: string;
  audienceNote: string;
  summary: string;
  originalUrl: string;
  embedUrl: string;
}

export const DOCTOR_ICP_REELS: DoctorIcpReel[] = [
  {
    id: 'english',
    languageLabel: 'English Briefing',
    title: 'Dr. M. Younis — Corticobasal Implantology Briefing',
    audienceNote: 'Clinical Video Overview',
    summary:
      'Dr. M. Younis explains minimally invasive corticobasal implant treatment for severe bone loss and denture rescue within a 3 to 7 day visit window.',
    originalUrl: 'https://www.instagram.com/reel/DSAWtLmFM7q/',
    embedUrl: 'https://www.instagram.com/reel/DSAWtLmFM7q/embed/',
  },
];

export interface DoctorVideoChapter {
  id: string;
  number: string;
  duration: string;
  title: string;
  topicTag: string;
  summary: string;
  keyTakeaways: string[];
  linkedServiceId: string;
}

export const DOCTOR_VIDEO_CHAPTERS: DoctorVideoChapter[] = [
  {
    id: 'why-no-bone-graft',
    number: '01',
    duration: '02:45',
    title: 'When Basal Implants May Avoid Bone Grafting or Sinus Lifts',
    topicTag: 'Treatment Planning',
    summary:
      'Dr. M. Younis explains how engaging the dense cortical bone plate often avoids grafts and sinus lifts in suitable patients.',
    keyTakeaways: [
      'Often avoids grafts and sinus lifts in suitable patients',
      'How cortical anchorage supports stability on Day 1',
      '25 years of clinical dentistry experience',
    ],
    linkedServiceId: 'corticobasal-consultation',
  },
  {
    id: 'inside-implant-protocol',
    number: '02',
    duration: '03:20',
    title: 'Inside the 3–7 Day Corticobasal Implant Timeline',
    topicTag: 'Treatment Walkthrough',
    summary:
      'A step-by-step clinical walkthrough of placement, rigid framework splinting, and final fixed bridge delivery in 3–7 days for suitable patients.',
    keyTakeaways: [
      'Day 1: Implant placement in dense basal bone',
      'Day 2–3: Rigid cross-arch splinting & natural bite alignment',
      'Day 3–7: Fixed teeth delivered for suitable patients',
    ],
    linkedServiceId: 'corticobasal-full-arch',
  },
  {
    id: 'denture-to-fixed-teeth',
    number: '03',
    duration: '02:55',
    title: 'Fixed Braces, Denture Rescue & Patient Feedback',
    topicTag: 'Patient Education',
    summary:
      'See how Dr. M. Younis discusses fixed-bridge options for denture wearers and alignment through fixed braces for malaligned and crooked teeth.',
    keyTakeaways: [
      'Smooth-neck basal implants designed for fixed bridges',
      'Fixed braces & alignment options for crooked and malaligned teeth',
      'Patient walkthroughs shared on official social channels',
    ],
    linkedServiceId: 'dental-aligners',
  },
];

export const CORTICOBASAL_COMPARISON = [
  {
    dimension: 'Waiting Time to Fixed Teeth',
    traditional: '6 to 12+ months with multiple healing delays',
    corticobasal: '3–7 days for suitable patients',
  },
  {
    dimension: 'Severe Jawbone Loss',
    traditional: 'Often rejected as "not enough bone" or pushed into bone grafting',
    corticobasal: 'May suit some patients with severe bone loss, after an examination',
  },
  {
    dimension: 'Sinus Lifts & Bone Grafts',
    traditional: 'Frequent sinus lift surgery, donor grafts, and higher surgical cost',
    corticobasal: 'Often avoids grafts and sinus lifts in suitable patients',
  },
];

export const CLINIC_OBJECTIONS_FAQ = [
  {
    question: 'Why did another dentist tell me I do not have enough bone for implants?',
    answer:
      'Conventional implants are placed into the upper spongy (cancellous) jawbone, which shrinks after teeth are lost or under long-term dentures. Corticobasal implants anchor deeper into the dense basal cortical bone layer. May suit some patients with severe bone loss, after an examination.',
  },
  {
    question: 'Is immediate 3–7 day loading actually safe, or is it rushed?',
    answer:
      'It can suit some patients, but not everyone. Like all implant treatment, it has risks, including implant failure and infection. Dr. Younis will explain the risks and other options before you decide.',
  },
  {
    question: 'Can this replace loose dentures or rescue failed conventional implants?',
    answer:
      'Yes, it may be an option after an examination. Full-arch corticobasal rehabilitation is designed for patients struggling with loose dentures or failed traditional implants.',
  },
  {
    question: 'What is the typical investment for full-mouth restoration?',
    answer:
      'Full-arch and full-mouth corticobasal rehabilitations typically range from PKR 500,000 to PKR 1,500,000+ depending on single vs. dual arch scope and prosthetic material, with a clear written treatment roadmap provided after your clinical assessment.',
  },
];

export const CASE_GALLERY_CATEGORIES: CaseGalleryCategory[] = [
  'All',
  'Corticobasal Implants',
  'Denture Rescue',
  'Hollywood Smile',
  'Clear Aligners',
];

export const CLINICAL_CASE_STUDIES: ClinicalCaseStudy[] = [
  {
    id: 'case-full-arch-basal',
    category: 'Corticobasal Implants',
    serviceId: 'corticobasal-full-arch',
    title: 'Severe Upper & Lower Bone Loss Restored in 3–7 Days for Suitable Patients',
    patientProfile: 'Age 58 · Rejected by 2 clinics for sinus lift',
    timeline: '3–7 days for suitable patients',
    beforeSummary:
      'Long-standing edentulism with advanced posterior jawbone resorption, failing root stumps, and inability to chew solid meals.',
    beforeClinicalSigns: [
      'Maxillary sinus pneumatization (<3mm vertical bone height)',
      'Advised 9-month staged sinus lift & iliac bone grafting elsewhere',
      'Restricted to soft boiled foods and soups',
    ],
    afterOutcome:
      'Single-piece cortical basal implants engaged dense basal bone, followed by a rigid cross-arch fixed zirconia bridge delivered in 3–7 days for suitable patients.',
    afterClinicalSpecs: [
      'Often avoids grafts and sinus lifts in suitable patients',
      'Full cross-arch splinting completed in 3–7 days for suitable patients',
      'Balanced bilateral occlusion restored for normal dining',
    ],
    beforeImageUrl: '/src/assets/images/case_before_edentulous_1797607110480.jpg',
    beforeImageAlt:
      'Older patient before corticobasal implant treatment showing missing teeth and thin resorbed gum ridge',
    imageUrl: '/src/assets/images/case_after_implants_1797607123941.jpg',
    imageAlt:
      'Same patient smiling confidently with fixed implant-supported teeth after corticobasal restoration',
  },
  {
    id: 'case-hollywood-emax',
    category: 'Hollywood Smile',
    serviceId: 'hollywood-smile',
    title: 'Conservative E-Max Porcelain Smile & Symmetry Redesign',
    patientProfile: 'Age 34 · Deep tetracycline staining & edge wear',
    timeline: 'Completed in 5 Days',
    beforeSummary:
      'Intrinsic gray-brown enamel discoloration unresponsive to whitening, worn incisal edges, and uneven lateral tooth proportions.',
    beforeClinicalSigns: [
      'Deep developmental enamel staining across upper smile zone',
      'Chipped upper central edges and asymmetric midline cant',
      'Reluctance to smile openly in family & workplace photos',
    ],
    afterOutcome:
      'Digital Smile Design trial mock-up followed by 10 ultra-thin hand-layered E-max porcelain veneers preserving natural enamel translucency.',
    afterClinicalSpecs: [
      'Minimal-prep enamel conservation with calibrated depth guides',
      'Natural pearlescent B1/BL4 shade gradient — non-opaque finish',
      'Protective occlusal equilibration and nightguard delivery',
    ],
    beforeImageUrl: '/src/assets/images/case_hollywood_before_pk_1797607277127.jpg',
    beforeImageAlt:
      'Pakistani patient before porcelain veneer treatment showing stained and uneven front teeth',
    imageUrl: '/src/assets/images/case_hollywood_after_pk_1797607292293.jpg',
    imageAlt:
      'Same Pakistani patient smiling with natural-looking E-max porcelain veneers after treatment',
  },
  {
    id: 'case-denture-rescue',
    category: 'Denture Rescue',
    serviceId: 'failed-implant-rescue',
    title: '12-Year Loose Denture & Sore Gum Transition to Fixed Bridge',
    patientProfile: 'Age 66 · Dependent on daily denture adhesive',
    timeline: 'Delivered in 4 Days',
    beforeSummary:
      'Upper palate-covering acrylic denture slipping during speech and lower knife-edge ridge causing recurring mucosal pressure sores.',
    beforeClinicalSigns: [
      'Daily denture adhesive failure during meals and conversation',
      'Palate coverage blunting taste and triggering gag reflex',
      'Two failed conventional rough-threaded implants removed previously',
    ],
    afterOutcome:
      'Palate-free fixed basal implant bridge anchored into cortical bone—restoring natural taste perception and confident biting.',
    afterClinicalSpecs: [
      'Open-palate fixed bridge profile with easy water-flosser access',
      'Smooth polished titanium necks resisting bacterial plaque',
      'Zero removable plates at bedtime',
    ],
  },
  {
    id: 'case-aligner-crowding',
    category: 'Clear Aligners',
    serviceId: 'dental-aligners',
    title: 'Adult Front Crowding & Relapse Spacing Without Metal Braces',
    patientProfile: 'Age 29 · Post-braces crowding relapse',
    timeline: '8 Months · 18 Aligner Stages',
    beforeSummary:
      'Rotated lower incisors and upper midline spacing after discontinuing retainers years ago; client required camera-ready aesthetics for work.',
    beforeClinicalSigns: [
      'Moderate anterior crowding causing food trapping & gum inflammation',
      'Visible 2mm upper diastema and shifted bite midline',
      'Declined metal brackets due to frequent client meetings',
    ],
    afterOutcome:
      'Removable sequential clear aligner trays guided predictable tooth alignment and bite leveling, locked with discreet nightly retainers.',
    afterClinicalSpecs: [
      'Staged 3D bite alignment with bi-weekly tray progression',
      'Unrestricted meals and normal brushing throughout treatment',
      'Dual-arch clear retention protocol to prevent future relapse',
    ],
  },
];

export interface ParsedInstagramReel {
  originalUrl: string;
  embedUrl: string;
}

export function parseInstagramReelUrls(raw?: string): ParsedInstagramReel[] {
  if (!raw) return [];
  const lines = raw
    .split(/[\n,\s]+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const parsed: ParsedInstagramReel[] = [];
  for (const line of lines) {
    try {
      const url = new URL(line);
      const host = url.hostname.replace(/^www\./, '');
      if (host !== 'instagram.com' && host !== 'instagr.am') continue;
      const match = url.pathname.match(/^\/(reel|reels|p)\/([a-zA-Z0-9_-]+)/);
      if (!match) continue;
      const kind = match[1] === 'p' ? 'p' : 'reel';
      const code = match[2];
      parsed.push({
        originalUrl: `https://www.instagram.com/${kind}/${code}/`,
        embedUrl: `https://www.instagram.com/${kind}/${code}/embed/`,
      });
    } catch {
      // Ignore malformed lines cleanly
    }
  }
  return parsed.slice(0, 6);
}

export const STERILIZATION_EQUIPMENT_SHOWCASE: SterilizationEquipmentItem[] = [
  {
    id: 'class-b-autoclave',
    number: '01',
    category: 'Infection Control',
    title: 'Class-B Vacuum Autoclave & Sealed Chairside Pouches',
    summary:
      'Every surgical handpiece, elevator, and implant driver undergoes ultrasonic enzymatic wash followed by pre-vacuum Class-B steam sterilization cycles and color-verified chemical indicator sealing.',
    patientBenefit: 'Sterile instrument packs are unsealed in front of you at chairside for every visit.',
    standardLabel: 'EN 13060 Class-B Cycle',
  },
  {
    id: 'cbct-cortical-mapping',
    number: '02',
    category: '3D Diagnostics',
    title: 'Digital OPG & 3D Cortical Bone Mapping',
    summary:
      'Low-dose panoramic and 3D CBCT diagnostics measure dense basal cortical bone thickness, maxillary sinus borders, and nerve pathways prior to single-stage implant engagement.',
    patientBenefit: 'Confirms graft-free surgical feasibility and implant angulation before anesthesia.',
    standardLabel: 'Sub-Millimeter Pre-Op Plan',
  },
  {
    id: 'smooth-basal-titanium',
    number: '03',
    category: 'Surgical Hardware',
    title: 'Monoblock Smooth-Neck Cortical Implants & Rigid Splinting',
    summary:
      'Single-piece biocompatible titanium fixtures with polished mucosal necks minimize bacterial plaque adherence while cross-arch rigid splinting distributes immediate chewing forces safely.',
    patientBenefit: 'Supports fixed bridge delivery in 3–7 days for suitable patients.',
    standardLabel: 'Monoblock Ti-6Al-4V',
  },
  {
    id: 'piezo-rotary-care',
    number: '04',
    category: 'Minimally Invasive Care',
    title: 'Piezo Ultrasonic Hygiene & Torque-Controlled Rotary Endodontics',
    summary:
      'Temperature-controlled ultrasonic scalers clear deep calculus without scratching enamel or titanium, while electronic apex locators ensure accurate tooth-preserving root canal care.',
    patientBenefit: 'Gentler tissue healing, minimal post-op swelling, and predictable tooth preservation.',
    standardLabel: 'Apex-Guided & Piezo Care',
  },
];

export const FIRST_VISIT_GUIDE_STEPS: FirstVisitStep[] = [
  {
    number: '01',
    title: 'Optional Pre-Visit OPG Check on WhatsApp',
    duration: 'Before Travel',
    description:
      'Traveling to Rawalpindi or bringing an elderly parent? Send a clear photo of any existing OPG X-ray to our WhatsApp front desk (0345-5151540) before leaving home so Dr. M. Younis can confirm preliminary bone feasibility.',
  },
  {
    number: '02',
    title: 'What to Bring to Your First Appointment',
    duration: 'Arrival · 10 min',
    description:
      'Arrive at our Gulzar-e-Quaid clinic 10 minutes early with previous OPG/CBCT scans (if available), any current removable dentures, and a quick list of blood-pressure, diabetes, or blood-thinner medications.',
  },
  {
    number: '03',
    title: 'Clinical Exam & Cortical Bone Assessment',
    duration: '30 – 45 min',
    description:
      'Dr. M. Younis examines bite clearance, residual bone stability, and salvageable teeth—explaining clearly whether 3–7 day corticobasal loading, denture rescue, fixed braces, or preservation fits best.',
  },
  {
    number: '04',
    title: 'Written 3-to-7-Day Roadmap & Fee Scope',
    duration: 'Zero Pressure',
    description:
      'Leave with a written visit-by-visit timeline and transparent PKR scope to review calmly with your family—plus direct WhatsApp coordination whenever you are ready to reserve Day 1.',
  },
];

export const CLINIC_WIDE_FAQS: ClinicFaqEntry[] = [
  {
    category: 'Implants & Bone Loss',
    question: 'Why did another dentist tell me I do not have enough bone for implants?',
    answer:
      'Conventional implants rely on upper spongy (cancellous) jawbone, which shrinks rapidly after tooth loss or years under dentures. Corticobasal implants anchor deeper into the dense basal cortical bone layer, which often avoids grafts and sinus lifts in suitable patients.',
  },
  {
    category: 'Implants & Bone Loss',
    question: 'Is immediate 3 to 7 day loading actually safe, or is it rushed?',
    answer:
      'It can suit some patients, but not everyone. Like all implant treatment, it has risks, including implant failure and infection. Dr. Younis will explain the risks and other options before you decide.',
  },
  {
    category: 'Implants & Bone Loss',
    question: 'Can diabetics or seniors (60–75+) receive corticobasal implants?',
    answer:
      'Some can, if their health condition is well controlled. Dr. Younis needs to review your medical history first.',
  },
  {
    category: 'First Visit & Scans',
    question: 'Do I need an OPG or CBCT scan before booking my consultation?',
    answer:
      'If you already have a recent OPG or CBCT scan, bring it or WhatsApp a photo beforehand to 0345-5151540. If not, we advise the exact imaging needed right after Dr. M. Younis’s initial clinical evaluation.',
  },
  {
    category: 'First Visit & Scans',
    question: 'I live outside Rawalpindi. How many clinic days are needed?',
    answer:
      'Plan to visit during working hours (Mon–Sat, 11:00–21:00; Sunday off) across 3–7 days for suitable patients, including placement, framework try-in, and final fixed bridge delivery.',
  },
  {
    category: 'Safety & Comfort',
    question: 'What sterilization standards are followed for implant surgery?',
    answer:
      'All surgical instruments are cleaned enzymatically, individually packed in chemical-indicator pouches, and sterilized via Class-B vacuum autoclaving—opened strictly chairside for each patient.',
  },
  {
    category: 'Safety & Comfort',
    question: 'Is the implant procedure painful? What anesthesia is used?',
    answer:
      'Implant placement is a surgical procedure done under local anesthesia. Some pain and swelling can happen afterwards. Dr. Younis will explain what to expect in your case.',
  },
  {
    category: 'Fees & Follow-Up',
    question: 'What is the typical investment for full-mouth restoration?',
    answer:
      'Full-arch and full-mouth corticobasal rehabilitations typically range from PKR 500,000 to PKR 1,500,000+ depending on single vs. dual arch scope and prosthetic material, with a clear written roadmap provided after your exam.',
  },
  {
    category: 'Fees & Follow-Up',
    question: 'Does the front desk confirm bookings via WhatsApp?',
    answer:
      'Yes. As soon as you select a slot online, your booking reference is logged and you receive a one-tap WhatsApp summary for our front desk receptionist to enter into the clinic diary and share exact pin directions.',
  },
];

export function formatSlotDisplay(time24: string): string {
  const [hoursStr, minutesStr] = time24.split(':');
  const hours = Number(hoursStr);
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${minutesStr} ${period}`;
}

export function formatDateReadable(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getUpcomingClinicDays(
  count = 14
): { iso: string; dayName: string; dayNum: string; monthShort: string; isSunday: boolean }[] {
  const days: {
    iso: string;
    dayName: string;
    dayNum: string;
    monthShort: string;
    isSunday: boolean;
  }[] = [];
  const today = new Date();
  for (let i = 0; i < count; i++) {
    const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const yyyy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    days.push({
      iso: `${yyyy}-${mm}-${dd}`,
      dayName: i === 0 ? 'Today' : dt.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: String(dt.getDate()),
      monthShort: dt.toLocaleDateString('en-US', { month: 'short' }),
      isSunday: dt.getDay() === 0,
    });
  }
  return days;
}

export function isTimeSlotInPast(isoDate: string, time24: string): boolean {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const todayIso = `${yyyy}-${mm}-${dd}`;
  if (isoDate !== todayIso) return false;
  const [slotH, slotM] = time24.split(':').map(Number);
  const slotMinutes = slotH * 60 + slotM;
  const currentMinutes = now.getHours() * 60 + now.getMinutes() + 15;
  return slotMinutes <= currentMinutes;
}

export function buildSlotId(dentistId: string, date: string, timeSlot: string): string {
  return `${dentistId}_${date}_${timeSlot.replace(':', '')}`;
}

export function generateReferenceCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'BDC-';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function toWhatsAppNumber(phone: string): string {
  let digits = String(phone ?? '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.startsWith('92')) {
    return digits;
  }
  if (digits.startsWith('0')) {
    return `92${digits.slice(1)}`;
  }
  if (digits.length === 10 && digits.startsWith('3')) {
    return `92${digits}`;
  }
  return digits;
}

export function buildFrontDeskWhatsAppMessage(
  booking: Pick<
    AppointmentRecord,
    | 'referenceCode'
    | 'patientName'
    | 'patientPhone'
    | 'serviceName'
    | 'dentistName'
    | 'date'
    | 'timeSlot'
    | 'visitType'
    | 'referralSource'
    | 'patientConcern'
    | 'notes'
  >
): string {
  const visitLabel =
    booking.visitType === 'new-patient'
      ? 'New Patient'
      : booking.visitType === 'urgent'
        ? 'Urgent Visit'
        : 'Returning Patient';

  const lines = [
    `*New Appointment Request — ${booking.referenceCode}*`,
    `Clinic: Family Dental Clinic & International Basal Implants Center (Gulzar-e-Quaid, Rawalpindi)`,
    `Date: ${formatDateReadable(booking.date)}`,
    `Time: ${formatSlotDisplay(booking.timeSlot)}`,
    `Clinician: ${booking.dentistName}`,
    `Service: ${booking.serviceName}`,
    `Patient: ${booking.patientName} (${visitLabel})`,
    `Phone: ${booking.patientPhone}`,
  ];

  if (booking.patientConcern) {
    lines.push(`Primary Concern: ${PATIENT_CONCERN_LABELS[booking.patientConcern]}`);
  }
  if (booking.referralSource) {
    lines.push(`Source: ${REFERRAL_SOURCE_LABELS[booking.referralSource]}`);
  }
  if (booking.notes.trim()) {
    lines.push(`Notes: ${booking.notes.trim()}`);
  }
  lines.push(`— Please note in clinic diary (Front Desk: 051-5191754).`);
  return lines.join('\n');
}

export function buildFrontDeskWhatsAppUrl(
  clinicWhatsAppDigits: string,
  booking: Pick<
    AppointmentRecord,
    | 'referenceCode'
    | 'patientName'
    | 'patientPhone'
    | 'serviceName'
    | 'dentistName'
    | 'date'
    | 'timeSlot'
    | 'visitType'
    | 'referralSource'
    | 'patientConcern'
    | 'notes'
  >
): string {
  const digits =
    toWhatsAppNumber(clinicWhatsAppDigits) || DEFAULT_CLINIC_SETTINGS.whatsappNumber;
  const text = encodeURIComponent(buildFrontDeskWhatsAppMessage(booking));
  return `https://wa.me/${digits}?text=${text}`;
}

export function buildPatientReplyWhatsAppUrl(appointment: AppointmentRecord): string {
  const digits = toWhatsAppNumber(appointment.patientPhone);
  const message = [
    `Assalam-o-Alaikum ${appointment.patientName},`,
    `Your consultation (${appointment.referenceCode}) with ${appointment.dentistName} is confirmed in our clinic diary for ${formatDateReadable(appointment.date)} at ${formatSlotDisplay(appointment.timeSlot)}.`,
    `Treatment focus: ${appointment.serviceName}.`,
    `Location: Family Dental Clinic & International Basal Implants Center, Gulzar-e-Quaid, Rawalpindi (Landline: 051-5191754).`,
    `If you have a recent OPG X-ray, feel free to share a photo here before your visit.`,
  ].join('\n');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildFollowUpRecoveryWhatsAppUrl(appointment: AppointmentRecord): string {
  const digits = toWhatsAppNumber(appointment.patientPhone);
  const message = [
    `Assalam-o-Alaikum ${appointment.patientName},`,
    `This is the coordination desk at Family Dental Clinic & International Basal Implants Center following up on your recent consultation (${appointment.referenceCode}) regarding ${appointment.serviceName}.`,
    `If you or your family have any questions about the 3–7 day cortical implant plan, fixed braces, or next steps, reply here and Dr. M. Younis's team will assist you.`,
  ].join('\n');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function formatDiaryCopyLine(
  booking: Pick<
    AppointmentRecord,
    | 'referenceCode'
    | 'patientName'
    | 'patientPhone'
    | 'serviceName'
    | 'dentistName'
    | 'date'
    | 'timeSlot'
    | 'referralSource'
    | 'notes'
  >
): string {
  const sourceTag = booking.referralSource
    ? ` | Src: ${REFERRAL_SOURCE_LABELS[booking.referralSource]}`
    : '';
  const noteSuffix = booking.notes.trim() ? ` | Note: ${booking.notes.trim()}` : '';
  return `${booking.date} ${formatSlotDisplay(booking.timeSlot)} | ${booking.dentistName} | ${booking.patientName} (${booking.patientPhone}) | ${booking.serviceName} | Ref: ${booking.referenceCode}${sourceTag}${noteSuffix}`;
}
