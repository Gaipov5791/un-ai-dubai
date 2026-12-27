import type { Language } from "./types";

const SPEECH_LANG: Record<Language, string> = {
  en: "en-US",
  ar: "ar-AE",
  ru: "ru-RU",
};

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

let currentAudio: HTMLAudioElement | null = null;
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

function stopPlayback(): void {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.removeAttribute("src");
    currentAudio.load();
    currentAudio = null;
  }
  if (currentObjectUrl) {
    URL.revokeObjectURL(currentObjectUrl);
    currentObjectUrl = null;
  }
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

export function speak(text: string, language: Language): void {
  const generation = ++speakGeneration;
  stopPlayback();
  void (async () => {
    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, language }),
      });
      if (generation !== speakGeneration) return;
      if (!response.ok) throw new Error(`TTS failed: ${response.status}`);
      const blob = await response.blob();
      if (generation !== speakGeneration) return;
      const url = URL.createObjectURL(blob);
      currentObjectUrl = url;
      const audio = new Audio(url);
      currentAudio = audio;
      const cleanup = () => {
        if (currentObjectUrl === url) {
          URL.revokeObjectURL(url);
          currentObjectUrl = null;
        }
        if (currentAudio === audio) currentAudio = null;
      };
      audio.onended = cleanup;
      audio.onerror = () => {
        cleanup();
        if (generation === speakGeneration) fallbackSpeak(text, language);
      };
      await audio.play();
    } catch {
      if (generation !== speakGeneration) return;
      fallbackSpeak(text, language);
    }
  })();
}
