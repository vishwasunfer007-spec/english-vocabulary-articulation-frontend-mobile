import React, { useCallback, useState } from 'react';
import {
  Image,
  ImageBackground,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../../context/AuthContext';
import { useAudioFeedback } from '../../../hooks/useAudioFeedback';
import { fetchDailyVocabulary, fetchProgressSummary } from '../../../services/api';
import { colors, radius, shadows, spacing, typography } from '../../../styles/theme';
import {
  capitalize,
  extractErrorMessage,
  formatGoalLabel,
  formatUserGroupLabel,
} from '../../../utils/formatters';

const APP_LOGO = require('../../../../assets/applogo.png');
const AMBIENT_BG = require('../../../assets/images/auth-bg.png');

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const DashboardScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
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
      setErrorMsg(extractErrorMessage(error, 'Unable to sync right now.'));
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  const firstName = user?.name?.split(' ')[0] || 'Learner';
  const target = daily?.dailyTarget || user?.dailyWordTarget || 10;
  const completed = daily?.completedCount || summary?.today?.wordsLearned || 0;
  const progressPct = Math.min(100, Math.round((completed / Math.max(1, target)) * 100));
  const remaining = Math.max(0, target - completed);

  const minutesSpent = summary?.today?.minutesSpent || 0;
  const minutesGoal = summary?.dailyMinutesGoal || 15;
  const streak = summary?.streak?.currentStreak || 0;
  const today = summary?.today || {};
  const totals = summary?.totals || {};

  const totalXp =
    (totals.totalWordsLearned || 0) * 10 +
    (totals.totalFlashcardsReviewed || 0) * 5 +
    (totals.totalArticulationDrills || 0) * 15 +
    (totals.totalQuizzes || 0) * 25 +
    (totals.totalSpeakingSessions || 0) * 30;

  const featuredWord =
    daily?.words?.find((w) => w.progress?.status === 'new') || daily?.words?.[0] || null;

  const flowSteps = [
    {
      step: '01',
      key: 'DailyVocabulary',
      title: 'Daily Words',
      meta: `${completed}/${target} • 4 min`,
      icon: 'book-outline',
      tint: colors.primary,
      tintBg: colors.primaryLight,
      done: completed >= Math.min(target, 5),
    },
    {
      step: '02',
      key: 'Flashcards',
      title: 'Flashcards',
      meta: 'Review • 2 min',
      icon: 'albums-outline',
      tint: colors.secondaryDark,
      tintBg: colors.secondaryLight,
      done: (today.flashcardsReviewed || 0) >= 1,
    },
    {
      step: '03',
      key: 'Articulation',
      title: 'Articulation',
      meta: 'Pace • 3 min',
      icon: 'volume-high-outline',
      tint: colors.purple,
      tintBg: colors.purpleLight,
      done: (today.articulationCompleted || 0) >= 1,
    },
    {
      step: '04',
      key: 'Quizzes',
      title: 'Quick Quiz',
      meta: 'Test • 3 min',
      icon: 'checkmark-done-outline',
      tint: colors.accentDark,
      tintBg: colors.accentLight,
      done: (today.quizCompleted || 0) >= 1,
    },
    {
      step: '05',
      key: 'Speaking',
      title: '1-to-1 Speak',
      meta: 'Talk • 2 min',
      icon: 'mic-outline',
      tint: colors.streakDark,
      tintBg: colors.streakLight,
      done: (today.speakingCompleted || 0) >= 1,
    },
  ];

  const nextRoute = flowSteps.find((s) => !s.done)?.key || 'DailyVocabulary';
  const bentoItems = [
    {
      key: 'Dictionary',
      title: 'Dictionary',
      sub: 'Search & audio',
      icon: 'search',
      color: colors.primary,
      bg: colors.primaryLight,
    },
    {
      key: 'Flashcards',
      title: 'Flashcards',
      sub: 'Memory review',
      icon: 'layers',
      color: colors.secondaryDark,
      bg: colors.secondaryLight,
    },
    {
      key: 'Speaking',
      title: '1-to-1 Speak',
      sub: 'Voice & AI chat',
      icon: 'mic',
      color: colors.purple,
      bg: colors.purpleLight,
    },
    {
      key: 'Challenge',
      title: '30-Day Plan',
      sub: 'Weekly & streaks',
      icon: 'trophy',
      color: colors.accentDark,
      bg: colors.accentLight,
    },
  ];

  return (
    <ImageBackground
      source={AMBIENT_BG}
      resizeMode="cover"
      style={styles.screen}
      imageStyle={styles.ambientImage}
    >
      <ScrollView
        style={styles.transparentScroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 10) + 28 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.primary}
            onRefresh={() => {
              setRefreshing(true);
              loadDashboard();
            }}
          />
        }
      >
      {/* Top Personalized Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoCircle}>
            <Image source={APP_LOGO} style={styles.logoImg} resizeMode="cover" />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.greetingSmall}>{getGreeting()},</Text>
            <Text style={styles.greetingName} numberOfLines={1}>
              {firstName}
            </Text>
            <Text style={styles.profileLine} numberOfLines={1}>
              {formatUserGroupLabel(user?.userGroup)} • {capitalize(user?.learningLevel || 'beginner')}
            </Text>
          </View>
        </View>

        <View style={styles.streakPill}>
          <Ionicons name="flame" size={18} color={colors.streak} />
          <Text style={styles.streakText}>{streak}d</Text>
        </View>
      </View>

      {errorMsg ? (
        <Pressable onPress={loadDashboard} style={styles.errorBanner}>
          <Ionicons name="cloud-offline-outline" size={18} color={colors.danger} />
          <Text style={styles.errorText}>{errorMsg} Tap to retry.</Text>
        </Pressable>
      ) : null}

      {/* Hero Daily Progress Card */}
      <View style={styles.heroCard}>
        <View style={styles.heroDecorCircle} />
        <View style={styles.heroRow}>
          <View style={styles.progressBadge}>
            <Text style={styles.progressPct}>{progressPct}%</Text>
            <Text style={styles.progressSub}>
              {completed}/{target}
            </Text>
          </View>

          <View style={styles.heroInfo}>
            <Text style={styles.heroEyebrow}>TODAY’S GOAL</Text>
            <Text style={styles.heroTitle}>
              {remaining === 0
                ? 'Daily goal crushed!'
                : `${remaining} word${remaining === 1 ? '' : 's'} left today`}
            </Text>
            <Text style={styles.heroGoal}>{formatGoalLabel(user?.learningGoal)}</Text>
            <View style={styles.heroMetaRow}>
              <View style={styles.heroPill}>
                <Ionicons name="time-outline" size={13} color={colors.textOnPrimary} />
                <Text style={styles.heroPillText}>
                  {minutesSpent}/{minutesGoal}m
                </Text>
              </View>
              <View style={styles.heroPill}>
                <Ionicons name="flash" size={13} color={colors.accent} />
                <Text style={styles.heroPillText}>{totalXp} XP</Text>
              </View>
            </View>
          </View>
        </View>

        <Pressable
          onPress={() => navigation.navigate(nextRoute)}
          style={({ pressed }) => [styles.heroCta, pressed && styles.pressedSoft]}
        >
          <Text style={styles.heroCtaText}>Continue Today’s Session</Text>
          <Ionicons name="arrow-forward" size={18} color={colors.primary} />
        </Pressable>
      </View>

      {/* Horizontal Today's Flow Carousel */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Today’s 10–15 Min Flow</Text>
        <Text style={styles.sectionHint}>Swipe →</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.flowScroll}
      >
        {flowSteps.map((item) => (
          <Pressable
            key={item.key}
            onPress={() => navigation.navigate(item.key)}
            style={({ pressed }) => [
              styles.flowCard,
              item.done && styles.flowCardDone,
              pressed && styles.pressedSoft,
            ]}
          >
            <View style={styles.flowTop}>
              <View style={[styles.flowIcon, { backgroundColor: item.done ? colors.successLight : item.tintBg }]}>
                <Ionicons
                  name={item.done ? 'checkmark-circle' : item.icon}
                  size={20}
                  color={item.done ? colors.success : item.tint}
                />
              </View>
              <Text style={styles.flowStep}>{item.step}</Text>
            </View>
            <Text style={styles.flowTitle}>{item.title}</Text>
            <Text style={styles.flowMeta}>{item.done ? 'Completed' : item.meta}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Word of the Day Soft Neumorphic Card */}
      {featuredWord ? (
        <View style={styles.wodCard}>
          <View style={styles.wodTop}>
            <View style={styles.wodTag}>
              <Ionicons name="sparkles" size={14} color={colors.accentDark} />
              <Text style={styles.wodTagText}>WORD OF THE DAY</Text>
            </View>
            <View style={styles.wodAudioRow}>
              <Pressable
                onPress={() => playPronunciation(featuredWord.word, 0.88)}
                style={styles.audioCircle}
                accessibilityLabel={`Listen to ${featuredWord.word}`}
              >
                <Ionicons name="volume-high" size={17} color={colors.primary} />
              </Pressable>
              <Pressable
                onPress={() => playPronunciation(featuredWord.word, 0.65)}
                style={styles.slowPill}
                accessibilityLabel={`Listen slowly to ${featuredWord.word}`}
              >
                <Text style={styles.slowText}>0.6x</Text>
              </Pressable>
            </View>
          </View>

          <Pressable
            onPress={() =>
              navigation.navigate('WordDetail', { wordId: featuredWord._id, word: featuredWord })
            }
          >
            <Text style={styles.wodWord}>{featuredWord.word}</Text>
            <Text style={styles.wodStress}>
              {featuredWord.partOfSpeech}
              {featuredWord.syllableStress
                ? ` • ${featuredWord.syllableStress}`
                : featuredWord.pronunciationText
                  ? ` • /${featuredWord.pronunciationText}/`
                  : ''}
            </Text>
            <Text style={styles.wodMeaning}>{featuredWord.simpleMeaning}</Text>

            {featuredWord.regionalMeaning ? (
              <View style={styles.wodWell}>
                <Text style={styles.wodRegional}>
                  {featuredWord.regionalMeaning.language}: {featuredWord.regionalMeaning.text}
                </Text>
              </View>
            ) : null}

            <View style={styles.wodFooter}>
              <Text style={styles.wodLink}>Open word & practice sentence</Text>
              <Ionicons name="chevron-forward" size={16} color={colors.primary} />
            </View>
          </Pressable>
        </View>
      ) : null}

      {/* 2x2 Bento Quick Practice Grid */}
      <Text style={[styles.sectionTitle, { marginBottom: spacing.md }]}>Explore Modules</Text>
      <View style={styles.bentoGrid}>
        {bentoItems.map((item) => (
          <Pressable
            key={item.key}
            onPress={() => navigation.navigate(item.key)}
            style={({ pressed }) => [styles.bentoCard, pressed && styles.pressedSoft]}
          >
            <View style={[styles.bentoIcon, { backgroundColor: item.bg }]}>
              <Ionicons name={item.icon} size={22} color={item.color} />
            </View>
            <Text style={styles.bentoTitle}>{item.title}</Text>
            <Text style={styles.bentoSub}>{item.sub}</Text>
          </Pressable>
        ))}
      </View>

      {/* Recessed Summary Well */}
      <View style={styles.snapshotWell}>
        <View style={styles.snapItem}>
          <Text style={[styles.snapVal, { color: colors.primary }]}>
            {totals.totalWordsLearned || 0}
          </Text>
          <Text style={styles.snapLabel}>Words</Text>
        </View>
        <View style={styles.snapDivider} />
        <View style={styles.snapItem}>
          <Text style={[styles.snapVal, { color: colors.secondaryDark }]}>
            {totals.totalQuizzes || 0}
          </Text>
          <Text style={styles.snapLabel}>Quizzes</Text>
        </View>
        <View style={styles.snapDivider} />
        <View style={styles.snapItem}>
          <Text style={[styles.snapVal, { color: colors.purple }]}>
            {totals.totalSpeakingSessions || 0}
          </Text>
          <Text style={styles.snapLabel}>Talks</Text>
        </View>
        <View style={styles.snapDivider} />
        <View style={styles.snapItem}>
          <Text style={[styles.snapVal, { color: colors.streakDark }]}>
            {summary?.streak?.longestStreak || 0}d
          </Text>
          <Text style={styles.snapLabel}>Best</Text>
        </View>
      </View>
      </ScrollView>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  ambientImage: {
    opacity: 0.52,
  },
  transparentScroll: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: 108,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  logoCircle: {
    ...shadows.raisedSm,
    width: 52,
    height: 52,
    borderRadius: 18,
    overflow: 'hidden',
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  headerText: {
    flex: 1,
  },
  greetingSmall: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  greetingName: {
    ...typography.title,
    fontSize: 21,
    lineHeight: 25,
  },
  profileLine: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  streakPill: {
    ...shadows.raisedSm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    borderRadius: radius.pill,
  },
  streakText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.streakDark,
  },
  errorBanner: {
    ...shadows.inset,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
    flex: 1,
    fontWeight: '700',
  },
  heroCard: {
    backgroundColor: colors.glassBlue,
    borderRadius: radius.xl,
    padding: spacing.xl,
    marginBottom: spacing.xl,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderTopColor: 'rgba(255,255,255,0.6)',
    borderLeftColor: 'rgba(255,255,255,0.5)',
    borderRightColor: 'rgba(255,255,255,0.28)',
    borderBottomColor: 'rgba(0,75,168,0.5)',
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 4, height: 10 },
    shadowOpacity: 0.32,
    shadowRadius: 16,
    elevation: 8,
  },
  heroDecorCircle: {
    position: 'absolute',
    right: -46,
    top: -46,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,183,3,0.22)',
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    marginBottom: spacing.lg,
  },
  progressBadge: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 5,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressPct: {
    fontSize: 21,
    fontWeight: '800',
    color: colors.textOnPrimary,
  },
  progressSub: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.88)',
  },
  heroInfo: {
    flex: 1,
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: 'rgba(255,255,255,0.82)',
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textOnPrimary,
    marginTop: 2,
  },
  heroGoal: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.85)',
    marginTop: 2,
  },
  heroMetaRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(10,29,78,0.22)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  heroPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textOnPrimary,
  },
  heroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.pill,
    paddingVertical: 13,
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 4,
  },
  heroCtaText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 0.3,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.heading,
    fontSize: 17,
  },
  sectionHint: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
  },
  flowScroll: {
    paddingVertical: 6,
    paddingRight: spacing.lg,
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  flowCard: {
    ...shadows.card,
    width: 142,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  flowCardDone: {
    borderBottomColor: colors.success,
  },
  flowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  flowIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flowStep: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textMuted,
  },
  flowTitle: {
    ...typography.subheading,
    fontSize: 14,
  },
  flowMeta: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 2,
  },
  wodCard: {
    ...shadows.card,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  wodTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  wodTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.accentLight,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  wodTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.accentDark,
    letterSpacing: 0.7,
  },
  wodAudioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  audioCircle: {
    ...shadows.raisedSm,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slowPill: {
    ...shadows.raisedSm,
    paddingHorizontal: 9,
    height: 34,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slowText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.secondaryDark,
  },
  wodWord: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
    textTransform: 'capitalize',
  },
  wodStress: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
    marginTop: 2,
  },
  wodMeaning: {
    ...typography.body,
    fontSize: 14,
    marginTop: spacing.sm,
  },
  wodWell: {
    ...shadows.inset,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginTop: spacing.sm,
  },
  wodRegional: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  wodFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  wodLink: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.md,
    marginBottom: spacing.xl,
  },
  bentoCard: {
    ...shadows.card,
    width: '47.6%',
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  bentoIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  bentoTitle: {
    ...typography.subheading,
    fontSize: 15,
  },
  bentoSub: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textSecondary,
    marginTop: 2,
  },
  snapshotWell: {
    ...shadows.inset,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  snapItem: {
    flex: 1,
    alignItems: 'center',
  },
  snapDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.borderDark,
  },
  snapVal: {
    fontSize: 19,
    fontWeight: '800',
  },
  snapLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 2,
  },
  pressedSoft: {
    transform: [{ scale: 0.975 }],
  },
});

export default DashboardScreen;
