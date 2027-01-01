import React, { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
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
import { colors, radius, shadows, spacing, typography } from '../../../styles/theme';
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
      <ScreenContainer>
        <EmptyState
          title="No active challenges"
          message="Seed the weekly and 30-day learning challenges on the backend to begin."
          actionLabel="Reload"
          onAction={loadChallenges}
        />
      </ScreenContainer>
    );
  }

  const completedDays = challenge.userProgress?.completedDays || [];
  const availableDayNumber = challenge.userProgress?.availableDayNumber ?? null;
  const joined = Boolean(challenge.userProgress);
  const progressRatio = completedDays.length / Math.max(1, challenge.durationDays);
  const pctDone = Math.round(progressRatio * 100);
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
                <Ionicons
                  name={item.durationDays === 7 ? 'flash' : 'calendar'}
                  size={13}
                  color={active ? colors.textOnPrimary : colors.primary}
                />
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
        <View style={styles.heroTopRow}>
          <View style={styles.heroBadge}>
            <Text style={styles.badge}>
              {challenge.durationDays === 7
                ? 'WEEKLY CHALLENGE'
                : `${challenge.durationDays}-DAY CHALLENGE`}
            </Text>
          </View>
          <Text style={styles.pctText}>{pctDone}%</Text>
        </View>

        <Text style={styles.title}>{challenge.title}</Text>
        <Text style={styles.description}>{challenge.description}</Text>
        {joined ? (
          <Text style={styles.scheduleHint}>Complete one scheduled task per local calendar day.</Text>
        ) : null}

        <ProgressBar
          progress={progressRatio}
          color={isCompleted ? colors.success : colors.accent}
          trackColor="rgba(255,255,255,0.28)"
          height={12}
          style={styles.bar}
        />
        <Text style={styles.progressText}>
          {isCompleted
            ? 'Challenge completed! Amazing consistency!'
            : `${completedDays.length} of ${challenge.durationDays} days completed`}
        </Text>

        <View style={styles.milestoneRow}>
          {milestones.map((pct) => {
            const reached = pctDone >= pct;
            return (
              <View
                key={pct}
                style={[styles.milestonePill, reached && styles.milestoneReached]}
              >
                {reached ? (
                  <Ionicons name="checkmark-circle" size={12} color={colors.success} />
                ) : null}
                <Text style={[styles.milestoneText, reached && styles.milestoneTextReached]}>
                  {pct}%
                </Text>
              </View>
            );
          })}
        </View>

        {!joined ? (
          <AppButton
            title="Join Challenge"
            variant="secondary"
            onPress={() => handleJoin(challenge._id)}
            loading={busy}
            style={styles.joinBtn}
          />
        ) : null}
      </AppCard>

      <Text style={styles.sectionTitle}>Daily Plan</Text>
      {challenge.tasks.map((task) => {
        const isDone = completedDays.includes(task.dayNumber);
        const isAvailableToday = availableDayNumber === task.dayNumber;
        return (
          <AppCard
            key={task.dayNumber}
            style={[styles.taskCard, isDone && styles.taskCardDone]}
          >
            <View style={styles.taskRow}>
              <View style={[styles.dayBadge, isDone && styles.dayBadgeDone]}>
                {isDone ? (
                  <Ionicons name="checkmark" size={18} color={colors.success} />
                ) : (
                  <Text style={styles.dayBadgeNum}>{task.dayNumber}</Text>
                )}
              </View>
              <View style={styles.taskText}>
                <Text style={styles.taskTitle}>{task.title}</Text>
                <Text style={styles.taskDesc}>{task.description}</Text>
              </View>
              <Pressable
                disabled={!joined || isDone || !isAvailableToday || busy}
                onPress={() => handleCompleteDay(challenge._id, task.dayNumber)}
                style={[
                  styles.dayBtn,
                  isDone && styles.dayBtnDone,
                  (!joined || (!isDone && !isAvailableToday)) && styles.dayBtnDisabled,
                ]}
              >
                <Text style={[styles.dayBtnText, isDone && styles.dayBtnTextDone]}>
                  {isDone ? 'Done' : isAvailableToday ? 'Today' : 'Locked'}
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
    ...shadows.raisedSm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  tabChipActive: {
    backgroundColor: colors.primary,
    borderTopColor: 'rgba(255,255,255,0.45)',
    borderBottomColor: colors.primaryDark,
  },
  tabChipText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  tabChipTextActive: { color: colors.textOnPrimary },
  hero: {
    backgroundColor: colors.glassBlue,
    borderColor: 'rgba(255,255,255,0.4)',
    marginBottom: spacing.xl,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  badge: { ...typography.label, fontSize: 10, color: '#FFFFFF' },
  pctText: { fontSize: 20, fontWeight: '800', color: colors.accent },
  title: { ...typography.title, color: '#FFFFFF', marginTop: spacing.sm },
  description: {
    ...typography.body,
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    marginTop: spacing.xs,
  },
  scheduleHint: {
    ...typography.caption,
    color: 'rgba(255,255,255,0.88)',
    marginTop: spacing.xs,
  },
  bar: { marginTop: spacing.lg },
  progressText: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.92)',
    marginTop: spacing.sm,
  },
  milestoneRow: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.md },
  milestonePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  milestoneReached: { backgroundColor: '#FFFFFF' },
  milestoneText: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.92)' },
  milestoneTextReached: { color: colors.success },
  joinBtn: { marginTop: spacing.lg },
  sectionTitle: { ...typography.heading, marginBottom: spacing.md },
  taskCard: { marginBottom: spacing.sm, padding: spacing.md },
  taskCardDone: { backgroundColor: 'rgba(220, 252, 231, 0.55)' },
  taskRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  dayBadge: {
    ...shadows.inset,
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBadgeDone: { backgroundColor: colors.successLight },
  dayBadgeNum: { fontSize: 14, fontWeight: '800', color: colors.primary },
  taskText: { flex: 1 },
  taskTitle: { ...typography.subheading, fontSize: 14 },
  taskDesc: { ...typography.caption, fontSize: 12, marginTop: 2 },
  dayBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  dayBtnDone: { backgroundColor: colors.successLight },
  dayBtnDisabled: { opacity: 0.4 },
  dayBtnText: { color: colors.textOnPrimary, fontSize: 12, fontWeight: '800' },
  dayBtnTextDone: { color: colors.success },
});

export default ChallengeScreen;
