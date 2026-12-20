import React, { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { CLINIC_SERVICES, parseInstagramReelUrls } from '../data/clinicData';
import type { ClinicWhatsAppSettings, PatientVideoReview } from '../types/booking';
import { PATIENT_REVIEW_LIMITS, resolvePatientVideoUrl } from '../utils/videoUrlResolver';

interface PatientVideoReviewsManagerProps {
  clinicSettings: ClinicWhatsAppSettings;
}

interface ReviewFormState {
  title: string;
  patientLabel: string;
  serviceId: string;
  stageLabel: string;
  caption: string;
  videoUrl: string;
  published: boolean;
}

const EMPTY_FORM: ReviewFormState = {
  title: '',
  patientLabel: '',
  serviceId: CLINIC_SERVICES[0].id,
  stageLabel: '',
  caption: '',
  videoUrl: '',
  published: true,
};

export const PatientVideoReviewsManager: React.FC<PatientVideoReviewsManagerProps> = ({
  clinicSettings,
}) => {
  const [reviews, setReviews] = useState<PatientVideoReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ReviewFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'patientVideoReviews'), limit(50));
      const snap = await getDocs(q);
      const list: PatientVideoReview[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          title: String(d.title ?? ''),
          patientLabel: String(d.patientLabel ?? ''),
          serviceId: String(d.serviceId ?? CLINIC_SERVICES[0].id),
          stageLabel: d.stageLabel ? String(d.stageLabel) : '',
          caption: d.caption ? String(d.caption) : '',
          videoUrl: String(d.videoUrl ?? ''),
          sortOrder: typeof d.sortOrder === 'number' ? d.sortOrder : 0,
          published: Boolean(d.published),
        };
      });
      list.sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));
      setReviews(list);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'patientVideoReviews');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchReviews();
  }, []);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFormError(null);
    setShowForm(false);
  };

  const openNewForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFormError(null);
    setStatusMessage(null);
    setShowForm(true);
  };

  const openEditForm = (review: PatientVideoReview) => {
    setForm({
      title: review.title,
      patientLabel: review.patientLabel,
      serviceId: review.serviceId,
      stageLabel: review.stageLabel ?? '',
      caption: review.caption ?? '',
      videoUrl: review.videoUrl,
      published: review.published,
    });
    setEditingId(review.id);
    setFormError(null);
    setStatusMessage(null);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setStatusMessage(null);

    const cleanTitle = form.title.trim().slice(0, PATIENT_REVIEW_LIMITS.titleMax);
    const cleanPatient = form.patientLabel.trim().slice(0, PATIENT_REVIEW_LIMITS.patientLabelMax);
    const cleanStage = form.stageLabel.trim().slice(0, PATIENT_REVIEW_LIMITS.stageLabelMax);
    const cleanCaption = form.caption.trim().slice(0, PATIENT_REVIEW_LIMITS.captionMax);
    const cleanUrl = form.videoUrl.trim().slice(0, PATIENT_REVIEW_LIMITS.videoUrlMax);

    if (cleanTitle.length < PATIENT_REVIEW_LIMITS.titleMin) {
      setFormError('Enter a short title (at least 2 characters).');
      return;
    }
    if (cleanPatient.length < PATIENT_REVIEW_LIMITS.patientLabelMin) {
      setFormError('Enter a public patient attribution label (e.g., Rawalpindi Patient).');
      return;
    }
    if (!PATIENT_REVIEW_LIMITS.serviceIdPattern.test(form.serviceId)) {
      setFormError('Select a valid linked service.');
      return;
    }
    if (!resolvePatientVideoUrl(cleanUrl)) {
      setFormError(
        'Enter a valid HTTPS link from Instagram Reel/Post, YouTube/Shorts, Vimeo, or a direct .mp4/.webm URL.'
      );
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const existing = reviews.find((r) => r.id === editingId);
        await updateDoc(doc(db, 'patientVideoReviews', editingId), {
          title: cleanTitle,
          patientLabel: cleanPatient,
          serviceId: form.serviceId,
          stageLabel: cleanStage,
          caption: cleanCaption,
          videoUrl: cleanUrl,
          sortOrder: existing?.sortOrder ?? 0,
          published: form.published,
          updatedAt: serverTimestamp(),
        });
        setStatusMessage('Patient video review updated.');
      } else {
        const nextOrder = Math.min(
          PATIENT_REVIEW_LIMITS.sortOrderMax,
          reviews.length > 0 ? Math.max(...reviews.map((r) => r.sortOrder)) + 1 : 0
        );
        const newId = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        await setDoc(doc(db, 'patientVideoReviews', newId), {
          title: cleanTitle,
          patientLabel: cleanPatient,
          serviceId: form.serviceId,
          stageLabel: cleanStage,
          caption: cleanCaption,
          videoUrl: cleanUrl,
          sortOrder: nextOrder,
          published: form.published,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setStatusMessage('Patient video review added to the carousel.');
      }
      resetForm();
      await fetchReviews();
    } catch (error) {
      handleFirestoreError(
        error,
        editingId ? OperationType.UPDATE : OperationType.CREATE,
        editingId ? `patientVideoReviews/${editingId}` : 'patientVideoReviews'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (review: PatientVideoReview) => {
    setBusyId(review.id);
    setStatusMessage(null);
    try {
      await updateDoc(doc(db, 'patientVideoReviews', review.id), {
        published: !review.published,
        updatedAt: serverTimestamp(),
      });
      setReviews((prev) =>
        prev.map((item) =>
          item.id === review.id ? { ...item, published: !review.published } : item
        )
      );
      setStatusMessage(
        !review.published ? 'Review published to homepage.' : 'Review hidden from homepage.'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `patientVideoReviews/${review.id}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= reviews.length) return;

    const current = reviews[index];
    const neighbor = reviews[targetIndex];
    setBusyId(current.id);
    setStatusMessage(null);

    const newCurrentOrder = neighbor.sortOrder === current.sortOrder ? targetIndex : neighbor.sortOrder;
    const newNeighborOrder = neighbor.sortOrder === current.sortOrder ? index : current.sortOrder;

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'patientVideoReviews', current.id), {
        sortOrder: newCurrentOrder,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'patientVideoReviews', neighbor.id), {
        sortOrder: newNeighborOrder,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      await fetchReviews();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `patientVideoReviews/${current.id}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (review: PatientVideoReview) => {
    setBusyId(review.id);
    setStatusMessage(null);
    try {
      await deleteDoc(doc(db, 'patientVideoReviews', review.id));
      setReviews((prev) => prev.filter((item) => item.id !== review.id));
      if (editingId === review.id) resetForm();
      setStatusMessage('Patient video review removed.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `patientVideoReviews/${review.id}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleImportExistingReels = async () => {
    const existingReels = parseInstagramReelUrls(clinicSettings.instagramReelUrls);
    if (existingReels.length === 0) {
      setFormError('No Instagram Reel URLs found in Clinic Settings to import.');
      return;
    }

    const existingUrlSet = new Set(reviews.map((r) => r.videoUrl.trim()));
    const toImport = existingReels.filter((r) => !existingUrlSet.has(r.originalUrl));
    if (toImport.length === 0) {
      setStatusMessage('All existing Instagram Reels are already imported.');
      return;
    }

    setImporting(true);
    setFormError(null);
    setStatusMessage(null);
    try {
      const batch = writeBatch(db);
      const baseOrder = reviews.length > 0 ? Math.max(...reviews.map((r) => r.sortOrder)) + 1 : 0;
      const handle = clinicSettings.instagramHandle?.trim() || '@drmyounis';

      toImport.slice(0, 6).forEach((reel, idx) => {
        const id = `ig_reel_${Date.now()}_${idx}`;
        batch.set(doc(db, 'patientVideoReviews', id), {
          title: `Clinic Patient Feedback ${String(reviews.length + idx + 1).padStart(2, '0')}`,
          patientLabel: `Recorded at Clinic · ${handle}`,
          serviceId: 'corticobasal-consultation',
          stageLabel: 'Instagram Reel',
          caption: 'Tap to watch this chairside patient review inline.',
          videoUrl: reel.originalUrl,
          sortOrder: Math.min(PATIENT_REVIEW_LIMITS.sortOrderMax, baseOrder + idx),
          published: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      await batch.commit();
      setStatusMessage(`Imported ${toImport.slice(0, 6).length} Instagram Reel(s) into Firestore.`);
      await fetchReviews();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'patientVideoReviews');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Verified Patient Video Reviews (Homepage 9:16 Carousel)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Add Instagram Reels, YouTube Shorts, Vimeo, or direct .mp4 HTTPS links shown directly
            below Dr. M. Younis’s video briefing. Until published reviews exist here, the homepage
            shows your Clinic Settings Reels automatically.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {reviews.length === 0 && (
            <button
              type="button"
              disabled={importing}
              onClick={handleImportExistingReels}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-[#EEF1F4] hover:bg-slate-200 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              {importing ? 'Importing...' : 'Import Existing Reels'}
            </button>
          )}
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Review Video
          </button>
        </div>
      </div>

      {statusMessage && <p className="text-xs font-medium text-[#0F4C5C]">{statusMessage}</p>}
      {formError && !showForm && <p className="text-xs font-medium text-red-700">{formError}</p>}

      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-[#F8F9FA] border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-slate-900">
              {editingId ? 'Edit Patient Video Review' : 'Add Patient Video Review'}
            </h4>
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900"
            >
              <X className="w-3.5 h-3.5" />
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="review-title" className="block text-xs font-medium text-slate-700">
                Headline Title *
              </label>
              <input
                id="review-title"
                type="text"
                maxLength={PATIENT_REVIEW_LIMITS.titleMax}
                value={form.title}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Fixed Teeth Without Bone Grafting"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="review-patient" className="block text-xs font-medium text-slate-700">
                Public Attribution Label *
              </label>
              <input
                id="review-patient"
                type="text"
                maxLength={PATIENT_REVIEW_LIMITS.patientLabelMax}
                value={form.patientLabel}
                onChange={(e) => setForm((prev) => ({ ...prev, patientLabel: e.target.value }))}
                placeholder="Rawalpindi Full-Arch Patient"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="review-url" className="block text-xs font-medium text-slate-700">
                Video URL (HTTPS: Instagram Reel/Post, YouTube/Shorts, Vimeo, or direct .mp4) *
              </label>
              <input
                id="review-url"
                type="url"
                maxLength={PATIENT_REVIEW_LIMITS.videoUrlMax}
                value={form.videoUrl}
                onChange={(e) => setForm((prev) => ({ ...prev, videoUrl: e.target.value }))}
                placeholder="https://www.instagram.com/reel/... or https://youtube.com/shorts/..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="review-service" className="block text-xs font-medium text-slate-700">
                Linked Booking Service *
              </label>
              <select
                id="review-service"
                value={form.serviceId}
                onChange={(e) => setForm((prev) => ({ ...prev, serviceId: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
              >
                {CLINIC_SERVICES.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="review-stage" className="block text-xs font-medium text-slate-700">
                Stage Note (Optional)
              </label>
              <input
                id="review-stage"
                type="text"
                maxLength={PATIENT_REVIEW_LIMITS.stageLabelMax}
                value={form.stageLabel}
                onChange={(e) => setForm((prev) => ({ ...prev, stageLabel: e.target.value }))}
                placeholder="Day 3 Review"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="review-caption" className="block text-xs font-medium text-slate-700">
                Short Outcome Caption (Optional)
              </label>
              <textarea
                id="review-caption"
                rows={2}
                maxLength={PATIENT_REVIEW_LIMITS.captionMax}
                value={form.caption}
                onChange={(e) => setForm((prev) => ({ ...prev, caption: e.target.value }))}
                placeholder="One-line summary of the patient's chairside feedback."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm((prev) => ({ ...prev, published: e.target.checked }))}
              className="rounded border-slate-300 text-[#0F4C5C] focus:ring-[#0F4C5C]"
            />
            Publish immediately on the homepage carousel
          </label>

          {formError && <p className="text-xs font-medium text-red-700">{formError}</p>}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Save Review Video'}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-2 text-xs font-medium text-slate-700 hover:text-slate-900"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="py-6 text-center text-xs text-slate-500">Loading video reviews...</div>
      ) : reviews.length === 0 ? (
        <div className="py-6 text-xs text-slate-500 border-t border-slate-200">
          No custom Firestore review cards yet. The homepage is currently showing your Clinic
          Settings Instagram Reels automatically. Click <strong>Import Existing Reels</strong> to
          customize labels and order, or <strong>Add Review Video</strong> to add a new testimonial.
        </div>
      ) : (
        <div className="divide-y divide-slate-200 border-t border-slate-200">
          {reviews.map((review, idx) => {
            const resolved = resolvePatientVideoUrl(review.videoUrl);
            const serviceName =
              CLINIC_SERVICES.find((s) => s.id === review.serviceId)?.name ?? review.serviceId;
            const isBusy = busyId === review.id;

            return (
              <div
                key={review.id}
                className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono-tabular font-semibold text-slate-900">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{resolved?.platformLabel ?? 'Video Link'}</span>
                    <span aria-hidden="true">·</span>
                    <span className={review.published ? 'text-[#0F4C5C] font-medium' : 'text-amber-700 font-medium'}>
                      {review.published ? 'Published' : 'Hidden'}
                    </span>
                    {review.stageLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{review.stageLabel}</span>
                      </>
                    )}
                  </div>
                  <div className="text-sm font-semibold text-slate-900 truncate">{review.title}</div>
                  <div className="text-xs text-slate-600 truncate">
                    {review.patientLabel} · {serviceName}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isBusy || idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    aria-label={`Move ${review.title} up`}
                    className="p-2 text-slate-600 hover:text-slate-900 bg-[#EEF1F4] hover:bg-slate-200 disabled:opacity-40 rounded-lg transition-colors"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isBusy || idx === reviews.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    aria-label={`Move ${review.title} down`}
                    className="p-2 text-slate-600 hover:text-slate-900 bg-[#EEF1F4] hover:bg-slate-200 disabled:opacity-40 rounded-lg transition-colors"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleTogglePublished(review)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-[#EEF1F4] hover:bg-slate-200 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                  >
                    {review.published ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        Hide
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        Publish
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => openEditForm(review)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-[#EEF1F4] hover:bg-slate-200 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDelete(review)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
