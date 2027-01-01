import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  ImageBackground,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows, spacing, typography } from '../../../styles/theme';

const AMBIENT_BG = require('../../../assets/images/auth-bg.png');

const formatCallTime = (totalSeconds) => {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const ORB_THEME = {
  ready: {
    core: colors.primary,
    ring1: 'rgba(0, 136, 255, 0.22)',
    ring2: 'rgba(0, 168, 243, 0.14)',
    icon: 'sparkles',
    label: 'Tap the orb to speak',
  },
  listening: {
    core: colors.danger,
    ring1: 'rgba(230, 57, 70, 0.26)',
    ring2: 'rgba(230, 57, 70, 0.13)',
    icon: 'mic',
    label: 'Listening to you...',
  },
  thinking: {
    core: colors.accent,
    ring1: 'rgba(255, 183, 3, 0.28)',
    ring2: 'rgba(0, 136, 255, 0.14)',
    icon: 'ellipsis-horizontal',
    label: 'Agent thinking...',
  },
  speaking: {
    core: colors.secondary,
    ring1: 'rgba(0, 168, 243, 0.28)',
    ring2: 'rgba(0, 136, 255, 0.16)',
    icon: 'volume-high',
    label: 'Speaking...',
  },
};

const LiveVoiceCallModal = ({
  visible,
  partner,
  agents = [],
  prompt,
  chatHistory,
  isRecording,
  isSpeaking,
  isThinking,
  recordingSeconds,
  audioLevel = 0,
  autoSpeak,
  autoMic = true,
  activeTtsProvider,
  aiAgentLive = false,
  oneMinuteLeft,
  isOneMinuteMode,
  onToggleVoiceTurn,
  onSendTypedTurn,
  onSwitchAgent,
  onToggleAutoSpeak,
  onToggleAutoMic,
  onReplayLast,
  onEndCall,
  onMinimize,
}) => {
  const insets = useSafeAreaInsets();
  const [callSeconds, setCallSeconds] = useState(0);
  const [showTranscript, setShowTranscript] = useState(false);
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [typedText, setTypedText] = useState('');

  const pulse1 = useRef(new Animated.Value(1)).current;
  const pulse2 = useRef(new Animated.Value(1)).current;
  const coreScale = useRef(new Animated.Value(1)).current;
  const voiceBoost = useRef(new Animated.Value(0)).current;
  const innerRingScale = useRef(Animated.add(pulse1, voiceBoost)).current;
  const bars = useRef([0, 1, 2, 3, 4].map(() => new Animated.Value(0.35))).current;
  const scrollRef = useRef(null);

  const orbState = isRecording
    ? 'listening'
    : isThinking
      ? 'thinking'
      : isSpeaking
        ? 'speaking'
        : 'ready';
  const theme = ORB_THEME[orbState];

  // Track elapsed call duration
  useEffect(() => {
    if (!visible) {
      setCallSeconds(0);
      setShowTranscript(false);
      setShowKeyboard(false);
      setTypedText('');
      return undefined;
    }
    const interval = setInterval(() => setCallSeconds((prev) => prev + 1), 1000);
    return () => clearInterval(interval);
  }, [visible]);

  // Smooth native-driver voice level boost while listening
  useEffect(() => {
    Animated.timing(voiceBoost, {
      toValue: isRecording ? Math.max(0, Math.min(0.24, audioLevel * 0.24)) : 0,
      duration: 180,
      useNativeDriver: true,
    }).start();
  }, [isRecording, audioLevel, voiceBoost]);

  // Animated 5-bar Gemini Live equalizer waveform inside orb
  useEffect(() => {
    if (!visible) return undefined;
    if (orbState !== 'listening' && orbState !== 'speaking') {
      bars.forEach((b) =>
        Animated.timing(b, { toValue: 0.32, duration: 220, useNativeDriver: true }).start()
      );
      return undefined;
    }
    const loops = bars.map((bar, idx) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(bar, {
            toValue: orbState === 'speaking' ? 0.55 + ((idx * 17) % 45) / 100 : 0.48 + ((idx * 19) % 50) / 100,
            duration: 240 + idx * 75,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(bar, {
            toValue: 0.28 + ((idx * 11) % 20) / 100,
            duration: 240 + idx * 65,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      )
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [visible, orbState, bars]);

  // Animated Gemini Live–style concentric orb rings
  useEffect(() => {
    if (!visible) return undefined;

    const duration =
      orbState === 'listening'
        ? 680
        : orbState === 'speaking'
          ? 760
          : orbState === 'thinking'
            ? 520
            : 1800;
    const peak1 =
      orbState === 'listening'
        ? 1.24
        : orbState === 'speaking'
          ? 1.2
          : orbState === 'thinking'
            ? 1.14
            : 1.07;
    const peak2 =
      orbState === 'listening'
        ? 1.4
        : orbState === 'speaking'
          ? 1.34
          : orbState === 'thinking'
            ? 1.22
            : 1.12;
    const corePeak = orbState === 'listening' ? 1.08 : orbState === 'speaking' ? 1.06 : 1.02;

    const anim = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(pulse1, {
            toValue: peak1,
            duration,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulse1, {
            toValue: 1,
            duration,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(pulse2, {
            toValue: peak2,
            duration: duration + 120,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulse2, {
            toValue: 1,
            duration: duration + 120,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(coreScale, {
            toValue: corePeak,
            duration: Math.round(duration * 0.8),
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(coreScale, {
            toValue: 1,
            duration: Math.round(duration * 0.8),
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      ])
    );

    anim.start();
    return () => anim.stop();
  }, [visible, orbState, pulse1, pulse2, coreScale]);

  const lastMessage = chatHistory[chatHistory.length - 1] || null;
  const statusHeadline =
    orbState === 'listening'
      ? `Listening... 00:${String(recordingSeconds).padStart(2, '0')}`
      : orbState === 'speaking'
        ? `${partner?.partner || 'AI Agent'} is speaking`
        : theme.label;

  const handleSubmitTyped = async () => {
    const clean = typedText.trim();
    if (!clean) return;
    setTypedText('');
    setShowKeyboard(false);
    await onSendTypedTurn(clean);
  };

  const showWaveform = orbState === 'listening' || orbState === 'speaking';

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onMinimize}>
      <ImageBackground
        source={AMBIENT_BG}
        resizeMode="cover"
        style={styles.bg}
        imageStyle={styles.bgImage}
      >
        <SafeAreaView style={styles.safe} edges={['top']}>
          <KeyboardAvoidingView
            style={styles.flex}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            {/* Top Bar */}
            <View style={styles.topBar}>
              <Pressable
                onPress={onMinimize}
                style={styles.topIconBtn}
                accessibilityLabel="Minimize live call"
              >
                <Ionicons name="chevron-down" size={22} color={colors.text} />
              </Pressable>

              <View style={styles.topCenter}>
                <View style={styles.liveChip}>
                  <View style={[styles.liveDot, { backgroundColor: colors.danger }]} />
                  <Text style={styles.liveChipText}>AI LIVE • {formatCallTime(callSeconds)}</Text>
                </View>
                <Text style={styles.partnerHeading}>
                  {partner?.partner} • {partner?.label}
                </Text>
              </View>

              <Pressable
                onPress={() => setShowTranscript((prev) => !prev)}
                style={[styles.topIconBtn, showTranscript && styles.topIconActive]}
                accessibilityLabel="Toggle live captions"
              >
                <Ionicons
                  name="chatbox-ellipses-outline"
                  size={20}
                  color={showTranscript ? colors.textOnPrimary : colors.text}
                />
              </Pressable>
            </View>

            {/* Voice Engine & Auto Mic Status Row */}
            <View style={styles.subChipRow}>
              <View style={[styles.enginePill, aiAgentLive && styles.autoMicOnPill]}>
                <Ionicons
                  name="sparkles"
                  size={12}
                  color={aiAgentLive ? colors.success : colors.primary}
                />
                <Text
                  style={[
                    styles.engineText,
                    { color: aiAgentLive ? colors.success : colors.primaryDark },
                  ]}
                >
                  {aiAgentLive ? 'AI Agent Live' : 'Coach Mode'}
                </Text>
              </View>
              <View style={styles.enginePill}>
                <Ionicons name="radio" size={12} color={colors.primary} />
                <Text style={styles.engineText}>
                  {activeTtsProvider === 'sarvam' ? 'Sarvam Voice' : 'Natural Voice'}
                </Text>
              </View>
              <Pressable
                onPress={onToggleAutoMic}
                style={[styles.enginePill, autoMic && styles.autoMicOnPill]}
                accessibilityLabel="Toggle automatic hands-free mic"
              >
                <View
                  style={[
                    styles.autoMicDot,
                    { backgroundColor: autoMic ? colors.success : colors.textMuted },
                  ]}
                />
                <Text
                  style={[
                    styles.engineText,
                    { color: autoMic ? colors.success : colors.textMuted },
                  ]}
                >
                  {autoMic ? 'Auto Mic' : 'Manual'}
                </Text>
              </Pressable>
              {isOneMinuteMode ? (
                <View
                  style={[
                    styles.enginePill,
                    oneMinuteLeft <= 10 && { backgroundColor: colors.dangerLight },
                  ]}
                >
                  <Ionicons
                    name="timer-outline"
                    size={12}
                    color={oneMinuteLeft <= 10 ? colors.danger : colors.purple}
                  />
                  <Text
                    style={[
                      styles.engineText,
                      { color: oneMinuteLeft <= 10 ? colors.danger : colors.purple },
                    ]}
                  >
                    00:{String(oneMinuteLeft).padStart(2, '0')}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Quick Voice Agent Switcher */}
            {agents.length > 0 && onSwitchAgent && !showTranscript ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.agentRow}
                style={styles.agentScroll}
              >
                {agents.map((ag) => {
                  const active = ag.key === partner?.key;
                  return (
                    <Pressable
                      key={ag.key}
                      disabled={isThinking}
                      onPress={() => onSwitchAgent(ag.key)}
                      style={[styles.agentPill, active && styles.agentPillActive]}
                    >
                      <Ionicons
                        name={ag.icon}
                        size={12}
                        color={active ? '#FFFFFF' : ag.accent}
                      />
                      <Text style={[styles.agentPillText, active && styles.agentPillTextActive]}>
                        {ag.partner}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}

            {/* Center Orb Stage OR Transcript Drawer */}
            {showTranscript ? (
              <ScrollView
                ref={scrollRef}
                style={styles.transcriptArea}
                contentContainerStyle={styles.transcriptContent}
                onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
              >
                {chatHistory.length === 0 && prompt ? (
                  <View style={styles.captionCard}>
                    <Text style={styles.captionRole}>SCENARIO</Text>
                    <Text style={styles.captionText}>{prompt.prompt}</Text>
                  </View>
                ) : null}
                {chatHistory.map((msg, i) => {
                  const isUser = msg.role === 'user';
                  return (
                    <View
                      key={i}
                      style={[styles.txBubble, isUser ? styles.txUser : styles.txPartner]}
                    >
                      <Text style={[styles.txRole, isUser && { color: 'rgba(255,255,255,0.82)' }]}>
                        {isUser ? 'YOU' : partner?.partner?.toUpperCase()}
                      </Text>
                      <Text style={[styles.txBody, isUser && { color: colors.textOnPrimary }]}>
                        {msg.content}
                      </Text>
                    </View>
                  );
                })}
              </ScrollView>
            ) : (
              <View style={styles.stage}>
                {/* Animated Multi-Ring Gemini Live Orb with Waveform & Barge-In */}
                <Pressable
                  onPress={onToggleVoiceTurn}
                  disabled={isThinking}
                  style={styles.orbWrap}
                  accessibilityLabel={
                    isSpeaking
                      ? 'Interrupt agent and speak'
                      : isRecording
                        ? 'Stop speaking'
                        : 'Tap to speak'
                  }
                >
                  <Animated.View
                    style={[
                      styles.haloOuter,
                      { backgroundColor: theme.ring2, transform: [{ scale: pulse2 }] },
                    ]}
                  />
                  <Animated.View
                    style={[
                      styles.haloInner,
                      {
                        backgroundColor: theme.ring1,
                        transform: [{ scale: innerRingScale }],
                      },
                    ]}
                  />
                  <Animated.View
                    style={[
                      styles.orbCore,
                      { backgroundColor: theme.core, transform: [{ scale: coreScale }] },
                    ]}
                  >
                    <View style={styles.orbShine} />
                    {showWaveform ? (
                      <View style={styles.waveRow}>
                        {bars.map((val, idx) => (
                          <Animated.View
                            key={idx}
                            style={[
                              styles.waveBar,
                              {
                                height: idx === 2 ? 52 : idx === 1 || idx === 3 ? 42 : 30,
                                transform: [{ scaleY: val }],
                              },
                            ]}
                          />
                        ))}
                      </View>
                    ) : (
                      <Ionicons name={theme.icon} size={46} color="#FFFFFF" />
                    )}
                  </Animated.View>
                </Pressable>

                <Text style={styles.stateTitle}>{statusHeadline}</Text>
                <Text style={styles.stateHint}>
                  {orbState === 'listening'
                    ? autoMic
                      ? 'Speak naturally — pauses send automatically'
                      : 'Tap orb again when you finish your sentence'
                    : orbState === 'speaking'
                      ? 'Tap orb to interrupt, or wait for Auto Mic'
                      : autoMic
                        ? 'Hands-free AI Voice Agent is ready'
                        : partner?.role}
                </Text>

                {/* Live Subtitle Caption Card */}
                <View style={styles.captionCard}>
                  <View style={styles.captionHead}>
                    <Text style={styles.captionRole}>
                      {lastMessage
                        ? lastMessage.role === 'user'
                          ? 'YOU SAID'
                          : `${partner?.partner?.toUpperCase()} • AI AGENT`
                        : 'SCENARIO'}
                    </Text>
                    {lastMessage?.role === 'assistant' ? (
                      <Pressable onPress={onReplayLast} hitSlop={8}>
                        <Ionicons name="volume-high" size={16} color={colors.primary} />
                      </Pressable>
                    ) : null}
                  </View>
                  <Text style={styles.captionText} numberOfLines={4}>
                    {lastMessage?.content || prompt?.prompt || 'Tap the orb to start talking.'}
                  </Text>
                  {lastMessage?.tip ? (
                    <View style={styles.tipChip}>
                      <Ionicons name="bulb-outline" size={13} color={colors.accentDark} />
                      <Text style={styles.tipText}>{lastMessage.tip}</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            )}

            {/* Optional In-Call Text Reply Box */}
            {showKeyboard ? (
              <View style={styles.keyboardBar}>
                <TextInput
                  value={typedText}
                  onChangeText={setTypedText}
                  placeholder={`Type to ${partner?.partner || 'agent'}...`}
                  placeholderTextColor={colors.textMuted}
                  style={styles.keyboardInput}
                  onSubmitEditing={handleSubmitTyped}
                  returnKeyType="send"
                  autoFocus
                />
                <Pressable
                  onPress={handleSubmitTyped}
                  disabled={isThinking}
                  style={styles.keyboardSend}
                >
                  <Ionicons name="send" size={18} color="#FFFFFF" />
                </Pressable>
              </View>
            ) : null}

            {/* Floating Bottom Call Control Dock */}
            <View style={[styles.dockWrap, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
              <View style={styles.dock}>
                <Pressable
                  onPress={onToggleAutoSpeak}
                  style={[styles.dockBtn, !autoSpeak && styles.dockBtnMuted]}
                  accessibilityLabel="Toggle agent audio"
                >
                  <Ionicons
                    name={autoSpeak ? 'volume-high' : 'volume-mute'}
                    size={21}
                    color={autoSpeak ? colors.text : colors.danger}
                  />
                </Pressable>

                <Pressable
                  onPress={() => setShowKeyboard((prev) => !prev)}
                  style={[styles.dockBtn, showKeyboard && styles.dockBtnActive]}
                  accessibilityLabel="Type reply"
                >
                  <Ionicons
                    name="keypad-outline"
                    size={20}
                    color={showKeyboard ? '#FFFFFF' : colors.text}
                  />
                </Pressable>

                <Pressable
                  disabled={isThinking}
                  onPress={onToggleVoiceTurn}
                  style={[styles.dockMicBtn, isRecording && { backgroundColor: colors.danger }]}
                  accessibilityLabel={isRecording ? 'Stop and send voice' : 'Speak'}
                >
                  <Ionicons name={isRecording ? 'stop' : 'mic'} size={26} color="#FFFFFF" />
                </Pressable>

                <Pressable
                  onPress={onEndCall}
                  style={styles.endCallBtn}
                  accessibilityLabel="End live call and get feedback"
                >
                  <Ionicons name="call" size={20} color="#FFFFFF" style={styles.hangupIcon} />
                  <Text style={styles.endCallText}>End</Text>
                </Pressable>
              </View>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </ImageBackground>
    </Modal>
  );
};

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: colors.background },
  bgImage: { opacity: 0.72 },
  safe: { flex: 1 },
  flex: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  topIconBtn: {
    ...shadows.raisedSm,
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topIconActive: {
    backgroundColor: colors.primary,
  },
  topCenter: { alignItems: 'center', gap: 3 },
  liveChip: {
    ...shadows.raisedSm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  liveChipText: { fontSize: 11, fontWeight: '800', color: colors.text, letterSpacing: 0.6 },
  partnerHeading: { fontSize: 14, fontWeight: '800', color: colors.text },
  subChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  enginePill: {
    ...shadows.raisedSm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  engineText: { fontSize: 10, fontWeight: '800', color: colors.primaryDark },
  autoMicOnPill: { backgroundColor: colors.successLight },
  autoMicDot: { width: 6, height: 6, borderRadius: 3 },
  agentScroll: { flexGrow: 0, marginTop: spacing.sm },
  agentRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.lg,
    paddingVertical: 2,
  },
  agentPill: {
    ...shadows.raisedSm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  agentPillActive: {
    backgroundColor: colors.primary,
    borderBottomColor: colors.primaryDark,
  },
  agentPillText: { fontSize: 12, fontWeight: '700', color: colors.text },
  agentPillTextActive: { color: '#FFFFFF' },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  orbWrap: {
    width: 236,
    height: 236,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  haloOuter: {
    position: 'absolute',
    width: 208,
    height: 208,
    borderRadius: 104,
  },
  haloInner: {
    position: 'absolute',
    width: 162,
    height: 162,
    borderRadius: 81,
  },
  orbCore: {
    width: 124,
    height: 124,
    borderRadius: 62,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.65)',
    shadowColor: '#005EC4',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.34,
    shadowRadius: 20,
    elevation: 10,
    overflow: 'hidden',
  },
  orbShine: {
    position: 'absolute',
    top: 10,
    left: 22,
    right: 22,
    height: 26,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  waveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  waveBar: {
    width: 7,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  stateTitle: {
    ...typography.title,
    fontSize: 22,
    textAlign: 'center',
  },
  stateHint: {
    ...typography.caption,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: spacing.lg,
  },
  captionCard: {
    ...shadows.glass,
    width: '100%',
    borderRadius: radius.xl,
    padding: spacing.lg,
  },
  captionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  captionRole: { ...typography.label, fontSize: 10, color: colors.secondaryDark },
  captionText: {
    ...typography.body,
    fontSize: 15,
    lineHeight: 22,
    color: colors.text,
  },
  tipChip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 5,
    marginTop: spacing.sm,
    backgroundColor: colors.accentLight,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: radius.sm,
  },
  tipText: { flex: 1, fontSize: 11, fontWeight: '600', color: colors.text },
  transcriptArea: { flex: 1, marginTop: spacing.md },
  transcriptContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: spacing.sm },
  txBubble: { maxWidth: '88%', padding: spacing.md, borderRadius: radius.lg },
  txUser: { alignSelf: 'flex-end', backgroundColor: colors.primary, borderBottomRightRadius: 6 },
  txPartner: { ...shadows.raisedSm, alignSelf: 'flex-start', borderBottomLeftRadius: 6 },
  txRole: { fontSize: 9, fontWeight: '800', color: colors.textMuted, marginBottom: 3 },
  txBody: { fontSize: 14, lineHeight: 20, color: colors.text },
  keyboardBar: {
    ...shadows.glass,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  keyboardInput: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    minHeight: 38,
  },
  keyboardSend: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dockWrap: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
  },
  dock: {
    ...shadows.glass,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  dockBtn: {
    ...shadows.raisedSm,
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dockBtnMuted: { backgroundColor: colors.dangerLight },
  dockBtnActive: { backgroundColor: colors.primary },
  dockMicBtn: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.32,
    shadowRadius: 12,
    elevation: 7,
  },
  endCallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.danger,
    paddingHorizontal: spacing.md,
    height: 46,
    borderRadius: 23,
  },
  hangupIcon: { transform: [{ rotate: '135deg' }] },
  endCallText: { fontSize: 13, fontWeight: '800', color: '#FFFFFF' },
});

export default LiveVoiceCallModal;
