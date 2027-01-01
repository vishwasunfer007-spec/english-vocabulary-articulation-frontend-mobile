import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Platform } from 'react-native';
import {
  AudioModule,
  RecordingPresets,
  createAudioPlayer,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';

const RECORDER_OPTIONS = {
  ...RecordingPresets.HIGH_QUALITY,
  isMeteringEnabled: true,
};

export const useVoiceRecorder = () => {
  const recorder = useAudioRecorder(RECORDER_OPTIONS);
  const playerRef = useRef(null);
  const startedAtRef = useRef(0);
  const timerRef = useRef(null);
  const autoStopFiredRef = useRef(false);
  const hasSpokenRef = useRef(false);
  const lastLoudAtRef = useRef(0);
  const isRecordingRef = useRef(false);

  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recordingUri, setRecordingUri] = useState(null);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);

  const clearPollTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearPollTimer();
      if (playerRef.current) {
        try {
          playerRef.current.remove();
        } catch {
          // Ignore cleanup errors.
        }
      }
    };
  }, [clearPollTimer]);

  const startRecording = useCallback(
    async (options = {}) => {
      if (isRecordingRef.current) return true;

      if (Platform.OS === 'web') {
        Alert.alert(
          'Mobile microphone feature',
          'Voice recording uses your device microphone in Expo Go (Android/iOS).'
        );
        return false;
      }

      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Microphone permission needed',
          'Allow microphone access so you can record your voice, replay it, and check speaking pace.'
        );
        return false;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      setRecordingUri(null);
      setDurationSeconds(0);
      setAudioLevel(0);
      autoStopFiredRef.current = false;
      hasSpokenRef.current = false;

      await recorder.prepareToRecordAsync();
      recorder.record();

      const now = Date.now();
      startedAtRef.current = now;
      lastLoudAtRef.current = now;
      isRecordingRef.current = true;
      setIsRecording(true);

      const {
        onAutoStop,
        silenceThreshold = -38,
        silenceDurationMs = 1900,
        minSpeechMs = 900,
        maxRecordMs = 30000,
      } = options;

      clearPollTimer();
      timerRef.current = setInterval(() => {
        const currentTime = Date.now();
        const elapsedMs = currentTime - startedAtRef.current;
        setDurationSeconds(Math.max(1, Math.round(elapsedMs / 1000)));

        let metering;
        try {
          const status = recorder.getStatus?.();
          metering = typeof status?.metering === 'number' ? status.metering : undefined;
        } catch {
          metering = undefined;
        }

        if (typeof metering === 'number') {
          // Map dBFS [-55 .. -5] -> [0 .. 1]
          const normalized = Math.max(0, Math.min(1, (metering + 55) / 50));
          setAudioLevel(normalized);

          if (metering > silenceThreshold) {
            hasSpokenRef.current = true;
            lastLoudAtRef.current = currentTime;
          }
        }

        if (typeof onAutoStop === 'function' && !autoStopFiredRef.current) {
          const quietMs = currentTime - lastLoudAtRef.current;
          const spokeThenPaused =
            hasSpokenRef.current && elapsedMs >= minSpeechMs && quietMs >= silenceDurationMs;
          const hitMaxCap = elapsedMs >= maxRecordMs;

          if (spokeThenPaused || hitMaxCap) {
            autoStopFiredRef.current = true;
            clearPollTimer();
            onAutoStop();
          }
        }
      }, 250);

      return true;
    },
    [recorder, clearPollTimer]
  );

  const stopRecording = useCallback(async () => {
    clearPollTimer();
    setAudioLevel(0);
    if (!isRecordingRef.current) {
      return { uri: null, durationSeconds: 0 };
    }
    try {
      await recorder.stop();
      const elapsed = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      isRecordingRef.current = false;
      setDurationSeconds(elapsed);
      setRecordingUri(recorder.uri || null);
      setIsRecording(false);
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });
      return { uri: recorder.uri || null, durationSeconds: elapsed };
    } catch {
      isRecordingRef.current = false;
      setIsRecording(false);
      return { uri: null, durationSeconds: 0 };
    }
  }, [recorder, clearPollTimer]);

  const playRecording = useCallback(async () => {
    if (!recordingUri) return;
    try {
      if (playerRef.current) {
        playerRef.current.remove();
      }
      const player = createAudioPlayer({ uri: recordingUri });
      playerRef.current = player;
      setIsPlaying(true);
      player.play();
      setTimeout(() => setIsPlaying(false), Math.max(1000, durationSeconds * 1000 + 400));
    } catch {
      setIsPlaying(false);
    }
  }, [recordingUri, durationSeconds]);

  const resetRecording = useCallback(() => {
    setRecordingUri(null);
    setDurationSeconds(0);
    setAudioLevel(0);
    setIsPlaying(false);
  }, []);

  const estimatePace = useCallback((wordCount, seconds) => {
    if (!wordCount || !seconds) return null;
    const wpm = Math.round((wordCount / seconds) * 60);
    let label = 'Steady & clear pace';
    if (wpm < 95) label = 'Slow & deliberate — great for clarity';
    else if (wpm > 165) label = 'A bit fast — try pausing briefly';
    return { wpm, label };
  }, []);

  return {
    isRecording,
    isPlaying,
    recordingUri,
    durationSeconds,
    audioLevel,
    startRecording,
    stopRecording,
    playRecording,
    resetRecording,
    estimatePace,
  };
};
