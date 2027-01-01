import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppButton from '../../../components/AppButton';
import AppCard from '../../../components/AppCard';
import AppInput from '../../../components/AppInput';
import LoadingView from '../../../components/LoadingView';
import ProgressBar from '../../../components/ProgressBar';
import ScreenContainer from '../../../components/ScreenContainer';
import { useAudioFeedback } from '../../../hooks/useAudioFeedback';
import { useVoiceRecorder } from '../../../hooks/useVoiceRecorder';
import {
  deleteSpeakingSession,
  fetchArticulationDrills,
  fetchIntegrationStatus,
  fetchSpeakingPrompts,
  fetchSpeakingSessions,
  requestAiSpeakingFeedback,
  requestRoleplayReply,
  saveSpeakingSession,
  transcribeRecording,
  translateText,
} from '../../../services/api';
import { colors, radius, shadows, spacing, typography } from '../../../styles/theme';
import { extractErrorMessage } from '../../../utils/formatters';
import LiveVoiceCallModal from './LiveVoiceCallModal';

const ONE_MINUTE = 60;

const TRANSLATE_LANGUAGES = [
  { code: 'en-IN', base: 'en', label: 'English' },
  { code: 'hi-IN', base: 'hi', label: 'Hindi' },
  { code: 'ta-IN', base: 'ta', label: 'Tamil' },
  { code: 'te-IN', base: 'te', label: 'Telugu' },
  { code: 'kn-IN', base: 'kn', label: 'Kannada' },
  { code: 'ml-IN', base: 'ml', label: 'Malayalam' },
  { code: 'mr-IN', base: 'mr', label: 'Marathi' },
  { code: 'bn-IN', base: 'bn', label: 'Bengali' },
  { code: 'gu-IN', base: 'gu', label: 'Gujarati' },
];

const MODE_TABS = [
  {
    key: 'interview',
    label: 'Interviews',
    icon: 'briefcase',
    partner: 'Sarah',
    role: 'Hiring Manager',
    speaker: 'priya',
    tint: colors.primaryLight,
    accent: colors.primary,
  },
  {
    key: 'meeting',
    label: 'Meetings',
    icon: 'people',
    partner: 'David',
    role: 'Team Lead',
    speaker: 'shubh',
    tint: colors.secondaryLight,
    accent: colors.secondaryDark,
  },
  {
    key: 'everyday',
    label: 'Daily Chat',
    icon: 'chatbubbles',
    partner: 'Maya',
    role: 'Speaking Partner',
    speaker: 'ishita',
    tint: colors.accentLight,
    accent: colors.accentDark,
  },
  {
    key: 'one_minute_topic',
    label: '1-Min Talk',
    icon: 'timer',
    partner: 'Alex',
    role: 'Fluency Coach',
    speaker: 'rohan',
    tint: colors.purpleLight,
    accent: colors.purple,
  },
];

const normalizeWord = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, '');

const buildWordDiff = (targetSentence, spokenTranscript) => {
  const targetTokens = targetSentence.trim().split(/\s+/).filter(Boolean);
  const spokenSet = new Set(
    spokenTranscript.trim().split(/\s+/).map(normalizeWord).filter(Boolean)
  );
  let matched = 0;
  const items = targetTokens.map((token) => {
    const isMatched = spokenSet.has(normalizeWord(token));
    if (isMatched) matched += 1;
    return { token, isMatched };
  });
  const accuracy = targetTokens.length ? Math.round((matched / targetTokens.length) * 100) : 0;
  return { items, accuracy, matched, total: targetTokens.length };
};

