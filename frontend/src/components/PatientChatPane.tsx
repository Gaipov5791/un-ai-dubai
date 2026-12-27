import { Mic, Send, Volume2 } from "lucide-react";
import { unlockAudio, type VoicePlaybackStatus } from "../speech";
import type { Appointment, ChatMessage, Language } from "../types";

type Props = {
  appointment: Appointment | null;
  language: Language;
  messages: ChatMessage[];
  input: string;
  busy: boolean;
  listening: boolean;
  voiceEnabled: boolean;
  voiceStatus: VoicePlaybackStatus;
  voiceReplyLanguage: Language;
  speechAvailable: boolean;
  onLanguage: (language: Language) => void;
  onInput: (value: string) => void;
  onSend: () => void;
  onToggleVoice: () => void;
  onMic: () => void;
  onSpeak: (text: string, language: Language) => void;
};

export function PatientChatPane({
  appointment,
  language,
  messages,
  input,
  busy,
  listening,
  voiceEnabled,
  voiceStatus,
  voiceReplyLanguage,
  speechAvailable,
  onLanguage,
  onInput,
  onSend,
  onToggleVoice,
  onMic,
  onSpeak,
}: Props) {
  const rtl = language === "ar";
  const latestAssistantIndex = messages.findLastIndex((message) => message.role === "assistant");
  const voiceLoadingText =
    voiceReplyLanguage === "ru"
      ? "Preparing Russian voice reply… This may take longer due to the external voice service."
      : "Preparing voice reply…";
  return (
    <section className="flex h-full min-h-[520px] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">Active appointment</p>
            <h2 className="text-lg font-semibold text-slate-900">
              {appointment ? appointment.patient_name : "Select a scenario"}
            </h2>
            {appointment && (
              <p className="text-sm text-slate-600">
                {appointment.id} · {appointment.department} · {appointment.slot_time} · AED{" "}
                {appointment.slot_value_aed}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Patient language:</span>
            <div className="flex gap-1">
              {(["en", "ar", "ru"] as Language[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => onLanguage(item)}
                  className={`rounded-md px-2 py-1 text-xs font-semibold uppercase ${
                    language === item ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4" dir={rtl ? "rtl" : "ltr"}>
        {messages.length === 0 && (
          <p className="text-sm text-slate-500">
            Run a judge scenario or type a patient message. Arabic uses right-to-left layout.
          </p>
        )}
        {messages.map((message, index) => (
          <div key={`${message.role}-${index}`}>
            <div
              className={`max-w-[90%] rounded-2xl px-3 py-2 text-sm ${
                message.role === "user"
                  ? "ml-auto bg-teal-700 text-white"
                  : "bg-slate-100 text-slate-800"
              }`}
            >
              {message.role === "assistant" ? (
                <div className="flex items-start gap-2">
                  <span className="flex-1">{message.content}</span>
                  <button
                    type="button"
                    onClick={() => {
                      unlockAudio();
                      onSpeak(message.content, message.language);
                    }}
                    className="mt-0.5 shrink-0 rounded-md p-1 text-slate-500 hover:bg-white hover:text-teal-700"
                    aria-label="Play reply audio"
                  >
                    <Volume2 size={16} />
                  </button>
                </div>
              ) : (
                message.content
              )}
            </div>
            {voiceStatus === "loading" && index === latestAssistantIndex && (
              <p className="mt-1 text-xs text-slate-500">{voiceLoadingText}</p>
            )}
          </div>
        ))}
        {busy && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900" role="status">
            Agent is working…
          </p>
        )}
      </div>
      <div className="border-t border-slate-100 p-3">
        <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={voiceEnabled} onChange={onToggleVoice} />
            Voice / TTS
          </label>
          {listening && <span>Listening…</span>}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onMic}
            disabled={busy || !voiceEnabled || !speechAvailable}
            className="rounded-lg border border-slate-200 p-2 text-slate-700 disabled:opacity-40"
            aria-label="Start voice input"
          >
            <Mic size={18} />
          </button>
          <input
            value={input}
            onChange={(event) => onInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") onSend();
            }}
            dir={rtl ? "rtl" : "ltr"}
            placeholder="Type a patient message"
            className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
          />
          <button
            type="button"
            onClick={onSend}
            disabled={busy || !input.trim()}
            className="rounded-lg bg-teal-700 px-3 py-2 text-white disabled:opacity-40"
            aria-label="Send message"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
