import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ExternalLink, Play } from 'lucide-react';
import { DOCTOR_ICP_REELS, DOCTOR_VIDEO_CHAPTERS } from '../data/clinicData';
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
  const [activeChapterId, setActiveChapterId] = useState<string>(DOCTOR_VIDEO_CHAPTERS[0].id);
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

  const activeChapter = useMemo(
    () =>
      DOCTOR_VIDEO_CHAPTERS.find((c) => c.id === activeChapterId) ?? DOCTOR_VIDEO_CHAPTERS[0],
    [activeChapterId]
  );

  const defaultEnglishBriefing = DOCTOR_ICP_REELS[0];
  const externalVideoHref =
    clinicSettings.introVideoUrl?.trim() || defaultEnglishBriefing.originalUrl;

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Theater: Completely Frameless MP4 Player (Zero Border / Zero Instagram Frame) */}
        {activeMp4Src && !videoPlaybackError ? (
          <div className="lg:col-span-6 bg-black flex items-center justify-center min-h-[340px] sm:min-h-[440px] lg:min-h-[520px] overflow-hidden">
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
              className="w-full h-full max-h-[580px] object-contain bg-black"
            />
          </div>
        ) : videoPlaybackError ? (
          <div className="lg:col-span-6 bg-[#0F172A] text-white flex flex-col justify-center p-6 md:p-8 gap-3 min-h-[340px]">
            <div className="text-sm font-semibold text-white">Unable to Play Video File</div>
            <p className="text-xs text-slate-300 leading-relaxed max-w-md">{videoPlaybackError}</p>
          </div>
        ) : showingIframeVideo && customEmbed?.type === 'iframe' ? (
          <div className="lg:col-span-6 bg-black flex items-center justify-center min-h-[340px] sm:min-h-[440px] overflow-hidden">
            <iframe
              src={customEmbed.src}
              title={clinicSettings.introVideoTitle || 'Dr. M. Younis Clinical Briefing'}
              className="w-full h-full min-h-[340px] sm:min-h-[440px] border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="lg:col-span-6 bg-[#0F172A] text-white flex flex-col justify-between p-6 md:p-8 gap-5">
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
              <span>Dr. M. Younis · Corticobasal Implantology Pioneer</span>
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

        {/* Right Clinical Breakdown & Chapter Selector */}
        <div className="lg:col-span-6 p-6 md:p-8 flex flex-col justify-between gap-6 bg-[#F8F9FA]">
          <div className="space-y-5">
            <div>
              <h4 className="text-sm font-semibold text-slate-900">
                Clinical Topics Covered in Dr. M. Younis’s Video
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                Watch Dr. M. Younis’s briefing on the left, or explore the key treatment steps
                below.
              </p>
            </div>

            <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
              {DOCTOR_VIDEO_CHAPTERS.map((chapter) => {
                const isSelected = chapter.id === activeChapter.id;
                return (
                  <button
                    key={chapter.id}
                    type="button"
                    onClick={() => setActiveChapterId(chapter.id)}
                    className={`w-full text-left py-3.5 px-3 -mx-3 rounded-lg transition-colors flex items-start justify-between gap-3 ${
                      isSelected ? 'bg-white shadow-sm' : 'hover:bg-white/60'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="text-xs text-slate-500">
                        <span className="font-mono-tabular font-semibold text-[#0F4C5C]">
                          {chapter.number}.
                        </span>{' '}
                        {chapter.topicTag}
                      </div>
                      <div className="text-sm font-medium text-slate-900 leading-snug">
                        {chapter.title}
                      </div>
                    </div>
                    <span className="font-mono-tabular text-xs text-slate-400 shrink-0 pt-0.5">
                      {chapter.duration}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="text-xs font-medium text-[#0F4C5C]">
                Topic {activeChapter.number} Summary · {activeChapter.topicTag}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{activeChapter.summary}</p>
              <ul className="space-y-2 text-xs text-slate-700">
                {activeChapter.keyTakeaways.map((point) => (
                  <li key={point} className="flex items-start gap-2">
                    <Play className="w-3.5 h-3.5 text-[#0F4C5C] mt-0.5 shrink-0" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
            <span className="text-xs text-slate-500">
              WhatsApp Front Desk ({clinicSettings.displayPhone})
            </span>
            <div className="flex items-center gap-3">
              {onSelectService && (
                <button
                  type="button"
                  onClick={() => onSelectService(activeChapter.linkedServiceId)}
                  className="text-xs font-medium text-slate-700 hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap"
                >
                  Read Service Guide
                </button>
              )}
              {onBookAssessment && (
                <button
                  type="button"
                  onClick={onBookAssessment}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors whitespace-nowrap"
                >
                  Book Assessment
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
