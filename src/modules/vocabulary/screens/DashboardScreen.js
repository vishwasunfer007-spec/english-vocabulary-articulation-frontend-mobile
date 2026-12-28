import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import AppCard from '../../../components/AppCard';
import ProgressBar from '../../../components/ProgressBar';
import { useAuth } from '../../../context/AuthContext';
import { useAudioFeedback } from '../../../hooks/useAudioFeedback';
import { fetchDailyVocabulary, fetchProgressSummary } from '../../../services/api';
import { colors, radius, spacing, typography } from '../../../styles/theme';
import {
  capitalize,
  extractErrorMessage,
  formatGoalLabel,
  formatUserGroupLabel,
} from '../../../utils/formatters';

const PATH_OFFSETS = [0, -52, -76, 0, 58, 0];

const DashboardScreen = ({ navigation }) => {
  const { user } = useAuth();
  const { playPronunciation } = useAudioFeedback();
  const [summary, setSummary] = useState(null);
  const [daily, setDaily] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      setErrorMsg('');
      const [summaryRes, dailyRes] = await Promise.all([
        fetchProgressSummary(),
        fetchDailyVocabulary(),
      ]);
      setSummary(summaryRes);
      setDaily(dailyRes);
    } catch (error) {
      setErrorMsg(extractErrorMessage(error, 'Unable to sync with backend server.'));
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  const target = daily?.dailyTarget || user?.dailyWordTarget || 10;
  const completed = daily?.completedCount || summary?.today?.wordsLearned || 0;
  const minutesSpent = summary?.today?.minutesSpent || 0;
  const minutesGoal = summary?.dailyMinutesGoal || 15;
  const streak = summary?.streak?.currentStreak || 0;
  const today = summary?.today || {};
  const totals = summary?.totals || {};

  const featuredWord =
    daily?.words?.find((w) => w.progress?.status === 'new') || daily?.words?.[0] || null;

  const totalXp =
    (totals.totalWordsLearned || 0) * 10 +
    (totals.totalFlashcardsReviewed || 0) * 5 +
    (totals.totalArticulationDrills || 0) * 15 +
    (totals.totalQuizzes || 0) * 25 +
    (totals.totalSpeakingSessions || 0) * 30;

  const quests = [
    {
      id: 'words',
      title: `Practice ${Math.min(target, 5)} daily words`,
      current: Math.min(completed, Math.min(target, 5)),
      goal: Math.min(target, 5),
      color: colors.primary,
      reward: '+50 XP',
      route: 'DailyVocabulary',
    },
    {
      id: 'cards',
      title: 'Review a flashcard set',
      current: Math.min(today.flashcardsReviewed || 0, 1),
      goal: 1,
      color: colors.secondary,
      reward: '+20 XP',
      route: 'Flashcards',
    },
    {
      id: 'speak',
      title: 'Complete a quiz or talk',
      current: Math.min((today.quizCompleted || 0) + (today.speakingCompleted || 0), 1),
      goal: 1,
      color: colors.accent,
      reward: '+30 XP',
      route: 'Speaking',
    },
  ];

  const pathNodes = [
    {
      key: 'DailyVocabulary',
      title: 'Daily Words',
      subtitle: `${completed}/${target} words • 4m`,
      icon: 'star',
      bg: colors.primary,
      lip: colors.primaryDark,
      done: completed >= Math.min(target, 5),
    },
    {
      key: 'Flashcards',
      title: 'Flashcards',
      subtitle: 'Spaced review • 2m',
      icon: 'albums',
      bg: colors.secondary,
      lip: colors.secondaryDark,
      done: (today.flashcardsReviewed || 0) >= 1,
    },
    {
      key: 'Articulation',
      title: 'Articulation',
      subtitle: 'Record & pace • 3m',
      icon: 'volume-high',
      bg: colors.purple,
      lip: colors.purpleDark,
      done: (today.articulationCompleted || 0) >= 1,
    },
    {
      key: 'Quizzes',
      title: 'Daily Quiz',
      subtitle: 'Test mastery • 3m',
      icon: 'trophy',
      bg: colors.accent,
      lip: colors.accentDark,
      done: (today.quizCompleted || 0) >= 1,
    },
    {
      key: 'Speaking',
      title: 'Quick Speak',
      subtitle: '1-min talk • 2m',
      icon: 'mic',
      bg: colors.streak,
      lip: colors.streakDark,
      done: (today.speakingCompleted || 0) >= 1,
    },
    {
      key: 'Challenge',
      title: '30-Day Path',
      subtitle: 'Weekly & 30-day',
      icon: 'flame',
      bg: colors.danger,
      lip: colors.dangerDark,
      done: false,
    },
  ];

  const firstPendingIndex = pathNodes.findIndex((n) => !n.done);
  const firstName = user?.name?.split(' ')[0] || 'Learner';

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadDashboard();
          }}
        />
      }
    >
      {/* Top Gamified Stat Strip */}
      <View style={styles.topBar}>
        <View style={[styles.statPill, { borderColor: '#FFD599' }]}>
          <Ionicons name="flame" size={19} color={colors.streak} />
          <Text style={[styles.statPillText, { color: colors.streakDark }]}>{streak}</Text>
        </View>
        <View style={[styles.statPill, { borderColor: '#B5E6FD' }]}>
          <Ionicons name="flash" size={19} color={colors.secondary} />
          <Text style={[styles.statPillText, { color: colors.secondaryDark }]}>{totalXp} XP</Text>
        </View>
        <View style={[styles.statPill, { borderColor: '#C2F0A0' }]}>
          <Ionicons name="time" size={18} color={colors.primary} />
          <Text style={[styles.statPillText, { color: colors.primaryDark }]}>
            {minutesSpent}/{minutesGoal}m
          </Text>
        </View>
      </View>

      {errorMsg ? (
        <Pressable onPress={loadDashboard} style={styles.errorBanner}>
          <Ionicons name="cloud-offline-outline" size={18} color={colors.danger} />
          <Text style={styles.errorText}>{errorMsg} Tap to retry.</Text>
        </Pressable>
      ) : null}

      {/* Hero Unit Card */}
      <Pressable onPress={() => navigation.navigate('DailyVocabulary')}>
        <View style={styles.unitBanner}>
          <View style={styles.unitTop}>
            <View style={styles.unitTextBlock}>
              <Text style={styles.unitTag}>
                HI {firstName.toUpperCase()} • {formatUserGroupLabel(user?.userGroup).toUpperCase()}
              </Text>
              <Text style={styles.unitTitle}>
                {capitalize(user?.learningLevel || 'beginner')} • {formatGoalLabel(user?.learningGoal)}
              </Text>
            </View>
            <View style={styles.guideBtn}>
              <Ionicons name="arrow-forward" size={20} color={colors.textOnPrimary} />
            </View>
          </View>
          <ProgressBar
            progress={target > 0 ? completed / target : 0}
            color={colors.accent}
            height={14}
            style={styles.unitBar}
          />
          <Text style={styles.unitProgressLabel}>
            {completed} / {target} words practised today • 10–15 min habit
          </Text>
        </View>
      </Pressable>

      {/* Featured Word of the Day Card */}
      {featuredWord ? (
        <AppCard style={styles.wodCard}>
          <View style={styles.wodHeader}>
            <View style={styles.wodTag}>
              <Ionicons name="sparkles" size={13} color={colors.secondaryDark} />
              <Text style={styles.wodTagText}>WORD OF THE DAY</Text>
            </View>
            <Pressable
              onPress={() => playPronunciation(featuredWord.word, 0.88)}
              style={styles.wodAudioBtn}
              accessibilityLabel={`Hear ${featuredWord.word}`}
            >
              <Ionicons name="volume-high" size={18} color={colors.textOnPrimary} />
            </Pressable>
          </View>

          <Pressable
            onPress={() =>
              navigation.navigate('WordDetail', { wordId: featuredWord._id, word: featuredWord })
            }
          >
            <Text style={styles.wodWord}>{featuredWord.word}</Text>
            <Text style={styles.wodMeta}>
              {featuredWord.partOfSpeech}
              {featuredWord.syllableStress
                ? ` • ${featuredWord.syllableStress}`
                : featuredWord.pronunciationText
                  ? ` • /${featuredWord.pronunciationText}/`
                  : ''}
            </Text>
            <Text style={styles.wodMeaning}>{featuredWord.simpleMeaning}</Text>
            {featuredWord.regionalMeaning ? (
              <Text style={styles.wodRegional}>
                {featuredWord.regionalMeaning.language}: {featuredWord.regionalMeaning.text}
              </Text>
            ) : null}
          </Pressable>
        </AppCard>
      ) : null}

      {/* Daily Quests Card */}
      <AppCard style={styles.questsCard}>
        <Text style={styles.sectionTitle}>Daily Quests</Text>
        {quests.map((quest) => {
          const done = quest.current >= quest.goal;
          return (
            <Pressable
              key={quest.id}
              onPress={() => navigation.navigate(quest.route)}
              style={styles.questRow}
            >
              <View style={[styles.questIcon, { backgroundColor: done ? colors.primaryLight : colors.surfaceAlt }]}>
                <Ionicons
                  name={done ? 'checkmark-circle' : 'flash'}
                  size={18}
                  color={done ? colors.primary : quest.color}
                />
              </View>
              <View style={styles.questBody}>
                <View style={styles.questTopLine}>
                  <Text style={styles.questTitle}>{quest.title}</Text>
                  <Text style={styles.questReward}>{done ? 'DONE' : quest.reward}</Text>
                </View>
                <ProgressBar
                  progress={quest.current / Math.max(1, quest.goal)}
                  color={done ? colors.primary : quest.color}
                  height={10}
                />
              </View>
            </Pressable>
          );
        })}
      </AppCard>

      {/* Section Divider */}
      <View style={styles.sectionDivider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerLabel}>YOUR DAILY PATH</Text>
        <View style={styles.dividerLine} />
      </View>

      {/* Winding Stepping-Stone Path */}
      <View style={styles.pathContainer}>
        {pathNodes.map((node, index) => {
          const offset = PATH_OFFSETS[index % PATH_OFFSETS.length];
          const isCurrent = index === firstPendingIndex;
          return (
            <View key={node.key} style={[styles.nodeRow, { transform: [{ translateX: offset }] }]}>
              {isCurrent ? (
                <View style={styles.startBubble}>
                  <Text style={styles.startBubbleText}>START</Text>
                </View>
              ) : null}

              <Pressable
                onPress={() => navigation.navigate(node.key)}
                style={({ pressed }) => [
                  styles.nodeOuterRing,
                  isCurrent && styles.nodeOuterRingActive,
                  pressed && styles.nodePressed,
                ]}
                accessibilityLabel={`Open ${node.title}`}
              >
                <View
                  style={[
                    styles.nodeCircle,
                    { backgroundColor: node.bg, borderBottomColor: node.lip },
                  ]}
                >
                  <Ionicons
                    name={node.done ? 'checkmark' : node.icon}
                    size={29}
                    color={colors.textOnPrimary}
                  />
                </View>
              </Pressable>

              <Text style={styles.nodeTitle}>{node.title}</Text>
              <Text style={styles.nodeSubtitle}>{node.subtitle}</Text>

              {index < pathNodes.length - 1 ? <View style={styles.pathDot} /> : null}
            </View>
          );
        })}
      </View>

      {/* Quick Bottom Shortcuts */}
      <View style={styles.shortcutRow}>
        <Pressable
          onPress={() => navigation.navigate('Dictionary')}
          style={[styles.shortcutCard, { borderColor: colors.secondary }]}
        >
          <Ionicons name="search" size={20} color={colors.secondaryDark} />
          <Text style={styles.shortcutText}>Dictionary</Text>
        </Pressable>
        <Pressable
          onPress={() => navigation.navigate('Challenge')}
          style={[styles.shortcutCard, { borderColor: colors.streak }]}
        >
          <Ionicons name="trophy" size={20} color={colors.streakDark} />
          <Text style={styles.shortcutText}>Challenges</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderBottomWidth: 3,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  statPillText: { fontSize: 14, fontWeight: '800' },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.dangerLight,
    borderWidth: 2,
    borderColor: colors.danger,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: { ...typography.caption, color: colors.danger, flex: 1, fontWeight: '700' },
  unitBanner: {
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    borderBottomWidth: 5,
    borderBottomColor: colors.primaryDark,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  unitTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  unitTextBlock: { flex: 1 },
  unitTag: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: 'rgba(255,255,255,0.88)',
  },
  unitTitle: { fontSize: 20, fontWeight: '800', color: colors.textOnPrimary, marginTop: 2 },
  guideBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitBar: { backgroundColor: 'rgba(0,0,0,0.18)' },
  unitProgressLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textOnPrimary,
    marginTop: spacing.xs,
  },
  wodCard: {
    backgroundColor: colors.secondaryLight,
    borderColor: colors.secondary,
    borderBottomColor: colors.secondaryDark,
    marginBottom: spacing.md,
  },
  wodHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  wodTag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  wodTagText: { fontSize: 11, fontWeight: '800', color: colors.secondaryDark, letterSpacing: 0.7 },
  wodAudioBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.secondary,
    borderBottomWidth: 3,
    borderBottomColor: colors.secondaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wodWord: { fontSize: 24, fontWeight: '800', color: colors.text, marginTop: 4 },
  wodMeta: { ...typography.caption, color: colors.secondaryDark, fontWeight: '600' },
  wodMeaning: { ...typography.body, fontSize: 14, marginTop: 4 },
  wodRegional: { ...typography.caption, color: colors.text, fontWeight: '700', marginTop: 2 },
  questsCard: { marginBottom: spacing.lg },
  sectionTitle: { ...typography.heading, marginBottom: spacing.md },
  questRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  questIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questBody: { flex: 1 },
  questTopLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  questTitle: { fontSize: 13, fontWeight: '700', color: colors.text },
  questReward: { fontSize: 11, fontWeight: '800', color: colors.secondaryDark },
  sectionDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  dividerLine: { flex: 1, height: 2, backgroundColor: colors.border },
  dividerLabel: { ...typography.label, fontSize: 11, color: colors.textMuted },
  pathContainer: { alignItems: 'center', marginBottom: spacing.lg },
  nodeRow: { alignItems: 'center', marginBottom: spacing.md },
  startBubble: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    marginBottom: spacing.xs,
  },
  startBubbleText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primaryDark,
    letterSpacing: 0.8,
  },
  nodeOuterRing: { padding: 5, borderRadius: radius.pill },
  nodeOuterRingActive: { borderWidth: 4, borderColor: colors.border },
  nodePressed: { transform: [{ translateY: 3 }] },
  nodeCircle: {
    width: 72,
    height: 68,
    borderRadius: radius.pill,
    borderBottomWidth: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeTitle: { ...typography.subheading, marginTop: spacing.xs },
  nodeSubtitle: { ...typography.caption, fontSize: 12 },
  pathDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
    marginTop: spacing.sm,
  },
  shortcutRow: { flexDirection: 'row', gap: spacing.sm },
  shortcutCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
  },
  shortcutText: { fontSize: 14, fontWeight: '800', color: colors.text },
});

export default DashboardScreen;
