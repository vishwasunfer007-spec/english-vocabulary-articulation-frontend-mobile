import { useCallback, useEffect, useState } from 'react';
import { speakText, stopSpeaking } from '../services/speech.service';

export const useAudioFeedback = () => {
  const [speakingText, setSpeakingText] = useState('');

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const playPronunciation = useCallback((text, rate = 0.88) => {
    if (!text) return;
    setSpeakingText(text);
    speakText(text, { rate });
    setTimeout(() => setSpeakingText(''), Math.min(4000, Math.max(1000, text.length * 75)));
  }, []);

  const stop = useCallback(() => {
    stopSpeaking();
    setSpeakingText('');
  }, []);

  return { speakingText, playPronunciation, stop };
};
