import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Platform } from 'react-native';
import {
  AudioModule,
  RecordingPresets,
  createAudioPlayer,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';

export const useVoiceRecorder = () => {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const playerRef = useRef(null);
  const startedAtRef = useRef(0);
  const timerRef = useRef(null);

  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recordingUri, setRecordingUri] = useState(null);
  const [durationSeconds, setDurationSeconds] = useState(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (playerRef.current) {
        try {
          playerRef.current.remove();
        } catch {
          // Ignore cleanup errors.
        }
      }
    };
  }, []);

  const startRecording = useCallback(async () => {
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
    await recorder.prepareToRecordAsync();
    recorder.record();
    startedAtRef.current = Date.now();
    setIsRecording(true);

    timerRef.current = setInterval(() => {
      setDurationSeconds(Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000)));
    }, 500);
    return true;
  }, [recorder]);

  const stopRecording = useCallback(async () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    try {
      await recorder.stop();
      const elapsed = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      setDurationSeconds(elapsed);
      setRecordingUri(recorder.uri || null);
      setIsRecording(false);
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });
      return { uri: recorder.uri || null, durationSeconds: elapsed };
    } catch {
      setIsRecording(false);
      return { uri: null, durationSeconds: 0 };
    }
  }, [recorder]);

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
    startRecording,
    stopRecording,
    playRecording,
    resetRecording,
    estimatePace,
  };
};
