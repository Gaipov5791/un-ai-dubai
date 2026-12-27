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

export function speak(text: string, language: Language): void {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = SPEECH_LANG[language];
  window.speechSynthesis.speak(utterance);
}
