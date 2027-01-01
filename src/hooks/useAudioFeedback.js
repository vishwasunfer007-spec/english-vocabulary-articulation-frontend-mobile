import { useCallback, useEffect, useRef, useState } from 'react';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { fetchIntegrationStatus, requestBackendTts } from '../services/api';
import { speakText, stopSpeaking } from '../services/speech.service';

// Cache integration status briefly to avoid redundant 503 TTS requests when Sarvam is unconfigured.
let cachedStatus = null;
let cachedAt = 0;
const STATUS_TTL_MS = 60000;

const getCachedSarvamEnabled = async () => {
  const now = Date.now();
  if (cachedStatus && now - cachedAt < STATUS_TTL_MS) {
    return cachedStatus.providers?.sarvamTts === 'configured';
  }
  try {
    const status = await fetchIntegrationStatus();
    cachedStatus = status;
    cachedAt = now;
    return status?.providers?.sarvamTts === 'configured';
  } catch {
    return false;
  }
};

export const useAudioFeedback = () => {
  const [speakingText, setSpeakingText] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeTtsProvider, setActiveTtsProvider] = useState('device');
  const playerRef = useRef(null);
  const timerRef = useRef(null);

  const releasePlayer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (playerRef.current) {
      try {
        playerRef.current.remove();
      } catch {
        // Ignore cleanup errors.
      }
      playerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      releasePlayer();
      stopSpeaking();
    };
  }, [releasePlayer]);

  const stop = useCallback(() => {
    releasePlayer();
    stopSpeaking();
    setSpeakingText('');
    setIsSpeaking(false);
  }, [releasePlayer]);

  const playPronunciation = useCallback(
    async (text, rate = 0.88, options = {}) => {
      const clean = (text || '').trim();
      if (!clean) return;

      stop();
      setSpeakingText(clean);
      setIsSpeaking(true);

      const finish = () => {
        setSpeakingText('');
        setIsSpeaking(false);
        if (typeof options.onDone === 'function') options.onDone();
      };

      const useCloudTts = !options.preferDevice && (await getCachedSarvamEnabled());

      if (useCloudTts && clean.length <= 500) {
        try {
          const result = await requestBackendTts({
            text: clean,
            languageCode: options.languageCode || 'en-IN',
            speaker: options.speaker,
          });
          if (result?.audioBase64) {
            await setAudioModeAsync({
              allowsRecording: false,
              playsInSilentMode: true,
            });
            const mimeType = result.mimeType || 'audio/wav';
            const player = createAudioPlayer({
              uri: `data:${mimeType};base64,${result.audioBase64}`,
            });
            if (typeof rate === 'number' && typeof player.setPlaybackRate === 'function') {
              player.setPlaybackRate(Math.max(0.5, Math.min(1.5, rate)));
            }
            playerRef.current = player;
            setActiveTtsProvider('sarvam');
            player.play();
            const estMs = Math.min(18000, Math.max(2200, Math.round(clean.length * 78 / Math.max(0.6, rate))));
            timerRef.current = setTimeout(finish, estMs);
            return;
          }
        } catch {
          // Fall back gracefully to on-device expo-speech.
        }
      }

      setActiveTtsProvider('device');
      speakText(clean, { rate, language: options.languageCode || 'en-IN' });
      const fallbackMs = Math.min(14000, Math.max(1500, Math.round(clean.length * 72 / Math.max(0.6, rate))));
      timerRef.current = setTimeout(finish, fallbackMs);
    },
    [stop]
  );

  return { speakingText, isSpeaking, activeTtsProvider, playPronunciation, stop };
};
