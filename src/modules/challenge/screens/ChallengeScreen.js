import React, { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AppButton from '../../../components/AppButton';
import AppCard from '../../../components/AppCard';
import EmptyState from '../../../components/EmptyState';
import LoadingView from '../../../components/LoadingView';
import ProgressBar from '../../../components/ProgressBar';
import ScreenContainer from '../../../components/ScreenContainer';
import {
  completeChallengeDay,
  fetchChallenges,
  joinChallenge,
} from '../../../services/api';
import { colors, radius, spacing, typography } from '../../../styles/theme';
import { extractErrorMessage } from '../../../utils/formatters';

const ChallengeScreen = () => {
  const [challenges, setChallenges] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadChallenges = useCallback(async () => {
    try {
      const data = await fetchChallenges();
      setChallenges(data);
      setSelectedId((prev) => prev || data[0]?._id || null);
    } catch (error) {
      Alert.alert('Could not load challenges', extractErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadChallenges();
    }, [loadChallenges])
  );

  const handleJoin = async (challengeId) => {
    setBusy(true);
    try {
      await joinChallenge(challengeId);
      await loadChallenges();
    } catch (error) {
      Alert.alert('Could not join challenge', extractErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteDay = async (challengeId, dayNumber) => {
    setBusy(true);
    try {
      await completeChallengeDay(challengeId, dayNumber);
      await loadChallenges();
    } catch (error) {
      Alert.alert('Could not update day', extractErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingView message="Loading challenges..." />;

  const challenge = challenges.find((c) => c._id === selectedId) || challenges[0];
  if (!challenge) {
    return (
      <EmptyState
        title="No active challenges"
        message="Run the backend seed script to add the weekly and 30-day learning challenges."
        actionLabel="Reload"
        onAction={loadChallenges}
      />
    );
  }

  const completedDays = challenge.userProgress?.completedDays || [];
  const joined = Boolean(challenge.userProgress);
  const progressRatio = completedDays.length / Math.max(1, challenge.durationDays);
  const isCompleted = completedDays.length >= challenge.durationDays;
  const milestones = [25, 50, 75, 100];

  return (
    <ScreenContainer>
      {challenges.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.switcher}
        >
          {challenges.map((item) => {
            const active = item._id === challenge._id;
            return (
              <Pressable
                key={item._id}
                onPress={() => setSelectedId(item._id)}
                style={[styles.tabChip, active && styles.tabChipActive]}
              >
                <Text style={[styles.tabChipText, active && styles.tabChipTextActive]}>
                  {item.durationDays === 7 ? 'Weekly (7d)' : `${item.durationDays}-Day`} •{' '}
                  {item.title.split(' ').slice(1, 3).join(' ')}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <AppCard style={styles.hero}>
        <Text style={styles.badge}>
          {challenge.durationDays === 7 ? 'WEEKLY CHALLENGE' : `${challenge.durationDays}-DAY CHALLENGE`}
        </Text>
        <Text style={styles.title}>{challenge.title}</Text>
        <Text style={styles.description}>{challenge.description}</Text>

        <ProgressBar
          progress={progressRatio}
          color={isCompleted ? colors.success : colors.secondary}
          style={styles.bar}
        />
        <Text style={styles.progressText}>
          {isCompleted
            ? 'Challenge completed! Amazing consistency!'
            : `${completedDays.length} / ${challenge.durationDays} days completed (${Math.round(progressRatio * 100)}%)`}
        </Text>

        <View style={styles.milestoneRow}>
          {milestones.map((pct) => {
            const reached = Math.round(progressRatio * 100) >= pct;
            return (
              <Text key={pct} style={[styles.milestonePill, reached && styles.milestoneReached]}>
                {reached ? '✓ ' : ''}
                {pct}%
              </Text>
            );
          })}
        </View>

        {!joined ? (
          <AppButton
            title="Join Challenge"
            onPress={() => handleJoin(challenge._id)}
            loading={busy}
            style={styles.joinBtn}
          />
        ) : null}
      </AppCard>

      <Text style={styles.sectionTitle}>Daily Plan</Text>
      {challenge.tasks.map((task) => {
        const isDone = completedDays.includes(task.dayNumber);
        return (
          <AppCard key={task.dayNumber} style={styles.taskCard}>
            <View style={styles.taskRow}>
              <View style={styles.taskText}>
                <Text style={styles.taskTitle}>{task.title}</Text>
                <Text style={styles.taskDesc}>{task.description}</Text>
              </View>
              <Pressable
                disabled={!joined || isDone || busy}
                onPress={() => handleCompleteDay(challenge._id, task.dayNumber)}
                style={[styles.dayBtn, isDone && styles.dayBtnDone, !joined && styles.dayBtnDisabled]}
              >
                <Text style={[styles.dayBtnText, isDone && styles.dayBtnTextDone]}>
                  {isDone ? 'Done' : 'Complete'}
                </Text>
              </Pressable>
            </View>
          </AppCard>
        );
      })}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  switcher: { gap: spacing.sm, marginBottom: spacing.md },
  tabChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabChipText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  tabChipTextActive: { color: colors.textOnPrimary },
  hero: { marginBottom: spacing.xl },
  badge: { ...typography.label, color: colors.accent },
  title: { ...typography.title, marginTop: spacing.xs },
  description: { ...typography.body, color: colors.textSecondary, marginTop: spacing.xs },
  bar: { marginTop: spacing.lg },
  progressText: { ...typography.caption, marginTop: spacing.sm, fontWeight: '600' },
  milestoneRow: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.sm },
  milestonePill: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  milestoneReached: { backgroundColor: colors.successLight, color: colors.success },
  joinBtn: { marginTop: spacing.lg },
  sectionTitle: { ...typography.heading, marginBottom: spacing.md },
  taskCard: { marginBottom: spacing.sm },
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  taskText: { flex: 1 },
  taskTitle: { ...typography.subheading },
  taskDesc: { ...typography.caption, marginTop: 2 },
  dayBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  dayBtnDone: { backgroundColor: colors.successLight },
  dayBtnDisabled: { opacity: 0.4 },
  dayBtnText: { color: colors.textOnPrimary, fontSize: 12, fontWeight: '700' },
  dayBtnTextDone: { color: colors.success },
});

export default ChallengeScreen;
