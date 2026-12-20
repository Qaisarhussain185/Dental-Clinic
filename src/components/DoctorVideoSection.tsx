import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ExternalLink, Play } from 'lucide-react';
import { DOCTOR_ICP_REELS } from '../data/clinicData';
import type { ClinicWhatsAppSettings } from '../types/booking';
import {
  useLocalDoctorVideos,
  useServerDoctorVideo,
} from '../utils/localDoctorVideoStorage';

interface DoctorVideoSectionProps {
  clinicSettings: ClinicWhatsAppSettings;
  onSelectService?: (serviceId: string) => void;
  onBookAssessment?: () => void;
}

function resolveVideoEmbed(rawUrl?: string):
  | { type: 'iframe'; src: string }
  | { type: 'mp4'; src: string }
  | null {
  const url = rawUrl?.trim();
  if (!url) return null;

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname.startsWith('/shorts/')) {
        const id = parsed.pathname.split('/shorts/')[1]?.split('/')[0];
        if (id) return { type: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}` };
      }
      if (parsed.pathname.startsWith('/embed/')) {
        return { type: 'iframe', src: url };
      }
      const v = parsed.searchParams.get('v');
      if (v) return { type: 'iframe', src: `https://www.youtube-nocookie.com/embed/${v}` };
    }

    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\//, '').split('/')[0];
      if (id) return { type: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}` };
    }

    if (host === 'vimeo.com') {
      const id = parsed.pathname.replace(/^\//, '').split('/')[0];
      if (id && /^\d+$/.test(id)) {
        return { type: 'iframe', src: `https://player.vimeo.com/video/${id}` };
      }
    }

    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname)) {
      return { type: 'mp4', src: url };
    }
  } catch {
    return null;
  }

  return null;
}

