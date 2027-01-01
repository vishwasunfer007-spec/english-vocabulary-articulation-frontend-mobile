import axios from 'axios';
import { Platform } from 'react-native';
import { clearTokens, getAccessToken, getRefreshToken, saveTokens } from './storage';

// Single frontend API file: supports Live (Vercel) & Local switching via frontend/.env (or EAS env vars).
const LIVE_API_URL = 'https://english-vocabulary-articulation-api.vercel.app/api/v1';
const DEFAULT_LOCAL_API_URL =
  Platform.OS === 'android'
    ? 'http://10.0.2.2:5000/api/v1'
    : 'http://localhost:5000/api/v1';

const USE_LOCAL_API = process.env.EXPO_PUBLIC_USE_LOCAL_API === 'true';
const API_BASE_URL = USE_LOCAL_API
  ? process.env.EXPO_PUBLIC_LOCAL_API_URL || DEFAULT_LOCAL_API_URL
  : process.env.EXPO_PUBLIC_API_URL || LIVE_API_URL;

export const ENDPOINTS = {
  health: '/health',
  integrations: '/health/integrations',
  plans: '/health/plans',
  auth: {
    register: '/auth/register',
    login: '/auth/login',
    refresh: '/auth/refresh',
    logout: '/auth/logout',
  },
  users: {
    me: '/users/me',
  },
  onboarding: {
    assessment: '/onboarding/assessment',
  },
  dictionary: {
    words: '/dictionary/words',
    word: (wordId) => `/dictionary/words/${wordId}`,
    favorites: '/dictionary/favorites',
  },
  vocabulary: {
    daily: '/vocabulary/daily',
    progress: (wordId) => `/vocabulary/words/${wordId}/progress`,
  },
  flashcards: {
    due: '/flashcards/due',
    reviews: '/flashcards/reviews',
  },
  articulation: {
    drills: '/articulation/drills',
    history: '/articulation/history',
    complete: (drillId) => `/articulation/drills/${drillId}/complete`,
  },
  speaking: {
    prompts: '/speaking/prompts',
    sessions: '/speaking/sessions',
    session: (sessionId) => `/speaking/sessions/${sessionId}`,
  },
  aiFeedback: {
    speaking: '/ai-feedback/speaking',
    roleplay: '/ai-feedback/roleplay',
  },
  tts: {
    generate: '/text-to-speech/generate',
  },
  stt: {
    transcribe: '/speech-to-text/transcribe',
    translate: '/speech-to-text/translate',
  },
  quizzes: {
    list: '/quizzes',
    history: '/quizzes/attempts/history',
    one: (quizId) => `/quizzes/${quizId}`,
    attempts: (quizId) => `/quizzes/${quizId}/attempts`,
  },
  progress: {
    summary: '/progress/summary',
    history: '/progress/history',
  },
  challenges: {
    list: '/challenges',
    join: (challengeId) => `/challenges/${challengeId}/join`,
    completeDay: (challengeId) => `/challenges/${challengeId}/complete-day`,
  },
  admin: {
    stats: '/admin/stats',
    words: '/admin/words',
    word: (wordId) => `/admin/words/${wordId}`,
  },
  feedback: {
    submit: '/feedback',
    summary: '/feedback/summary',
  },
};

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 25000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let isRefreshing = false;
let pendingQueue = [];
let onAuthExpired = null;

export const setAuthExpiredHandler = (handler) => {
  onAuthExpired = handler;
};

const flushQueue = (error, token = null) => {
  pendingQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve(token);
    }
  });
  pendingQueue = [];
};

