import { useEffect, useState } from 'react';

export type DoctorVideoSlotId = 'urdu' | 'english';

export interface StoredLocalVideoRecord {
  slotId: DoctorVideoSlotId;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  updatedAt: number;
  blob: Blob;
}

export interface LocalVideoItem {
  slotId: DoctorVideoSlotId;
  fileName: string;
  sizeBytes: number;
  updatedAt: number;
  objectUrl: string;
}

export interface ServerDoctorVideoMeta {
  exists: boolean;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  updatedAt: number;
  url: string;
}

const DB_NAME = 'family_dental_local_media_v1';
const STORE_NAME = 'doctor_videos';
const DB_VERSION = 1;
const UPDATE_EVENT = 'clinic-local-videos-updated';

function openVideoDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'slotId' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onblocked = () =>
      reject(new Error('Browser video storage is temporarily busy. Please try again.'));
    request.onerror = () =>
      reject(request.error ?? new Error('Unable to open local video storage.'));
  });
}

export function notifyLocalVideosUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT));
  }
}

function scheduleRevoke(urls: string[]) {
  if (urls.length === 0) return;
  // Delay revocation slightly so any unmounting <video> element stops fetching cleanly without AbortError
  setTimeout(() => {
    for (const url of urls) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore already-revoked URLs
      }
    }
  }, 1500);
}

export async function saveLocalDoctorVideo(
  slotId: DoctorVideoSlotId,
  file: File
): Promise<void> {
  // Materialize the file bytes into a standalone in-memory Blob BEFORE opening IndexedDB
  // so clearing the file input or disk handle changes cannot trigger a transaction AbortError.
  const buffer = await file.arrayBuffer();
  const standaloneBlob = new Blob([buffer], { type: file.type || 'video/mp4' });

  const db = await openVideoDb();
  return new Promise((resolve, reject) => {
    let settled = false;
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);

    const record: StoredLocalVideoRecord = {
      slotId,
      fileName: file.name,
      mimeType: standaloneBlob.type,
      sizeBytes: standaloneBlob.size,
      updatedAt: Date.now(),
      blob: standaloneBlob,
    };

    const fail = (fallbackMsg: string, err?: DOMException | null) => {
      if (settled) return;
      settled = true;
      try {
        db.close();
      } catch {
        // Ignore close errors
      }
      if (err?.name === 'QuotaExceededError') {
        reject(
          new Error(
            'This MP4 file exceeds available browser storage. Please use a smaller compressed MP4 or paste a video link above.'
          )
        );
        return;
      }
      reject(new Error(err?.message || fallbackMsg));
    };

    const putReq = store.put(record);
    putReq.onerror = () => fail('Failed to store video file locally.', putReq.error);

    tx.oncomplete = () => {
      if (settled) return;
      settled = true;
      try {
        db.close();
      } catch {
        // Ignore
      }
      notifyLocalVideosUpdated();
      resolve();
    };
    tx.onabort = () => fail('Saving the local MP4 was interrupted. Please try again.', tx.error);
    tx.onerror = () => fail('Failed to save local video file.', tx.error);
  });
}

export async function deleteLocalDoctorVideo(slotId: DoctorVideoSlotId): Promise<void> {
  const db = await openVideoDb();
  return new Promise((resolve, reject) => {
    let settled = false;
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(slotId);

    const fail = (fallbackMsg: string, err?: DOMException | null) => {
      if (settled) return;
      settled = true;
      try {
        db.close();
      } catch {
        // Ignore
      }
      reject(new Error(err?.message || fallbackMsg));
    };

    tx.oncomplete = () => {
      if (settled) return;
      settled = true;
      try {
        db.close();
      } catch {
        // Ignore
      }
      notifyLocalVideosUpdated();
      resolve();
    };
    tx.onabort = () => fail('Removing local video was interrupted.', tx.error);
    tx.onerror = () => fail('Failed to remove local video file.', tx.error);
  });
}

export async function listLocalDoctorVideos(): Promise<StoredLocalVideoRecord[]> {
  const db = await openVideoDb();
  return new Promise((resolve, reject) => {
    let settled = false;
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();

    const fail = (fallbackMsg: string, err?: DOMException | null) => {
      if (settled) return;
      settled = true;
      try {
        db.close();
      } catch {
        // Ignore
      }
      reject(new Error(err?.message || fallbackMsg));
    };

    req.onsuccess = () => {
      if (settled) return;
      settled = true;
      try {
        db.close();
      } catch {
        // Ignore
      }
      resolve((req.result as StoredLocalVideoRecord[]) ?? []);
    };
    req.onerror = () => fail('Failed to load local videos.', req.error);
    tx.onabort = () => fail('Loading local videos was interrupted.', tx.error);
  });
}

