import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  BookOpenCheck,
  Check,
  Copy,
  LogIn,
  LogOut,
  MessageCircle,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import {
  deleteDoctorVideoFromServer,
  deleteLocalDoctorVideo,
  formatVideoFileSize,
  listLocalDoctorVideos,
  saveLocalDoctorVideo,
  uploadDoctorVideoToServer,
  useLocalDoctorVideos,
  useServerDoctorVideo,
  type DoctorVideoSlotId,
} from '../utils/localDoctorVideoStorage';
import { PatientVideoReviewsManager } from './PatientVideoReviewsManager';
import {
  ADMIN_EMAIL,
  db,
  formatFirebaseAuthError,
  type FormattedAuthError,
  handleFirestoreError,
  OperationType,
  signInStaffWithGoogle,
  signOutStaff,
} from '../firebase';
import {
  buildFollowUpRecoveryWhatsAppUrl,
  buildPatientReplyWhatsAppUrl,
  buildSlotId,
  CLINIC_DENTISTS,
  CLINIC_SERVICES,
  formatDateReadable,
  formatDiaryCopyLine,
  formatSlotDisplay,
  generateReferenceCode,
  getUpcomingClinicDays,
  PATIENT_CONCERN_LABELS,
  REFERRAL_SOURCE_LABELS,
  toWhatsAppNumber,
} from '../data/clinicData';
import type {
  AppointmentRecord,
  ClinicWhatsAppSettings,
  DiaryStatus,
  PatientConcern,
  ReferralSource,
  VisitType,
} from '../types/booking';

interface FrontDeskDiaryProps {
  user: User | null;
  authReady: boolean;
  clinicSettings: ClinicWhatsAppSettings;
}

type StatusFilter = 'all' | DiaryStatus;

const STATUS_LABELS: Record<DiaryStatus, string> = {
  pending_diary: 'Pending Diary Note',
  noted_in_diary: 'Noted in Diary',
  completed: 'Consulted / Completed',
  cancelled: 'Cancelled',
};

