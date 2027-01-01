import * as Speech from 'expo-speech';

// HTTP TTS/STT functions live in the single centralized API file (./api.js)
export { requestBackendTts, transcribeRecording } from './api';

export const speakText = (text, options = {}) => {
  if (!text) return;
  Speech.stop();
  Speech.speak(text, {
    language: options.language || 'en-IN',
    rate: options.rate || 0.9,
    pitch: options.pitch || 1.0,
  });
};

export const stopSpeaking = () => {
  Speech.stop();
};
