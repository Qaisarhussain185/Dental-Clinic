export type ResolvedVideoPlatform = 'instagram' | 'youtube' | 'vimeo' | 'mp4';

export interface ResolvedPatientVideo {
  platform: ResolvedVideoPlatform;
  mode: 'iframe' | 'mp4';
  originalUrl: string;
  embedUrl: string;
  platformLabel: string;
}

export const PATIENT_REVIEW_LIMITS = {
  titleMin: 2,
  titleMax: 90,
  patientLabelMin: 2,
  patientLabelMax: 60,
  serviceIdPattern: /^[a-z0-9-]+$/,
  stageLabelMax: 40,
  captionMax: 180,
  videoUrlMin: 10,
  videoUrlMax: 300,
  sortOrderMin: 0,
  sortOrderMax: 999,
} as const;

export function resolvePatientVideoUrl(rawUrl?: string): ResolvedPatientVideo | null {
  const trimmed = rawUrl?.trim();
  if (!trimmed || trimmed.length < PATIENT_REVIEW_LIMITS.videoUrlMin || trimmed.length > PATIENT_REVIEW_LIMITS.videoUrlMax) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

  // Instagram Reels / Posts
  if (host === 'instagram.com' || host === 'instagr.am') {
    const match = parsed.pathname.match(/^\/(reel|reels|p)\/([a-zA-Z0-9_-]+)/);
    if (!match) return null;
    const kind = match[1] === 'p' ? 'p' : 'reel';
    const code = match[2];
    const originalUrl = `https://www.instagram.com/${kind}/${code}/`;
    return {
      platform: 'instagram',
      mode: 'iframe',
      originalUrl,
      embedUrl: `https://www.instagram.com/${kind}/${code}/embed/`,
      platformLabel: 'Instagram Reel',
    };
  }

  // YouTube / Shorts / youtu.be
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    if (parsed.pathname.startsWith('/shorts/')) {
      const id = parsed.pathname.split('/shorts/')[1]?.split('/')[0];
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return {
          platform: 'youtube',
          mode: 'iframe',
          originalUrl: trimmed,
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`,
          platformLabel: 'YouTube Short',
        };
      }
    }
    if (parsed.pathname.startsWith('/embed/')) {
      const id = parsed.pathname.split('/embed/')[1]?.split('/')[0];
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return {
          platform: 'youtube',
          mode: 'iframe',
          originalUrl: trimmed,
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`,
          platformLabel: 'YouTube',
        };
      }
    }
    const v = parsed.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
      return {
        platform: 'youtube',
        mode: 'iframe',
        originalUrl: trimmed,
        embedUrl: `https://www.youtube-nocookie.com/embed/${v}?rel=0&playsinline=1`,
        platformLabel: 'YouTube',
      };
    }
    return null;
  }

  if (host === 'youtu.be') {
    const id = parsed.pathname.replace(/^\//, '').split('/')[0];
    if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
      return {
        platform: 'youtube',
        mode: 'iframe',
        originalUrl: trimmed,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`,
        platformLabel: 'YouTube',
      };
    }
    return null;
  }

  // Vimeo
  if (host === 'vimeo.com') {
    const id = parsed.pathname.replace(/^\//, '').split('/')[0];
    if (id && /^\d{4,16}$/.test(id)) {
      return {
        platform: 'vimeo',
        mode: 'iframe',
        originalUrl: trimmed,
        embedUrl: `https://player.vimeo.com/video/${id}`,
        platformLabel: 'Vimeo',
      };
    }
    return null;
  }

  // Direct MP4 / WebM / OGG HTTPS video URL
  if (/\.(mp4|webm|ogg)$/i.test(parsed.pathname)) {
    return {
      platform: 'mp4',
      mode: 'mp4',
      originalUrl: trimmed,
      embedUrl: trimmed,
      platformLabel: 'Direct Video',
    };
  }

  return null;
}
