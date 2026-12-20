import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { DEFAULT_CLINIC_SETTINGS, toWhatsAppNumber } from '../data/clinicData';
import type { ClinicWhatsAppSettings } from '../types/booking';

export interface WhatsAppChatWidgetProps {
  clinicSettings: ClinicWhatsAppSettings;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  presetRequest?: { topicId: string; nonce: number } | null;
  bottomBarVisible?: boolean;
}

const QUICK_TOPICS: ReadonlyArray<{ id: string; label: string; message: string }> = [
  {
    id: 'implants',
    label: 'Fixed teeth / basal implants',
    message:
      'Assalam-o-Alaikum, I would like to ask about 3–7 day fixed teeth (basal implants) with Dr. M. Younis.',
  },
  {
    id: 'xray',
    label: 'Share OPG X-ray for review',
    message:
      'Assalam-o-Alaikum, I have an existing OPG/dental X-ray and would like the team to review it before visiting.',
  },
  {
    id: 'cost',
    label: 'Fee / cost estimate query',
    message:
      'Assalam-o-Alaikum, I would like to know the estimated cost for my dental treatment.',
  },
  {
    id: 'general',
    label: 'General dentistry / other issue',
    message:
      'Assalam-o-Alaikum, I have a dental query and would like to discuss my options with the clinic.',
  },
];

