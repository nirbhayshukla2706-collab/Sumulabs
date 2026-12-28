import { useCallback, useEffect, useRef, useState } from 'react';

const RATE_STORAGE_KEY = 'simulab_speech_rate';
const AUTOREAD_STORAGE_KEY = 'simulab_speech_autoread';

function cleanTextForSpeech(raw: string): string {
  return raw
    // Strip markdown code fences, inline backticks, bold/italic markers, headings
    .replace(/```[\s\S]*?```/g, ' code block ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // Make common science symbols & separators sound natural
    .replace(/CO₂|CO2/g, 'carbon dioxide')
    .replace(/O₂/g, 'oxygen')
    .replace(/H₂O/g, 'water')
    .replace(/→/g, ' leads to ')
    .replace(/·/g, ', ')
    .replace(/×/g, ' times ')
    .replace(/\n+/g, '. ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function pickPreferredVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  if (!english.length) return voices[0];
  return (
    english.find((v) => /natural|neural|google us english|samantha|aria|jenny|ava/i.test(v.name)) ||
    english.find((v) => v.default) ||
    english[0]
  );
}

export function useSpeechSynthesis() {
  const supported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined';

  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [rate, setRateState] = useState<number>(() => {
    if (typeof window === 'undefined') return 1;
    const saved = Number(window.localStorage.getItem(RATE_STORAGE_KEY));
    return Number.isFinite(saved) && saved >= 0.7 && saved <= 1.6 ? saved : 1;
  });
  const [autoRead, setAutoReadState] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(AUTOREAD_STORAGE_KEY) === 'true';
  });

  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);

  useEffect(() => {
    if (!supported) return;
    const loadVoices = () => {
      voiceRef.current = pickPreferredVoice();
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [supported]);

  const stop = useCallback(() => {
    if (!supported) return;
    activeUtteranceRef.current = null;
    window.speechSynthesis.cancel();
    setSpeakingId(null);
  }, [supported]);

  const speak = useCallback(
    (rawText: string, id = 'default') => {
      if (!supported) return;
      const cleaned = cleanTextForSpeech(rawText);
      if (!cleaned) return;

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.rate = rate;
      utterance.pitch = 1;
      const voice = voiceRef.current || pickPreferredVoice();
      if (voice) utterance.voice = voice;

      utterance.onstart = () => {
        if (activeUtteranceRef.current === utterance) {
          setSpeakingId(id);
        }
      };
      utterance.onend = () => {
        if (activeUtteranceRef.current === utterance) {
          activeUtteranceRef.current = null;
          setSpeakingId(null);
        }
      };
      utterance.onerror = () => {
        if (activeUtteranceRef.current === utterance) {
          activeUtteranceRef.current = null;
          setSpeakingId(null);
        }
      };

      activeUtteranceRef.current = utterance;
      setSpeakingId(id);
      window.speechSynthesis.speak(utterance);
    },
    [supported, rate]
  );

  const toggle = useCallback(
    (rawText: string, id = 'default') => {
      if (speakingId === id) {
        stop();
      } else {
        speak(rawText, id);
      }
    },
    [speakingId, speak, stop]
  );

  const setRate = useCallback((nextRate: number) => {
    const clamped = Math.max(0.75, Math.min(1.5, Number(nextRate) || 1));
    setRateState(clamped);
    try {
      window.localStorage.setItem(RATE_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const setAutoRead = useCallback((next: boolean) => {
    setAutoReadState(next);
    try {
      window.localStorage.setItem(AUTOREAD_STORAGE_KEY, String(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  return {
    supported,
    speakingId,
    isSpeaking: speakingId !== null,
    rate,
    setRate,
    autoRead,
    setAutoRead,
    speak,
    stop,
    toggle,
  };
}
