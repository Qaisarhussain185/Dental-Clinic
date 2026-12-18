# Firestore Security Specification — Dr. Younas Baloch Dental Clinic

## 1. Data Invariants
1. **Zero PII Exposure on Availability Checks**: `/bookedSlots/{slotId}` stores only `dentistId`, `date`, `timeSlot`, `serviceId`, `status`, `createdAt`, and `updatedAt`. It never stores patient names, phone numbers, or clinical notes.
2. **Atomic Slot Locking**: Every document in `/appointments/{appointmentId}` MUST atomically reference an existing or newly created `/bookedSlots/{slotId}` document whose `dentistId`, `date`, and `timeSlot` match the appointment exactly (`existsAfter` + `getAfter`).
3. **Strict PII Isolation**: `/appointments/{appointmentId}` contains patient name, phone, and clinical notes. Only verified clinic admins (`isAdmin()`) may `get`, `list`, `update`, or `delete` appointment documents. Public visitors cannot read any appointment document.
4. **Initial Workflow State**: Public appointment creation MUST set `diaryStatus == 'pending_diary'`, and slot creation by public visitors MUST set `status == 'booked'`. Only admins may set `'blocked'`, `'noted_in_diary'`, `'completed'`, or `'cancelled'`.
5. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps MUST equal `request.time`, and `createdAt` is immutable on updates.
6. **Strict Schema & ID Guards**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and every write enforces exact key sets (`hasAll` + `hasOnly`), types, regex patterns, and `.size()` limits.

## 2. The "Dirty Dozen" Attack Payloads
1. **PII Read Scrape**: Unauthenticated user calls `list` or `get` on `/appointments` -> MUST return `PERMISSION_DENIED`.
2. **Non-Admin Signed-In Read**: Regular Google user (not in `/admins` and not `hussain.bravo@gmail.com`) calls `list` on `/appointments` -> MUST return `PERMISSION_DENIED`.
3. **Orphan Appointment Write**: Creating `/appointments/apt_1` without an accompanying `/bookedSlots/{slotId}` in the same batch -> MUST return `PERMISSION_DENIED`.
4. **Slot Mismatch Spoof**: Creating `/appointments/apt_1` pointing to a `slotId` whose `date` or `dentistId` differs from the appointment -> MUST return `PERMISSION_DENIED`.
5. **Status Shortcutting on Create**: Public user creates `/appointments/apt_1` with `diaryStatus: 'completed'` -> MUST return `PERMISSION_DENIED`.
6. **Shadow Field Injection**: Public user creates `/bookedSlots/s1` or `/appointments/apt_1` with an extra key `isAdminApproved: true` -> MUST return `PERMISSION_DENIED`.
7. **Timestamp Forgery**: Creating a slot or appointment with a client-supplied past/future `createdAt` instead of `request.time` -> MUST return `PERMISSION_DENIED`.
8. **ID Poisoning**: Creating `/appointments/` with a 300-char or invalid-char document ID (`../etc`) -> MUST return `PERMISSION_DENIED`.
9. **Resource Exhaustion (1MB Notes)**: Creating `/appointments/apt_1` with `notes.size() > 500` -> MUST return `PERMISSION_DENIED`.
10. **Double-Booking Overwrite**: Attempting to `update` an existing `/bookedSlots/{slotId}` as a public user -> MUST return `PERMISSION_DENIED`.
11. **Unverified Admin Email Spoof**: User with `email: 'hussain.bravo@gmail.com'` and `email_verified: false` reading `/appointments` -> MUST return `PERMISSION_DENIED`.
12. **Unauthorized WhatsApp Redirect Hijack**: Non-admin user attempting to update `/clinicSettings/whatsapp` to redirect clinic WhatsApp messages to an attacker number -> MUST return `PERMISSION_DENIED`.
