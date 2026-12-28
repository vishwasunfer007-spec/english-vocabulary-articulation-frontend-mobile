import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import AppButton from '../../../components/AppButton';
import AppCard from '../../../components/AppCard';
import LoadingView from '../../../components/LoadingView';
import ScreenContainer from '../../../components/ScreenContainer';
import { useAudioFeedback } from '../../../hooks/useAudioFeedback';
import { useVoiceRecorder } from '../../../hooks/useVoiceRecorder';
import {
  completeArticulationDrill,
  fetchArticulationDrills,
  fetchArticulationHistory,
  transcribeRecording,
} from '../../../services/api';
import { colors, radius, spacing, typography } from '../../../styles/theme';
import { extractErrorMessage } from '../../../utils/formatters';

const ArticulationScreen = ({ navigation }) => {
  const [drills, setDrills] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analyzingId, setAnalyzingId] = useState(null);
  const [activeDrillId, setActiveDrillId] = useState(null);
  const [drillResults, setDrillResults] = useState({});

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
      const [drillData, historyData] = await Promise.all([
        fetchArticulationDrills(),
        fetchArticulationHistory().catch(() => []),
      ]);
      setDrills(drillData);
      setHistory(historyData);
    } catch (error) {
      Alert.alert('Could not load drills', extractErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleRecord = async (drill) => {
    if (isRecording && activeDrillId === drill.id) {
      const result = await stopRecording();
      const wordCount = drill.sentence.trim().split(/\s+/).filter(Boolean).length;
      const localPace = estimatePace(wordCount, result.durationSeconds);

      setAnalyzingId(drill.id);
      let transcript = '';
      if (result.uri) {
        try {
          const stt = await transcribeRecording({ uri: result.uri });
          transcript = stt?.transcript || '';
        } catch {
          // Optional: Google STT activates once GOOGLE_STT_API_KEY is configured on backend.
        }
      }

      try {
        const saved = await completeArticulationDrill(drill.id, {
          durationSeconds: Math.max(1, result.durationSeconds || 1),
          wpm: localPace?.wpm || null,
          transcript,
        });
        setDrillResults((prev) => ({
          ...prev,
          [drill.id]: {
            durationSeconds: result.durationSeconds,
            uri: result.uri,
            feedback: saved.feedback,
          },
        }));
        setHistory(await fetchArticulationHistory().catch(() => history));
      } catch {
        setDrillResults((prev) => ({
          ...prev,
          [drill.id]: {
            durationSeconds: result.durationSeconds,
            uri: result.uri,
            feedback: {
              pace: {
                wpm: localPace?.wpm || 0,
                message: localPace?.label || 'Pace estimated locally.',
              },
              stress: { guide: drill.stressGuide, tip: drill.tip },
              pronunciation: {
                note: 'Reconnect to backend to save this attempt and sync progress.',
              },
            },
          },
        }));
      } finally {
        setAnalyzingId(null);
      }
      return;
    }

    setActiveDrillId(drill.id);
    await startRecording();
  };

  if (loading) return <LoadingView message="Loading articulation drills..." />;

  return (
    <ScreenContainer>
      <Text style={styles.title}>Articulation & Clarity Drills</Text>
      <Text style={styles.subtitle}>
        Record yourself reading each sentence to get structured feedback on pace, stress, and
        pronunciation clarity.
      </Text>

      {drills.map((drill) => {
        const recordingThis = isRecording && activeDrillId === drill.id;
        const result = drillResults[drill.id];
        const feedback = result?.feedback;

        return (
          <AppCard key={drill.id} style={styles.card}>
            <View style={styles.header}>
              <Text style={styles.badge}>{drill.level.toUpperCase()}</Text>
              <Text style={styles.focus}>{drill.focus}</Text>
            </View>
            <Text style={styles.drillTitle}>{drill.title}</Text>
            <Text style={styles.sentence}>“{drill.sentence}”</Text>

            {drill.stressGuide ? (
              <View style={styles.stressBox}>
                <Text style={styles.stressLabel}>STRESS GUIDE</Text>
                <Text style={styles.stressText}>{drill.stressGuide}</Text>
              </View>
            ) : null}

            <Text style={styles.tip}>Tip: {drill.tip}</Text>

            <View style={styles.actions}>
              <AppButton
                title="Listen Slowly"
                variant="outline"
                onPress={() => playPronunciation(drill.sentence, 0.72)}
                style={styles.btn}
              />
              <AppButton
                title="Normal Pace"
                onPress={() => playPronunciation(drill.sentence, 0.94)}
                style={styles.btn}
              />
            </View>

            <View style={styles.recordRow}>
              <AppButton
                title={recordingThis ? `Stop (${durationSeconds}s)` : 'Record My Voice'}
                variant={recordingThis ? 'danger' : 'secondary'}
                loading={analyzingId === drill.id}
                onPress={() => handleToggleRecord(drill)}
                style={styles.btn}
              />
              {result?.uri && recordingUri === result.uri ? (
                <AppButton
                  title={isPlaying ? 'Playing...' : 'Replay'}
                  variant="outline"
                  onPress={playRecording}
                  style={styles.replayBtn}
                />
              ) : null}
            </View>

            {feedback ? (
              <View style={styles.feedbackBox}>
                <Text style={styles.feedbackHeader}>ARTICULATION FEEDBACK</Text>

                {feedback.pace ? (
                  <View style={styles.pillar}>
                    <Text style={styles.pillarTitle}>
                      Pace • {feedback.pace.wpm} WPM ({result.durationSeconds}s)
                    </Text>
                    <Text style={styles.pillarText}>{feedback.pace.message}</Text>
                  </View>
                ) : null}

                {feedback.stress ? (
                  <View style={styles.pillar}>
                    <Text style={styles.pillarTitle}>Stress</Text>
                    <Text style={styles.pillarText}>{feedback.stress.tip}</Text>
                  </View>
                ) : null}

                {feedback.pronunciation ? (
                  <View style={styles.pillar}>
                    <Text style={styles.pillarTitle}>
                      Pronunciation
                      {typeof feedback.pronunciation.matchRate === 'number'
                        ? ` • ${feedback.pronunciation.matchRate}% word match`
                        : ''}
                    </Text>
                    {feedback.pronunciation.missedWords?.length ? (
                      <Text style={styles.missedWords}>
                        Review: {feedback.pronunciation.missedWords.join(', ')}
                      </Text>
                    ) : null}
                    <Text style={styles.pillarNote}>
                      {feedback.pronunciation.note || feedback.pronunciation.tip}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}
          </AppCard>
        );
      })}

      {history.length > 0 ? (
        <AppCard style={styles.card}>
          <Text style={styles.feedbackHeader}>RECENT DRILL ATTEMPTS</Text>
          {history.slice(0, 5).map((item) => (
            <View key={item._id} style={styles.historyRow}>
              <View style={styles.historyMeta}>
                <Text style={styles.historyTitle}>{item.drillTitle}</Text>
                <Text style={styles.focus}>
                  {new Date(item.createdAt).toLocaleDateString()} • {item.durationSeconds}s
                </Text>
              </View>
              <Text style={styles.wpmPill}>
                {item.wpm ? `${item.wpm} WPM` : item.paceStatus}
              </Text>
            </View>
          ))}
        </AppCard>
      ) : null}

      <AppButton
        title="Go to Speaking Practice"
        variant="secondary"
        onPress={() => navigation.navigate('Speaking')}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  title: { ...typography.title, marginBottom: spacing.xs },
  subtitle: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.lg },
  card: { marginBottom: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  focus: { ...typography.caption },
  drillTitle: { ...typography.heading, marginTop: spacing.sm },
  sentence: { ...typography.body, fontStyle: 'italic', marginTop: spacing.sm },
  stressBox: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginTop: spacing.sm,
  },
  stressLabel: { ...typography.label, fontSize: 10, color: colors.primary },
  stressText: { ...typography.caption, color: colors.text, fontWeight: '600', marginTop: 2 },
  tip: { ...typography.caption, marginTop: spacing.sm, color: colors.secondary },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  recordRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  btn: { flex: 1, minHeight: 42 },
  replayBtn: { minHeight: 42, paddingHorizontal: spacing.lg },
  feedbackBox: {
    marginTop: spacing.md,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  feedbackHeader: { ...typography.label, color: colors.primary, marginBottom: spacing.xs },
  pillar: { marginTop: spacing.xs },
  pillarTitle: { ...typography.subheading, fontSize: 13, color: colors.text },
  pillarText: { ...typography.caption, color: colors.textSecondary },
  missedWords: { ...typography.caption, color: colors.danger, fontWeight: '600' },
  pillarNote: { ...typography.caption, fontSize: 11, color: colors.textMuted, marginTop: 2 },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  historyMeta: { flex: 1 },
  historyTitle: { ...typography.subheading, fontSize: 14 },
  wpmPill: {
    backgroundColor: colors.secondaryLight,
    color: colors.secondary,
    fontWeight: '700',
    fontSize: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
});

export default ArticulationScreen;
