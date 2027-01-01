import React, { useEffect, useState } from 'react';
import { Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppButton from '../../../components/AppButton';
import AppCard from '../../../components/AppCard';
import LoadingView from '../../../components/LoadingView';
import ProgressBar from '../../../components/ProgressBar';
import ScreenContainer from '../../../components/ScreenContainer';
import { useAuth } from '../../../context/AuthContext';
import { useAudioFeedback } from '../../../hooks/useAudioFeedback';
import { useVoiceRecorder } from '../../../hooks/useVoiceRecorder';
import {
  fetchOnboardingQuestions,
  submitOnboardingAssessment,
} from '../../../services/api';
import { colors, radius, shadows, spacing, typography } from '../../../styles/theme';
import {
  capitalize,
  extractErrorMessage,
  formatGoalLabel,
  formatUserGroupLabel,
  getDeviceTimezone,
} from '../../../utils/formatters';

const APP_LOGO = require('../../../../assets/applogo.png');

const USER_GROUPS = [
  { key: 'student', label: 'Student', icon: 'school-outline', defaultGoal: 'exams' },
  { key: 'job_seeker', label: 'Job Seeker', icon: 'briefcase-outline', defaultGoal: 'interviews' },
  { key: 'working_professional', label: 'Professional', icon: 'business-outline', defaultGoal: 'workplace' },
  { key: 'general', label: 'Beginner', icon: 'leaf-outline', defaultGoal: 'everyday' },
];

const GROUP_ICON_MAP = {
  student: 'school-outline',
  job_seeker: 'briefcase-outline',
  working_professional: 'business-outline',
  general: 'leaf-outline',
};

const GOALS = [
  { key: 'everyday', label: 'Everyday English', icon: 'chatbubbles-outline' },
  { key: 'interviews', label: 'Job Interviews', icon: 'mic-outline' },
  { key: 'workplace', label: 'Work Meetings', icon: 'people-outline' },
  { key: 'fluency', label: 'Speaking Fluency', icon: 'sparkles-outline' },
  { key: 'exams', label: 'Exams', icon: 'ribbon-outline' },
];

const DAILY_TARGETS = [
  { count: 5, minutes: 10, tag: 'Light' },
  { count: 10, minutes: 13, tag: 'Best' },
  { count: 15, minutes: 15, tag: 'Fast' },
];

const LANGUAGES = ['English', 'Hindi', 'Tamil'];
const CONFIDENCE_OPTIONS = [
  { key: 'shy', label: 'Building' },
  { key: 'growing', label: 'Comfortable' },
  { key: 'confident', label: 'Confident' },
];

const OnboardingScreen = () => {
  const { user, setUser } = useAuth();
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

  const [questions, setQuestions] = useState([]);
  const [userGroups, setUserGroups] = useState(USER_GROUPS);
  const [userGroup, setUserGroup] = useState(user?.userGroup || 'student');
  const [speakingPrompt, setSpeakingPrompt] = useState(null);
  const [speakingConfidence, setSpeakingConfidence] = useState('growing');
  const [speakingResult, setSpeakingResult] = useState(null);
  const [answers, setAnswers] = useState({});
  const [learningGoal, setLearningGoal] = useState('everyday');
  const [dailyWordTarget, setDailyWordTarget] = useState(10);
  const [preferredLanguage, setPreferredLanguage] = useState(user?.preferredLanguage || 'English');
  const [placementResult, setPlacementResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchOnboardingQuestions();
        if (Array.isArray(data)) {
          setQuestions(data);
        } else {
          setQuestions(data.questions || []);
          setSpeakingPrompt(data.speakingPrompt || null);
          if (data.userGroups?.length) {
            setUserGroups(
              data.userGroups.map((g) => ({
                ...g,
                icon: GROUP_ICON_MAP[g.key] || 'person-outline',
              }))
            );
          }
        }
      } catch (error) {
        Alert.alert('Could not load assessment', extractErrorMessage(error));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleToggleSpeakingCheck = async () => {
    if (isRecording) {
      const result = await stopRecording();
      const sentence = speakingPrompt?.sentence || '';
      const wordCount = sentence.trim().split(/\s+/).filter(Boolean).length;
      const pace = estimatePace(wordCount, result.durationSeconds);
      setSpeakingResult({
        durationSeconds: result.durationSeconds,
        pace,
      });
      return;
    }
    await startRecording();
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const formattedAnswers = Object.entries(answers).map(([questionId, selectedOption]) => ({
        questionId,
        selectedOption,
      }));
      const payload = {
        userGroup,
        preferredLanguage,
        learningGoal,
        dailyWordTarget,
        speakingConfidence,
        timezone: getDeviceTimezone(),
        answers: formattedAnswers,
      };
      if (speakingResult?.durationSeconds) {
        payload.speakingDurationSeconds = speakingResult.durationSeconds;
      }
      if (speakingResult?.pace?.wpm) {
        payload.speakingWpm = speakingResult.pace.wpm;
      }

      const result = await submitOnboardingAssessment(payload);
      setPlacementResult(result);
    } catch (error) {
      Alert.alert('Could not save onboarding', extractErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingView message="Preparing your quick placement check..." />;
  }

  if (placementResult) {
    const summary = placementResult.placementSummary || {};
    return (
      <ScreenContainer edges={['top']} contentStyle={styles.resultContainer}>
        <AppCard style={styles.resultCard}>
          <View style={styles.resultIconWrap}>
            <Ionicons name="trophy" size={34} color={colors.accent} />
          </View>
          <Text style={styles.badge}>YOUR PERSONALIZED PLAN</Text>
          <Text style={styles.resultLevel}>
            {capitalize(placementResult.recommendedLevel || 'beginner')}
          </Text>
          <Text style={styles.resultReason}>
            {summary.reason || 'Your starting plan is ready.'}
          </Text>

          <View style={styles.summaryGrid}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Profile</Text>
              <Text style={styles.summaryValue}>{formatUserGroupLabel(userGroup)}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Goal</Text>
              <Text style={styles.summaryValue}>{formatGoalLabel(learningGoal)}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Vocab Score</Text>
              <Text style={styles.summaryValue}>
                {summary.vocabularyScore !== null && summary.vocabularyScore !== undefined
                  ? `${summary.vocabularyScore}%`
                  : 'Skipped'}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Speaking</Text>
              <Text style={styles.summaryValue}>
                {summary.speakingWpm ? `${summary.speakingWpm} WPM` : capitalize(speakingConfidence)}
              </Text>
            </View>
          </View>

          <AppButton
            title={`Start My ${dailyWordTarget} Words/Day Plan`}
            onPress={() => setUser(placementResult.user)}
            style={styles.startPlanBtn}
          />
        </AppCard>
      </ScreenContainer>
    );
  }

  const totalSteps = questions.length + 2;
  const completedSteps =
    1 + Object.keys(answers).length + (speakingResult ? 1 : 0);

  return (
    <ScreenContainer edges={['top']}>
      {/* Brand Header */}
      <View style={styles.brandRow}>
        <View style={styles.brandLogoFrame}>
          <Image source={APP_LOGO} style={styles.brandLogo} resizeMode="cover" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.brandName}>English Vocabulary & Articulation</Text>
          <Text style={styles.brandSub}>Personalised 10–15 min daily plan</Text>
        </View>
      </View>

      {/* Top Progress Strip */}
      <View style={styles.topHeader}>
        <View style={styles.stepPill}>
          <Text style={styles.badge}>QUICK SETUP</Text>
        </View>
        <Text style={styles.stepCounter}>
          {Math.min(completedSteps, totalSteps)} / {totalSteps}
        </Text>
      </View>
      <ProgressBar
        progress={completedSteps / Math.max(1, totalSteps)}
        color={colors.primary}
        height={10}
        style={styles.topProgress}
      />

      <Text style={styles.title}>Personalise your learning plan</Text>
      <Text style={styles.subtitle}>
        Choose your profile, daily pace, and complete a short vocabulary + speaking check.
      </Text>

      {/* Profile / Goal / Target / Language Card */}
      <AppCard style={styles.card}>
        <Text style={styles.sectionTitle}>I am a...</Text>
        <View style={styles.grid2}>
          {userGroups.map((group) => {
            const active = userGroup === group.key;
            return (
              <Pressable
                key={group.key}
                onPress={() => {
                  setUserGroup(group.key);
                  if (group.defaultGoal) setLearningGoal(group.defaultGoal);
                }}
                style={[styles.tile2, active && styles.tileActive]}
              >
                <View style={[styles.tileIcon, active && styles.tileIconActive]}>
                  <Ionicons
                    name={group.icon || 'person-outline'}
                    size={18}
                    color={active ? colors.textOnPrimary : colors.primary}
                  />
                </View>
                <Text style={[styles.tileText, active && styles.tileTextActive]} numberOfLines={1}>
                  {group.label === 'Working Professional'
                    ? 'Professional'
                    : group.label === 'English Beginner'
                      ? 'Beginner'
                      : group.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.sectionTitle, styles.sectionGap]}>Learning Goal</Text>
        <View style={styles.chipWrap}>
          {GOALS.map((goal) => {
            const active = learningGoal === goal.key;
            return (
              <Pressable
                key={goal.key}
                onPress={() => setLearningGoal(goal.key)}
                style={[styles.neuChip, active && styles.neuChipActive]}
              >
                <Ionicons
                  name={goal.icon}
                  size={15}
                  color={active ? colors.textOnPrimary : colors.textSecondary}
                />
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {goal.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.sectionTitle, styles.sectionGap]}>Daily Word Target</Text>
        <View style={styles.grid3}>
          {DAILY_TARGETS.map((item) => {
            const active = dailyWordTarget === item.count;
            return (
              <Pressable
                key={item.count}
                onPress={() => setDailyWordTarget(item.count)}
                style={[styles.targetTile, active && styles.tileActive]}
              >
                <Text style={[styles.targetTag, active && { color: colors.primaryLight }]}>
                  {item.tag}
                </Text>
                <Text style={[styles.targetCount, active && styles.tileTextActive]}>
                  {item.count}
                </Text>
                <Text style={[styles.targetSub, active && { color: 'rgba(255,255,255,0.9)' }]}>
                  ~{item.minutes} min
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.habitWell}>
          <Ionicons name="time-outline" size={16} color={colors.primary} />
          <Text style={styles.habitNote}>
            10–15 min/day routine: words, audio, flashcards, articulation drill, quiz & 1-min talk.
          </Text>
        </View>

        <Text style={[styles.sectionTitle, styles.sectionGap]}>Explanation Language</Text>
        <View style={styles.grid3}>
          {LANGUAGES.map((lang) => {
            const active = preferredLanguage === lang;
            return (
              <Pressable
                key={lang}
                onPress={() => setPreferredLanguage(lang)}
                style={[styles.langTile, active && styles.tileActive]}
              >
                <Text style={[styles.tileText, active && styles.tileTextActive]}>{lang}</Text>
              </Pressable>
            );
          })}
        </View>
      </AppCard>

      {/* Vocabulary Placement Questions */}
      {questions.map((question, index) => (
        <AppCard key={question.id} style={styles.card}>
          <View style={styles.qHeader}>
            <Text style={styles.questionLabel}>QUESTION {index + 1}</Text>
            {answers[question.id] ? (
              <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
            ) : null}
          </View>
          <Text style={styles.questionPrompt}>{question.prompt}</Text>
          {question.options.map((option) => {
            const selected = answers[question.id] === option;
            return (
              <Pressable
                key={option}
                onPress={() => setAnswers((prev) => ({ ...prev, [question.id]: option }))}
                style={[styles.option, selected && styles.optionSelected]}
              >
                <View style={[styles.radioDot, selected && styles.radioDotActive]} />
                <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                  {option}
                </Text>
              </Pressable>
            );
          })}
        </AppCard>
      ))}

      {/* Speaking Self-Check */}
      {speakingPrompt ? (
        <AppCard style={styles.card}>
          <Text style={styles.questionLabel}>SPEAKING TEST</Text>
          <View style={styles.sentenceWell}>
            <Text style={styles.speakingSentence}>“{speakingPrompt.sentence}”</Text>
          </View>
          <Text style={styles.helper}>{speakingPrompt.instruction}</Text>

          <View style={styles.audioActions}>
            <AppButton
              title="Listen"
              variant="outline"
              onPress={() => playPronunciation(speakingPrompt.sentence, 0.88)}
              style={styles.audioBtn}
            />
            <AppButton
              title={isRecording ? `Stop (${durationSeconds}s)` : 'Record Voice'}
              variant={isRecording ? 'danger' : 'primary'}
              onPress={handleToggleSpeakingCheck}
              style={styles.audioBtn}
            />
          </View>

          {recordingUri ? (
            <AppButton
              title={isPlaying ? 'Playing...' : 'Replay My Recording'}
              variant="outline"
              onPress={playRecording}
              style={{ marginBottom: spacing.sm }}
            />
          ) : null}

          {speakingResult?.pace ? (
            <View style={styles.paceWell}>
              <Text style={styles.paceText}>
                Pace: {speakingResult.pace.wpm} WPM • {speakingResult.pace.label}
              </Text>
            </View>
          ) : null}

          <Text style={[styles.sectionTitle, styles.sectionGap]}>How confident did you feel?</Text>
          <View style={styles.grid3}>
            {CONFIDENCE_OPTIONS.map((item) => {
              const active = speakingConfidence === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => setSpeakingConfidence(item.key)}
                  style={[styles.langTile, active && styles.tileActive]}
                >
                  <Text style={[styles.confText, active && styles.tileTextActive]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </AppCard>
      ) : null}

      <AppButton
        title="See My Starting Level"
        onPress={handleSubmit}
        loading={submitting}
        style={styles.submitBtn}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  brandLogoFrame: {
    ...shadows.raisedSm,
    width: 44,
    height: 44,
    borderRadius: 14,
    padding: 2,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  brandLogo: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  brandName: {
    ...typography.subheading,
    fontSize: 15,
    color: colors.text,
  },
  brandSub: {
    ...typography.caption,
    fontSize: 12,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  stepPill: {
    ...shadows.raisedSm,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  badge: { ...typography.label, fontSize: 10, color: colors.primary },
  stepCounter: { ...typography.subheading, fontSize: 13, color: colors.textSecondary },
  topProgress: { marginBottom: spacing.lg, marginTop: spacing.xs },
  title: { ...typography.title, fontSize: 24, marginBottom: 4 },
  subtitle: { ...typography.body, fontSize: 14, color: colors.textSecondary, marginBottom: spacing.lg },
  card: { marginBottom: spacing.lg },
  sectionTitle: { ...typography.subheading, fontSize: 15, marginBottom: spacing.sm },
  sectionGap: { marginTop: spacing.lg },
  grid2: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.sm,
  },
  tile2: {
    ...shadows.raisedSm,
    width: '48.2%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  tileIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileIconActive: {
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  grid3: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  targetTile: {
    ...shadows.raisedSm,
    flex: 1,
    alignItems: 'center',
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  targetTag: { fontSize: 10, fontWeight: '800', color: colors.textMuted, textTransform: 'uppercase' },
  targetCount: { fontSize: 22, fontWeight: '800', color: colors.text, marginVertical: 2 },
  targetSub: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  langTile: {
    ...shadows.raisedSm,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  tileActive: {
    backgroundColor: colors.primary,
    borderTopColor: 'rgba(255,255,255,0.45)',
    borderLeftColor: 'rgba(255,255,255,0.35)',
    borderRightColor: colors.primaryDark,
    borderBottomColor: colors.primaryDark,
    shadowColor: colors.primaryDark,
  },
  tileText: { fontSize: 13, fontWeight: '700', color: colors.text },
  confText: { fontSize: 12, fontWeight: '700', color: colors.text },
  tileTextActive: { color: colors.textOnPrimary },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  neuChip: {
    ...shadows.raisedSm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.pill,
  },
  neuChipActive: {
    backgroundColor: colors.primary,
    borderTopColor: 'rgba(255,255,255,0.45)',
    borderLeftColor: 'rgba(255,255,255,0.35)',
    borderRightColor: colors.primaryDark,
    borderBottomColor: colors.primaryDark,
    shadowColor: colors.primaryDark,
  },
  chipText: { fontSize: 13, fontWeight: '700', color: colors.text },
  chipTextActive: { color: colors.textOnPrimary },
  habitWell: {
    ...shadows.inset,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  habitNote: {
    ...typography.caption,
    fontSize: 12,
    flex: 1,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  qHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  questionLabel: { ...typography.label, fontSize: 11, color: colors.primary },
  questionPrompt: { ...typography.subheading, fontSize: 16, marginBottom: spacing.md },
  option: {
    ...shadows.raisedSm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
  },
  optionSelected: {
    backgroundColor: colors.primary,
    borderTopColor: 'rgba(255,255,255,0.45)',
    borderLeftColor: 'rgba(255,255,255,0.35)',
    borderRightColor: colors.primaryDark,
    borderBottomColor: colors.primaryDark,
    shadowColor: colors.primaryDark,
  },
  radioDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.borderDark,
    backgroundColor: colors.surfaceAlt,
  },
  radioDotActive: {
    borderColor: colors.textOnPrimary,
    backgroundColor: colors.accent,
  },
  optionText: { ...typography.body, fontSize: 14, fontWeight: '600', flex: 1 },
  optionTextSelected: { color: colors.textOnPrimary, fontWeight: '700' },
  sentenceWell: {
    ...shadows.inset,
    borderRadius: radius.md,
    padding: spacing.md,
    marginVertical: spacing.sm,
  },
  speakingSentence: { ...typography.subheading, fontSize: 15, lineHeight: 22 },
  helper: { ...typography.caption, marginBottom: spacing.md },
  audioActions: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  audioBtn: { flex: 1, minHeight: 44, paddingHorizontal: spacing.sm },
  paceWell: {
    ...shadows.inset,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.xs,
  },
  paceText: { ...typography.caption, color: colors.primaryDark, fontWeight: '700' },
  submitBtn: { marginBottom: spacing.xl },
  resultContainer: { flexGrow: 1, justifyContent: 'center' },
  resultCard: { alignItems: 'center', padding: spacing.xxl },
  resultIconWrap: {
    ...shadows.raisedSm,
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  resultLevel: { fontSize: 34, fontWeight: '800', color: colors.primary, marginVertical: spacing.xs },
  resultReason: { ...typography.body, textAlign: 'center', color: colors.textSecondary },
  summaryGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: spacing.xl,
    marginBottom: spacing.xl,
    rowGap: spacing.sm,
  },
  summaryItem: {
    ...shadows.inset,
    width: '48.2%',
    borderRadius: radius.md,
    padding: spacing.md,
  },
  summaryLabel: { ...typography.label, fontSize: 10 },
  summaryValue: { ...typography.subheading, fontSize: 14, marginTop: 2 },
  startPlanBtn: { width: '100%' },
});

export default OnboardingScreen;