export const WhatsAppChatWidget: React.FC<WhatsAppChatWidgetProps> = ({
  clinicSettings,
  isOpen,
  onOpenChange,
  presetRequest,
  bottomBarVisible = true,
}) => {
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [patientName, setPatientName] = useState('');
  const [messageText, setMessageText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!presetRequest) return;
    const match = QUICK_TOPICS.find((t) => t.id === presetRequest.topicId);
    if (match) {
      setSelectedTopicId(match.id);
      setMessageText(match.message);
    }
  }, [presetRequest]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onOpenChange]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 80);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  const phoneDigits = useMemo(
    () => toWhatsAppNumber(clinicSettings.whatsappNumber) || DEFAULT_CLINIC_SETTINGS.whatsappNumber,
    [clinicSettings.whatsappNumber]
  );

  const composedMessage = useMemo(() => {
    const cleanName = patientName.trim();
    const cleanBody = messageText.trim();
    const defaultBody =
      'Assalam-o-Alaikum, I have a dental query and would like to speak with Dr. M. Younis’s clinic team.';

    const body = cleanBody || defaultBody;
    if (cleanName) {
      return `${body}\n\nName: ${cleanName}`;
    }
    return body;
  }, [patientName, messageText]);

  const whatsappUrl = useMemo(
    () => `https://wa.me/${phoneDigits}?text=${encodeURIComponent(composedMessage)}`,
    [phoneDigits, composedMessage]
  );

  const handleSelectTopic = (topicId: string, presetMessage: string) => {
    setSelectedTopicId(topicId);
    setMessageText(presetMessage);
    textareaRef.current?.focus();
  };

  const handleLaunchClick = () => {
    onOpenChange(false);
  };

  return (
    <>
      {/* Floating launcher button: desktop only (>=768px); mobile uses fixed bottom bar */}
      {!isOpen && (
        <div className="hidden md:block fixed bottom-6 right-6 z-40">
          <button
            type="button"
            onClick={() => onOpenChange(true)}
            aria-expanded={isOpen}
            aria-controls="whatsapp-chat-panel"
            className="inline-flex items-center gap-2.5 min-h-[48px] px-5 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-xl shadow-[0_8px_24px_rgba(15,23,42,0.18)] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2"
          >
            <MessageCircle className="w-5 h-5 shrink-0" />
            <span>Chat on WhatsApp</span>
          </button>
        </div>
      )}

      {/* Backdrop for mobile / tablet modal sheet */}
      {isOpen && (
        <div
          aria-hidden="true"
          onClick={() => onOpenChange(false)}
          className="md:hidden fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px]"
        />
      )}

      {/* Interactive WhatsApp Query Composer Panel */}
      {isOpen && (
        <div
          id="whatsapp-chat-panel"
          role="dialog"
          aria-modal="false"
          aria-labelledby="whatsapp-chat-title"
          className={`fixed inset-x-3 md:inset-x-auto md:bottom-6 md:right-6 z-50 md:w-[360px] max-h-[82vh] bg-white border border-slate-200 rounded-2xl shadow-[0_18px_48px_rgba(15,23,42,0.20)] flex flex-col overflow-hidden ${
            bottomBarVisible ? 'bottom-[76px]' : 'bottom-3'
          }`}
        >
          {/* Header */}
          <div className="bg-[#0F4C5C] text-white px-5 py-4 flex items-start justify-between gap-3 shrink-0">
            <div className="min-w-0 space-y-0.5">
              <h2
                id="whatsapp-chat-title"
                className="font-display text-base font-bold tracking-tight truncate"
              >
                Family Dental Clinic
              </h2>
              <p className="text-xs text-white/85 font-mono-tabular">
                WhatsApp Front Desk · {clinicSettings.displayPhone}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Close WhatsApp chat widget"
              className="inline-flex items-center justify-center w-8 h-8 -mr-1 -mt-0.5 rounded-lg text-white/85 hover:text-white hover:bg-white/15 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto bg-[#F8F9FA] px-4 py-4 space-y-4">
            {/* Greeting Message Bubble */}
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-1.5 max-w-[92%]">
              <div className="text-xs font-semibold text-slate-900">
                Have a question before visiting?
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pick a topic below or type your dental query. Tapping send opens WhatsApp directly
                with our front desk ({clinicSettings.frontDeskHours}). You can also attach an OPG
                X-ray photo in the chat.
              </p>
            </div>

            {/* Quick Topic Starters */}
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-slate-500">Quick topics</div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TOPICS.map((topic) => {
                  const active = selectedTopicId === topic.id;
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => handleSelectTopic(topic.id, topic.message)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] ${
                        active
                          ? 'bg-[#0F4C5C] border-[#0F4C5C] text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-[#0F4C5C] hover:text-slate-900'
                      }`}
                    >
                      {topic.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Composer Inputs */}
            <div className="space-y-3 pt-1">
              <div className="space-y-1">
                <label
                  htmlFor="wa-widget-name"
                  className="block text-xs font-medium text-slate-700"
                >
                  Your name (optional)
                </label>
                <input
                  id="wa-widget-name"
                  type="text"
                  maxLength={60}
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="e.g. Bilal Ahmed"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F4C5C] focus:border-[#0F4C5C]"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="wa-widget-message"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Your message or dental query
                  </label>
                  <span className="text-[11px] text-slate-400 font-mono-tabular">
                    {messageText.length}/500
                  </span>
                </div>
                <textarea
                  ref={textareaRef}
                  id="wa-widget-message"
                  rows={3}
                  maxLength={500}
                  value={messageText}
                  onChange={(e) => {
                    setMessageText(e.target.value);
                    if (selectedTopicId) setSelectedTopicId(null);
                  }}
                  placeholder="Ask about implants, pain, loose dentures, braces, costs, or visit timings..."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-[#0F4C5C] focus:border-[#0F4C5C]"
                />
              </div>
            </div>
          </div>

          {/* Direct WhatsApp Handoff Footer */}
          <div className="px-4 py-3.5 bg-white border-t border-slate-200 space-y-2 shrink-0">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleLaunchClick}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2"
            >
              <Send className="w-4 h-4 shrink-0" />
              <span>Continue on WhatsApp</span>
            </a>
            <p className="text-[11px] text-center text-slate-500">
              Lands directly on WhatsApp ({clinicSettings.displayPhone}) · No referral needed
            </p>
          </div>
        </div>
      )}
    </>
  );
};
