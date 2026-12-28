import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import AppButton from '../../../components/AppButton';
import AppCard from '../../../components/AppCard';
import LoadingView from '../../../components/LoadingView';
import ScreenContainer from '../../../components/ScreenContainer';
import { useAuth } from '../../../context/AuthContext';
import { useAudioFeedback } from '../../../hooks/useAudioFeedback';
import { useVoiceRecorder } from '../../../hooks/useVoiceRecorder';
import {
  fetchOnboardingQuestions,
  submitOnboardingAssessment,
} from '../../../services/api';
import { colors, radius, spacing, typography } from '../../../styles/theme';
import {
  capitalize,
  extractErrorMessage,
  formatGoalLabel,
  formatUserGroupLabel,
  getDeviceTimezone,
} from '../../../utils/formatters';

const USER_GROUPS = [
  { key: 'student', label: 'Student', defaultGoal: 'exams' },
  { key: 'job_seeker', label: 'Job Seeker', defaultGoal: 'interviews' },
  { key: 'working_professional', label: 'Working Professional', defaultGoal: 'workplace' },
  { key: 'general', label: 'English Beginner', defaultGoal: 'everyday' },
];

const GOALS = [
  { key: 'everyday', label: 'Everyday English' },
  { key: 'interviews', label: 'Job Interviews' },
  { key: 'workplace', label: 'Workplace Meetings' },
  { key: 'fluency', label: 'Speaking Fluency' },
  { key: 'exams', label: 'Exams' },
];

const DAILY_TARGETS = [
  { count: 5, minutes: 10 },
  { count: 10, minutes: 13 },
  { count: 15, minutes: 15 },
];