export async function fetchServerDoctorVideoMeta(): Promise<ServerDoctorVideoMeta | null> {
  try {
    const res = await fetch('/api/doctor-video/meta', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<ServerDoctorVideoMeta>;
    if (!data.exists || !data.url) return null;
    return {
      exists: true,
      fileName: data.fileName || 'dr-younis-english.mp4',
      mimeType: data.mimeType || 'video/mp4',
      sizeBytes: Number(data.sizeBytes) || 0,
      updatedAt: Number(data.updatedAt) || Date.now(),
      url: data.url,
    };
  } catch {
    return null;
  }
}

export async function uploadDoctorVideoToServer(
  fileOrBlob: Blob,
  fileName: string,
  idToken: string
): Promise<ServerDoctorVideoMeta> {
  const res = await fetch('/api/doctor-video', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'video/mp4',
      'x-file-name': encodeURIComponent(fileName || 'dr-younis-english.mp4'),
    },
    body: fileOrBlob,
  });

  if (!res.ok) {
    let errorMsg = `Upload failed (${res.status}).`;
    try {
      const parsed = (await res.json()) as { error?: string };
      if (parsed?.error) errorMsg = parsed.error;
    } catch {
      // Ignore JSON parse fallback
    }
    throw new Error(errorMsg);
  }

  const meta = (await res.json()) as ServerDoctorVideoMeta;
  notifyLocalVideosUpdated();
  return meta;
}

export async function deleteDoctorVideoFromServer(idToken: string): Promise<void> {
  const res = await fetch('/api/doctor-video', {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });

  if (!res.ok && res.status !== 404) {
    let errorMsg = `Failed to remove video (${res.status}).`;
    try {
      const parsed = (await res.json()) as { error?: string };
      if (parsed?.error) errorMsg = parsed.error;
    } catch {
      // Ignore
    }
    throw new Error(errorMsg);
  }

  notifyLocalVideosUpdated();
}

export function formatVideoFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb < 1) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${mb.toFixed(1)} MB`;
}

export function useLocalDoctorVideos(): Record<DoctorVideoSlotId, LocalVideoItem | null> {
  const [videos, setVideos] = useState<Record<DoctorVideoSlotId, LocalVideoItem | null>>({
    urdu: null,
    english: null,
  });

  useEffect(() => {
    let active = true;
    let currentUrls: string[] = [];

    async function load() {
      try {
        const records = await listLocalDoctorVideos();
        if (!active) return;

        const previousUrls = currentUrls;
        const nextUrls: string[] = [];

        const next: Record<DoctorVideoSlotId, LocalVideoItem | null> = {
          urdu: null,
          english: null,
        };

        for (const rec of records) {
          if (rec.slotId === 'urdu' || rec.slotId === 'english') {
            const objectUrl = URL.createObjectURL(rec.blob);
            nextUrls.push(objectUrl);
            next[rec.slotId] = {
              slotId: rec.slotId,
              fileName: rec.fileName,
              sizeBytes: rec.sizeBytes,
              updatedAt: rec.updatedAt,
              objectUrl,
            };
          }
        }

        currentUrls = nextUrls;
        setVideos(next);
        scheduleRevoke(previousUrls);
      } catch {
        // Ignore IndexedDB unavailability or transient read aborts cleanly
      }
    }

    load();

    const handleUpdate = () => {
      load();
    };
    window.addEventListener(UPDATE_EVENT, handleUpdate);

    return () => {
      active = false;
      window.removeEventListener(UPDATE_EVENT, handleUpdate);
      scheduleRevoke(currentUrls);
    };
  }, []);

  return videos;
}

export function useServerDoctorVideo(): {
  video: ServerDoctorVideoMeta | null;
  loading: boolean;
} {
  const [state, setState] = useState<{
    video: ServerDoctorVideoMeta | null;
    loading: boolean;
  }>({
    video: null,
    loading: true,
  });

  useEffect(() => {
    let active = true;

    async function load() {
      const meta = await fetchServerDoctorVideoMeta();
      if (!active) return;
      setState({ video: meta, loading: false });
    }

    load();

    const handleUpdate = () => {
      load();
    };
    window.addEventListener(UPDATE_EVENT, handleUpdate);

    return () => {
      active = false;
      window.removeEventListener(UPDATE_EVENT, handleUpdate);
    };
  }, []);

  return state;
}
