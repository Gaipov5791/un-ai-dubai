import type { Language } from "./types";

const SPEECH_LANG: Record<Language, string> = {
  en: "en-US",
  ar: "ar-AE",
  ru: "ru-RU",
};

const SILENT_WAV =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
const PLAYBACK_BLOCKED_MESSAGE = "Click the speaker icon on the reply to play audio";

type RecognitionLike = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
};

const sharedAudio = new Audio();
let currentObjectUrl: string | null = null;
let speakGeneration = 0;

export function speechSupported(): boolean {
  return Boolean(
    (window as Window & { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
      .SpeechRecognition ||
      (window as Window & { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition,
  );
}

export function startListening(
  language: Language,
  onText: (text: string) => void,
  onDone: () => void,
): () => void {
  const Ctor =
    (window as Window & { SpeechRecognition?: new () => RecognitionLike }).SpeechRecognition ||
    (window as Window & { webkitSpeechRecognition?: new () => RecognitionLike }).webkitSpeechRecognition;
  if (!Ctor) {
    onDone();
    return () => undefined;
  }
  const recognition = new Ctor();
  recognition.lang = SPEECH_LANG[language];
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.onresult = (event) => {
    const transcript = event.results[0]?.[0]?.transcript?.trim();
    if (transcript) onText(transcript);
  };
  recognition.onerror = () => onDone();
  recognition.onend = () => onDone();
  recognition.start();
  return () => recognition.stop();
}

export function unlockAudio(): void {
  try {
    sharedAudio.src = SILENT_WAV;
    void sharedAudio.play().catch(() => undefined);
    sharedAudio.pause();
    sharedAudio.currentTime = 0;
  } catch {
    // Unlocking is best-effort and must never block the click handler.
  }
}

function stopPlayback(): void {
  sharedAudio.pause();
  sharedAudio.onended = null;
  sharedAudio.onerror = null;
  if (currentObjectUrl) {
    URL.revokeObjectURL(currentObjectUrl);
    currentObjectUrl = null;
  }
  sharedAudio.removeAttribute("src");
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

function matchingBrowserVoice(language: Language): SpeechSynthesisVoice | null {
  if (!window.speechSynthesis) return null;
  const prefix = language.toLowerCase();
  return (
    window.speechSynthesis.getVoices().find((voice) => {
      const lang = voice.lang.toLowerCase();
      return lang === prefix || lang.startsWith(`${prefix}-`);
    }) ?? null
  );
}

function fallbackSpeak(text: string, language: Language): void {
  const voice = matchingBrowserVoice(language);
  if (!voice || !window.speechSynthesis) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = SPEECH_LANG[language];
  utterance.voice = voice;
  window.speechSynthesis.speak(utterance);
}

export type VoicePlaybackStatus = "loading" | "idle";

export function speak(
  text: string,
  language: Language,
  onError?: (message: string) => void,
  onStatus?: (status: VoicePlaybackStatus) => void,
): void {
  const generation = ++speakGeneration;
  stopPlayback();
  if (generation > 1) onStatus?.("idle");
  onStatus?.("loading");
  const reportIdle = () => {
    if (generation === speakGeneration) onStatus?.("idle");
  };
  void (async () => {
    let response: Response;
    try {
      response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, language }),
      });
    } catch {
      if (generation !== speakGeneration) return;
      fallbackSpeak(text, language);
      reportIdle();
      return;
    }
    if (generation !== speakGeneration) return;
    if (!response.ok) {
      fallbackSpeak(text, language);
      reportIdle();
      return;
    }
    try {
      const blob = await response.blob();
      if (generation !== speakGeneration) return;
      const url = URL.createObjectURL(blob);
      currentObjectUrl = url;
      sharedAudio.src = url;
      const cleanup = () => {
        if (currentObjectUrl === url) {
          URL.revokeObjectURL(url);
          currentObjectUrl = null;
        }
      };
      sharedAudio.onended = cleanup;
      sharedAudio.onerror = cleanup;
      await sharedAudio.play();
      reportIdle();
    } catch {
      if (generation !== speakGeneration) return;
      reportIdle();
      onError?.(PLAYBACK_BLOCKED_MESSAGE);
    }
  })();
}
