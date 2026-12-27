import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: ((event: Event) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: ((event: Event) => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function getVoiceId(v: SpeechSynthesisVoice): string {
  return `${v.voiceURI}::${v.name}::${v.lang}`;
}

/**
 * Selects the best deep British male voice available in the browser.
 */
export function pickBritishMaleVoice(
  voices: SpeechSynthesisVoice[],
  preferredId?: string
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  if (preferredId) {
    const manual = voices.find(
      (v) => getVoiceId(v) === preferredId || v.voiceURI === preferredId
    );
    if (manual) return manual;
  }

  const preferredPatterns = [
    /google uk english male/i,
    /daniel.*en-gb|en-gb.*daniel/i,
    /\bdaniel\b/i,
    /\barthur\b/i,
    /\boliver\b/i,
    /\bgeorge\b/i,
    /\bryan\b/i,
    /\balfie\b/i,
    /microsoft ryan|microsoft george|microsoft thomas/i,
    /enhanced.*en-gb|natural.*en-gb/i,
  ];

  const gbVoices = voices.filter((v) => /^en[-_]GB/i.test(v.lang));
  for (const pattern of preferredPatterns) {
    const match = gbVoices.find((v) => pattern.test(`${v.name} ${v.lang}`));
    if (match) return match;
  }
  if (gbVoices.length) {
    const nonFemale = gbVoices.find((v) => !/female|serena|kate|martha|libby|sonia|hazel/i.test(v.name));
    return nonFemale || gbVoices[0];
  }

  const enMale = voices.find(
    (v) => /^en/i.test(v.lang) && /male|daniel|david|james|mark|alex|fred/i.test(v.name)
  );
  return enMale || voices.find((v) => /^en/i.test(v.lang)) || voices[0];
}

export function useJarvisVoice(options: {
  voiceEnabled: boolean;
  selectedVoiceURI: string;
  voicePitch: number;
  voiceRate: number;
}) {
  const { voiceEnabled, selectedVoiceURI, voicePitch, voiceRate } = options;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [speechSupported, setSpeechSupported] = useState(true);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    setSpeechSupported(Boolean(getSpeechRecognitionCtor()));

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    const loadVoices = () => {
      const list = synth.getVoices();
      if (list.length) {
        const seen = new Set<string>();
        const unique = list.filter((v) => {
          const id = `${v.voiceURI}::${v.name}::${v.lang}`;
          if (seen.has(id)) return false;
          seen.add(id);
          return true;
        });
        const sorted = unique.sort((a, b) => {
          const aGB = /^en[-_]GB/i.test(a.lang) ? 0 : /^en/i.test(a.lang) ? 1 : 2;
          const bGB = /^en[-_]GB/i.test(b.lang) ? 0 : /^en/i.test(b.lang) ? 1 : 2;
          if (aGB !== bGB) return aGB - bGB;
          return a.name.localeCompare(b.name);
        });
        setVoices(sorted);
      }
    };

    loadVoices();
    synth.onvoiceschanged = loadVoices;
    return () => {
      synth.onvoiceschanged = null;
      synth.cancel();
    };
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speak = useCallback(
    (text: string, forceSpeak = false) => {
      if (!forceSpeak && !voiceEnabled) return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      if (!text.trim()) return;

      const synth = window.speechSynthesis;
      synth.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      const voice = pickBritishMaleVoice(synth.getVoices(), selectedVoiceURI);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = 'en-GB';
      }
      utterance.pitch = voicePitch;
      utterance.rate = voiceRate;
      utterance.volume = 1;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      synth.speak(utterance);
    },
    [voiceEnabled, selectedVoiceURI, voicePitch, voiceRate]
  );

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore already-stopped errors
      }
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(
    (callbacks: {
      onFinal: (transcript: string) => void;
      onError: (message: string) => void;
    }) => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setSpeechSupported(false);
        callbacks.onError('Voice input is not supported in this browser. Type your question instead.');
        return false;
      }

      stopSpeaking();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore abort errors
        }
      }

      const recognition = new Ctor();
      recognitionRef.current = recognition;
      recognition.lang = 'en-US';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      let finalCaptured = '';
      let emitted = false;

      recognition.onstart = () => {
        setIsListening(true);
        setInterimTranscript('');
      };

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const chunk = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalCaptured += chunk;
          } else {
            interim += chunk;
          }
        }
        setInterimTranscript((finalCaptured + ' ' + interim).trim());
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'aborted') return;
        if (event.error === 'no-speech') {
          callbacks.onError('No speech detected, Sir. Please try again.');
        } else if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          callbacks.onError('Microphone access was denied. Enable mic permission or type your query.');
        } else {
          callbacks.onError(`Audio link interrupted (${event.error}).`);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        const trimmed = finalCaptured.trim();
        if (trimmed && !emitted) {
          emitted = true;
          callbacks.onFinal(trimmed);
        }
        setInterimTranscript('');
      };

      try {
        recognition.start();
        return true;
      } catch {
        setIsListening(false);
        callbacks.onError('Could not start microphone listener.');
        return false;
      }
    },
    [stopSpeaking]
  );

  return {
    voices,
    isListening,
    isSpeaking,
    interimTranscript,
    speechSupported,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
