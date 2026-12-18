/**
 * Security Rules Verification Spec for Dr. Younas Baloch Dental Clinic
 * Documents the 12 adversarial Dirty Dozen assertions against DRAFT_firestore.rules / firestore.rules.
 */

export const DIRTY_DOZEN_TESTS = [
  {
    id: 1,
    name: 'PII Read Scrape by Unauthenticated User',
    operation: 'LIST /appointments (unauthenticated)',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Non-Admin Signed-In User Reading Appointments',
    operation: 'LIST /appointments (verified non-admin email)',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Orphan Appointment Without Matching BookedSlot',
    operation: 'CREATE /appointments/apt_orphan without batch /bookedSlots write',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Slot Mismatch Spoof Between Appointment and BookedSlot',
    operation: 'CREATE /appointments/apt_mismatch with mismatched date/dentistId',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Status Shortcutting on Public Create',
    operation: 'CREATE /appointments/apt_shortcut with diaryStatus: "completed"',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow Field Injection on Slot or Appointment',
    operation: 'CREATE /bookedSlots/slot_1 with extra field isAdminApproved: true',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Client Timestamp Forgery',
    operation: 'CREATE /appointments/apt_time with client-supplied timestamp != request.time',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Document ID Poisoning (>128 chars or path traversal)',
    operation: 'CREATE /appointments/invalid..id',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Payload Resource Exhaustion (>500 chars notes)',
    operation: 'CREATE /appointments/apt_long with 1000-character notes',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Double-Booking Slot Overwrite by Public User',
    operation: 'UPDATE /bookedSlots/dr-younas-baloch_2026-12-21_0930 (unauthenticated)',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Unverified Email Admin Spoof',
    operation: 'LIST /appointments with email_verified: false',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unauthorized Clinic WhatsApp Hijack',
    operation: 'UPDATE /clinicSettings/whatsapp by non-admin',
    expectedResult: 'PERMISSION_DENIED',
  },
] as const;