const LANGUAGES = ['English', 'Hindi', 'Tamil'];
const CONFIDENCE_OPTIONS = [
  { key: 'shy', label: 'Still building confidence' },
  { key: 'growing', label: 'Growing comfortable' },
  { key: 'confident', label: 'Confident speaker' },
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
          if (data.userGroups?.length) setUserGroups(data.userGroups);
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
      <ScreenContainer contentStyle={styles.resultContainer}>
        <AppCard style={styles.resultCard}>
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
              <Text style={styles.summaryLabel}>Vocabulary Score</Text>
              <Text style={styles.summaryValue}>
                {summary.vocabularyScore !== null && summary.vocabularyScore !== undefined
                  ? `${summary.vocabularyScore}%`
                  : 'Skipped'}
              </Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Speaking Pace</Text>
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

  return (
    <ScreenContainer>
      <Text style={styles.badge}>QUICK SETUP</Text>
      <Text style={styles.title}>Personalise your learning plan</Text>
      <Text style={styles.subtitle}>
        Set your profile, goal, and complete a short vocabulary + speaking check.
      </Text>

      <AppCard style={styles.card}>
        <Text style={styles.sectionTitle}>I am a...</Text>
        <View style={styles.chipWrap}>
          {userGroups.map((group) => (
            <Pressable
              key={group.key}
              onPress={() => {
                setUserGroup(group.key);
                if (group.defaultGoal) setLearningGoal(group.defaultGoal);
              }}
              style={[styles.chip, userGroup === group.key && styles.chipActive]}
            >
              <Text style={[styles.chipText, userGroup === group.key && styles.chipTextActive]}>
                {group.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.sectionTitle, styles.sectionGap]}>Learning Goal</Text>
        <View style={styles.chipWrap}>
          {GOALS.map((goal) => (
            <Pressable
              key={goal.key}
              onPress={() => setLearningGoal(goal.key)}
              style={[styles.chip, learningGoal === goal.key && styles.chipActive]}
            >
              <Text style={[styles.chipText, learningGoal === goal.key && styles.chipTextActive]}>
                {goal.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.sectionTitle, styles.sectionGap]}>Daily Word Target</Text>
        <View style={styles.chipWrap}>
          {DAILY_TARGETS.map((item) => (
            <Pressable
              key={item.count}
              onPress={() => setDailyWordTarget(item.count)}
              style={[styles.chip, dailyWordTarget === item.count && styles.chipActive]}
            >
              <Text
                style={[styles.chipText, dailyWordTarget === item.count && styles.chipTextActive]}
              >
                {item.count} words/day (~{item.minutes} min)
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.habitNote}>
          Goal: Build vocabulary and speak clearly in just 10–15 minutes a day (words, audio,
          flashcards, articulation drill, quiz, and a 1-minute talk).
        </Text>

        <Text style={[styles.sectionTitle, styles.sectionGap]}>Explanation Language</Text>
        <View style={styles.chipWrap}>
          {LANGUAGES.map((lang) => (
            <Pressable
              key={lang}
              onPress={() => setPreferredLanguage(lang)}
              style={[styles.chip, preferredLanguage === lang && styles.chipActive]}
            >
              <Text style={[styles.chipText, preferredLanguage === lang && styles.chipTextActive]}>
                {lang}
              </Text>
            </Pressable>
          ))}
        </View>
      </AppCard>

      {questions.map((question, index) => (
        <AppCard key={question.id} style={styles.card}>
          <Text style={styles.questionLabel}>QUESTION {index + 1}</Text>
          <Text style={styles.questionPrompt}>{question.prompt}</Text>
          {question.options.map((option) => {
            const selected = answers[question.id] === option;
            return (
              <Pressable
                key={option}
                onPress={() => setAnswers((prev) => ({ ...prev, [question.id]: option }))}
                style={[styles.option, selected && styles.optionSelected]}
              >
                <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                  {option}
                </Text>
              </Pressable>
            );
          })}
        </AppCard>
      ))}

      {speakingPrompt ? (
        <AppCard style={styles.card}>
          <Text style={styles.questionLabel}>SPEAKING TEST</Text>
          <Text style={styles.questionPrompt}>“{speakingPrompt.sentence}”</Text>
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
              variant={isRecording ? 'danger' : 'secondary'}
              onPress={handleToggleSpeakingCheck}
              style={styles.audioBtn}
            />
            {recordingUri ? (
              <AppButton
                title={isPlaying ? 'Playing' : 'Replay'}
                variant="outline"
                onPress={playRecording}
                style={styles.replayBtn}
              />
            ) : null}
          </View>

          {speakingResult?.pace ? (
            <View style={styles.paceBox}>
              <Text style={styles.paceText}>
                Estimated pace: {speakingResult.pace.wpm} WPM • {speakingResult.pace.label}
              </Text>
            </View>
          ) : null}

          <Text style={[styles.sectionTitle, styles.sectionGap]}>How confident did you feel?</Text>
          <View style={styles.chipWrap}>
            {CONFIDENCE_OPTIONS.map((item) => (
              <Pressable
                key={item.key}
                onPress={() => setSpeakingConfidence(item.key)}
                style={[styles.chip, speakingConfidence === item.key && styles.chipActive]}
              >
                <Text
                  style={[
                    styles.chipText,
                    speakingConfidence === item.key && styles.chipTextActive,
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </AppCard>
      ) : null}

      <AppButton title="See My Starting Level" onPress={handleSubmit} loading={submitting} />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  badge: { ...typography.label, color: colors.secondary, marginBottom: spacing.xs },
  title: { ...typography.title, marginBottom: spacing.xs },
  subtitle: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.lg },
  card: { marginBottom: spacing.lg },
  sectionTitle: { ...typography.subheading, marginBottom: spacing.sm },
  sectionGap: { marginTop: spacing.lg },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  chipText: { fontSize: 13, fontWeight: '500', color: colors.textSecondary },
  chipTextActive: { color: colors.primary, fontWeight: '700' },
  questionLabel: { ...typography.label, marginBottom: spacing.xs },
  questionPrompt: { ...typography.subheading, marginBottom: spacing.sm },
  helper: { ...typography.caption, marginBottom: spacing.md },
  habitNote: {
    ...typography.caption,
    marginTop: spacing.sm,
    color: colors.secondary,
    fontWeight: '500',
  },
  audioActions: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  audioBtn: { flex: 1, minHeight: 40, paddingHorizontal: spacing.sm },
  replayBtn: { minHeight: 40, paddingHorizontal: spacing.md },
  paceBox: {
    backgroundColor: colors.secondaryLight,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.xs,
  },
  paceText: { ...typography.caption, color: colors.text, fontWeight: '600' },
  option: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
    backgroundColor: colors.surface,
  },
  optionSelected: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  optionText: { ...typography.body, fontSize: 14 },
  optionTextSelected: { color: colors.primary, fontWeight: '600' },
  resultContainer: { flexGrow: 1, justifyContent: 'center' },
  resultCard: { alignItems: 'center', padding: spacing.xxl },
  resultLevel: { fontSize: 36, fontWeight: '700', color: colors.primary, marginVertical: spacing.xs },
  resultReason: { ...typography.body, textAlign: 'center', color: colors.textSecondary },
  summaryGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: spacing.xl,
    marginBottom: spacing.xl,
    gap: spacing.sm,
  },
  summaryItem: {
    width: '48%',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  summaryLabel: { ...typography.label, fontSize: 10 },
  summaryValue: { ...typography.subheading, marginTop: 2 },
  startPlanBtn: { width: '100%' },
});

export default OnboardingScreen;