export const DoctorVideoSection: React.FC<DoctorVideoSectionProps> = ({
  clinicSettings,
  onSelectService,
  onBookAssessment,
}) => {
  const { video: serverVideo } = useServerDoctorVideo();
  const localVideos = useLocalDoctorVideos();
  const [serverPlaybackFailed, setServerPlaybackFailed] = useState(false);
  const [videoPlaybackError, setVideoPlaybackError] = useState<string | null>(null);
  const [posterBroken, setPosterBroken] = useState(false);

  const activeLocalVideo = localVideos.english ?? localVideos.urdu;

  const customEmbed = useMemo(
    () => resolveVideoEmbed(clinicSettings.introVideoUrl),
    [clinicSettings.introVideoUrl]
  );

  const serverVideoSrc = serverVideo && !serverPlaybackFailed ? serverVideo.url : null;
  const localVideoSrc = !serverVideoSrc && activeLocalVideo ? activeLocalVideo.objectUrl : null;
  const customMp4Src =
    !serverVideoSrc && !localVideoSrc && customEmbed?.type === 'mp4' ? customEmbed.src : null;

  const activeMp4Src = serverVideoSrc || localVideoSrc || customMp4Src;
  const showingIframeVideo = !activeMp4Src && customEmbed?.type === 'iframe';

  useEffect(() => {
    setServerPlaybackFailed(false);
    setVideoPlaybackError(null);
  }, [serverVideo?.url]);

  useEffect(() => {
    setVideoPlaybackError(null);
  }, [activeLocalVideo?.objectUrl]);

  const defaultEnglishBriefing = DOCTOR_ICP_REELS[0];
  const externalVideoHref =
    clinicSettings.introVideoUrl?.trim() || defaultEnglishBriefing.originalUrl;

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Theater: Completely Frameless MP4 Player (Zero Border / Zero Instagram Frame) */}
        {activeMp4Src && !videoPlaybackError ? (
          <div className="lg:col-span-7 bg-black flex items-center justify-center min-h-[300px] sm:min-h-[380px] lg:min-h-[420px] overflow-hidden">
            <video
              key={activeMp4Src}
              src={activeMp4Src}
              controls
              playsInline
              preload="metadata"
              onError={() => {
                if (serverVideoSrc && activeLocalVideo) {
                  setServerPlaybackFailed(true);
                  return;
                }
                setVideoPlaybackError(
                  'This video uses a codec your browser cannot decode. Please export as standard H.264 .mp4 and re-upload in the Staff Portal.'
                );
              }}
              className="w-full h-full max-h-[480px] object-contain bg-black"
            />
          </div>
        ) : videoPlaybackError ? (
          <div className="lg:col-span-7 bg-[#0F172A] text-white flex flex-col justify-center p-6 md:p-8 gap-3 min-h-[300px]">
            <div className="text-sm font-semibold text-white">Unable to Play Video File</div>
            <p className="text-xs text-slate-300 leading-relaxed max-w-md">{videoPlaybackError}</p>
          </div>
        ) : showingIframeVideo && customEmbed?.type === 'iframe' ? (
          <div className="lg:col-span-7 bg-black flex items-center justify-center min-h-[300px] sm:min-h-[380px] overflow-hidden">
            <iframe
              src={customEmbed.src}
              title={clinicSettings.introVideoTitle || 'Dr. M. Younis Clinical Briefing'}
              className="w-full h-full min-h-[300px] sm:min-h-[380px] border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="lg:col-span-7 bg-[#0F172A] text-white flex flex-col justify-between p-6 md:p-8 gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <span className="text-xs font-medium text-slate-200">
                Dr. M. Younis · English Clinical Briefing
              </span>
              <span className="text-xs text-slate-400">25 Years Clinical Dentistry</span>
            </div>

            <div className="flex flex-col justify-between gap-5 my-auto">
              <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#1E293B]">
                {!posterBroken && (
                  <img
                    src="/src/assets/images/hero_dental_studio_1797590281013.jpg"
                    alt="Dr. M. Younis clinical consultation suite"
                    referrerPolicy="no-referrer"
                    onError={() => setPosterBroken(true)}
                    className="w-full h-full object-cover opacity-55"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A] via-[#0F172A]/60 to-transparent" />
                <div className="absolute inset-0 p-6 flex flex-col justify-end gap-3">
                  <div className="text-xs font-medium text-[#5EEAD4]">
                    {defaultEnglishBriefing.audienceNote}
                  </div>
                  <h3 className="font-display text-lg md:text-xl font-semibold text-white leading-snug text-balance">
                    {clinicSettings.introVideoTitle || defaultEnglishBriefing.title}
                  </h3>
                  <p className="text-xs text-slate-200 leading-relaxed max-w-md">
                    {defaultEnglishBriefing.summary}
                  </p>
                  <div className="pt-1">
                    <a
                      href={externalVideoHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Watch Dr. M. Younis’s English Video
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10 text-xs text-slate-400">
              <span>Dr. M. Younis · Dental surgeon with a focus on basal implants</span>
              <a
                href={externalVideoHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-white hover:underline whitespace-nowrap"
              >
                Open Video Externally
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}

        {/* Right Compact Summary & Actions */}
        <div className="lg:col-span-5 p-6 md:p-8 flex flex-col justify-center gap-6 bg-[#F8F9FA]">
          <div className="space-y-2.5">
            <div className="text-xs font-medium text-[#0F4C5C]">
              25 Years Clinical Dentistry
            </div>
            <h4 className="font-display text-lg font-semibold text-slate-900 leading-snug">
              {clinicSettings.introVideoTitle || defaultEnglishBriefing.title}
            </h4>
            <p className="text-sm text-slate-600 leading-relaxed">
              {defaultEnglishBriefing.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-200">
            {onBookAssessment && (
              <button
                type="button"
                onClick={onBookAssessment}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap"
              >
                Book Assessment
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            {onSelectService && (
              <button
                type="button"
                onClick={() => onSelectService('corticobasal-consultation')}
                className="text-xs font-medium text-slate-700 hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap"
              >
                Read Service Guide
              </button>
            )}
          </div>

          <div className="text-xs text-slate-500">
            WhatsApp Front Desk ({clinicSettings.displayPhone})
          </div>
        </div>
      </div>
    </div>
  );
};