const SpeakingPracticeScreen = () => {
  const [section, setSection] = useState('roleplay'); // 'roleplay' | 'quick_speak' | 'translate'
  const [drills, setDrills] = useState([]);
  const [drillIndex, setDrillIndex] = useState(0);
  const [quickResult, setQuickResult] = useState(null);
  const [quickBusy, setQuickBusy] = useState(false);

  const [sourceLang, setSourceLang] = useState('hi-IN');
  const [targetLang, setTargetLang] = useState('en-IN');
  const [sourceText, setSourceText] = useState('');
  const [translatedResult, setTranslatedResult] = useState(null);
  const [translateBusy, setTranslateBusy] = useState(false);

  const [prompts, setPrompts] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [integrations, setIntegrations] = useState(null);
  const [activeMode, setActiveMode] = useState('interview');
  const [selectedTitle, setSelectedTitle] = useState('');
  const [transcript, setTranscript] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [chatHistory, setChatHistory] = useState([]);
  const [sessionActive, setSessionActive] = useState(false);
  const [liveCallOpen, setLiveCallOpen] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [autoMic, setAutoMic] = useState(true);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [timerSeconds, setTimerSeconds] = useState(ONE_MINUTE);
  const [timerRunning, setTimerRunning] = useState(false);
  const countdownRef = useRef(null);
  const autoMicTimerRef = useRef(null);
  const liveCallOpenRef = useRef(false);
  const autoMicRef = useRef(true);
  const isRecordingRef = useRef(false);
  const submittingRef = useRef(false);
  const activeTabRef = useRef(MODE_TABS[0]);
  const chatHistoryRef = useRef([]);
  const selectedPromptRef = useRef(null);

  const { playPronunciation, isSpeaking, stop: stopAudio, activeTtsProvider } = useAudioFeedback();
  const {
    isRecording,
    isPlaying,
    recordingUri,
    durationSeconds,
    audioLevel,
    startRecording,
    stopRecording,
    playRecording,
    estimatePace,
  } = useVoiceRecorder();

  useEffect(() => {
    liveCallOpenRef.current = liveCallOpen;
  }, [liveCallOpen]);
  useEffect(() => {
    autoMicRef.current = autoMic;
  }, [autoMic]);
  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);
  useEffect(() => {
    submittingRef.current = submitting;
  }, [submitting]);
  useEffect(() => {
    chatHistoryRef.current = chatHistory;
  }, [chatHistory]);

  const loadData = async () => {
    try {
      const [promptData, sessionData, drillData, statusData] = await Promise.all([
        fetchSpeakingPrompts(),
        fetchSpeakingSessions(),
        fetchArticulationDrills().catch(() => []),
        fetchIntegrationStatus().catch(() => null),
      ]);
      setPrompts(promptData);
      setSessions(sessionData);
      setDrills(drillData);
      if (statusData) setIntegrations(statusData);
      if (promptData.length > 0) {
        const firstRecommended = promptData.find((p) => p.isRecommended) || promptData[0];
        setActiveMode(firstRecommended.scenario);
        setSelectedTitle(firstRecommended.title);
      }
    } catch (error) {
      Alert.alert('Could not load speaking studio', extractErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
      if (autoMicTimerRef.current) clearTimeout(autoMicTimerRef.current);
    };
  }, []);

  const currentDrill = drills[drillIndex] || null;
  const activeTab = MODE_TABS.find((t) => t.key === activeMode) || MODE_TABS[0];

  const modePrompts = useMemo(
    () => prompts.filter((p) => p.scenario === activeMode),
    [prompts, activeMode]
  );
  const selectedPrompt =
    modePrompts.find((p) => p.title === selectedTitle) || modePrompts[0] || prompts[0] || null;

  useEffect(() => {
    activeTabRef.current = activeTab;
    selectedPromptRef.current = selectedPrompt;
  }, [activeTab, selectedPrompt]);

  const clearAutoMicTimer = () => {
    if (autoMicTimerRef.current) {
      clearTimeout(autoMicTimerRef.current);
      autoMicTimerRef.current = null;
    }
  };

  // Forward-ref wrapper so silence auto-stop & TTS onDone always invoke the latest turn handler.
  const finishVoiceTurnRef = useRef(null);

  const scheduleAutoMic = (delayMs = 500) => {
    clearAutoMicTimer();
    if (!liveCallOpenRef.current || !autoMicRef.current) return;
    autoMicTimerRef.current = setTimeout(async () => {
      if (
        !liveCallOpenRef.current ||
        !autoMicRef.current ||
        isRecordingRef.current ||
        submittingRef.current
      ) {
        return;
      }
      await startRecording({
        onAutoStop: () => {
          if (finishVoiceTurnRef.current) {
            finishVoiceTurnRef.current(true);
          }
        },
      });
    }, delayMs);
  };

  const switchMode = (modeKey) => {
    setActiveMode(modeKey);
    const nextPrompts = prompts.filter((p) => p.scenario === modeKey);
    setSelectedTitle(nextPrompts[0]?.title || '');
    setFeedback(null);
    setChatHistory([]);
    setSessionActive(false);
    resetTimer();
  };

  const toggleTimer = () => {
    if (timerRunning) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
      setTimerRunning(false);
      return;
    }
    if (timerSeconds === 0) setTimerSeconds(ONE_MINUTE);
    setTimerRunning(true);
    countdownRef.current = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(countdownRef.current);
          countdownRef.current = null;
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const resetTimer = () => {
    if (countdownRef.current) clearInterval(countdownRef.current);
    countdownRef.current = null;
    setTimerRunning(false);
    setTimerSeconds(ONE_MINUTE);
  };

  const handleStartOneToOne = (openLiveCall = false) => {
    if (!selectedPrompt) return;
    clearAutoMicTimer();
    const greeting = `Hi! I'm ${activeTab.partner}. Let's practice together: ${selectedPrompt.prompt}`;
    setChatHistory([
      {
        role: 'assistant',
        content: greeting,
        tip: 'Hands-free Auto Mic listens after speaking finishes.',
        provider: integrations?.providers?.openaiFeedback === 'configured' ? 'openai' : 'coach',
      },
    ]);
    setFeedback(null);
    setSessionActive(true);
    if (openLiveCall) {
      liveCallOpenRef.current = true;
      setLiveCallOpen(true);
    }
    if (activeMode === 'one_minute_topic' && !timerRunning) {
      setTimerSeconds(ONE_MINUTE);
      toggleTimer();
    }
    if (autoSpeak) {
      playPronunciation(greeting, 0.92, {
        speaker: activeTab.speaker,
        onDone: () => {
          if (openLiveCall || liveCallOpenRef.current) {
            scheduleAutoMic(450);
          }
        },
      });
    } else if (openLiveCall) {
      scheduleAutoMic(450);
    }
  };

  const sendRoleplayTurn = async (messageText) => {
    const message = (messageText || '').trim();
    const promptObj = selectedPromptRef.current || selectedPrompt;
    const partnerTab = activeTabRef.current || activeTab;
    const currentHistory = chatHistoryRef.current;

    if (!promptObj || message.length < 2) {
      Alert.alert('Say something', 'Record your voice or type your reply to continue.');
      return;
    }

    clearAutoMicTimer();
    const scenario =
      promptObj.scenario === 'one_minute_topic' ? 'everyday' : promptObj.scenario;
    const apiHistory = currentHistory.slice(-10).map(({ role, content }) => ({ role, content }));
    const nextHistory = [...currentHistory, { role: 'user', content: message }];
    chatHistoryRef.current = nextHistory;
    setChatHistory(nextHistory);
    setTranscript('');
    setSessionActive(true);
    setSubmitting(true);

    try {
      const reply = await requestRoleplayReply({
        scenario,
        userMessage: message,
        history: apiHistory,
      });
      const updated = [
        ...nextHistory,
        {
          role: 'assistant',
          content: reply.reply,
          tip: reply.tip,
          provider: reply.isAiGenerated ? 'openai' : 'coach',
        },
      ];
      chatHistoryRef.current = updated;
      setChatHistory(updated);
      if (autoSpeak && reply?.reply) {
        playPronunciation(reply.reply, 0.92, {
          speaker: partnerTab.speaker,
          onDone: () => {
            if (liveCallOpenRef.current && autoMicRef.current) {
              scheduleAutoMic(450);
            }
          },
        });
      } else if (liveCallOpenRef.current && autoMicRef.current) {
        scheduleAutoMic(450);
      }
    } catch (error) {
      Alert.alert('1-to-1 reply failed', extractErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const finishVoiceTurn = async (isAutoTriggered = false) => {
    clearAutoMicTimer();
    const result = await stopRecording();
    if (!result.uri) return;
    setSubmitting(true);
    try {
      const stt = await transcribeRecording({ uri: result.uri });
      const spoken = (stt?.transcript || '').trim();
      if (spoken) {
        setSubmitting(false);
        await sendRoleplayTurn(spoken);
      } else {
        setSubmitting(false);
        if (isAutoTriggered && liveCallOpenRef.current && autoMicRef.current) {
          scheduleAutoMic(700);
        } else {
          Alert.alert('No speech detected', 'Try speaking a bit closer to the mic or type below.');
        }
      }
    } catch (error) {
      setSubmitting(false);
      Alert.alert('Transcription unavailable', extractErrorMessage(error));
    }
  };
  finishVoiceTurnRef.current = finishVoiceTurn;

  const handleOneToOneVoiceReply = async () => {
    if (isRecording) {
      await finishVoiceTurn(false);
      return;
    }
    clearAutoMicTimer();
    stopAudio();
    await startRecording({
      onAutoStop: () => {
        if (finishVoiceTurnRef.current && liveCallOpenRef.current && autoMicRef.current) {
          finishVoiceTurnRef.current(true);
        }
      },
    });
  };

  const handleEndAndScore = async () => {
    if (!selectedPrompt) return;
    const userLines = chatHistory
      .filter((m) => m.role === 'user')
      .map((m) => m.content)
      .join(' ')
      .trim();
    const combinedTranscript = userLines || transcript.trim();

    if (combinedTranscript.length < 5) {
      Alert.alert('Practice first', 'Reply at least once before ending for feedback.');
      return;
    }

    if (timerRunning) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
      setTimerRunning(false);
    }

    setSubmitting(true);
    try {
      const result = await requestAiSpeakingFeedback({
        scenario: selectedPrompt.scenario,
        prompt: selectedPrompt.prompt,
        transcript: combinedTranscript,
      });
      setFeedback(result);
      setSessionActive(false);

      await saveSpeakingSession({
        scenario: selectedPrompt.scenario,
        prompt: selectedPrompt.prompt,
        transcript:
          chatHistory.length > 0
            ? chatHistory
                .map((m) => `${m.role === 'user' ? 'Me' : activeTab.partner}: ${m.content}`)
                .join('\n')
            : combinedTranscript,
        feedback: result,
        isAiGenerated: Boolean(result.isAiGenerated),
        durationSeconds: Math.max(durationSeconds, ONE_MINUTE - timerSeconds, 30),
      });
      setSessions(await fetchSpeakingSessions());
    } catch (error) {
      Alert.alert('Feedback failed', extractErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickSpeakToggle = async () => {
    if (!currentDrill) return;
    if (isRecording) {
      const rec = await stopRecording();
      setQuickBusy(true);
      let spokenText = '';
      if (rec.uri) {
        try {
          const stt = await transcribeRecording({ uri: rec.uri });
          spokenText = stt?.transcript || '';
        } catch {
          spokenText = '';
        }
      }
      const wordCount = currentDrill.sentence.trim().split(/\s+/).filter(Boolean).length;
      const pace = estimatePace(wordCount, rec.durationSeconds);
      const diff = spokenText ? buildWordDiff(currentDrill.sentence, spokenText) : null;

      setQuickResult({ spokenText, diff, pace, durationSeconds: rec.durationSeconds, uri: rec.uri });
      try {
        await saveSpeakingSession({
          scenario: 'articulation',
          prompt: currentDrill.sentence,
          transcript: spokenText || `(Recorded ${rec.durationSeconds}s drill)`,
          durationSeconds: Math.max(1, rec.durationSeconds || 1),
        });
        setSessions(await fetchSpeakingSessions().catch(() => sessions));
      } catch {
        // Non-blocking save.
      } finally {
        setQuickBusy(false);
      }
      return;
    }
    setQuickResult(null);
    await startRecording();
  };

  const handleSwapLanguages = () => {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    setTranslatedResult(null);
  };

  const handleTranslateInput = async () => {
    const clean = sourceText.trim();
    if (!clean) {
      Alert.alert('Enter text', 'Speak into the mic or type a sentence to translate.');
      return;
    }
    const srcMeta = TRANSLATE_LANGUAGES.find((l) => l.code === sourceLang);
    const dstMeta = TRANSLATE_LANGUAGES.find((l) => l.code === targetLang);
    setTranslateBusy(true);
    try {
      const result = await translateText({
        text: clean,
        sourceLanguage: srcMeta?.base,
        targetLanguage: dstMeta?.base || 'en',
      });
      setTranslatedResult(result);
    } catch (error) {
      Alert.alert('Translation unavailable', extractErrorMessage(error));
    } finally {
      setTranslateBusy(false);
    }
  };

  const handleSpeakAndTranslate = async () => {
    const dstMeta = TRANSLATE_LANGUAGES.find((l) => l.code === targetLang);
    if (isRecording) {
      const rec = await stopRecording();
      if (!rec.uri) return;
      setTranslateBusy(true);
      try {
        const res = await transcribeRecording({
          uri: rec.uri,
          languageCode: sourceLang,
          translateTo: dstMeta?.base || 'en',
        });
        const spoken = (res?.transcript || '').trim();
        if (!spoken) {
          Alert.alert('No speech detected', 'Try speaking clearly closer to the mic.');
          return;
        }
        setSourceText(spoken);
        if (res.translation) {
          setTranslatedResult(res.translation);
        } else if (res.translationError) {
          setTranslatedResult(null);
          Alert.alert('Transcript ready', res.translationError);
        }
      } catch (error) {
        Alert.alert('Speech-to-Text unavailable', extractErrorMessage(error));
      } finally {
        setTranslateBusy(false);
      }
      return;
    }
    setTranslatedResult(null);
    await startRecording();
  };

  const handleDeleteSession = async (sessionId) => {
    try {
      await deleteSpeakingSession(sessionId);
      setSessions((prev) => prev.filter((item) => item._id !== sessionId));
    } catch (error) {
      Alert.alert('Delete failed', extractErrorMessage(error));
    }
  };

  if (loading) return <LoadingView message="Loading Speaking Studio..." />;

  const passedQuickCheck =
    quickResult?.diff ? quickResult.diff.accuracy >= 65 : Boolean(quickResult?.durationSeconds);

  const sttLive =
    integrations?.providers?.sarvamStt === 'configured' ||
    integrations?.providers?.googleStt === 'configured';
  const translateLive =
    integrations?.providers?.sarvamTranslate === 'configured' ||
    integrations?.providers?.googleTranslate === 'configured';
  const ttsLive =
    integrations?.providers?.sarvamTts === 'configured' || activeTtsProvider === 'sarvam';
  const aiLive =
    integrations?.providers?.sarvamAiAgent === 'configured' ||
    integrations?.providers?.openaiFeedback === 'configured';

  return (
    <ScreenContainer>
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>SPEAKING STUDIO</Text>
          <Text style={styles.pageTitle}>Practice & AI Role-Play</Text>
        </View>
        <View style={styles.sessionCountPill}>
          <Ionicons name="mic-outline" size={14} color={colors.primary} />
          <Text style={styles.sessionCountText}>{sessions.length}</Text>
        </View>
      </View>

      {/* Live Speech / TTS / AI Tech Strip */}
      <View style={styles.techStrip}>
        <View style={[styles.techPill, sttLive ? styles.techPillOn : styles.techPillSoft]}>
          <View style={[styles.techDot, { backgroundColor: sttLive ? colors.success : colors.accent }]} />
          <Text style={styles.techLabel}>{sttLive ? 'STT Live' : 'STT Key'}</Text>
        </View>
        <View style={[styles.techPill, translateLive ? styles.techPillOn : styles.techPillSoft]}>
          <View style={[styles.techDot, { backgroundColor: translateLive ? colors.success : colors.accent }]} />
          <Text style={styles.techLabel}>{translateLive ? 'Translate' : 'Trans Key'}</Text>
        </View>
        <View style={[styles.techPill, ttsLive ? styles.techPillOn : styles.techPillSoft]}>
          <View style={[styles.techDot, { backgroundColor: ttsLive ? colors.success : colors.secondary }]} />
          <Text style={styles.techLabel}>{ttsLive ? 'Sarvam TTS' : 'Device TTS'}</Text>
        </View>
        <View style={[styles.techPill, aiLive ? styles.techPillOn : styles.techPillSoft]}>
          <View style={[styles.techDot, { backgroundColor: aiLive ? colors.success : colors.accent }]} />
          <Text style={styles.techLabel}>{aiLive ? 'AI Agent' : 'AI Coach'}</Text>
        </View>
      </View>

      {/* Top Mode Toggle */}
      <View style={styles.segmentWrap}>
        <Pressable
          onPress={() => setSection('roleplay')}
          style={[styles.segmentBtn, section === 'roleplay' && styles.segmentActive]}
        >
          <Ionicons
            name="chatbubbles"
            size={15}
            color={section === 'roleplay' ? colors.textOnPrimary : colors.textSecondary}
          />
          <Text style={[styles.segmentText, section === 'roleplay' && styles.segmentTextActive]}>
            AI Talk
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setSection('quick_speak')}
          style={[styles.segmentBtn, section === 'quick_speak' && styles.segmentActive]}
        >
          <Ionicons
            name="mic"
            size={15}
            color={section === 'quick_speak' ? colors.textOnPrimary : colors.textSecondary}
          />
          <Text style={[styles.segmentText, section === 'quick_speak' && styles.segmentTextActive]}>
            Quick
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setSection('translate')}
          style={[styles.segmentBtn, section === 'translate' && styles.segmentActive]}
        >
          <Ionicons
            name="language"
            size={15}
            color={section === 'translate' ? colors.textOnPrimary : colors.textSecondary}
          />
          <Text style={[styles.segmentText, section === 'translate' && styles.segmentTextActive]}>
            Translate
          </Text>
        </Pressable>
      </View>

      {section === 'translate' ? (
        <View>
          <AppCard glass style={styles.quickCard}>
            <View style={styles.coachRow}>
              <View style={[styles.coachAvatar, { backgroundColor: colors.secondary }]}>
                <Ionicons name="language" size={24} color={colors.textOnPrimary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.quickHeading}>Speak & Translate</Text>
                <Text style={styles.quickSub}>Sarvam AI Speech-to-Text + Translation (Live)</Text>
              </View>
            </View>

            <Text style={styles.starterLabel}>SPEAK / INPUT LANGUAGE</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.promptTabs}
            >
              {TRANSLATE_LANGUAGES.map((lang) => {
                const active = sourceLang === lang.code;
                return (
                  <Pressable
                    key={`src-${lang.code}`}
                    onPress={() => setSourceLang(lang.code)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {lang.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.swapRow}>
              <View style={styles.swapLine} />
              <Pressable
                onPress={handleSwapLanguages}
                style={styles.swapBtn}
                accessibilityLabel="Swap languages"
              >
                <Ionicons name="swap-vertical" size={18} color={colors.primary} />
              </Pressable>
              <View style={styles.swapLine} />
            </View>

            <Text style={styles.starterLabel}>TRANSLATE TO</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.promptTabs}
            >
              {TRANSLATE_LANGUAGES.map((lang) => {
                const active = targetLang === lang.code;
                return (
                  <Pressable
                    key={`dst-${lang.code}`}
                    onPress={() => setTargetLang(lang.code)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {lang.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Pressable
              disabled={translateBusy}
              onPress={handleSpeakAndTranslate}
              style={({ pressed }) => [
                styles.tapToSpeakBtn,
                isRecording && styles.tapToSpeakActive,
                pressed && styles.pressedSoft,
                { marginTop: spacing.xs },
              ]}
            >
              <Ionicons
                name={isRecording ? 'stop' : 'mic'}
                size={21}
                color={colors.textOnPrimary}
              />
              <Text style={styles.tapToSpeakText}>
                {translateBusy
                  ? 'Transcribing & translating...'
                  : isRecording
                    ? `Stop & Translate (${durationSeconds}s)`
                    : 'Speak to Translate'}
              </Text>
            </Pressable>

            <AppInput
              label="Spoken / Typed Text"
              placeholder="Say something or type text here..."
              value={sourceText}
              onChangeText={setSourceText}
              multiline
              inputStyle={{ minHeight: 74, textAlignVertical: 'top' }}
            />

            <View style={styles.translateActions}>
              <AppButton
                title="Translate Text"
                variant="secondary"
                loading={translateBusy}
                onPress={handleTranslateInput}
                style={{ flex: 1 }}
              />
              {sourceText.trim() ? (
                <Pressable
                  onPress={() => playPronunciation(sourceText.trim(), 0.9, { languageCode: sourceLang })}
                  style={styles.audioCircleBtn}
                  accessibilityLabel="Listen to original text"
                >
                  <Ionicons name="volume-high" size={19} color={colors.primary} />
                </Pressable>
              ) : null}
            </View>
          </AppCard>

          {translatedResult?.translatedText ? (
            <AppCard glass style={styles.feedbackCard}>
              <View style={styles.scorecardHeader}>
                <View style={styles.scorecardTitleRow}>
                  <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                  <Text style={styles.feedbackTitle}>Translation</Text>
                </View>
                <Pressable
                  onPress={() =>
                    playPronunciation(translatedResult.translatedText, 0.88, {
                      languageCode: targetLang,
                    })
                  }
                  style={styles.miniAudioBtn}
                  accessibilityLabel="Listen to translation"
                >
                  <Ionicons name="volume-high" size={15} color={colors.primary} />
                </Pressable>
              </View>
              <Text style={styles.translatedBigText}>{translatedResult.translatedText}</Text>
              <Text style={styles.noteText}>
                {translatedResult.detectedSourceLanguage
                  ? `${translatedResult.detectedSourceLanguage.toUpperCase()} → ${translatedResult.targetLanguage.toUpperCase()} • `
                  : ''}
                {translatedResult.provider === 'google_translate'
                  ? 'Google Translate'
                  : 'Sarvam AI Translate'}
              </Text>
            </AppCard>
          ) : null}
        </View>
      ) : section === 'quick_speak' && currentDrill ? (
        <View>
          <View style={styles.progressHeader}>
            <ProgressBar
              progress={(drillIndex + 1) / Math.max(1, drills.length)}
              color={colors.primary}
              height={12}
              style={{ flex: 1 }}
            />
            <View style={styles.drillCountPill}>
              <Text style={styles.drillCount}>
                {drillIndex + 1}/{drills.length}
              </Text>
            </View>
          </View>

          <AppCard glass style={styles.quickCard}>
            <View style={styles.coachRow}>
              <View style={styles.coachAvatar}>
                <Ionicons name="sparkles" size={24} color={colors.textOnPrimary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.quickHeading}>Read this sentence aloud</Text>
                <Text style={styles.quickSub}>Clear pace and stressed syllables</Text>
              </View>
            </View>

            <View style={styles.speechBubble}>
              <View style={styles.bubbleAudioRow}>
                <Pressable
                  onPress={() => playPronunciation(currentDrill.sentence, 0.92)}
                  style={styles.speakerBtn}
                  accessibilityLabel="Listen at normal speed"
                >
                  <Ionicons name="volume-high" size={18} color={colors.textOnPrimary} />
                  <Text style={styles.speakerBtnText}>Listen</Text>
                </Pressable>
                <Pressable
                  onPress={() => playPronunciation(currentDrill.sentence, 0.65)}
                  style={styles.slowPillBtn}
                  accessibilityLabel="Listen slowly"
                >
                  <Text style={styles.slowPillText}>0.6x Slow</Text>
                </Pressable>
              </View>

              {quickResult?.diff ? (
                <View style={styles.wordHighlightWrap}>
                  {quickResult.diff.items.map((w, i) => (
                    <Text
                      key={`${w.token}-${i}`}
                      style={[
                        styles.wordToken,
                        w.isMatched ? styles.wordMatched : styles.wordMissed,
                      ]}
                    >
                      {w.token}
                    </Text>
                  ))}
                </View>
              ) : (
                <Text style={styles.drillSentence}>{currentDrill.sentence}</Text>
              )}

              {currentDrill.stressGuide ? (
                <View style={styles.stressBox}>
                  <Ionicons name="pulse-outline" size={14} color={colors.secondaryDark} />
                  <Text style={styles.stressHint}>Stress: {currentDrill.stressGuide}</Text>
                </View>
              ) : null}
            </View>

            <Pressable
              disabled={quickBusy}
              onPress={handleQuickSpeakToggle}
              style={({ pressed }) => [
                styles.tapToSpeakBtn,
                isRecording && styles.tapToSpeakActive,
                pressed && styles.pressedSoft,
              ]}
            >
              <Ionicons
                name={isRecording ? 'stop' : 'mic'}
                size={22}
                color={colors.textOnPrimary}
              />
              <Text style={styles.tapToSpeakText}>
                {quickBusy
                  ? 'Checking speech...'
                  : isRecording
                    ? `Listening ${durationSeconds}s • Tap to stop`
                    : 'Tap to Speak'}
              </Text>
            </Pressable>

            {quickResult?.uri && recordingUri === quickResult.uri ? (
              <AppButton
                title={isPlaying ? 'Playing recording...' : 'Replay My Voice'}
                variant="outline"
                onPress={playRecording}
                style={{ marginTop: spacing.xs }}
              />
            ) : null}
          </AppCard>

          {quickResult ? (
            <AppCard
              style={[
                styles.feedbackBanner,
                passedQuickCheck ? styles.bannerSuccess : styles.bannerWarn,
              ]}
            >
              <View style={styles.bannerHeaderRow}>
                <Ionicons
                  name={passedQuickCheck ? 'checkmark-circle' : 'refresh-circle'}
                  size={24}
                  color={passedQuickCheck ? colors.success : colors.accentDark}
                />
                <Text
                  style={[
                    styles.bannerTitle,
                    { color: passedQuickCheck ? colors.success : colors.accentDark },
                  ]}
                >
                  {passedQuickCheck ? 'Great clarity! Keep going' : 'Nice try! Let’s polish it'}
                </Text>
              </View>
              <Text style={styles.bannerSub}>
                {quickResult.diff
                  ? `${quickResult.diff.accuracy}% word match (${quickResult.diff.matched}/${quickResult.diff.total}) • ${quickResult.pace?.wpm || 0} WPM`
                  : `Recorded ${quickResult.durationSeconds}s • ~${quickResult.pace?.wpm || 0} WPM`}
              </Text>
              {quickResult.spokenText ? (
                <Text style={styles.heardText}>Heard: “{quickResult.spokenText}”</Text>
              ) : null}
              <AppButton
                title="Next Sentence"
                variant="primary"
                onPress={() => {
                  setQuickResult(null);
                  setDrillIndex((prev) => (prev + 1) % drills.length);
                }}
                style={{ marginTop: spacing.md }}
              />
            </AppCard>
          ) : null}
        </View>
      ) : (
        <View>
          {/* 4 Scenario Mode Cards */}
          <View style={styles.modeGrid}>
            {MODE_TABS.map((tab) => {
              const active = activeMode === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => switchMode(tab.key)}
                  style={({ pressed }) => [
                    styles.modeCard,
                    active && styles.modeCardActive,
                    pressed && styles.pressedSoft,
                  ]}
                >
                  <View
                    style={[
                      styles.modeIconTile,
                      { backgroundColor: active ? 'rgba(255,255,255,0.22)' : tab.tint },
                    ]}
                  >
                    <Ionicons
                      name={tab.icon}
                      size={18}
                      color={active ? colors.textOnPrimary : tab.accent}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[styles.modeText, active && styles.modeTextActive]}
                      numberOfLines={1}
                    >
                      {tab.label}
                    </Text>
                    <Text
                      style={[styles.modePartnerSub, active && { color: 'rgba(255,255,255,0.85)' }]}
                      numberOfLines={1}
                    >
                      with {tab.partner}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* Topic Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.promptTabs}
          >
            {modePrompts.map((item) => {
              const active = selectedPrompt?.title === item.title;
              return (
                <Pressable
                  key={item.title}
                  onPress={() => {
                    setSelectedTitle(item.title);
                    setFeedback(null);
                    setChatHistory([]);
                    setSessionActive(false);
                    resetTimer();
                  }}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  {item.isRecommended ? (
                    <Ionicons
                      name="star"
                      size={12}
                      color={active ? colors.textOnPrimary : colors.accent}
                    />
                  ) : null}
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {item.title}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* 1-to-1 AI Partner Glass Card */}
          <AppCard glass style={styles.partnerCard}>
            <View style={styles.partnerTop}>
              <View style={[styles.partnerAvatar, { backgroundColor: activeTab.accent }]}>
                <Ionicons name={activeTab.icon} size={22} color={colors.textOnPrimary} />
                <View style={styles.onlineDot} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.partnerName}>{activeTab.partner}</Text>
                <Text style={styles.partnerRole}>{activeTab.role} • 1-to-1</Text>
              </View>
              <Pressable
                onPress={() => setAutoSpeak((prev) => !prev)}
                style={[styles.voiceToggle, autoSpeak && styles.voiceToggleOn]}
              >
                <Ionicons
                  name={autoSpeak ? 'volume-high' : 'volume-mute'}
                  size={15}
                  color={autoSpeak ? colors.primary : colors.textMuted}
                />
                <Text style={[styles.voiceToggleText, autoSpeak && { color: colors.primary }]}>
                  {autoSpeak ? 'Auto' : 'Muted'}
                </Text>
              </Pressable>
            </View>

            {/* Dedicated 1-Minute Timer Well */}
            {activeMode === 'one_minute_topic' ? (
              <View style={styles.timerCard}>
                <View style={styles.timerHeaderRow}>
                  <View style={styles.timerClockRow}>
                    <Ionicons
                      name="timer-outline"
                      size={18}
                      color={timerSeconds <= 10 ? colors.danger : colors.purple}
                    />
                    <Text
                      style={[
                        styles.timerText,
                        timerSeconds <= 10 && { color: colors.danger },
                      ]}
                    >
                      00:{String(timerSeconds).padStart(2, '0')}
                    </Text>
                  </View>
                  <View style={styles.timerBtns}>
                    <Pressable onPress={toggleTimer} style={styles.timerPillPrimary}>
                      <Ionicons
                        name={timerRunning ? 'pause' : 'play'}
                        size={13}
                        color={colors.textOnPrimary}
                      />
                      <Text style={styles.timerPillPrimaryText}>
                        {timerRunning ? 'Pause' : timerSeconds === 0 ? 'Restart' : 'Start'}
                      </Text>
                    </Pressable>
                    <Pressable onPress={resetTimer} style={styles.timerPillReset}>
                      <Ionicons name="refresh" size={14} color={colors.textSecondary} />
                    </Pressable>
                  </View>
                </View>
                <ProgressBar
                  progress={(ONE_MINUTE - timerSeconds) / ONE_MINUTE}
                  color={timerSeconds <= 10 ? colors.danger : colors.purple}
                  height={9}
                />
              </View>
            ) : null}

            {selectedPrompt && !sessionActive && chatHistory.length === 0 ? (
              <View style={styles.startBox}>
                <Text style={styles.scenarioLabel}>YOUR SCENARIO</Text>
                <Text style={styles.promptText}>{selectedPrompt.prompt}</Text>
                <Pressable
                  onPress={() => handleStartOneToOne(true)}
                  style={({ pressed }) => [styles.liveHeroBtn, pressed && styles.pressedSoft]}
                >
                  <View style={styles.liveHeroOrb}>
                    <Ionicons name="radio" size={20} color="#FFFFFF" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.liveHeroTitle}>
                      Start Live Voice Call
                    </Text>
                    <Text style={styles.liveHeroSub}>
                      Talk hands-free with {activeTab.partner} • Gemini Live–style orb
                    </Text>
                  </View>
                  <Ionicons name="arrow-forward-circle" size={26} color="#FFFFFF" />
                </Pressable>
                <AppButton
                  title={`Open Chat with ${activeTab.partner}`}
                  variant="outline"
                  onPress={() => handleStartOneToOne(false)}
                  style={{ marginTop: spacing.sm }}
                />
              </View>
            ) : (
              <Pressable
                onPress={() => setLiveCallOpen(true)}
                style={({ pressed }) => [styles.reopenLivePill, pressed && styles.pressedSoft]}
              >
                <View style={styles.livePulseDot} />
                <Text style={styles.reopenLiveText}>
                  Open Live Voice Call with {activeTab.partner}
                </Text>
                <Ionicons name="expand" size={16} color={colors.primary} />
              </Pressable>
            )}

            {/* Live 1-to-1 Conversation Thread */}
            {chatHistory.length > 0 ? (
              <View style={styles.threadBox}>
                {chatHistory.map((msg, idx) => {
                  const isUser = msg.role === 'user';
                  return (
                    <View
                      key={idx}
                      style={[styles.bubbleWrap, isUser ? styles.bubbleRight : styles.bubbleLeft]}
                    >
                      <View
                        style={[
                          styles.chatBubble,
                          isUser ? styles.userBubble : styles.assistantBubble,
                        ]}
                      >
                        <View style={styles.bubbleTop}>
                          <Text
                            style={[
                              styles.chatRole,
                              isUser && { color: 'rgba(255,255,255,0.85)' },
                            ]}
                          >
                            {isUser
                              ? 'YOU'
                              : `${activeTab.partner.toUpperCase()}${msg.provider === 'openai' ? ' • AI' : ''}`}
                          </Text>
                          {!isUser ? (
                            <Pressable
                              onPress={() => playPronunciation(msg.content, 0.92)}
                              hitSlop={6}
                            >
                              <Ionicons name="volume-medium" size={16} color={colors.primary} />
                            </Pressable>
                          ) : null}
                        </View>
                        <Text style={[styles.chatText, isUser && { color: colors.textOnPrimary }]}>
                          {msg.content}
                        </Text>
                        {msg.tip ? (
                          <View style={styles.tipPill}>
                            <Ionicons name="bulb-outline" size={12} color={colors.accentDark} />
                            <Text style={styles.bubbleTip}>{msg.tip}</Text>
                          </View>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : null}

            {/* Starter Phrases */}
            {selectedPrompt?.starterPhrases?.length ? (
              <View style={styles.starterSection}>
                <Text style={styles.starterLabel}>STARTER PHRASES</Text>
                <View style={styles.starterChips}>
                  {selectedPrompt.starterPhrases.map((phrase) => (
                    <Pressable
                      key={phrase}
                      onPress={() =>
                        setTranscript((prev) =>
                          prev ? `${prev.trim()} ${phrase}` : `${phrase} `
                        )
                      }
                      style={styles.starterChip}
                    >
                      <Text style={styles.starterChipText}>+ {phrase}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}

            {/* Voice Reply Button */}
            <Pressable
              disabled={submitting}
              onPress={handleOneToOneVoiceReply}
              style={({ pressed }) => [
                styles.tapToSpeakBtn,
                isRecording && styles.tapToSpeakActive,
                pressed && styles.pressedSoft,
              ]}
            >
              <Ionicons
                name={isRecording ? 'stop' : 'mic'}
                size={21}
                color={colors.textOnPrimary}
              />
              <Text style={styles.tapToSpeakText}>
                {submitting
                  ? 'Processing turn...'
                  : isRecording
                    ? `Stop & Send (${durationSeconds}s)`
                    : 'Reply by Voice'}
              </Text>
            </Pressable>

            {/* Text Reply Bar */}
            <View style={styles.replyRow}>
              <AppInput
                placeholder={`Or type to ${activeTab.partner}...`}
                value={transcript}
                onChangeText={setTranscript}
                style={{ flex: 1, marginBottom: 0 }}
              />
              <Pressable
                disabled={submitting}
                onPress={() => sendRoleplayTurn(transcript)}
                style={styles.sendBtn}
                accessibilityLabel="Send reply"
              >
                <Ionicons name="send" size={18} color={colors.textOnPrimary} />
              </Pressable>
            </View>

            {chatHistory.some((m) => m.role === 'user') ? (
              <AppButton
                title="End & Get AI Feedback"
                variant="secondary"
                loading={submitting}
                onPress={handleEndAndScore}
                style={{ marginTop: spacing.md }}
              />
            ) : null}
          </AppCard>

          {/* AI Feedback Scorecard */}
          {feedback ? (
            <AppCard glass style={styles.feedbackCard}>
              <View style={styles.scorecardHeader}>
                <View style={styles.scorecardTitleRow}>
                  <Ionicons name="sparkles" size={18} color={colors.primary} />
                  <Text style={styles.feedbackTitle}>
                    {feedback.isAiGenerated ? 'AI Speaking Scorecard' : 'Coach Feedback'}
                  </Text>
                </View>
                <View
                  style={[
                    styles.providerBadge,
                    feedback.isAiGenerated ? styles.providerLive : styles.providerFallback,
                  ]}
                >
                  <Text
                    style={[
                      styles.providerText,
                      { color: feedback.isAiGenerated ? colors.success : colors.accentDark },
                    ]}
                  >
                    {feedback.isAiGenerated
                      ? feedback.provider === 'sarvam'
                        ? 'SARVAM AI LIVE'
                        : 'OPENAI LIVE'
                      : 'COACH MODE'}
                  </Text>
                </View>
              </View>

              <Text style={styles.feedbackSummary}>{feedback.summary}</Text>

              {feedback.strengths?.length ? (
                <View style={styles.feedbackGroup}>
                  <Text style={styles.feedbackGroupTitle}>Strengths</Text>
                  {feedback.strengths.map((s, idx) => (
                    <Text key={idx} style={styles.bullet}>
                      • {s}
                    </Text>
                  ))}
                </View>
              ) : null}

              {feedback.improvements?.length ? (
                <View style={styles.feedbackGroup}>
                  <Text style={styles.feedbackGroupTitle}>How to Improve</Text>
                  {feedback.improvements.map((tip, idx) => (
                    <Text key={idx} style={styles.bullet}>
                      • {tip}
                    </Text>
                  ))}
                </View>
              ) : null}

              {feedback.vocabularyTips?.length ? (
                <View style={styles.feedbackGroup}>
                  <Text style={styles.feedbackGroupTitle}>Vocabulary Boost</Text>
                  {feedback.vocabularyTips.map((v, idx) => (
                    <Text key={idx} style={styles.bullet}>
                      • {v}
                    </Text>
                  ))}
                </View>
              ) : null}

              {feedback.suggestedVersion ? (
                <View style={styles.suggestedBox}>
                  <View style={styles.suggestedHead}>
                    <Text style={styles.feedbackGroupTitle}>Suggested Version</Text>
                    <Pressable
                      onPress={() => playPronunciation(feedback.suggestedVersion, 0.9)}
                      style={styles.miniAudioBtn}
                    >
                      <Ionicons name="volume-high" size={14} color={colors.primary} />
                    </Pressable>
                  </View>
                  <Text style={styles.suggestedText}>{feedback.suggestedVersion}</Text>
                </View>
              ) : null}

              {feedback.note ? <Text style={styles.noteText}>{feedback.note}</Text> : null}
            </AppCard>
          ) : null}

          {/* Recent Sessions */}
          {sessions.length > 0 ? (
            <AppCard style={styles.card}>
              <View style={styles.recentHeader}>
                <Text style={styles.recentTitle}>Recent Sessions</Text>
                <Text style={styles.recentCount}>{sessions.slice(0, 5).length} shown</Text>
              </View>
              {sessions.slice(0, 5).map((session) => (
                <View key={session._id} style={styles.sessionRow}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.sessionMetaRow}>
                      <View style={styles.sessionBadge}>
                        <Text style={styles.sessionBadgeText}>
                          {session.scenario.replace(/_/g, ' ')}
                        </Text>
                      </View>
                      {session.isAiGenerated ? (
                        <Text style={styles.sessionAiTag}>AI</Text>
                      ) : null}
                    </View>
                    <Text style={styles.sessionTranscript} numberOfLines={2}>
                      {session.transcript || session.prompt}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => handleDeleteSession(session._id)}
                    style={styles.deleteBtn}
                    hitSlop={6}
                    accessibilityLabel="Delete session"
                  >
                    <Ionicons name="trash-outline" size={16} color={colors.danger} />
                  </Pressable>
                </View>
              ))}
            </AppCard>
          ) : null}
        </View>
      )}

      <LiveVoiceCallModal
        visible={liveCallOpen}
        partner={activeTab}
        agents={MODE_TABS}
        prompt={selectedPrompt}
        chatHistory={chatHistory}
        isRecording={isRecording}
        isSpeaking={isSpeaking}
        isThinking={submitting}
        recordingSeconds={durationSeconds}
        audioLevel={audioLevel}
        autoSpeak={autoSpeak}
        autoMic={autoMic}
        activeTtsProvider={activeTtsProvider}
        aiAgentLive={aiLive}
        oneMinuteLeft={timerSeconds}
        isOneMinuteMode={activeMode === 'one_minute_topic'}
        onToggleVoiceTurn={handleOneToOneVoiceReply}
        onSendTypedTurn={sendRoleplayTurn}
        onSwitchAgent={(modeKey) => {
          clearAutoMicTimer();
          stopAudio();
          const nextPrompts = prompts.filter((p) => p.scenario === modeKey);
          const nextPrompt = nextPrompts[0] || prompts[0];
          const nextAgent = MODE_TABS.find((t) => t.key === modeKey) || MODE_TABS[0];
          setActiveMode(modeKey);
          setSelectedTitle(nextPrompt?.title || '');
          activeTabRef.current = nextAgent;
          selectedPromptRef.current = nextPrompt;
          const greeting = `Hi! I'm ${nextAgent.partner}, your ${nextAgent.role.toLowerCase()}. ${nextPrompt?.prompt || 'Ready to practice?'}`;
          const nextHistory = [
            { role: 'assistant', content: greeting, tip: 'Hands-free Auto Mic listens after I finish.', provider: 'sarvam' },
          ];
          chatHistoryRef.current = nextHistory;
          setChatHistory(nextHistory);
          if (autoSpeak) {
            playPronunciation(greeting, 0.92, {
              speaker: nextAgent.speaker,
              onDone: () => {
                if (liveCallOpenRef.current && autoMicRef.current) {
                  scheduleAutoMic(450);
                }
              },
            });
          } else if (liveCallOpenRef.current && autoMicRef.current) {
            scheduleAutoMic(450);
          }
        }}
        onToggleAutoSpeak={() => {
          setAutoSpeak((prev) => {
            if (prev) stopAudio();
            return !prev;
          });
        }}
        onToggleAutoMic={() => {
          setAutoMic((prev) => {
            const next = !prev;
            autoMicRef.current = next;
            if (!next) {
              clearAutoMicTimer();
            } else if (!isRecording && !submitting && !isSpeaking) {
              scheduleAutoMic(300);
            }
            return next;
          });
        }}
        onReplayLast={() => {
          clearAutoMicTimer();
          const lastBot = [...chatHistory].reverse().find((m) => m.role === 'assistant');
          if (lastBot?.content) {
            playPronunciation(lastBot.content, 0.92, {
              speaker: activeTab.speaker,
              onDone: () => {
                if (liveCallOpenRef.current && autoMicRef.current) {
                  scheduleAutoMic(450);
                }
              },
            });
          }
        }}
        onEndCall={async () => {
          clearAutoMicTimer();
          liveCallOpenRef.current = false;
          if (isRecording) await stopRecording();
          stopAudio();
          setLiveCallOpen(false);
          const hasUserTurn = chatHistory.some((m) => m.role === 'user');
          if (hasUserTurn) {
            await handleEndAndScore();
          }
        }}
        onMinimize={async () => {
          clearAutoMicTimer();
          liveCallOpenRef.current = false;
          if (isRecording) await stopRecording();
          stopAudio();
          setLiveCallOpen(false);
        }}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  eyebrow: {
    ...typography.label,
    fontSize: 11,
    color: colors.secondaryDark,
  },
  pageTitle: {
    ...typography.title,
    fontSize: 23,
    marginTop: 2,
  },
  sessionCountPill: {
    ...shadows.raisedSm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  sessionCountText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
  },
  techStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  techPill: {
    ...shadows.raisedSm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  techPillOn: { backgroundColor: 'rgba(220, 252, 231, 0.72)' },
  techPillSoft: { backgroundColor: 'rgba(255, 255, 255, 0.9)' },
  techDot: { width: 7, height: 7, borderRadius: 4 },
  techLabel: { fontSize: 11, fontWeight: '700', color: colors.text },
  segmentWrap: {
    ...shadows.inset,
    flexDirection: 'row',
    borderRadius: radius.pill,
    padding: 5,
    marginBottom: spacing.md,
    gap: 5,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.pill,
  },
  segmentActive: {
    backgroundColor: colors.primary,
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  segmentText: { fontSize: 13, fontWeight: '800', color: colors.textSecondary },
  segmentTextActive: { color: colors.textOnPrimary },
  pressedSoft: { transform: [{ scale: 0.98 }] },
  modeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    rowGap: spacing.sm,
  },
  modeCard: {
    ...shadows.card,
    width: '48.4%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  modeCardActive: {
    backgroundColor: colors.primary,
    borderTopColor: 'rgba(255,255,255,0.45)',
    borderLeftColor: 'rgba(255,255,255,0.35)',
    borderRightColor: colors.primaryDark,
    borderBottomColor: colors.primaryDark,
  },
  modeIconTile: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeText: { fontSize: 13, fontWeight: '800', color: colors.text },
  modeTextActive: { color: colors.textOnPrimary },
  modePartnerSub: { fontSize: 11, fontWeight: '600', color: colors.textMuted, marginTop: 1 },
  promptTabs: { gap: spacing.sm, paddingVertical: spacing.xs, marginBottom: spacing.md },
  chip: {
    ...shadows.raisedSm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderTopColor: 'rgba(255,255,255,0.45)',
    borderBottomColor: colors.primaryDark,
  },
  chipText: { fontSize: 12, fontWeight: '700', color: colors.text },
  chipTextActive: { color: colors.textOnPrimary },
  partnerCard: { marginBottom: spacing.md },
  partnerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  partnerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#5B7BA8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 4,
  },
  onlineDot: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  partnerName: { ...typography.heading, fontSize: 17 },
  partnerRole: { ...typography.caption, fontSize: 12 },
  voiceToggle: {
    ...shadows.raisedSm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  voiceToggleOn: { backgroundColor: colors.primaryLight },
  voiceToggleText: { fontSize: 11, fontWeight: '800', color: colors.textMuted },
  timerCard: {
    ...shadows.inset,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  timerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timerClockRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timerText: { fontSize: 20, fontWeight: '800', color: colors.text },
  timerBtns: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  timerPillPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.purple,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  timerPillPrimaryText: { fontSize: 12, fontWeight: '800', color: colors.textOnPrimary },
  timerPillReset: {
    ...shadows.raisedSm,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startBox: { paddingVertical: spacing.lg },
  scenarioLabel: { ...typography.label, fontSize: 10, color: colors.secondaryDark, marginBottom: 4 },
  promptText: { ...typography.heading, fontSize: 16, lineHeight: 23 },
  threadBox: { paddingVertical: spacing.md },
  bubbleWrap: { marginBottom: spacing.sm },
  bubbleRight: { alignItems: 'flex-end' },
  bubbleLeft: { alignItems: 'flex-start' },
  chatBubble: { maxWidth: '90%', padding: spacing.md, borderRadius: radius.lg },
  userBubble: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 6,
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 3,
  },
  assistantBubble: {
    ...shadows.raisedSm,
    borderBottomLeftRadius: 6,
  },
  bubbleTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 4,
  },
  chatRole: { ...typography.label, fontSize: 10, color: colors.textMuted },
  chatText: { ...typography.body, fontSize: 14, lineHeight: 20 },
  tipPill: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 4,
    marginTop: spacing.xs + 2,
    backgroundColor: colors.accentLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  bubbleTip: { flex: 1, fontSize: 11, fontWeight: '600', color: colors.text },
  starterSection: { marginTop: spacing.sm, marginBottom: spacing.md },
  starterLabel: { ...typography.label, fontSize: 10, marginBottom: spacing.xs },
  starterChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  starterChip: {
    ...shadows.raisedSm,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  starterChipText: { fontSize: 11, fontWeight: '700', color: colors.textSecondary },
  tapToSpeakBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    marginBottom: spacing.sm,
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 5,
  },
  tapToSpeakActive: {
    backgroundColor: colors.danger,
    shadowColor: colors.dangerDark,
  },
  tapToSpeakText: { fontSize: 14, fontWeight: '800', color: colors.textOnPrimary },
  replyRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  sendBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.secondaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  feedbackCard: { marginBottom: spacing.md, backgroundColor: 'rgba(240, 248, 255, 0.92)' },
  scorecardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  scorecardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  feedbackTitle: { ...typography.heading, fontSize: 16 },
  providerBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  providerLive: { backgroundColor: colors.successLight },
  providerFallback: { backgroundColor: colors.accentLight },
  providerText: { fontSize: 10, fontWeight: '800' },
  feedbackSummary: { ...typography.body, fontSize: 14, marginBottom: spacing.sm },
  feedbackGroup: { marginTop: spacing.xs },
  feedbackGroupTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primaryDark,
    marginBottom: 2,
  },
  bullet: { ...typography.caption, color: colors.text, marginTop: 2, lineHeight: 19 },
  suggestedBox: {
    ...shadows.inset,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  suggestedHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  miniAudioBtn: {
    ...shadows.raisedSm,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestedText: { ...typography.body, fontSize: 13, color: colors.text },
  noteText: { ...typography.caption, fontSize: 11, color: colors.textMuted, marginTop: spacing.sm },
  card: { marginBottom: spacing.md },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  recentTitle: { ...typography.heading, fontSize: 16 },
  recentCount: { ...typography.caption, fontSize: 12 },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  sessionMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 },
  sessionBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  sessionBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.primaryDark,
    textTransform: 'capitalize',
  },
  sessionAiTag: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.success,
    backgroundColor: colors.successLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  sessionTranscript: { ...typography.caption, color: colors.textSecondary, lineHeight: 17 },
  deleteBtn: {
    ...shadows.raisedSm,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Quick Speak styles
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  drillCountPill: {
    ...shadows.raisedSm,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  drillCount: { fontSize: 12, fontWeight: '800', color: colors.primary },
  quickCard: { marginBottom: spacing.md },
  coachRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  coachAvatar: {
    width: 48,
    height: 48,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickHeading: { ...typography.heading, fontSize: 18 },
  quickSub: { ...typography.caption, fontSize: 12 },
  speechBubble: {
    ...shadows.inset,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  bubbleAudioRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  speakerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  speakerBtnText: { fontSize: 12, fontWeight: '800', color: colors.textOnPrimary },
  slowPillBtn: {
    ...shadows.raisedSm,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  slowPillText: { fontSize: 12, fontWeight: '800', color: colors.secondaryDark },
  drillSentence: { ...typography.heading, fontSize: 19, lineHeight: 27 },
  wordHighlightWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  wordToken: {
    fontSize: 17,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  wordMatched: { color: colors.success, backgroundColor: colors.successLight },
  wordMissed: { color: colors.dangerDark, backgroundColor: colors.dangerLight },
  stressBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: spacing.md,
  },
  stressHint: { fontSize: 12, fontWeight: '700', color: colors.secondaryDark },
  feedbackBanner: { marginBottom: spacing.md },
  bannerSuccess: { backgroundColor: 'rgba(220, 252, 231, 0.72)' },
  bannerWarn: { backgroundColor: 'rgba(255, 243, 204, 0.8)' },
  bannerHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  bannerTitle: { fontSize: 17, fontWeight: '800' },
  bannerSub: { ...typography.caption, color: colors.text, fontWeight: '600', marginTop: 4 },
  heardText: { ...typography.caption, fontStyle: 'italic', marginTop: 4, color: colors.textSecondary },
  swapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginVertical: spacing.xs,
  },
  swapLine: { flex: 1, height: 1, backgroundColor: colors.border },
  swapBtn: {
    ...shadows.raisedSm,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  translateActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  audioCircleBtn: {
    ...shadows.raisedSm,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  translatedBigText: {
    ...typography.heading,
    fontSize: 19,
    lineHeight: 27,
    color: colors.text,
    marginTop: spacing.xs,
  },
  liveHeroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: spacing.md,
    marginTop: spacing.md,
    borderTopWidth: 1.5,
    borderTopColor: 'rgba(255,255,255,0.45)',
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 6,
  },
  liveHeroOrb: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveHeroTitle: { fontSize: 15, fontWeight: '800', color: '#FFFFFF' },
  liveHeroSub: { fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.88)', marginTop: 1 },
  reopenLivePill: {
    ...shadows.raisedSm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primaryLight,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    marginTop: spacing.md,
  },
  livePulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.danger,
  },
  reopenLiveText: { fontSize: 13, fontWeight: '800', color: colors.primaryDark },
});

export default SpeakingPracticeScreen;
