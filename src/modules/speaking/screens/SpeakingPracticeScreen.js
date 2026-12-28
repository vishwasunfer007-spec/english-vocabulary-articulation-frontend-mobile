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
  fetchSpeakingPrompts,
  fetchSpeakingSessions,
  requestAiSpeakingFeedback,
  requestRoleplayReply,
  saveSpeakingSession,
  transcribeRecording,
} from '../../../services/api';
import { colors, radius, spacing, typography } from '../../../styles/theme';
import { extractErrorMessage } from '../../../utils/formatters';

const ONE_MINUTE = 60;

const MODE_TABS = [
  { key: 'interview', label: 'Interviews', icon: 'briefcase', partner: 'Sarah', role: 'Hiring Manager' },
  { key: 'meeting', label: 'Meetings', icon: 'people', partner: 'David', role: 'Team Lead' },
  { key: 'everyday', label: 'Daily Chat', icon: 'chatbubbles', partner: 'Maya', role: 'Speaking Partner' },
  { key: 'one_minute_topic', label: '1-Min Talk', icon: 'timer', partner: 'Alex', role: 'Fluency Coach' },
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
  const [section, setSection] = useState('roleplay'); // 'quick_speak' | 'roleplay'
  const [drills, setDrills] = useState([]);
  const [drillIndex, setDrillIndex] = useState(0);
  const [quickResult, setQuickResult] = useState(null);
  const [quickBusy, setQuickBusy] = useState(false);

  const [prompts, setPrompts] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [activeMode, setActiveMode] = useState('interview');
  const [selectedTitle, setSelectedTitle] = useState('');
  const [transcript, setTranscript] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [chatHistory, setChatHistory] = useState([]);
  const [sessionActive, setSessionActive] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [timerSeconds, setTimerSeconds] = useState(ONE_MINUTE);
  const [timerRunning, setTimerRunning] = useState(false);
  const countdownRef = useRef(null);

  const { playPronunciation } = useAudioFeedback();
  const {
    isRecording,
    isPlaying,
    recordingUri,
    durationSeconds,
    startRecording,
    stopRecording,
    playRecording,
    estimatePace,
  } = useVoiceRecorder();

  const loadData = async () => {
    try {
      const [promptData, sessionData, drillData] = await Promise.all([
        fetchSpeakingPrompts(),
        fetchSpeakingSessions(),
        fetchArticulationDrills().catch(() => []),
      ]);
      setPrompts(promptData);
      setSessions(sessionData);
      setDrills(drillData);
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

  // Start a 1-to-1 live conversation with the partner speaking first
  const handleStartOneToOne = () => {
    if (!selectedPrompt) return;
    const greeting = `Hi! I'm ${activeTab.partner}. Let's practice together: ${selectedPrompt.prompt}`;
    setChatHistory([{ role: 'assistant', content: greeting, tip: 'Tap Reply with Voice or type below to answer.' }]);
    setFeedback(null);
    setSessionActive(true);
    if (autoSpeak) {
      playPronunciation(greeting, 0.92);
    }
  };

  // Send a single 1-to-1 turn (from voice STT or typed message)
  const sendRoleplayTurn = async (messageText) => {
    const message = (messageText || '').trim();
    if (!selectedPrompt || message.length < 2) {
      Alert.alert('Say something', 'Record your voice or type your reply to continue.');
      return;
    }

    const scenario =
      selectedPrompt.scenario === 'one_minute_topic' ? 'everyday' : selectedPrompt.scenario;
    const apiHistory = chatHistory.slice(-10).map(({ role, content }) => ({ role, content }));
    const nextHistory = [...chatHistory, { role: 'user', content: message }];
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
      setChatHistory([
        ...nextHistory,
        { role: 'assistant', content: reply.reply, tip: reply.tip },
      ]);
      if (autoSpeak && reply?.reply) {
        playPronunciation(reply.reply, 0.92);
      }
    } catch (error) {
      Alert.alert('1-to-1 reply failed', extractErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  // One-tap voice reply loop: Record -> Stop -> Google STT -> Auto-send 1-to-1 turn -> Speak reply
  const handleOneToOneVoiceReply = async () => {
    if (isRecording) {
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
          Alert.alert('No speech detected', 'Try speaking a bit closer to the mic or type below.');
        }
      } catch (error) {
        setSubmitting(false);
        Alert.alert('Transcription unavailable', extractErrorMessage(error));
      }
      return;
    }
    await startRecording();
  };

  // End 1-to-1 conversation, request feedback, and save session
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

  // Duolingo Quick Speak drill handler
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

  return (
    <ScreenContainer>
      {/* Top Mode Toggle */}
      <View style={styles.segmentWrap}>
        <Pressable
          onPress={() => setSection('roleplay')}
          style={[styles.segmentBtn, section === 'roleplay' && styles.segmentActive]}
        >
          <Ionicons
            name="chatbubbles"
            size={16}
            color={section === 'roleplay' ? colors.textOnPrimary : colors.textSecondary}
          />
          <Text style={[styles.segmentText, section === 'roleplay' && styles.segmentTextActive]}>
            1-to-1 AI Talk
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setSection('quick_speak')}
          style={[styles.segmentBtn, section === 'quick_speak' && styles.segmentActive]}
        >
          <Ionicons
            name="mic"
            size={16}
            color={section === 'quick_speak' ? colors.textOnPrimary : colors.textSecondary}
          />
          <Text style={[styles.segmentText, section === 'quick_speak' && styles.segmentTextActive]}>
            Quick Speak
          </Text>
        </Pressable>
      </View>

      {section === 'quick_speak' && currentDrill ? (
        <View>
          <View style={styles.progressHeader}>
            <ProgressBar
              progress={(drillIndex + 1) / Math.max(1, drills.length)}
              color={colors.primary}
              height={16}
              style={{ flex: 1 }}
            />
            <Text style={styles.drillCount}>
              {drillIndex + 1}/{drills.length}
            </Text>
          </View>

          <Text style={styles.duoTitle}>Speak this sentence</Text>

          <View style={styles.coachRow}>
            <View style={styles.coachAvatar}>
              <Ionicons name="happy" size={30} color={colors.textOnPrimary} />
            </View>
            <View style={styles.speechBubble}>
              <View style={styles.bubbleAudioRow}>
                <Pressable
                  onPress={() => playPronunciation(currentDrill.sentence, 0.92)}
                  style={styles.speakerBtn}
                >
                  <Ionicons name="volume-high" size={20} color={colors.textOnPrimary} />
                </Pressable>
                <Pressable
                  onPress={() => playPronunciation(currentDrill.sentence, 0.65)}
                  style={styles.turtleBtn}
                >
                  <Text style={styles.turtleText}>0.6x</Text>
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
                <Text style={styles.stressHint}>Stress: {currentDrill.stressGuide}</Text>
              ) : null}
            </View>
          </View>

          <Pressable
            disabled={quickBusy}
            onPress={handleQuickSpeakToggle}
            style={({ pressed }) => [
              styles.tapToSpeakBtn,
              isRecording && styles.tapToSpeakActive,
              pressed && styles.pressed3d,
            ]}
          >
            <Ionicons
              name={isRecording ? 'stop' : 'mic'}
              size={26}
              color={isRecording ? colors.textOnPrimary : colors.secondary}
            />
            <Text style={[styles.tapToSpeakText, isRecording && { color: colors.textOnPrimary }]}>
              {quickBusy
                ? 'CHECKING SPEECH...'
                : isRecording
                  ? `LISTENING... ${durationSeconds}s (TAP TO STOP)`
                  : 'TAP TO SPEAK'}
            </Text>
          </Pressable>

          {quickResult?.uri && recordingUri === quickResult.uri ? (
            <AppButton
              title={isPlaying ? 'PLAYING...' : 'REPLAY MY VOICE'}
              variant="outline"
              onPress={playRecording}
              style={{ marginBottom: spacing.md }}
            />
          ) : null}

          {quickResult ? (
            <View
              style={[
                styles.feedbackBanner,
                passedQuickCheck ? styles.bannerSuccess : styles.bannerWarn,
              ]}
            >
              <Text
                style={[
                  styles.bannerTitle,
                  { color: passedQuickCheck ? colors.primaryDark : colors.streakDark },
                ]}
              >
                {passedQuickCheck ? 'Awesome job! +30 XP' : 'Nice try! Let’s polish it'}
              </Text>
              <Text style={styles.bannerSub}>
                {quickResult.diff
                  ? `${quickResult.diff.accuracy}% word match (${quickResult.diff.matched}/${quickResult.diff.total}) • ${quickResult.pace?.wpm || 0} WPM`
                  : `Recorded ${quickResult.durationSeconds}s • ~${quickResult.pace?.wpm || 0} WPM`}
              </Text>
              {quickResult.spokenText ? (
                <Text style={styles.heardText}>Heard: “{quickResult.spokenText}”</Text>
              ) : null}
              <AppButton
                title="CONTINUE"
                variant={passedQuickCheck ? 'primary' : 'secondary'}
                onPress={() => {
                  setQuickResult(null);
                  setDrillIndex((prev) => (prev + 1) % drills.length);
                }}
                style={{ marginTop: spacing.sm }}
              />
            </View>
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
                  style={[styles.modeCard, active && styles.modeCardActive]}
                >
                  <Ionicons
                    name={tab.icon}
                    size={19}
                    color={active ? colors.textOnPrimary : colors.secondary}
                  />
                  <Text style={[styles.modeText, active && styles.modeTextActive]}>{tab.label}</Text>
                </Pressable>
              );
            })}
          </View>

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
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {item.isRecommended ? '★ ' : ''}
                    {item.title}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* 1-to-1 AI Partner Card */}
          <AppCard style={styles.partnerCard}>
            <View style={styles.partnerTop}>
              <View style={styles.partnerAvatar}>
                <Ionicons name="person" size={24} color={colors.textOnPrimary} />
                <View style={styles.onlineDot} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.partnerName}>{activeTab.partner} • 1-to-1</Text>
                <Text style={styles.partnerRole}>{activeTab.role}</Text>
              </View>
              <Pressable
                onPress={() => setAutoSpeak((prev) => !prev)}
                style={[styles.voiceToggle, autoSpeak && styles.voiceToggleOn]}
              >
                <Ionicons
                  name={autoSpeak ? 'volume-high' : 'volume-mute'}
                  size={16}
                  color={autoSpeak ? colors.primaryDark : colors.textMuted}
                />
                <Text style={[styles.voiceToggleText, autoSpeak && { color: colors.primaryDark }]}>
                  {autoSpeak ? 'Audio On' : 'Muted'}
                </Text>
              </Pressable>
            </View>

            {selectedPrompt && !sessionActive && chatHistory.length === 0 ? (
              <View style={styles.startBox}>
                <Text style={styles.promptText}>{selectedPrompt.prompt}</Text>
                <AppButton
                  title={`START 1-TO-1 WITH ${activeTab.partner.toUpperCase()}`}
                  onPress={handleStartOneToOne}
                  style={{ marginTop: spacing.md }}
                />
              </View>
            ) : null}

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
                          <Text style={[styles.chatRole, isUser && { color: '#DCF3FE' }]}>
                            {isUser ? 'YOU' : activeTab.partner.toUpperCase()}
                          </Text>
                          {!isUser ? (
                            <Pressable onPress={() => playPronunciation(msg.content, 0.92)}>
                              <Ionicons name="volume-medium" size={16} color={colors.secondary} />
                            </Pressable>
                          ) : null}
                        </View>
                        <Text style={[styles.chatText, isUser && { color: colors.textOnPrimary }]}>
                          {msg.content}
                        </Text>
                        {msg.tip ? <Text style={styles.bubbleTip}>Tip: {msg.tip}</Text> : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : null}

            {/* 1-Minute Timer Bar for One-Minute Talks */}
            {activeMode === 'one_minute_topic' ? (
              <View style={styles.timerInline}>
                <Text style={styles.timerText}>00:{String(timerSeconds).padStart(2, '0')}</Text>
                <ProgressBar
                  progress={(ONE_MINUTE - timerSeconds) / ONE_MINUTE}
                  color={timerSeconds <= 10 ? colors.streak : colors.primary}
                  height={10}
                  style={{ flex: 1 }}
                />
                <Pressable onPress={toggleTimer} style={styles.timerPill}>
                  <Text style={styles.timerPillText}>{timerRunning ? 'Pause' : 'Start'}</Text>
                </Pressable>
              </View>
            ) : null}

            {/* Starter Phrases */}
            {selectedPrompt?.starterPhrases?.length ? (
              <View style={styles.starterChips}>
                {selectedPrompt.starterPhrases.map((phrase) => (
                  <Pressable
                    key={phrase}
                    onPress={() =>
                      setTranscript((prev) => (prev ? `${prev.trim()} ${phrase}` : `${phrase} `))
                    }
                    style={styles.starterChip}
                  >
                    <Text style={styles.starterChipText}>+ {phrase}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            {/* Push-to-Talk 1-to-1 Reply Button */}
            <Pressable
              disabled={submitting}
              onPress={handleOneToOneVoiceReply}
              style={({ pressed }) => [
                styles.tapToSpeakBtn,
                isRecording && styles.tapToSpeakActive,
                pressed && styles.pressed3d,
                { marginTop: spacing.md },
              ]}
            >
              <Ionicons
                name={isRecording ? 'stop' : 'mic'}
                size={24}
                color={isRecording ? colors.textOnPrimary : colors.secondary}
              />
              <Text style={[styles.tapToSpeakText, isRecording && { color: colors.textOnPrimary }]}>
                {submitting
                  ? 'THINKING...'
                  : isRecording
                    ? `STOP & SEND (${durationSeconds}s)`
                    : 'TAP TO REPLY BY VOICE'}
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
              >
                <Ionicons name="send" size={20} color={colors.textOnPrimary} />
              </Pressable>
            </View>

            {chatHistory.some((m) => m.role === 'user') ? (
              <AppButton
                title="END & GET 1-TO-1 FEEDBACK"
                variant="primary"
                loading={submitting}
                onPress={handleEndAndScore}
                style={{ marginTop: spacing.md }}
              />
            ) : null}
          </AppCard>

          {feedback ? (
            <AppCard style={[styles.card, styles.feedbackCard]}>
              <Text style={styles.feedbackTitle}>
                {feedback.isAiGenerated ? 'AI 1-TO-1 SCORECARD' : '1-TO-1 FEEDBACK'}
              </Text>
              <Text style={styles.feedbackSummary}>{feedback.summary}</Text>
              {feedback.improvements?.map((tip, idx) => (
                <Text key={idx} style={styles.bullet}>
                  • {tip}
                </Text>
              ))}
              {feedback.note ? <Text style={styles.noteText}>{feedback.note}</Text> : null}
            </AppCard>
          ) : null}

          {sessions.length > 0 ? (
            <AppCard style={styles.card}>
              <Text style={styles.promptBadge}>RECENT SESSIONS</Text>
              {sessions.slice(0, 5).map((session) => (
                <View key={session._id} style={styles.sessionRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sessionTitle}>
                      {session.scenario.replace(/_/g, ' ').toUpperCase()}
                    </Text>
                    <Text style={styles.sessionTranscript} numberOfLines={2}>
                      {session.transcript || session.prompt}
                    </Text>
                  </View>
                  <Pressable onPress={() => handleDeleteSession(session._id)}>
                    <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
                  </Pressable>
                </View>
              ))}
            </AppCard>
          ) : null}
        </View>
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    padding: 4,
    marginBottom: spacing.md,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  segmentActive: {
    backgroundColor: colors.primary,
    borderBottomWidth: 3,
    borderBottomColor: colors.primaryDark,
  },
  segmentText: { fontSize: 13, fontWeight: '800', color: colors.textSecondary },
  segmentTextActive: { color: colors.textOnPrimary },
  modeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    rowGap: spacing.sm,
  },
  modeCard: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  modeCardActive: { backgroundColor: colors.secondary, borderColor: colors.secondaryDark },
  modeText: { fontSize: 13, fontWeight: '800', color: colors.text },
  modeTextActive: { color: colors.textOnPrimary },
  promptTabs: { gap: spacing.sm, marginBottom: spacing.md },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 2,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  chipTextActive: { color: colors.primaryDark },
  partnerCard: { marginBottom: spacing.md },
  partnerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingBottom: spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: colors.border,
  },
  partnerAvatar: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.secondary,
    borderBottomWidth: 4,
    borderBottomColor: colors.secondaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  partnerName: { ...typography.heading, fontSize: 16 },
  partnerRole: { ...typography.caption, fontSize: 12 },
  voiceToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 2,
    borderColor: colors.border,
  },
  voiceToggleOn: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  voiceToggleText: { fontSize: 11, fontWeight: '800', color: colors.textMuted },
  startBox: { paddingVertical: spacing.lg },
  promptText: { ...typography.heading, fontSize: 16, lineHeight: 23 },
  threadBox: { paddingVertical: spacing.md },
  bubbleWrap: { marginBottom: spacing.sm },
  bubbleRight: { alignItems: 'flex-end' },
  bubbleLeft: { alignItems: 'flex-start' },
  chatBubble: { maxWidth: '88%', padding: spacing.md, borderRadius: radius.lg },
  userBubble: {
    backgroundColor: colors.secondary,
    borderBottomWidth: 3,
    borderBottomColor: colors.secondaryDark,
  },
  assistantBubble: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 2,
    borderColor: colors.border,
  },
  bubbleTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 2,
  },
  chatRole: { ...typography.label, fontSize: 9, color: colors.textMuted },
  chatText: { ...typography.body, fontSize: 14 },
  bubbleTip: { ...typography.caption, fontSize: 11, color: colors.primaryDark, marginTop: 4 },
  timerInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  timerText: { fontSize: 15, fontWeight: '800', color: colors.primaryDark, width: 48 },
  timerPill: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  timerPillText: { fontSize: 12, fontWeight: '800', color: colors.primaryDark },
  starterChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: spacing.sm },
  starterChip: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  starterChipText: { fontSize: 11, fontWeight: '700', color: colors.text },
  tapToSpeakBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderColor: colors.border,
    borderRadius: radius.xl,
    paddingVertical: spacing.md,
    marginBottom: spacing.sm,
  },
  tapToSpeakActive: {
    backgroundColor: colors.danger,
    borderColor: colors.dangerDark,
  },
  pressed3d: { transform: [{ translateY: 2 }], borderBottomWidth: 3 },
  tapToSpeakText: { fontSize: 14, fontWeight: '800', color: colors.secondary, letterSpacing: 0.6 },
  replyRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  sendBtn: {
    width: 50,
    height: 50,
    borderRadius: radius.lg,
    backgroundColor: colors.secondary,
    borderBottomWidth: 4,
    borderBottomColor: colors.secondaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { marginBottom: spacing.md },
  feedbackCard: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  feedbackTitle: { ...typography.label, color: colors.primaryDark, marginBottom: spacing.xs },
  feedbackSummary: { ...typography.body, marginBottom: spacing.xs },
  bullet: { ...typography.caption, color: colors.text, marginTop: 2 },
  noteText: { ...typography.caption, fontSize: 11, color: colors.textMuted, marginTop: spacing.xs },
  progressHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg },
  drillCount: { ...typography.subheading, color: colors.primaryDark },
  duoTitle: { ...typography.display, fontSize: 24, marginBottom: spacing.lg },
  coachRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, marginBottom: spacing.xl },
  coachAvatar: {
    width: 54,
    height: 54,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    borderBottomWidth: 4,
    borderBottomColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  speechBubble: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: spacing.lg,
  },
  bubbleAudioRow: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.sm },
  speakerBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.secondary,
    borderBottomWidth: 3,
    borderBottomColor: colors.secondaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  turtleBtn: {
    paddingHorizontal: spacing.md,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.secondaryLight,
    borderBottomWidth: 3,
    borderBottomColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  turtleText: { fontSize: 12, fontWeight: '800', color: colors.secondaryDark },
  drillSentence: { ...typography.heading, fontSize: 18, lineHeight: 26 },
  wordHighlightWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  wordToken: { fontSize: 17, fontWeight: '800', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 },
  wordMatched: { color: colors.primaryDark, backgroundColor: colors.primaryLight },
  wordMissed: { color: colors.dangerDark, backgroundColor: colors.dangerLight },
  stressHint: { ...typography.caption, fontSize: 12, color: colors.secondaryDark, marginTop: spacing.sm },
  feedbackBanner: {
    borderRadius: radius.xl,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: spacing.lg,
    marginTop: spacing.sm,
  },
  bannerSuccess: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  bannerWarn: { backgroundColor: colors.streakLight, borderColor: colors.streak },
  bannerTitle: { fontSize: 18, fontWeight: '800' },
  bannerSub: { ...typography.caption, color: colors.text, fontWeight: '600', marginTop: 2 },
  heardText: { ...typography.caption, fontStyle: 'italic', marginTop: 4, color: colors.text },
  promptBadge: { ...typography.label, fontSize: 10, color: colors.secondaryDark, marginBottom: spacing.xs },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderTopWidth: 2,
    borderTopColor: colors.border,
  },
  sessionTitle: { ...typography.label, color: colors.primaryDark },
  sessionTranscript: { ...typography.caption, color: colors.text, marginTop: 2 },
});

export default SpeakingPracticeScreen;