api.interceptors.request.use(async (config) => {
  const token = await getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error?.response?.status;
    const isAuthRoute =
      originalRequest?.url?.includes(ENDPOINTS.auth.login) ||
      originalRequest?.url?.includes(ENDPOINTS.auth.register) ||
      originalRequest?.url?.includes(ENDPOINTS.auth.refresh);

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthRoute) {
      const refreshToken = await getRefreshToken();
      if (!refreshToken) {
        await clearTokens();
        if (onAuthExpired) onAuthExpired();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        }).then((newToken) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const res = await axios.post(`${API_BASE_URL}${ENDPOINTS.auth.refresh}`, {
          refreshToken,
        });
        const tokens = res.data?.data?.tokens;
        if (!tokens?.accessToken) {
          throw new Error('Missing refreshed access token');
        }
        await saveTokens(tokens);
        flushQueue(null, tokens.accessToken);
        originalRequest.headers.Authorization = `Bearer ${tokens.accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        flushQueue(refreshError, null);
        const refreshStatus = refreshError?.response?.status;
        // Keep session persisted during temporary offline/server-restart errors.
        if (refreshStatus === 401 || refreshStatus === 403) {
          await clearTokens();
          if (onAuthExpired) onAuthExpired();
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

// ── Health ───────────────────────────────────────────────────────────────────
export const checkApiHealth = async () => {
  const { data } = await api.get(ENDPOINTS.health);
  return data.data;
};

export const fetchIntegrationStatus = async () => {
  const { data } = await api.get(ENDPOINTS.integrations);
  return data.data;
};

// ── Authentication ───────────────────────────────────────────────────────────
export const registerUser = async (payload) => {
  const { data } = await api.post(ENDPOINTS.auth.register, payload);
  await saveTokens(data.data.tokens);
  return data.data;
};

export const loginUser = async (payload) => {
  const { data } = await api.post(ENDPOINTS.auth.login, payload);
  await saveTokens(data.data.tokens);
  return data.data;
};

export const logoutUser = async () => {
  const refreshToken = await getRefreshToken();
  try {
    await api.post(ENDPOINTS.auth.logout, { refreshToken });
  } catch {
    // Still clear local credentials even when offline.
  } finally {
    await clearTokens();
  }
};

// ── Users ────────────────────────────────────────────────────────────────────
export const fetchCurrentUser = async () => {
  const { data } = await api.get(ENDPOINTS.users.me);
  return data.data;
};

export const updateCurrentUser = async (payload) => {
  const { data } = await api.patch(ENDPOINTS.users.me, payload);
  return data.data;
};

// ── Onboarding ───────────────────────────────────────────────────────────────
export const fetchOnboardingQuestions = async () => {
  const { data } = await api.get(ENDPOINTS.onboarding.assessment);
  return data.data;
};

export const submitOnboardingAssessment = async (payload) => {
  const { data } = await api.post(ENDPOINTS.onboarding.assessment, payload);
  return data.data;
};

// ── Dictionary ───────────────────────────────────────────────────────────────
export const fetchDictionaryWords = async (params = {}) => {
  const { data } = await api.get(ENDPOINTS.dictionary.words, { params });
  return { words: data.data, meta: data.meta };
};

export const fetchWordDetails = async (wordId) => {
  const { data } = await api.get(ENDPOINTS.dictionary.word(wordId));
  return data.data;
};

export const fetchFavoriteWords = async () => {
  const { data } = await api.get(ENDPOINTS.dictionary.favorites);
  return data.data;
};

// ── Daily Vocabulary ─────────────────────────────────────────────────────────
export const fetchDailyVocabulary = async () => {
  const { data } = await api.get(ENDPOINTS.vocabulary.daily);
  return data.data;
};

export const saveWordProgress = async (wordId, payload) => {
  const { data } = await api.post(ENDPOINTS.vocabulary.progress(wordId), payload);
  return data.data;
};

// ── Flashcards ───────────────────────────────────────────────────────────────
export const fetchDueFlashcards = async (limit = 15) => {
  const { data } = await api.get(ENDPOINTS.flashcards.due, { params: { limit } });
  return data.data;
};

export const submitFlashcardReview = async (payload) => {
  const { data } = await api.post(ENDPOINTS.flashcards.reviews, payload);
  return data.data;
};

// ── Articulation ─────────────────────────────────────────────────────────────
export const fetchArticulationDrills = async (level) => {
  const { data } = await api.get(ENDPOINTS.articulation.drills, {
    params: level ? { level } : undefined,
  });
  return data.data;
};

export const fetchArticulationHistory = async () => {
  const { data } = await api.get(ENDPOINTS.articulation.history);
  return data.data;
};

export const completeArticulationDrill = async (drillId, payload = {}) => {
  const { data } = await api.post(ENDPOINTS.articulation.complete(drillId), payload);
  return data.data;
};

// ── Speaking & Sessions ──────────────────────────────────────────────────────
export const fetchSpeakingPrompts = async () => {
  const { data } = await api.get(ENDPOINTS.speaking.prompts);
  return data.data;
};

export const fetchSpeakingSessions = async () => {
  const { data } = await api.get(ENDPOINTS.speaking.sessions);
  return data.data;
};

export const saveSpeakingSession = async (payload) => {
  const { data } = await api.post(ENDPOINTS.speaking.sessions, payload);
  return data.data;
};

export const deleteSpeakingSession = async (sessionId) => {
  const { data } = await api.delete(ENDPOINTS.speaking.session(sessionId));
  return data.data;
};

// ── AI Feedback & Role-Play (OpenAI via backend) ─────────────────────────────
export const requestAiSpeakingFeedback = async (payload) => {
  const { data } = await api.post(ENDPOINTS.aiFeedback.speaking, payload);
  return data.data;
};

export const requestRoleplayReply = async (payload) => {
  const { data } = await api.post(ENDPOINTS.aiFeedback.roleplay, payload);
  return data.data;
};

// ── Text-to-Speech (Sarvam AI) & Speech-to-Text (Google STT) via backend ─────
export const requestBackendTts = async ({ text, languageCode, speaker }) => {
  const { data } = await api.post(ENDPOINTS.tts.generate, {
    text,
    languageCode,
    speaker,
  });
  return data.data;
};

export const transcribeRecording = async ({
  uri,
  mimeType = 'audio/x-m4a',
  languageCode = 'en-IN',
  translateTo,
}) => {
  const formData = new FormData();
  formData.append('audio', {
    uri,
    type: mimeType,
    name: `recording-${Date.now()}.m4a`,
  });
  formData.append('languageCode', languageCode);
  if (translateTo) {
    formData.append('translateTo', translateTo);
  }

  const { data } = await api.post(ENDPOINTS.stt.transcribe, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data;
};

export const translateText = async ({ text, targetLanguage = 'en', sourceLanguage }) => {
  const payload = { text, targetLanguage };
  if (sourceLanguage) payload.sourceLanguage = sourceLanguage;
  const { data } = await api.post(ENDPOINTS.stt.translate, payload);
  return data.data;
};

// ── Quizzes ──────────────────────────────────────────────────────────────────
export const fetchQuizzes = async () => {
  const { data } = await api.get(ENDPOINTS.quizzes.list);
  return data.data;
};

export const fetchQuizById = async (quizId) => {
  const { data } = await api.get(ENDPOINTS.quizzes.one(quizId));
  return data.data;
};

export const submitQuizAttempt = async (quizId, payload) => {
  const { data } = await api.post(ENDPOINTS.quizzes.attempts(quizId), payload);
  return data.data;
};

export const fetchQuizHistory = async () => {
  const { data } = await api.get(ENDPOINTS.quizzes.history);
  return data.data;
};

// ── Progress & Streaks ───────────────────────────────────────────────────────
export const fetchProgressSummary = async () => {
  const { data } = await api.get(ENDPOINTS.progress.summary);
  return data.data;
};

export const fetchProgressHistory = async (days = 14) => {
  const { data } = await api.get(ENDPOINTS.progress.history, { params: { days } });
  return data.data;
};

// ── Weekly & 30-Day Challenges ───────────────────────────────────────────────
export const fetchChallenges = async () => {
  const { data } = await api.get(ENDPOINTS.challenges.list);
  return data.data;
};

export const joinChallenge = async (challengeId) => {
  const { data } = await api.post(ENDPOINTS.challenges.join(challengeId));
  return data.data;
};

export const completeChallengeDay = async (challengeId, dayNumber) => {
  const { data } = await api.post(ENDPOINTS.challenges.completeDay(challengeId), { dayNumber });
  return data.data;
};

// ── Admin ────────────────────────────────────────────────────────────────────
export const fetchAdminStats = async () => {
  const { data } = await api.get(ENDPOINTS.admin.stats);
  return data.data;
};

export const createAdminWord = async (payload) => {
  const { data } = await api.post(ENDPOINTS.admin.words, payload);
  return data.data;
};

export const updateAdminWord = async (wordId, payload) => {
  const { data } = await api.patch(ENDPOINTS.admin.word(wordId), payload);
  return data.data;
};

// ── Pilot Feedback & Plans ───────────────────────────────────────────────────
export const fetchSubscriptionPlans = async () => {
  const { data } = await api.get(ENDPOINTS.plans);
  return data.data;
};

export const submitPilotFeedback = async (payload) => {
  const { data } = await api.post(ENDPOINTS.feedback.submit, payload);
  return data.data;
};

export default api;