export const FrontDeskDiary: React.FC<FrontDeskDiaryProps> = ({
  user,
  authReady,
  clinicSettings,
}) => {
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [whatsappInput, setWhatsappInput] = useState(clinicSettings.displayPhone);
  const [clinicNameInput, setClinicNameInput] = useState(clinicSettings.clinicName);
  const [hoursInput, setHoursInput] = useState(clinicSettings.frontDeskHours);
  const [videoUrlInput, setVideoUrlInput] = useState(clinicSettings.introVideoUrl ?? '');
  const [videoTitleInput, setVideoTitleInput] = useState(clinicSettings.introVideoTitle ?? '');
  const [addressInput, setAddressInput] = useState(clinicSettings.clinicAddress ?? '');
  const [landmarksInput, setLandmarksInput] = useState(clinicSettings.clinicLandmarks ?? '');
  const [mapsUrlInput, setMapsUrlInput] = useState(clinicSettings.googleMapsUrl ?? '');
  const [igHandleInput, setIgHandleInput] = useState(clinicSettings.instagramHandle ?? '@drmyounis');
  const [igProfileInput, setIgProfileInput] = useState(clinicSettings.instagramProfileUrl ?? '');
  const [igReelsInput, setIgReelsInput] = useState(clinicSettings.instagramReelUrls ?? '');
  const [fbHandleInput, setFbHandleInput] = useState(
    clinicSettings.facebookHandle ?? 'Family Dental Clinic & International Basal Implants Center'
  );
  const [fbUrlInput, setFbUrlInput] = useState(clinicSettings.facebookPageUrl ?? '');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null);

  const [showAddManual, setShowAddManual] = useState(false);
  const upcomingDays = useMemo(() => getUpcomingClinicDays(14), []);
  const [manualServiceId, setManualServiceId] = useState(CLINIC_SERVICES[0].id);
  const [manualDentistId, setManualDentistId] = useState(CLINIC_DENTISTS[0].id);
  const [manualDate, setManualDate] = useState(upcomingDays[0].iso);
  const [manualTime, setManualTime] = useState(CLINIC_DENTISTS[0].slotTimes[0]);
  const [manualName, setManualName] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [manualSource, setManualSource] = useState<ReferralSource>('tiktok');
  const [manualNotes, setManualNotes] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [savingManual, setSavingManual] = useState(false);

  const localVideos = useLocalDoctorVideos();
  const serverVideoState = useServerDoctorVideo();
  const autoSyncAttemptedRef = useRef(false);
  const [uploadingSlot, setUploadingSlot] = useState<DoctorVideoSlotId | null>(null);
  const [localVideoError, setLocalVideoError] = useState<string | null>(null);
  const [localVideoStatus, setLocalVideoStatus] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const signingInRef = useRef(false);
  const [authError, setAuthError] = useState<FormattedAuthError | null>(null);

  const handleStaffSignIn = async () => {
    if (signingInRef.current) return;
    signingInRef.current = true;
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInStaffWithGoogle();
      setPermissionDenied(false);
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      console.error('Staff Google sign-in failed:', formatted.code, err);
      setAuthError(formatted);
    } finally {
      signingInRef.current = false;
      setSigningIn(false);
    }
  };

  const handleStaffSignOut = async () => {
    setAuthError(null);
    setPermissionDenied(false);
    try {
      await signOutStaff();
    } catch {
      // Ignore transient sign-out abort
    }
  };

  const handleSwitchGoogleAccount = () => {
    // Trigger signInWithPopup synchronously inside the click gesture so popup blockers do not fire.
    void handleStaffSignIn();
  };

  useEffect(() => {
    if (
      autoSyncAttemptedRef.current ||
      serverVideoState.loading ||
      serverVideoState.video ||
      !user ||
      !user.emailVerified
    ) {
      return;
    }

    const hasLocal = Boolean(localVideos.english ?? localVideos.urdu);
    if (!hasLocal) return;

    autoSyncAttemptedRef.current = true;
    let active = true;

    (async () => {
      try {
        const records = await listLocalDoctorVideos();
        const existingRecord =
          records.find((r) => r.slotId === 'english') ??
          records.find((r) => r.slotId === 'urdu');
        if (!existingRecord || !active) return;

        setUploadingSlot('english');
        setLocalVideoStatus('Syncing your uploaded MP4 to the public website...');
        const idToken = await user.getIdToken();
        await uploadDoctorVideoToServer(existingRecord.blob, existingRecord.fileName, idToken);
        if (!active) return;
        setLocalVideoStatus(
          `Doctor video (${existingRecord.fileName}) is now live and frameless on the website.`
        );
      } catch (err) {
        if (!active) return;
        setLocalVideoError(
          err instanceof Error
            ? err.message
            : 'Could not sync your previous local MP4 to the server. Please re-select the MP4 file.'
        );
      } finally {
        if (active) setUploadingSlot(null);
      }
    })();

    return () => {
      active = false;
    };
  }, [
    localVideos.english,
    localVideos.urdu,
    serverVideoState.loading,
    serverVideoState.video,
    user,
  ]);

  const handleUploadLocalMp4 = async (
    slotId: DoctorVideoSlotId,
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const inputEl = event.target;
    const file = inputEl.files?.[0];
    if (!file) return;

    setLocalVideoError(null);
    setLocalVideoStatus(null);

    const isMp4 = file.type === 'video/mp4' || /\.mp4$/i.test(file.name);
    if (!isMp4) {
      inputEl.value = '';
      setLocalVideoError('Please select a valid .mp4 video file.');
      return;
    }

    if (file.size > 150 * 1024 * 1024) {
      inputEl.value = '';
      setLocalVideoError('Please select an .mp4 video under 150 MB.');
      return;
    }

    setUploadingSlot(slotId);
    try {
      let uploadedToServer = false;
      if (user) {
        const idToken = await user.getIdToken();
        await uploadDoctorVideoToServer(file, file.name, idToken);
        uploadedToServer = true;
      }

      try {
        await saveLocalDoctorVideo('english', file);
        if (localVideos.urdu) {
          await deleteLocalDoctorVideo('urdu');
        }
      } catch {
        // Non-fatal if browser storage quota is smaller than server upload
      }

      setLocalVideoStatus(
        uploadedToServer
          ? `Doctor video uploaded (${file.name}). It is now playing frameless in the Dr. M. Younis section for all website visitors.`
          : `Doctor video saved locally (${file.name}).`
      );
    } catch (err) {
      setLocalVideoError(
        err instanceof Error ? err.message : 'Unable to upload MP4 video. Please try again.'
      );
    } finally {
      inputEl.value = '';
      setUploadingSlot(null);
    }
  };

  const handleRemoveLocalMp4 = async () => {
    setLocalVideoError(null);
    setLocalVideoStatus(null);
    try {
      if (user) {
        const idToken = await user.getIdToken();
        await deleteDoctorVideoFromServer(idToken);
      }
      await deleteLocalDoctorVideo('english').catch(() => undefined);
      await deleteLocalDoctorVideo('urdu').catch(() => undefined);
      setLocalVideoStatus('Uploaded MP4 removed. Reverted to hosted video URL or default briefing.');
    } catch (err) {
      setLocalVideoError(
        err instanceof Error ? err.message : 'Could not remove uploaded MP4 video.'
      );
    }
  };

  useEffect(() => {
    setWhatsappInput(clinicSettings.displayPhone);
    setClinicNameInput(clinicSettings.clinicName);
    setHoursInput(clinicSettings.frontDeskHours);
    setVideoUrlInput(clinicSettings.introVideoUrl ?? '');
    setVideoTitleInput(clinicSettings.introVideoTitle ?? '');
    setAddressInput(clinicSettings.clinicAddress ?? '');
    setLandmarksInput(clinicSettings.clinicLandmarks ?? '');
    setMapsUrlInput(clinicSettings.googleMapsUrl ?? '');
    setIgHandleInput(clinicSettings.instagramHandle ?? '@drmyounis');
    setIgProfileInput(clinicSettings.instagramProfileUrl ?? '');
    setIgReelsInput(clinicSettings.instagramReelUrls ?? '');
    setFbHandleInput(
      clinicSettings.facebookHandle ?? 'Family Dental Clinic & International Basal Implants Center'
    );
    setFbUrlInput(clinicSettings.facebookPageUrl ?? '');
  }, [clinicSettings]);

  const isStaffVerified = Boolean(user && user.emailVerified);

  useEffect(() => {
    if (!authReady || !isStaffVerified) {
      setAppointments([]);
      return;
    }

    setLoading(true);
    setPermissionDenied(false);

    const aptQuery = query(
      collection(db, 'appointments'),
      orderBy('date', 'asc'),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      aptQuery,
      (snapshot) => {
        const list: AppointmentRecord[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            referenceCode: String(d.referenceCode ?? ''),
            slotId: String(d.slotId ?? ''),
            serviceId: String(d.serviceId ?? ''),
            serviceName: String(d.serviceName ?? ''),
            dentistId: String(d.dentistId ?? ''),
            dentistName: String(d.dentistName ?? ''),
            date: String(d.date ?? ''),
            timeSlot: String(d.timeSlot ?? ''),
            patientName: String(d.patientName ?? ''),
            patientPhone: String(d.patientPhone ?? ''),
            visitType: (d.visitType as VisitType) ?? 'new-patient',
            referralSource: d.referralSource ? (d.referralSource as ReferralSource) : undefined,
            patientConcern: d.patientConcern ? (d.patientConcern as PatientConcern) : undefined,
            notes: String(d.notes ?? ''),
            diaryStatus: (d.diaryStatus as DiaryStatus) ?? 'pending_diary',
            whatsappSent: Boolean(d.whatsappSent),
          };
        });
        list.sort((a, b) => `${a.date} ${a.timeSlot}`.localeCompare(`${b.date} ${b.timeSlot}`));
        setAppointments(list);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        const msg = error instanceof Error ? error.message : String(error);
        if (msg.includes('Missing or insufficient permissions') || msg.includes('PERMISSION_DENIED')) {
          setPermissionDenied(true);
          return;
        }
        handleFirestoreError(error, OperationType.LIST, 'appointments');
      }
    );

    return unsubscribe;
  }, [authReady, isStaffVerified]);

  const filteredAppointments = useMemo(() => {
    if (statusFilter === 'all') return appointments;
    return appointments.filter((a) => a.diaryStatus === statusFilter);
  }, [appointments, statusFilter]);

  const pendingCount = useMemo(
    () => appointments.filter((a) => a.diaryStatus === 'pending_diary').length,
    [appointments]
  );

  const sourceCounts = useMemo(() => {
    const counts: Partial<Record<ReferralSource, number>> = {};
    for (const apt of appointments) {
      if (apt.referralSource) {
        counts[apt.referralSource] = (counts[apt.referralSource] ?? 0) + 1;
      }
    }
    return counts;
  }, [appointments]);

  const handleUpdateDiaryStatus = async (apt: AppointmentRecord, nextStatus: DiaryStatus) => {
    try {
      await updateDoc(doc(db, 'appointments', apt.id), {
        diaryStatus: nextStatus,
        updatedAt: serverTimestamp(),
      });

      if (nextStatus === 'cancelled') {
        await deleteDoc(doc(db, 'bookedSlots', apt.slotId));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `appointments/${apt.id}`);
    }
  };

  const handleCopyRow = async (apt: AppointmentRecord) => {
    try {
      await navigator.clipboard.writeText(formatDiaryCopyLine(apt));
      setCopiedId(apt.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  const handleSaveWhatsAppSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsSavedMsg(null);
    const digits = toWhatsAppNumber(whatsappInput);
    if (digits.length < 7 || digits.length > 15) {
      setSettingsSavedMsg('Enter a valid international WhatsApp number (7–15 digits).');
      return;
    }

    const cleanVideoUrl = videoUrlInput.trim();
    if (cleanVideoUrl && !/^https:\/\/.+/i.test(cleanVideoUrl)) {
      setSettingsSavedMsg('Doctor video URL must start with https:// (or leave blank).');
      return;
    }

    const cleanMapsUrl = mapsUrlInput.trim();
    if (cleanMapsUrl && !/^https:\/\/.+/i.test(cleanMapsUrl)) {
      setSettingsSavedMsg('Google Maps link must start with https:// (or leave blank).');
      return;
    }

    const cleanIgProfile = igProfileInput.trim();
    if (cleanIgProfile && !/^https:\/\/.+/i.test(cleanIgProfile)) {
      setSettingsSavedMsg('Instagram Profile URL must start with https:// (or leave blank).');
      return;
    }

    const cleanFbUrl = fbUrlInput.trim();
    if (cleanFbUrl && !/^https:\/\/.+/i.test(cleanFbUrl)) {
      setSettingsSavedMsg('Facebook Page URL must start with https:// (or leave blank).');
      return;
    }

    setSavingSettings(true);
    try {
      await setDoc(doc(db, 'clinicSettings', 'whatsapp'), {
        whatsappNumber: digits,
        displayPhone: whatsappInput.trim(),
        clinicName:
          clinicNameInput.trim() ||
          'Family Dental Clinic & International Basal Implants Center',
        frontDeskHours: hoursInput.trim() || 'Mon – Sat · 11:00 – 21:00 · Off: Sun',
        introVideoUrl: cleanVideoUrl,
        introVideoTitle: videoTitleInput.trim().slice(0, 120),
        clinicAddress: addressInput.trim().slice(0, 200),
        clinicLandmarks: landmarksInput.trim().slice(0, 240),
        googleMapsUrl: cleanMapsUrl,
        instagramHandle: igHandleInput.trim().slice(0, 64),
        instagramProfileUrl: cleanIgProfile,
        instagramReelUrls: igReelsInput.trim().slice(0, 1000),
        facebookHandle: fbHandleInput.trim().slice(0, 64),
        facebookPageUrl: cleanFbUrl,
        updatedAt: serverTimestamp(),
      });
      setSettingsSavedMsg('Clinic WhatsApp, location, video & Instagram settings saved.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'clinicSettings/whatsapp');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreateManualEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    setManualError(null);
    const cleanName = manualName.trim();
    const cleanPhone = manualPhone.trim();
    const cleanNotes = manualNotes.trim();

    if (cleanName.length < 2) {
      setManualError('Enter the patient name.');
      return;
    }
    if (!/^[+\d\s().\-]{7,24}$/.test(cleanPhone)) {
      setManualError('Enter a valid phone number.');
      return;
    }

    const service = CLINIC_SERVICES.find((s) => s.id === manualServiceId) ?? CLINIC_SERVICES[0];
    const dentist = CLINIC_DENTISTS.find((d) => d.id === manualDentistId) ?? CLINIC_DENTISTS[0];
    const slotId = buildSlotId(dentist.id, manualDate, manualTime);
    const appointmentId = `apt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    setSavingManual(true);
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'bookedSlots', slotId), {
        dentistId: dentist.id,
        date: manualDate,
        timeSlot: manualTime,
        serviceId: service.id,
        status: 'booked',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'appointments', appointmentId), {
        referenceCode: generateReferenceCode(),
        slotId,
        serviceId: service.id,
        serviceName: service.name,
        dentistId: dentist.id,
        dentistName: dentist.name,
        date: manualDate,
        timeSlot: manualTime,
        patientName: cleanName,
        patientPhone: cleanPhone,
        visitType: 'new-patient',
        referralSource: manualSource,
        patientConcern: 'no_bone_rejected',
        notes: cleanNotes,
        diaryStatus: 'noted_in_diary',
        whatsappSent: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      setManualName('');
      setManualPhone('');
      setManualNotes('');
      setShowAddManual(false);
    } catch {
      setManualError('That slot is already reserved or unavailable.');
    } finally {
      setSavingManual(false);
    }
  };

  if (!authReady) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
        Verifying staff session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 md:p-10">
        <div className="max-w-xl space-y-5">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[#0F4C5C]">
            <BookOpenCheck className="w-4 h-4 shrink-0" />
            <span>Protected Clinic Staff Area</span>
          </div>
          <h3 className="text-2xl font-semibold tracking-tight text-slate-900">
            Front Desk Diary, Lead Attribution & WhatsApp Console
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Patient records and follow-up lists are restricted to clinic staff. Sign in with the
            authorized clinic account ({ADMIN_EMAIL}) to log online bookings in your physical
            diary, view TikTok/Instagram source attribution, and send consultation follow-ups on
            WhatsApp.
          </p>
          {authError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 space-y-1.5 text-xs text-red-800">
              <p className="font-medium leading-relaxed">{authError.message}</p>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-red-700/90">
                {authError.code !== 'unknown' && (
                  <span className="font-mono">Error code: {authError.code}</span>
                )}
                {(authError.code === 'auth/popup-blocked' ||
                  authError.code === 'auth/web-storage-unsupported' ||
                  authError.code === 'auth/internal-error' ||
                  authError.code === 'auth/unauthorized-domain') && (
                  <a
                    href={typeof window !== 'undefined' ? window.location.href : '#/staff'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline font-medium hover:text-red-900"
                  >
                    Open Staff Portal in a new tab
                  </a>
                )}
              </div>
            </div>
          )}
          <button
            type="button"
            disabled={signingIn}
            onClick={handleStaffSignIn}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            <LogIn className="w-4 h-4" />
            {signingIn ? 'Signing in...' : 'Sign In with Google (Staff)'}
          </button>
        </div>
      </div>
    );
  }

  if (!user.emailVerified || permissionDenied) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-4">
        <h3 className="text-lg font-semibold text-slate-900">
          {!user.emailVerified ? 'Verified Email Required' : 'Staff Authorization Required'}
        </h3>
        <p className="text-sm text-slate-600">
          Signed in as <span className="font-medium text-slate-900">{user.email}</span>.{' '}
          {!user.emailVerified
            ? 'Your Google account email must be verified to access clinic staff records.'
            : `Only verified clinic staff (${ADMIN_EMAIL}) can view patient appointment records.`}
        </p>
        {authError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 space-y-1.5 text-xs text-red-800">
            <p className="font-medium leading-relaxed">{authError.message}</p>
            {authError.code !== 'unknown' && (
              <span className="block font-mono text-[11px] text-red-700/90">
                Error code: {authError.code}
              </span>
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={signingIn}
            onClick={handleSwitchGoogleAccount}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] disabled:opacity-60 rounded-lg transition-colors"
          >
            <LogIn className="w-4 h-4" />
            Switch Google Account
          </button>
          <button
            type="button"
            onClick={handleStaffSignOut}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-[#EEF1F4] hover:bg-slate-200 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Dr. M. Younis Video Upload (Server + Local MP4 — Frameless Player) */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Dr. M. Younis English Video (.mp4 Upload)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload an .mp4 file here to play frameless in the Dr. M. Younis video section for all
              visitors, or paste a hosted .mp4 / YouTube link in Clinic Settings below.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span>Staff: {user.email}</span>
            <button
              type="button"
              onClick={handleStaffSignOut}
              className="inline-flex items-center gap-1 text-slate-700 hover:text-slate-900 underline whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {localVideoError && (
          <p className="text-xs text-red-700 font-medium">{localVideoError}</p>
        )}
        {localVideoStatus && (
          <p className="text-xs text-[#0F4C5C] font-medium">{localVideoStatus}</p>
        )}

        {(() => {
          const savedLocalItem = localVideos.english ?? localVideos.urdu;
          const activeVideo = serverVideoState.video
            ? {
                fileName: serverVideoState.video.fileName,
                sizeBytes: serverVideoState.video.sizeBytes,
                src: serverVideoState.video.url,
                sourceLabel: 'Live on Website',
              }
            : savedLocalItem
              ? {
                  fileName: savedLocalItem.fileName,
                  sizeBytes: savedLocalItem.sizeBytes,
                  src: savedLocalItem.objectUrl,
                  sourceLabel: 'Browser Copy',
                }
              : null;
          const isUploading = uploadingSlot === 'english';
          const inputId = 'local-mp4-upload-english';

          return (
            <div className="p-4 bg-[#F8F9FA] border border-slate-200 rounded-lg flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">
                  English Clinical Briefing Video (.mp4)
                </span>
                {activeVideo && (
                  <span className="text-xs font-mono-tabular text-[#0F4C5C]">
                    {activeVideo.sourceLabel} · {formatVideoFileSize(activeVideo.sizeBytes)}
                  </span>
                )}
              </div>

              {activeVideo ? (
                <div className="space-y-3">
                  <video
                    key={activeVideo.src}
                    src={activeVideo.src}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full max-w-md h-48 rounded-lg bg-black object-contain"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-slate-700 truncate max-w-[260px]">
                      {activeVideo.fileName}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <label
                        htmlFor={inputId}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer transition-colors whitespace-nowrap"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        {isUploading ? 'Uploading...' : 'Replace Video'}
                      </label>
                      <button
                        type="button"
                        disabled={isUploading}
                        onClick={handleRemoveLocalMp4}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    {serverVideoState.loading
                      ? 'Checking uploaded clinic video...'
                      : 'No .mp4 video uploaded yet.'}
                  </span>
                  <label
                    htmlFor={inputId}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Video className="w-3.5 h-3.5" />
                    {isUploading ? 'Uploading MP4...' : 'Upload .mp4 Video'}
                  </label>
                </div>
              )}

              <input
                id={inputId}
                type="file"
                accept=".mp4,video/mp4"
                disabled={isUploading}
                onChange={(e) => handleUploadLocalMp4('english', e)}
                className="sr-only"
              />
            </div>
          );
        })()}
      </div>

      {/* Verified Patient Video Reviews Carousel Manager (Firestore) */}
      <PatientVideoReviewsManager clinicSettings={clinicSettings} />

      {/* Clinic WhatsApp Reception Configuration */}
      <form
        onSubmit={handleSaveWhatsAppSettings}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="border-b border-slate-200 pb-4">
          <h3 className="text-base font-semibold text-slate-900">
            WhatsApp Front Desk Routing &amp; Clinic Settings
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Patients are routed to this WhatsApp number immediately after booking so the front desk
            can record appointments in the manual diary.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label htmlFor="wa-number" className="block text-xs font-medium text-slate-700">
              Front Desk WhatsApp (with country code)
            </label>
            <input
              id="wa-number"
              type="text"
              value={whatsappInput}
              onChange={(e) => setWhatsappInput(e.target.value)}
              placeholder="0345-5151540"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="clinic-name-input" className="block text-xs font-medium text-slate-700">
              Clinic Name
            </label>
            <input
              id="clinic-name-input"
              type="text"
              value={clinicNameInput}
              onChange={(e) => setClinicNameInput(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="desk-hours-input" className="block text-xs font-medium text-slate-700">
              Front Desk Hours
            </label>
            <input
              id="desk-hours-input"
              type="text"
              value={hoursInput}
              onChange={(e) => setHoursInput(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div className="space-y-1">
            <label htmlFor="video-url-input" className="block text-xs font-medium text-slate-700">
              Dr. M. Younis Intro Video URL (YouTube, Vimeo, or MP4 — Optional)
            </label>
            <input
              id="video-url-input"
              type="url"
              maxLength={300}
              value={videoUrlInput}
              onChange={(e) => setVideoUrlInput(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="video-title-input" className="block text-xs font-medium text-slate-700">
              Video Caption / Title
            </label>
            <input
              id="video-title-input"
              type="text"
              maxLength={120}
              value={videoTitleInput}
              onChange={(e) => setVideoTitleInput(e.target.value)}
              placeholder="Dr. M. Younis — Fixed Teeth in 3–7 Days"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
            />
          </div>
        </div>

        <div className="border-t border-slate-200 pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label htmlFor="clinic-address-input" className="block text-xs font-medium text-slate-700">
              Clinic Street Address
            </label>
            <input
              id="clinic-address-input"
              type="text"
              maxLength={200}
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder="Suite 4, Medical Plaza, Main Boulevard..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="clinic-landmarks-input" className="block text-xs font-medium text-slate-700">
              Nearby Landmarks &amp; Parking
            </label>
            <input
              id="clinic-landmarks-input"
              type="text"
              maxLength={240}
              value={landmarksInput}
              onChange={(e) => setLandmarksInput(e.target.value)}
              placeholder="Opposite City Hospital, ground-floor wheelchair entry"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="google-maps-input" className="block text-xs font-medium text-slate-700">
              Google Maps Pin URL (Optional)
            </label>
            <input
              id="google-maps-input"
              type="url"
              maxLength={300}
              value={mapsUrlInput}
              onChange={(e) => setMapsUrlInput(e.target.value)}
              placeholder="https://maps.google.com/?q=..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
            />
          </div>
        </div>

        <div className="border-t border-slate-200 pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1">
            <label htmlFor="ig-handle-input" className="block text-xs font-medium text-slate-700">
              Clinic Instagram Handle
            </label>
            <input
              id="ig-handle-input"
              type="text"
              maxLength={64}
              value={igHandleInput}
              onChange={(e) => setIgHandleInput(e.target.value)}
              placeholder="@drmyounis"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="ig-profile-input" className="block text-xs font-medium text-slate-700">
              Instagram Profile URL
            </label>
            <input
              id="ig-profile-input"
              type="url"
              maxLength={300}
              value={igProfileInput}
              onChange={(e) => setIgProfileInput(e.target.value)}
              placeholder="https://www.instagram.com/drmyounis/"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="fb-handle-input" className="block text-xs font-medium text-slate-700">
              Facebook Page Name
            </label>
            <input
              id="fb-handle-input"
              type="text"
              maxLength={64}
              value={fbHandleInput}
              onChange={(e) => setFbHandleInput(e.target.value)}
              placeholder="Family Dental Clinic & International Basal Implants Center"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="fb-url-input" className="block text-xs font-medium text-slate-700">
              Facebook Page URL
            </label>
            <input
              id="fb-url-input"
              type="url"
              maxLength={300}
              value={fbUrlInput}
              onChange={(e) => setFbUrlInput(e.target.value)}
              placeholder="https://www.facebook.com/..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
            />
          </div>
          <div className="space-y-1 sm:col-span-2 lg:col-span-4">
            <label htmlFor="ig-reels-input" className="block text-xs font-medium text-slate-700">
              Fallback Instagram Reel URLs (used if no custom review cards are published above)
            </label>
            <textarea
              id="ig-reels-input"
              rows={2}
              maxLength={1000}
              value={igReelsInput}
              onChange={(e) => setIgReelsInput(e.target.value)}
              placeholder={'https://www.instagram.com/reel/EXAMPLE1/\nhttps://www.instagram.com/reel/EXAMPLE2/'}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-600">{settingsSavedMsg ?? ''}</span>
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            {savingSettings ? 'Saving...' : 'Save Clinic Settings'}
          </button>
        </div>
      </form>

      {/* Lead Source Attribution Summary */}
      {Object.keys(sourceCounts).length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="text-sm font-semibold text-slate-900">
            Patient Source Attribution (Lead Tracking)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-1">
            {(Object.keys(REFERRAL_SOURCE_LABELS) as ReferralSource[]).map((key) => (
              <div key={key} className="border-t border-slate-200 pt-2">
                <div className="text-xs text-slate-500 truncate">{REFERRAL_SOURCE_LABELS[key]}</div>
                <div className="font-mono-tabular text-lg font-semibold text-slate-900 mt-0.5">
                  {sourceCounts[key] ?? 0}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Appointment Diary Ledger */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Front Desk Appointment Diary & Consultation Follow-Up
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 font-mono-tabular">
              {appointments.length} total bookings · {pendingCount} awaiting manual diary entry
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddManual((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap self-start md:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            {showAddManual ? 'Close Manual Entry' : 'Log Phone / Walk-In / DM'}
          </button>
        </div>

        {showAddManual && (
          <form
            onSubmit={handleCreateManualEntry}
            className="p-4 bg-[#F8F9FA] border border-slate-200 rounded-lg space-y-4"
          >
            <div className="text-sm font-semibold text-slate-900">
              Block Slot from Phone, TikTok DM, or Walk-In Booking
            </div>
            {manualError && <p className="text-xs text-red-700">{manualError}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <select
                value={manualDentistId}
                onChange={(e) => setManualDentistId(e.target.value)}
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                {CLINIC_DENTISTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>

              <select
                value={manualServiceId}
                onChange={(e) => setManualServiceId(e.target.value)}
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                {CLINIC_SERVICES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={manualDate}
                  onChange={(e) => setManualDate(e.target.value)}
                  className="px-2.5 py-2 text-sm bg-white border border-slate-300 rounded-lg font-mono-tabular"
                >
                  {upcomingDays
                    .filter((d) => !d.isSunday)
                    .map((d) => (
                      <option key={d.iso} value={d.iso}>
                        {d.iso}
                      </option>
                    ))}
                </select>
                <select
                  value={manualTime}
                  onChange={(e) => setManualTime(e.target.value)}
                  className="px-2.5 py-2 text-sm bg-white border border-slate-300 rounded-lg font-mono-tabular"
                >
                  {(
                    CLINIC_DENTISTS.find((d) => d.id === manualDentistId)?.slotTimes ??
                    CLINIC_DENTISTS[0].slotTimes
                  ).map((t) => (
                    <option key={t} value={t}>
                      {formatSlotDisplay(t)}
                    </option>
                  ))}
                </select>
              </div>

              <input
                type="text"
                placeholder="Patient full name"
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              />
              <input
                type="tel"
                placeholder="Phone / WhatsApp"
                value={manualPhone}
                onChange={(e) => setManualPhone(e.target.value)}
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg font-mono-tabular"
              />
              <select
                value={manualSource}
                onChange={(e) => setManualSource(e.target.value as ReferralSource)}
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                {(Object.keys(REFERRAL_SOURCE_LABELS) as ReferralSource[]).map((key) => (
                  <option key={key} value={key}>
                    Source: {REFERRAL_SOURCE_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              placeholder="Diary note (e.g. upper arch bone loss, bringing OPG)"
              value={manualNotes}
              onChange={(e) => setManualNotes(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            />

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingManual}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors"
              >
                {savingManual ? 'Blocking Slot...' : 'Save & Reserve Slot'}
              </button>
            </div>
          </form>
        )}

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EEF1F4] rounded-lg w-fit">
          {(
            [
              { id: 'all', label: 'All Entries' },
              { id: 'pending_diary', label: 'Pending Diary Note' },
              { id: 'noted_in_diary', label: 'Noted in Diary' },
              { id: 'completed', label: 'Consulted / Completed' },
              { id: 'cancelled', label: 'Cancelled' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Loading clinic diary bookings...
          </div>
        ) : filteredAppointments.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 border-t border-slate-200">
            No appointments found in this view.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 border-t border-slate-200">
            {filteredAppointments.map((apt) => (
              <div
                key={apt.id}
                className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono-tabular font-semibold text-slate-900">
                      {apt.referenceCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {formatDateReadable(apt.date)} at {formatSlotDisplay(apt.timeSlot)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-medium ${
                        apt.diaryStatus === 'pending_diary'
                          ? 'text-amber-700'
                          : apt.diaryStatus === 'noted_in_diary'
                            ? 'text-[#0F4C5C]'
                            : apt.diaryStatus === 'completed'
                              ? 'text-emerald-700'
                              : 'text-slate-400'
                      }`}
                    >
                      {STATUS_LABELS[apt.diaryStatus]}
                    </span>
                    {apt.referralSource && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Source: {REFERRAL_SOURCE_LABELS[apt.referralSource]}</span>
                      </>
                    )}
                  </div>

                  <div className="text-sm font-semibold text-slate-900">
                    {apt.patientName}{' '}
                    <span className="font-normal text-slate-500 font-mono-tabular">
                      ({apt.patientPhone})
                    </span>
                  </div>

                  <div className="text-xs text-slate-600">
                    {apt.dentistName} · {apt.serviceName}
                    {apt.patientConcern ? ` · ${PATIENT_CONCERN_LABELS[apt.patientConcern]}` : ''}
                    {apt.notes ? ` · Note: ${apt.notes}` : ''}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {apt.diaryStatus === 'pending_diary' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateDiaryStatus(apt, 'noted_in_diary')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Mark Noted in Diary
                    </button>
                  )}

                  {apt.diaryStatus === 'noted_in_diary' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateDiaryStatus(apt, 'completed')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Mark Consulted
                    </button>
                  )}

                  <a
                    href={
                      apt.diaryStatus === 'completed'
                        ? buildFollowUpRecoveryWhatsAppUrl(apt)
                        : buildPatientReplyWhatsAppUrl(apt)
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#15803D] bg-[#EEF1F4] hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                  >
                    {apt.diaryStatus === 'completed' ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5" />
                        Send Decision Follow-Up
                      </>
                    ) : (
                      <>
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp Patient
                      </>
                    )}
                  </a>

                  <button
                    type="button"
                    onClick={() => handleCopyRow(apt)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-[#EEF1F4] hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                  >
                    {copiedId === apt.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#0F4C5C]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Line
                      </>
                    )}
                  </button>

                  {apt.diaryStatus !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateDiaryStatus(apt, 'cancelled')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Cancel & Free Slot
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
